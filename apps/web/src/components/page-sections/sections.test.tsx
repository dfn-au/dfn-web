import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { RenderSections } from "./render-sections";
import type { PageSection } from "./types";

vi.mock("@/sanity/lib/image", () => ({
	urlFor: () => ({ url: () => "https://cdn.sanity.io/photo.jpg" }),
}));
vi.mock("../external-link", () => ({
	ExternalLink: (props: React.ComponentProps<"a">) => <a {...props} />,
}));

describe("buildable content pages", () => {
	it("keeps section links in sync after removing, adding and reordering sections", () => {
		const original: PageSection[] = [
			{
				_key: "intro",
				_type: "introSection",
				fullWidthPhoto: null,
				navigationLabel: null,
				eyebrow: null,
				body: null,
				image: null,
				accentText: null,
				lead: null,
				headline: "Our story",
			},
			{ _key: "navigation", _type: "sectionNavigation", navigationLabel: null },
			{
				_key: "purpose",
				_type: "statementSection",
				eyebrow: null,
				body: null,
				statementLabel: null,
				statement: null,
				attribution: null,
				navigationLabel: "Purpose",
				headline: "Our purpose",
			},
			{
				_key: "goals",
				_type: "numberedSection",
				eyebrow: null,
				body: null,
				items: null,
				link: null,
				navigationLabel: "Goals",
				headline: "Our goals",
			},
			{
				_key: "values",
				_type: "valuesSection",
				eyebrow: null,
				body: null,
				items: null,
				navigationLabel: "Values",
				headline: "Our values",
			},
		];
		const sections: PageSection[] = [
			original[0],
			original[1],
			original[4],
			{
				_key: "new-story",
				_type: "imageTextSection",
				eyebrow: null,
				body: null,
				image: null,
				noteTitle: null,
				noteBody: null,
				navigationLabel: "A new story",
				headline: "A new story",
			},
			original[2],
			{
				_key: "receipts",
				_type: "richTextSection",
				navigationLabel: "Receipts",
				body: [],
			},
		];
		const markup = renderToStaticMarkup(
			<RenderSections title="Edited page" sections={sections} />,
		);
		const nav =
			markup.match(/<nav aria-label="On this page".*?<\/nav>/)?.[0] ?? "";
		const links = [...nav.matchAll(/href="#([^"]+)"/g)].map(
			(match) => match[1],
		);
		expect(links).toEqual(["values", "new-story", "purpose", "receipts"]);
		expect(nav).not.toContain("Goals");
		for (const id of links) expect(markup).toContain(`id="${id}"`);
		expect([...markup.matchAll(/<h1\b/g)]).toHaveLength(1);
	});
	it("does not render an unavailable referenced destination as a placeholder link", () => {
		const markup = renderToStaticMarkup(
			<RenderSections
				title="Page"
				sections={[
					{
						_key: "actions",
						_type: "actionSection",
						navigationLabel: null,
						headline: "Help",
						eyebrow: null,
						body: null,
						links: [],
						actionTitle: null,
						actionBody: null,
						primaryAction: { label: "Unavailable page", href: null },
						secondaryAction: {
							label: "External destination",
							href: "https://example.org",
						},
					},
				]}
			/>,
		);
		expect(markup).not.toContain("Unavailable page");
		expect(markup).not.toContain("<h3");
		expect(markup).toContain('href="https://example.org"');
	});
});

it.each([
	["AU", "AUD", "https://dfn.org.au/donate/"],
	["NZ", "NZD", "https://dfn.org.au/nzdonate/"],
] as const)(
	"shows the local gift terms and Donate action on %s",
	(country, currency, donateHref) => {
		const base = {
			country,
			destination: "Education",
			frequency: "Monthly",
		} as const;
		const markup = renderToStaticMarkup(
			<RenderSections
				title="Education"
				sections={[
					{
						_key: "giving",
						_type: "givingChoicesSection",
						navigationLabel: null,
						headline: "Give to Education",
						donateHref,
						choices: [
							{
								...base,
								_key: "fixed",
								label: "Ongoing support",
								amount: 12.5,
							},
							{
								...base,
								_key: "custom",
								label: "Choose a gift",
								amount: null,
								frequency: "Supporter choice",
							},
						],
					},
				]}
			/>,
		);
		expect(markup).toContain(`href="${donateHref}"`);
		expect(markup).toContain(`${currency} $12.50 · Monthly`);
		expect(markup).toContain(`Any amount in ${currency}`);
		expect(markup).toContain("Education · ");
	},
);

it("places a full-width intro photo before the title and keeps the existing side layout by default", () => {
	const intro = {
		_type: "introSection",
		_key: "intro",
		headline: "Education",
		accentText: null,
		eyebrow: null,
		body: null,
		lead: null,
		navigationLabel: null,
		image: {
			_type: "sectionImage",
			alt: "Classroom",
			caption: "Learning together",
			asset: { _id: "image-test", url: "https://example.org/image.jpg" },
			crop: null,
			hotspot: null,
		},
	} as const;
	for (const fullWidthPhoto of [true, false, null]) {
		const markup = renderToStaticMarkup(
			<RenderSections
				title="Education"
				sections={[{ ...intro, fullWidthPhoto }]}
			/>,
		);
		expect(markup.indexOf("<figure") < markup.indexOf("<h1")).toBe(
			Boolean(fullWidthPhoto),
		);
		expect(markup).toContain("Learning together");
	}
	const empty = renderToStaticMarkup(
		<RenderSections
			title="Education"
			sections={[{ ...intro, fullWidthPhoto: true, image: null }]}
		/>,
	);
	expect(empty).not.toContain("<figure");
});
