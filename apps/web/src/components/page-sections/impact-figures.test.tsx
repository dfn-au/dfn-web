import { stegaEncodeSourceMap } from "@sanity/client/stega";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PAGE_QUERY_RESULT } from "@/sanity/types";
import { RenderSections } from "./render-sections";

vi.mock("@/sanity/lib/image", () => ({ urlFor: () => ({ url: () => "" }) }));
vi.mock("../external-link", () => ({
	ExternalLink: (props: React.ComponentProps<"a">) => <a {...props} />,
}));

type FiguresSection = Extract<
	NonNullable<NonNullable<PAGE_QUERY_RESULT>["sections"]>[number],
	{ _type: "impactFiguresSection" }
>;
type Figure = NonNullable<FiguresSection["figures"]>[number];

const need: Figure = {
	_id: "girls-outside-education",
	kind: "need",
	value: "27%",
	wording: "of girls aged 15–19 were outside education",
	period: "2023",
	source: "Girl Goals, 2025",
	sourceUrl: "https://data.unicef.org/girl-goals.pdf",
};
const result: Figure = {
	_id: "students",
	kind: "result",
	value: "1,200",
	wording: "students attended partner schools",
	period: "2025",
	source: "DFN annual report 2025",
	sourceUrl: null,
};

function render(figures: Figure[]) {
	const section: FiguresSection = {
		_key: "impact",
		_type: "impactFiguresSection",
		navigationLabel: null,
		eyebrow: null,
		headline: "Why girls’ education matters",
		body: null,
		link: null,
		figures,
	};
	return renderToStaticMarkup(
		<RenderSections title="Education" sections={[section]} />,
	);
}

describe("Impact figures section", () => {
	it("shows each figure with its kind, reporting period and source", () => {
		const text = render([need, result])
			.replace(/<[^>]+>/g, " ")
			.replace(/\s+/g, " ");
		expect(text).toContain(
			"Evidence of need 27% of girls aged 15–19 were outside education Reporting period: 2023 Source: Girl Goals, 2025",
		);
		expect(text).toContain(
			"DFN result 1,200 students attended partner schools Reporting period: 2025 Source: DFN annual report 2025",
		);
	});

	it("links a source only when it has a link", () => {
		const markup = render([need, result]);
		expect(markup).toMatch(
			/<a href="https:\/\/data\.unicef\.org\/girl-goals\.pdf"[^>]*>Girl Goals, 2025<\/a>/,
		);
		expect(markup).not.toMatch(/<a[^>]*>DFN annual report 2025/);
	});

	it("labels the kind from a Presentation preview value", () => {
		const kind = stegaEncodeSourceMap(
			{ kind: "result" as const },
			{
				documents: [{ _id: "students", _type: "impactFigure" }],
				paths: ["$['kind']"],
				mappings: {
					"$['kind']": {
						type: "value",
						source: { type: "documentValue", document: 0, path: 0 },
					},
				},
			},
			{ enabled: true, studioUrl: "/admin/studio", filter: () => true },
		).kind;
		expect(kind).not.toBe("result");
		expect(render([{ ...result, kind }])).toContain("DFN result");
	});
});
