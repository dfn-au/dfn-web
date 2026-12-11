import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HOME_PAGE_QUERY_RESULT } from "@/sanity/types";
import type { AreaContent, HomepageImage } from "./content";
import { Homepage } from "./homepage";

vi.mock("@/sanity/lib/image", () => ({
	urlFor: (image: HomepageImage) => ({ url: () => image.asset?.url ?? "" }),
}));

function emptyBody(): AreaContent["body"] {
	return [];
}
function emptyPathways(): AreaContent["pathways"] {
	return [];
}

function contentWithImages() {
	const introduction = {
		eyebrow: "Test",
		headline: "Test heading",
		description: "Test description",
	};
	const content = {
		_id: "homePage",
		title: "Test homepage",
		description: "Test description",
		hero: {
			...introduction,
			actionLabel: "Explore our work",
			photograph: {
				_type: "homepagePhotograph",
				alt: "Hero photo",
				crop: null,
				hotspot: null,
				asset: { _id: "image-photo", url: "https://cdn.sanity.io/hero.jpg" },
			},
		},
		introduction,
		areas: ["education", "health", "enterprise", "women"].map((_key) => ({
			_key,
			_type: "programmeFeature",
			label: _key,
			headline: `About ${_key}`,
			body: emptyBody(),
			actionLabel: `Explore ${_key}`,
			pathways: emptyPathways(),
			contentType: _key === "enterprise" ? "pathways" : "photograph",
			photograph: {
				_type: "homepagePhotograph",
				alt: `${_key} photo`,
				crop: null,
				hotspot: null,
				asset: { _id: "image-photo", url: `https://cdn.sanity.io/${_key}.jpg` },
			},
		})),
		impact: null,
		featuredExample: {
			eyebrow: "Example",
			headline: "An example",
			body: emptyBody(),
			actionLabel: "Read more",
		},
		involvement: {
			eyebrow: "Join in",
			headline: "Get involved",
			actionLabel: "Give",
			opportunities: [],
		},
		signup: { ...introduction, actionLabel: "Sign up" },
		header: {
			give: "Give",
			menuHeading: null,
			giveHref: "https://dfn.org.au/donate/",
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
					_key: "about",
					label: "About",
					href: "#",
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
			copyright: "Copyright",
			offices: [
				{
					_key: "au",
					country: "Australia",
					address: [],
					phone: "123",
					tel: "123",
					email: "test@example.org",
				},
			],
		},
	} satisfies NonNullable<HOME_PAGE_QUERY_RESULT>;
	return content;
}

