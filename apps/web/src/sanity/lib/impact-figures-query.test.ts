import { evaluate, parse } from "groq-js";
import { describe, expect, it } from "vitest";
import type { CountrySite } from "@/lib/country-site";
import { IMPACT_FIGURE_KINDS } from "@/lib/impact-figures";
import type { HOME_PAGE_QUERY_RESULT, PAGE_QUERY_RESULT } from "../types";
import { HOME_PAGE_QUERY, PAGE_QUERY } from "./queries";

// Execute the public queries so figure visibility cannot drift from GROQ.
const figure = (id: string, scope: string[], fields = {}) => ({
	_id: id,
	_type: "impactFigure",
	kind: "need",
	value: "27%",
	wording: `wording for ${id}`,
	period: "2023",
	source: "Girl Goals, 2025",
	publishingScope: scope,
	...fields,
});
const reference = (id: string) => ({
	_key: id,
	_type: "reference",
	_ref: id,
});
const figuresSection = (key: string, ids: string[]) => ({
	_key: key,
	_type: "impactFiguresSection",
	headline: key,
	figures: ids.map(reference),
});

function dataset(figures: ReturnType<typeof figure>[]) {
	return [
		...figures,
		{
			_id: "education",
			_type: "page",
			slug: { current: "education" },
			publishingScope: ["AU", "NZ"],
			sections: [
				{ _key: "title", _type: "pageTitle", headline: "Education" },
				figuresSection("mixed", ["shared", "au", "nz", "unsourced"]),
				figuresSection("au-only", ["au"]),
			],
		},
		{
			_id: "homePage",
			_type: "homePage",
			impact: [
				{
					_key: "impact",
					_type: "impactFiguresSection",
					headline: "Home figures",
					figures: [reference("shared")],
				},
			],
		},
	];
}

async function fetchPage(
	countrySite: CountrySite,
	figures = [
		figure("shared", ["AU", "NZ"]),
		figure("au", ["AU"]),
		figure("nz", ["NZ"]),
		figure("unsourced", ["AU", "NZ"], { source: null }),
	],
) {
	const result = await evaluate(parse(PAGE_QUERY), {
		dataset: dataset(figures),
		params: { slug: "education", countrySite },
	});
	return (await result.get()) as PAGE_QUERY_RESULT;
}
async function fetchHome(
	countrySite: CountrySite,
	figures: ReturnType<typeof figure>[],
) {
	const result = await evaluate(parse(HOME_PAGE_QUERY), {
		dataset: dataset(figures),
		params: { countrySite },
	});
	return (await result.get()) as HOME_PAGE_QUERY_RESULT;
}
const figureIds = (page: PAGE_QUERY_RESULT) =>
	Object.fromEntries(
		(page?.sections ?? []).flatMap((section) =>
			section._type === "impactFiguresSection"
				? [[section._key, section.figures?.map(({ _id }) => _id)]]
				: [],
		),
	);

describe("impact figures in public queries", () => {
	it.each([
		["AU", { mixed: ["shared", "au"], "au-only": ["au"] }],
		["NZ", { mixed: ["shared", "nz"] }],
	] as const)(
		"shows %s only figures in its scope and drops sections left empty",
		async (site, expected) => {
			expect(figureIds(await fetchPage(site))).toEqual(expected);
		},
	);

	it("never shows a figure missing its reporting period or source", async () => {
		const page = await fetchPage("AU", [
			figure("shared", ["AU", "NZ"], { period: null }),
			figure("au", ["AU"]),
			figure("unsourced", ["AU", "NZ"], { source: null }),
		]);
		expect(figureIds(page)).toEqual({ mixed: ["au"], "au-only": ["au"] });
	});

	it.each(IMPACT_FIGURE_KINDS.map(({ value }) => value))(
		"shows a %s figure and never a figure without a label",
		async (kind) => {
			const page = await fetchPage("AU", [
				figure("shared", ["AU", "NZ"], { kind }),
				figure("au", ["AU"], { kind: "other" }),
			]);
			expect(figureIds(page)).toEqual({ mixed: ["shared"] });
		},
	);

	it("shows one edited figure the same way on every page that selects it", async () => {
		const edited = [
			figure("shared", ["AU", "NZ"], { value: "28%", wording: "Edited" }),
		];
		const page = await fetchPage("NZ", edited);
		const home = await fetchHome("NZ", edited);
		const expected = {
			_id: "shared",
			kind: "need",
			value: "28%",
			wording: "Edited",
			period: "2023",
			source: "Girl Goals, 2025",
			sourceUrl: null,
		};
		expect(page?.sections?.[1]).toMatchObject({ figures: [expected] });
		expect(home?.impact).toMatchObject({
			headline: "Home figures",
			figures: [expected],
		});
	});

	it.each([undefined, []])(
		"leaves Home without figures when it has no block (%o)",
		async (impact) => {
			const result = await evaluate(parse(HOME_PAGE_QUERY), {
				dataset: [{ _id: "homePage", _type: "homePage", impact }],
				params: { countrySite: "AU" },
			});
			expect(
				((await result.get()) as HOME_PAGE_QUERY_RESULT)?.impact,
			).toBeNull();
		},
	);

	it("leaves Home without figures when none are in the site's scope", async () => {
		expect(
			(await fetchHome("NZ", [figure("shared", ["AU"])]))?.impact,
		).toBeNull();
	});
});
