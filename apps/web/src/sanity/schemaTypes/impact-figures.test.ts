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
			: { ...document, impact: section },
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
				expect.stringMatching(/^Choose a figure available on /),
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
				"Choose a figure available on Australia and New Zealand.",
			]),
		);
	});

	it("does not block the spot for a published figure's unpublished narrower draft", async () => {
		expect(await placementErrors({ _type: "homePage" }, ["narrowing"])).toEqual(
			[],
		);
	});

	it.each([
		[{ _type: "homePage" }, ["shared", "narrowing", "drafts.draft-only"]],
		[
			{ _type: "page", publishingScope: ["AU"] },
			[
				"shared",
				"au",
				"narrowing",
				"drafts.narrowing",
				"drafts.draft-only",
				"drafts.draft-only-au",
			],
		],
	])(
		"offers only figures covering every site that shows %o",
		async (document, expected) => {
			const { filter } = scopedReference({
				type: "impactFigure",
				noun: "a figure",
			}).options;
			// The picker reads only the edited document from its context.
			const picker = filter({ document } as Parameters<typeof filter>[0]);
			const offered = await (
				await evaluate(parse(`*[${picker.filter}]._id`), {
					dataset: figures,
					params: picker.params,
				})
			).get();
			expect(offered).toEqual(expected);
		},
	);
});