describe("Sanity homepage", () => {
	beforeEach(() => vi.stubEnv("FUNDRAIZ_NEWSLETTER_WIDGET_ID", ""));
	afterEach(() => vi.unstubAllEnvs());

	it.each([
		["AU", "https://dfn.org.au/"],
		["NZ", "https://dfn.org.nz/"],
	])(
		"embeds the configured newsletter widget for the %s homepage",
		(country, source) => {
			vi.stubEnv("COUNTRY_SITE", country);
			vi.stubEnv("FUNDRAIZ_NEWSLETTER_WIDGET_ID", "test-widget");
			const markup = renderToStaticMarkup(
				<Homepage content={contentWithImages()} />,
			);
			const url = `https://www.fundraiz.ai/cf/test-widget?page_url=${encodeURIComponent(source)}`;
			expect(markup).toContain(`src="${url}"`);
			expect(markup).not.toContain(`href="${url}"`);
		},
	);

	it("keeps the signup anchor and explains when the widget is unavailable", () => {
		const markup = renderToStaticMarkup(
			<Homepage content={contentWithImages()} />,
		);
		expect(markup).toContain('id="dh-signup"');
		expect(markup).toContain("Newsletter signup is temporarily unavailable.");
		expect(markup).not.toContain("fundraiz.ai/cf/");
	});

	it("renders an incomplete draft with missing sections and image hotspot coordinates", () => {
		const content = contentWithImages();
		const markup = renderToStaticMarkup(
			<Homepage
				content={{
					...content,
					header: null,
					footer: null,
					areas: null,
					introduction: null,
					featuredExample: null,
					involvement: null,
					signup: null,
					hero: {
						...content.hero,
						headline: null,
						photograph: {
							...content.hero.photograph,
							hotspot: { _type: "sanity.imageHotspot", x: 0.5 },
						},
					},
				}}
			/>,
		);
		expect(markup).toContain('src="https://cdn.sanity.io/hero.jpg"');
		expect(markup).not.toContain("NaN");
		expect(markup).not.toContain('aria-label="Main navigation"');
		expect(markup).not.toContain("<footer");
	});
	it.each([3, 4, 5])(
		"keeps navigation, sections and numbering in sync with %i reordered areas",
		(count) => {
			const content = contentWithImages();
			content.areas.push({
				...content.areas[0],
				_key: "new-area",
				label: "A fifth area",
			});
			content.areas = content.areas.slice(0, count).reverse();
			const markup = renderToStaticMarkup(<Homepage content={content} />);
			const sections = [
				...markup.matchAll(/<section id="dh-area-([^"]+)"/g),
			].map((match) => match[1]);
			const links = [...markup.matchAll(/href="#dh-area-([^"]+)"/g)].map(
				(match) => match[1],
			);
			expect(sections).toEqual(content.areas.map((area) => area._key));
			expect(links).toEqual(sections);
			for (const [index, area] of content.areas.entries()) {
				expect(markup.replace(/<[^>]+>/g, "")).toContain(
					`${String(index + 1).padStart(2, "0")} / ${area.label}`,
				);
			}
		},
	);

	it("renders authored content and photographs, preserving heading line breaks", () => {
		const content = contentWithImages();
		content.hero.headline = "An edited headline\nWith a second line";
		content.hero.photograph.alt = "An edited photo description";
		content.areas[0].body = [
			{
				_type: "block",
				_key: "copy",
				style: "normal",
				markDefs: null,
				children: [
					{ _type: "span", _key: "text", text: "Changed in Sanity", marks: [] },
				],
			},
		];
		content.areas[2].pathways = [
			{
				_key: "new-pathway",
				title: "A different pathway",
				description: "A different description",
			},
		];
		content.header.navigation[1].label = "Meet DFN";
		content.footer.offices[0].email = "edited@example.org";
		const markup = renderToStaticMarkup(<Homepage content={content} />);
		expect(markup).toContain("An edited headline<br/>With a second line");
		expect(markup).toContain('alt="An edited photo description"');
		expect(markup).toContain('src="https://cdn.sanity.io/hero.jpg"');
		expect(markup).toContain("Changed in Sanity");
		expect(markup).toContain("A different pathway");
		expect(markup).toContain("Meet DFN");
		expect(markup).toContain('href="mailto:edited@example.org"');
		expect(markup).not.toContain("Content goes here.");
	});

	it("shows impact figures after the areas of work and before the featured example", () => {
		const content = {
			...contentWithImages(),
			impact: {
				eyebrow: null,
				headline: "Why the work matters",
				body: null,
				link: { label: "See our impact", href: "/our-impact" },
				figures: [
					{
						_id: "girls-outside-education",
						kind: "need" as const,
						value: "27%",
						wording: "of girls were outside education",
						period: "2023",
						source: "Girl Goals, 2025",
						sourceUrl: null,
					},
				],
			},
		};
		const text = renderToStaticMarkup(<Homepage content={content} />).replace(
			/<[^>]+>/g,
			" ",
		);
		const order = [
			"About women",
			"Why the work matters",
			"See our impact",
			"Evidence of need",
			"27%",
			"Reporting period:",
			"Girl Goals, 2025",
			"An example",
		].map((part) => text.indexOf(part));
		expect(order.every((position) => position >= 0)).toBe(true);
		expect(order).toEqual([...order].sort((a, b) => a - b));
	});

	it("keeps content placeholders while Give links directly to the donation flow", () => {
		const markup = renderToStaticMarkup(
			<Homepage content={contentWithImages()} />,
		);
		const links = [...markup.matchAll(/<a\b[^>]*href="([^"]*)"/g)].map(
			(match) => match[1],
		);
		expect(links.length).toBeGreaterThan(0);
		expect(
			links.every((href) =>
				/^(#|tel:|mailto:|\/privacy$|https:\/\/dfn\.org\.au\/donate\/$)/.test(
					href,
				),
			),
		).toBe(true);
		expect(markup).toMatch(/href="#"[^>]*>Explore education<span[^>]*>→/);
		expect(markup).toMatch(/href="#dh-work"[^>]*>Explore our work<span[^>]*>↓/);
		expect(markup).toContain('href="https://dfn.org.au/donate/"');
	});
});
