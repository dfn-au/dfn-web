import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ContentPage } from "./content-page";
import { publicNavigationHref } from "./homepage/navigation";
import type { SectionBody } from "./page-sections/types";
import { PageBody } from "./portable-text";
import { PaletteContext } from "./site/navigation-link";

vi.mock("@/sanity/lib/image", () => ({ urlFor: () => ({ url: () => "" }) }));
vi.mock("./external-link", () => ({
	ExternalLink: (props: React.ComponentProps<"a">) => <a {...props} />,
}));

describe("general content pages", () => {
	it("renders an incomplete draft without a title, slug or sections", () => {
		const markup = renderToStaticMarkup(
			<ContentPage
				page={{
					_id: "draft",
					title: null,
					description: null,
					slug: null,
					featuredStory: null,
					sections: null,
				}}
				chrome={null}
			/>,
		);
		expect(markup).toContain('<main id="dh-main"');
		expect(markup).not.toContain("undefined");
	});
	it("renders authored sections with shared navigation, home anchors and rich text", () => {
		const markup = renderToStaticMarkup(
			<ContentPage
				page={{
					_id: "example-page",
					title: "Example page",
					description: null,
					slug: { _type: "slug", current: "example" },
					featuredStory: null,
					sections: [
						{
							_key: "title",
							_type: "pageTitle",
							navigationLabel: null,
							headline: null,
						},
						{
							_key: "body",
							_type: "richTextSection",
							navigationLabel: null,
							body: [
								{
									_type: "block",
									_key: "copy",
									style: "normal",
									markDefs: [],
									children: [
										{
											_type: "span",
											_key: "text",
											text: "Authored body copy",
											marks: [],
										},
									],
								},
							],
						},
					],
				}}
				chrome={{
					header: {
						give: "Give",
						menuHeading: null,
						giveHref: null,
						navigation: [
							{
								_key: "work",
								label: "Our work",
								href: "#dh-work",
								headline: null,
								description: null,
								children: null,
							},
							{
								_key: "signup",
								label: "Updates",
								href: "#dh-signup",
								headline: null,
								description: null,
								children: null,
							},
							{
								_key: "contact",
								label: "Contact",
								href: "#dh-contact",
								headline: null,
								description: null,
								children: null,
							},
						],
					},
					footer: {
						summary: "Footer summary",
						navigationTitle: "Explore",
						navigation: [],
						legalNavigation: [],
						offices: [],
						copyright: "Copyright",
					},
				}}
			/>,
		);
		expect([...markup.matchAll(/<h1\b/g)]).toHaveLength(1);
		expect(markup).toContain("Example page</h1>");
		expect(markup).toContain('href="/#dh-work"');
		expect(markup).toContain('href="/#dh-signup"');
		expect(markup).toContain('href="#dh-contact"');
		expect(markup).toContain('href="/#dh-top"');
		expect(markup).not.toContain('href="/design-refresh');
		expect(markup).toContain("Authored body copy");
	});
	it("does not substitute preview navigation when shared CMS content is missing", () => {
		const markup = renderToStaticMarkup(
			<ContentPage
				page={{
					_id: "page",
					title: "Authored page",
					description: null,
					slug: { _type: "slug", current: "page" },
					featuredStory: null,
					sections: [
						{
							_key: "title",
							_type: "pageTitle",
							navigationLabel: null,
							headline: null,
						},
					],
				}}
				chrome={null}
			/>,
		);
		expect(markup).toContain("Authored page</h1>");
		expect(markup).not.toContain('aria-label="Main navigation"');
		expect(markup).not.toContain("<footer");
	});
	it("renders nested lists and annotated contact links without opening email in a new tab", () => {
		const blocks: (Extract<SectionBody[number], { _type: "block" }> & {
			children: NonNullable<
				Extract<SectionBody[number], { _type: "block" }>["children"]
			>;
		})[] = ["First item", "Nested item", "Email us"].map((text, index) => ({
			_type: "block",
			_key: `block-${index}`,
			style: "normal",
			markDefs: [],
			children: [{ _type: "span", _key: "text", text, marks: [] }],
		}));
		blocks[0].listItem = "bullet";
		blocks[0].level = 1;
		blocks[1].listItem = "bullet";
		blocks[1].level = 2;
		blocks[2].markDefs = [
			{ _key: "email", _type: "link", href: "mailto:info@dfn.org.au" },
		];
		blocks[2].children[0].marks = ["email"];
		const markup = renderToStaticMarkup(<PageBody value={blocks} />);
		expect([...markup.matchAll(/<ul\b/g)]).toHaveLength(2);
		expect(markup).toContain('href="mailto:info@dfn.org.au"');
		expect(markup).not.toContain('target="_blank"');
		blocks[2].markDefs[0].href = "/privacy";
		const previewMarkup = renderToStaticMarkup(
			<PaletteContext.Provider
				value={{
					palette: "olive",
					controlsVisible: false,
					brandPreview: "proposed",
					headingPreview: "existing",
					bodyPreview: "andada",
					logoPreview: "guide",
					labelPreview: "vinyl",
					iconPreview: "guide",
				}}
			>
				<PageBody value={blocks} />
			</PaletteContext.Provider>,
		);
		expect(previewMarkup).toContain(
			'href="/privacy?variant=olive&amp;clean=1&amp;headings=existing&amp;logo=guide&amp;labels=vinyl"',
		);
	});
	it("keeps palettes and hidden controls across public page navigation", () => {
		expect(publicNavigationHref("/privacy", "olive", false)).toBe(
			"/privacy?variant=olive&clean=1",
		);
		expect(publicNavigationHref("/#dh-work", "ink", true)).toBe(
			"/?variant=ink#dh-work",
		);
		expect(publicNavigationHref("#", "olive", true)).toBe("#");
		expect(publicNavigationHref("mailto:info@dfn.org.au", "olive", true)).toBe(
			"mailto:info@dfn.org.au",
		);
	});
	it("carries the brand comparison through internal navigation without changing other destinations", () => {
		expect(
			publicNavigationHref("/about?ref=home#team", "ink", false, "proposed"),
		).toBe("/about?ref=home&variant=ink&clean=1#team");
		expect(
			publicNavigationHref(
				"/privacy?brand=proposed",
				"charcoal",
				true,
				"current",
			),
		).toBe("/privacy?brand=current");
		expect(
			publicNavigationHref("/privacy", "charcoal", true, "white-text"),
		).toBe("/privacy?brand=white-text");
		expect(
			publicNavigationHref(
				"/about?ref=home#team",
				"ink",
				false,
				"white-text",
				"existing",
			),
		).toBe(
			"/about?ref=home&variant=ink&clean=1&brand=white-text&headings=existing#team",
		);
		expect(
			publicNavigationHref(
				"/privacy?headings=existing",
				"charcoal",
				true,
				"current",
				"current",
			),
		).toBe("/privacy?brand=current");
		expect(
			publicNavigationHref(
				"/about?ref=home#team",
				"ink",
				false,
				"white-text",
				"existing",
				"andada",
			),
		).toBe(
			"/about?ref=home&variant=ink&clean=1&brand=white-text&headings=existing#team",
		);
		expect(publicNavigationHref("/privacy?body=andada", "charcoal", true)).toBe(
			"/privacy",
		);
		expect(
			publicNavigationHref(
				"/about#team",
				"guide-light",
				false,
				"white-text",
				"existing",
				"andada",
				"guide",
				"vinyl",
				"guide",
			),
		).toBe(
			"/about?variant=guide-light&clean=1&brand=white-text&headings=existing&logo=guide&labels=vinyl#team",
		);
		expect(
			publicNavigationHref(
				"/privacy?logo=guide&labels=vinyl&icons=guide",
				"charcoal",
				true,
			),
		).toBe("/privacy");
		for (const href of [
			"#dh-work",
			"#",
			"mailto:info@dfn.org.au",
			"https://dfn.org.au/donate/",
			"//dfn.org.au/donate/",
		]) {
			expect(
				publicNavigationHref(
					href,
					"charcoal",
					true,
					"white-text",
					"existing",
					"andada",
				),
			).toBe(href);
		}
	});
});
