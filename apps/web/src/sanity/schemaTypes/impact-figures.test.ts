import { createClient } from "@sanity/client";
import { evaluate, parse } from "groq-js";
import { createSchema, validateDocument, type Workspace } from "sanity";
import { describe, expect, it, vi } from "vitest";
import { schema } from "./index";
import { scopedReference } from "./scoped-reference";

const figure = (id: string, scope: string[] | null) => ({
	_id: id,
	_type: "impactFigure",
	kind: "need",
	value: "27%",
	wording: "of girls were outside education",
	period: "2023",
	source: "Girl Goals, 2025",
	publishingScope: scope,
});
// A published figure and its draft can have different scopes.
const figures = [
	figure("shared", ["AU", "NZ"]),
	figure("au", ["AU"]),
	figure("nz", ["NZ"]),
	figure("narrowing", ["AU", "NZ"]),
	figure("drafts.narrowing", ["AU"]),
	figure("drafts.draft-only", ["AU", "NZ"]),
	figure("drafts.draft-only-au", ["AU"]),
];
const client = createClient({
	projectId: "testproject",
	dataset: "test",
	apiVersion: "2026-06-10",
	useCdn: false,
});
vi.spyOn(client, "withConfig").mockReturnValue(client);
vi.spyOn(client, "fetch").mockImplementation(async (query, params) =>
	(await evaluate(parse(query), { dataset: figures, params })).get(),
);
const workspace = {
	schema: createSchema({ name: "impact-figure-tests", types: schema.types }),
	getClient: () => client,
	i18n: {
		currentLocale: { id: "en-US" },
		loadNamespaces: async () => {},
		t: ((key: string) => key) as Workspace["i18n"]["t"],
	},
};
const metadata = {
	_rev: "1",
	_createdAt: "2026-12-11",
	_updatedAt: "2026-12-11",
};

async function errors(document: Record<string, unknown>) {
	const markers = await validateDocument({
		document: { _id: "test", ...metadata, ...document } as never,
		workspace,
		getDocumentExists: async ({ id }) =>
			figures.some((target) => target._id === id),
	});
	return markers.filter((marker) => marker.level === "error");
}
const placement = (ids: string[]) => ({
	_key: "impact",
	_type: "impactFiguresSection",
	headline: "Impact",
	figures: ids.map((id) => ({ _key: id, _type: "reference", _ref: id })),
});
async function placementErrors(
	document: { _type: string; publishingScope?: string[] },
	ids: string[],
) {
	const section = placement(ids);
	const all = await errors(
		document._type === "page"
			? {
					...document,
					title: "Page",
					slug: { _type: "slug", current: "page" },
					sections: [{ _key: "title", _type: "pageTitle" }, section],
				}
			: { ...document, impact: [section] },
	);
	return all
		.filter((marker) => marker.path.some((part) => part === "figures"))
		.map((marker) => marker.message);
}

describe("Impact figure", () => {
	it("cannot be published without its reporting period or source", async () => {
		const messages = (
			await errors({ ...figure("new", ["AU"]), period: "", source: undefined })
		).map((marker) => marker.path.join("."));
		expect(messages).toEqual(expect.arrayContaining(["period", "source"]));
	});

	it("can be published with its wording, period and source", async () => {
		expect(await errors(figure("shared", ["AU", "NZ"]))).toEqual([]);
	});
});

describe("Home impact figures block", () => {
	const homeErrors = async (impact: unknown[]) =>
		(await errors({ _type: "homePage", impact }))
			.filter((marker) => marker.path[0] === "impact")
			.map((marker) => marker.path.at(-1));

	it("is optional", async () => {
		expect(await homeErrors([])).toEqual([]);
	});

	it("requires a headline and a figure in a block", async () => {
		expect(
			await homeErrors([{ _key: "impact", _type: "impactFiguresSection" }]),
		).toEqual(["headline", "figures"]);
	});

	it("holds at most one block", async () => {
		const block = placement(["shared"]);
		expect(await homeErrors([block, { ...block, _key: "second" }])).toEqual([
			"impact",
		]);
	});
});

describe("Impact figure placement", () => {
	it.each([
		["a shared page", { publishingScope: ["AU", "NZ"] }, ["shared"]],
		["an older page with no saved scope", {}, ["shared"]],
		["an AU page", { publishingScope: ["AU"] }, ["shared", "au"]],
		["an NZ page", { publishingScope: ["NZ"] }, ["nz"]],
	])("accepts figures covering %s", async (_name, scope, ids) => {
		expect(await placementErrors({ _type: "page", ...scope }, ids)).toEqual([]);
	});

	it.each([
		[{ _type: "page", publishingScope: ["AU", "NZ"] }, "au"],
		[{ _type: "page" }, "au"],
		[{ _type: "page", publishingScope: ["NZ"] }, "au"],
		[{ _type: "homePage" }, "nz"],
	])(
		"rejects a figure a site showing the spot cannot show",
		async (document, id) => {
			expect(await placementErrors(document, [id])).toEqual([
				expect.stringMatching(/^Publish this figure for /),
			]);
		},
	);

	it("previews an unpublished figure but publishes the page only after it", async () => {
		expect(
			await placementErrors({ _type: "page", publishingScope: ["AU", "NZ"] }, [
				"draft-only",
			]),
		).toEqual(["validation:object.reference-not-published"]);
	});

	it("checks an unpublished figure's draft scope", async () => {
		expect(
			await placementErrors({ _type: "homePage" }, ["draft-only-au"]),
		).toEqual(
			expect.arrayContaining([
				"Publish this figure for Australia and New Zealand, or choose another.",
			]),
		);
	});

	it("does not block the spot for a published figure's unpublished narrower draft", async () => {
		expect(await placementErrors({ _type: "homePage" }, ["narrowing"])).toEqual(
			[],
		);
	});

	// Studio's picker searches the drafts perspective: each figure's draft
	// replaces its published version and keeps the published id.
	const asEditorsSee = figures
		.filter(
			({ _id }) => !figures.some((other) => other._id === `drafts.${_id}`),
		)
		.map((figure) => ({ ...figure, _id: figure._id.replace(/^drafts\./, "") }));

	it.each([
		[{ _type: "homePage" }, ["shared", "draft-only"]],
		[
			{ _type: "page", publishingScope: ["AU"] },
			["shared", "au", "narrowing", "draft-only", "draft-only-au"],
		],
	])(
		"offers only figures whose current draft covers every site showing %o",
		async (document, expected) => {
			const { filter } = scopedReference({
				type: "impactFigure",
				noun: "figure",
			}).options;
			// The picker reads only the edited document from its context.
			const picker = filter({ document } as Parameters<typeof filter>[0]);
			const offered = await (
				await evaluate(parse(`*[${picker.filter}]._id`), {
					dataset: asEditorsSee,
					params: picker.params,
				})
			).get();
			expect(offered).toEqual(expected);
		},
	);
});
