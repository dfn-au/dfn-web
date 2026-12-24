import { createClient } from "@sanity/client";
import { evaluate, parse } from "groq-js";
import { createSchema, validateDocument, type Workspace } from "sanity";
import { describe, expect, it, vi } from "vitest";
import {
	bequests,
	booklet,
	downloads,
	opening,
} from "../../test/fixtures/bequests";
import { linkCountries } from "../link-scope";
import { schema } from "./index";
import { pageSectionNames } from "./objects/pageSections";

const client = createClient({
	projectId: "testproject",
	dataset: "test",
	apiVersion: "2026-06-10",
	useCdn: false,
});
vi.spyOn(client, "withConfig").mockReturnValue(client);
vi.spyOn(client, "fetch").mockImplementation(async (query, params) =>
	(await evaluate(parse(query), { dataset: [], params })).get(),
);
const workspace = {
	schema: createSchema({ name: "page-tests", types: schema.types }),
	getClient: () => client,
	i18n: {
		currentLocale: { id: "en-US" },
		loadNamespaces: async () => {},
		t: ((key: string) => key) as Workspace["i18n"]["t"],
	},
};
async function errors(sections: unknown[], publishingScope = ["AU", "NZ"]) {
	const markers = await validateDocument({
		document: {
			...bequests,
			_rev: "1",
			_createdAt: "2026-12-24",
			_updatedAt: "2026-12-24",
			sections,
			publishingScope,
		},
		workspace,
		getDocumentExists: async () => true,
	});
	return markers.filter((m) => m.level === "error").map((m) => m.message);
}

describe("Country fields in Studio", () => {
	it("checks every section type against its page, including On this page", async () => {
		for (const type of pageSectionNames) {
			const result = await errors(
				[opening, { _type: type, _key: "outside", showOn: "NZ" }],
				["AU"],
			);
			expect(result, type).toContainEqual(
				expect.stringContaining("outside the page"),
			);
		}
	});
	it("checks the first visible section and the number of headings separately for each site", async () => {
		const au = { ...opening, showOn: "AU" };
		const nz = { _type: "introSection", _key: "nz", showOn: "NZ" };
		expect(await errors([au, nz])).toEqual([]);
		expect(await errors([au])).toContainEqual(expect.stringContaining("on NZ"));
		expect(await errors([opening, nz])).toContainEqual(
			expect.stringContaining("on NZ"),
		);
		expect(await errors([au, downloads, nz])).toContainEqual(
			expect.stringContaining("on NZ"),
		);
	});
	it("preserves the excluded country's section until the editor resolves the conflict", async () => {
		expect(await errors(bequests.sections)).toEqual([]);
		expect(await errors(bequests.sections, ["AU"])).toEqual([]);
		expect(await errors(bequests.sections, ["NZ"])).toContainEqual(
			expect.stringContaining("outside the page"),
		);
		expect(
			await errors(
				bequests.sections.map((s) =>
					s._key === "australia" ? { ...s, showOn: "hidden" } : s,
				),
				["NZ"],
			),
		).toEqual([]);
	});
	it("only requires active local files and headings, restoring validation on expansion", async () => {
		const local = {
			...downloads,
			differentByCountry: ["headline"],
			headlineAU: "AU",
			downloads: [{ ...booklet, urlNZ: undefined }],
		};
		expect(await errors([opening, local], ["AU"])).toEqual([]);
		expect(await errors([opening, { ...local, showOn: "AU" }])).toEqual([]);
		const messages = await errors([opening, local]);
		expect(messages).toContainEqual(expect.stringContaining("NZ"));
		expect(messages).toHaveLength(2);
		expect(await errors([opening, { ...local, showOn: "hidden" }])).toEqual([]);
	});
	it("limits references to the sites where a link renders", () => {
		const doc = { ...bequests, sections: [{ _key: "s", showOn: "NZ" }] };
		expect(
			linkCountries(doc, ["sections", { _key: "s" }, "primaryAction"]),
		).toEqual(["NZ"]);
		expect(linkCountries(doc, ["sections", 0, "links", { _key: "x" }])).toEqual(
			["NZ"],
		);
		expect(
			linkCountries(bequests, [
				"sections",
				{ _key: "contact" },
				"primaryActionAU",
			]),
		).toEqual(["AU"]);
	});

	it("only validates links inside the active rich text", async () => {
		const invalid = [
			{
				_key: "p",
				_type: "block",
				style: "normal",
				markDefs: [{ _key: "link", _type: "link", href: "ftp://example.org" }],
				children: [
					{ _key: "text", _type: "span", text: "Example", marks: ["link"] },
				],
			},
		];
		const rich = {
			_key: "rich",
			_type: "richTextSection",
			differentByCountry: ["body"],
			bodyNZ: invalid,
		};
		expect(await errors([opening, rich])).toHaveLength(1);
		expect(await errors([opening, rich], ["AU"])).toEqual([]);
		expect(
			await errors([opening, { ...rich, differentByCountry: [] }]),
		).toEqual([]);
		expect(
			await errors([opening, { ...rich, showOn: "hidden", body: invalid }]),
		).toEqual([]);
	});
	it("keeps saved giving choices for excluded sites without requiring their unfinished fields", async () => {
		const au = {
			_key: "au",
			_type: "givingChoice",
			country: "AU",
			label: "Give",
			frequency: "Monthly",
			destination: "Education",
		};
		const nz = { _key: "nz", _type: "givingChoice", country: "NZ" };
		const gifts = {
			_key: "gifts",
			_type: "givingChoicesSection",
			headline: "Give",
			choices: [au, nz],
		};
		expect(await errors([opening, gifts], ["AU"])).toEqual([]);
		expect(await errors([opening, { ...gifts, showOn: "AU" }])).toEqual([]);
		expect(await errors([opening, gifts])).toHaveLength(3);
		// Education intentionally offers gifts on just one site of its shared page.
		const education = { ...gifts, choices: [au] };
		expect(await errors([opening, education])).toEqual([]);
		const split = {
			...education,
			differentByCountry: ["headline"],
			headlineAU: "Give in Australia",
		};
		expect(await errors([opening, split])).toEqual([]);
		expect(
			await errors([
				opening,
				{ ...split, choices: [au, { ...au, _key: "nz", country: "NZ" }] },
			]),
		).toContainEqual(expect.stringContaining("headline"));
		expect(await errors([opening, education], ["NZ"])).toContainEqual(
			expect.stringContaining("Add a choice"),
		);
		const giving = workspace.schema.get("givingChoicesSection");
		if (giving?.jsonType !== "object")
			throw new Error("Expected a giving section");
		const control = giving.fields.find((field) => field.name === "showOn");
		expect(control?.type.options?.list).toContainEqual({
			title: "Keep hidden",
			value: "hidden",
		});
		expect(control?.type.hidden).toBeFalsy();
		expect(
			await errors([opening, { ...education, showOn: "hidden" }], ["NZ"]),
		).toEqual([]);
	});
});
