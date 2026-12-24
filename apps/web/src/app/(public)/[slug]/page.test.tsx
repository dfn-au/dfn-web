// @vitest-environment jsdom
import { evaluate, parse } from "groq-js";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContentPage } from "@/components/content-page";
import { PAGE_QUERY, type Page } from "@/sanity/lib/queries";
import {
	bequests,
	booklet,
	downloads,
	homePage,
	localOffice,
	opening,
} from "@/test/fixtures/bequests";
import { generateMetadata } from "./page";

vi.mock("@/sanity/lib/image", () => ({ urlFor: () => ({ url: () => "" }) }));
vi.mock("@/sanity/lib/live", () => ({
	sanityFetch: async ({
		query,
		params,
	}: {
		query: string;
		params: Record<string, string>;
	}) => ({
		data: await (
			await evaluate(parse(query), { dataset: [bequests], params })
		).get(),
	}),
}));

async function read(
	countrySite: string,
	sections: unknown[] = bequests.sections,
	home: unknown = homePage,
) {
	const result = await evaluate(parse(PAGE_QUERY), {
		dataset: [{ ...bequests, sections }, home],
		params: { slug: "bequests", countrySite },
	});
	const page: Page = await result.get();
	const html = renderToStaticMarkup(<ContentPage page={page} chrome={null} />);
	return { page, doc: new DOMParser().parseFromString(html, "text/html") };
}

afterEach(() => vi.unstubAllEnvs());

describe("Bequests on both Country Sites", () => {
	it.each(["AU", "NZ"])(
		"resolves the %s heading, metadata, resources and navigation",
		async (site) => {
			vi.stubEnv("COUNTRY_SITE", site);
			const au = site === "AU";
			const { doc, page } = await read(site);
			expect(page._id).toBe("bequests");
			expect(page.slug?.current).toBe("bequests");
			expect(doc.querySelectorAll("h1")).toHaveLength(1);
			expect(doc.querySelector("h1")?.textContent).toBe(
				au ? "Leave a gift in your will" : "Bequests",
			);
			expect(doc.body.textContent).toContain("Discuss your plans");
			expect(doc.querySelector("ol a")?.getAttribute("href")).toBe(
				au ? booklet.urlAU : booklet.urlNZ,
			);
			expect(doc.body.textContent).toContain(`Contact ${site}`);
			expect(doc.body.textContent?.includes("Australian resources")).toBe(au);
			const anchors = Array.from(
				doc.querySelectorAll('nav[aria-label="On this page"] a'),
				(a) => a.getAttribute("href"),
			);
			expect(anchors).toEqual([
				"#title",
				"#guide",
				"#downloads",
				...(au ? ["#australia"] : []),
			]);
			for (const href of anchors)
				expect(doc.querySelector(href ?? "")).toBeTruthy();
			expect(
				await generateMetadata({
					params: Promise.resolve({ slug: "bequests" }),
					searchParams: Promise.resolve({}),
				}),
			).toEqual({
				title: `${au ? "Bequests in Australia" : "Bequests"} | Dignity Freedom Network`,
				description: au ? "Australian bequest guide" : undefined,
			});
		},
	);
	it("omits a scoped menu and never revives old shared text, links or files", async () => {
		const { doc, page } = await read("NZ", [
			opening,
			{ _type: "sectionNavigation", _key: "nav", showOn: "AU" },
			{ ...downloads, downloads: [{ ...booklet, urlNZ: undefined }] },
			{
				_type: "richTextSection",
				_key: "copy",
				differentByCountry: ["body"],
				body: [{ _type: "block" }],
				bodyAU: [{ _type: "block" }],
			},
			{
				_type: "actionSection",
				_key: "call",
				differentByCountry: ["primaryAction"],
				primaryAction: { label: "Old", href: "/old" },
				primaryActionAU: { label: "AU", href: "/au" },
			},
		]);
		expect(doc.querySelector('nav[aria-label="On this page"]')).toBeNull();
		expect(page.sections).toMatchObject([
			{ headline: null },
			{ downloads: [{ href: null }] },
			{ body: null },
			{ primaryAction: null },
		]);
	});
	it("shows the current site's footer office, following later edits to it", async () => {
		const sections = [
			opening,
			{ _type: "sectionNavigation", _key: "menu" },
			localOffice,
		];
		const details = async (site: string, home?: unknown) => {
			const { doc } = await read(site, sections, home);
			return {
				text: doc.querySelector("#office")?.textContent,
				menu: doc.querySelector('nav a[href="#office"]')?.textContent,
				links: Array.from(doc.querySelectorAll("#office a"), (a) =>
					a.getAttribute("href"),
				),
			};
		};
		const au = await details("AU");
		expect(au.links).toEqual(["tel:1800000000", "mailto:au@example.org"]);
		for (const text of ["in Australia", "1800 000 000", "Australia address"])
			expect(au.text).toContain(text);
		expect(au.menu).toContain("Talk to us");
		const nz = await details("NZ");
		expect(nz.links).toEqual(["tel:+64200000000", "mailto:nz@example.org"]);
		for (const text of [
			"in New Zealand",
			"020 000 0000",
			"New Zealand address",
		])
			expect(nz.text).toContain(text);

		const [auOffice, nzOffice] = homePage.footer.offices;
		const moved = {
			...homePage,
			footer: {
				offices: [
					auOffice,
					// Studio previews append invisible characters to text values.
					{ ...nzOffice, email: `new@example.org${"\u200b".repeat(16)}` },
				],
			},
		};
		expect((await details("NZ", moved)).links).toContain(
			"mailto:new@example.org",
		);
		const auOnly = { ...homePage, footer: { offices: [auOffice] } };
		expect(await details("NZ", auOnly)).toEqual({ links: [] });
	});

	it("removes empty local items before numbering and skips blank menu labels", async () => {
		const items = [
			{
				_key: "au",
				_type: "sectionItem",
				differentByCountry: ["title", "body"],
				titleAU: "AU only",
				title: "Old",
			},
			{ _key: "both", _type: "sectionItem", title: "Shared item" },
		];
		const { doc } = await read("NZ", [
			{ ...opening, navigationLabel: " " },
			{ _type: "sectionNavigation", _key: "menu" },
			{ _type: "numberedSection", _key: "steps", items, headline: "Steps" },
			{ _type: "valuesSection", _key: "values", items, headline: "Values" },
		]);
		expect(doc.querySelector("ol")?.textContent).toBe("01Shared item");
		expect(doc.querySelectorAll("dt")).toHaveLength(1);
		expect(doc.querySelector("dt")?.textContent).toBe("Shared item");
		expect(doc.querySelector('nav[aria-label="On this page"]')).toBeNull();
	});

	it("omits lists with no visible rows and defaults a blank preview heading to the page title", async () => {
		const items = [
			{
				_key: "only",
				_type: "sectionItem",
				titleAU: "AU",
				differentByCountry: ["title"],
			},
		];
		const { doc } = await read("NZ", [
			{ ...opening, headlineNZ: ` ${"\u200b".repeat(16)}` },
			{ _type: "numberedSection", _key: "steps", headline: "Steps", items },
			{ _type: "valuesSection", _key: "values", headline: "Values", items },
		]);
		expect(doc.querySelector("h1")?.textContent).toBe("Bequests");
		expect(doc.querySelector("ol,dl")).toBeNull();
	});

	it("links only to rendered rich text and leaves optional blank headings unlabelled", async () => {
		const { doc } = await read("NZ", [
			opening,
			{ _type: "sectionNavigation", _key: "nav" },
			{
				_type: "richTextSection",
				_key: "missing",
				navigationLabel: "Missing",
				differentByCountry: ["body"],
				bodyAU: [{ _type: "block" }],
			},
			{
				_type: "actionSection",
				_key: "call",
				differentByCountry: ["headline"],
				headlineAU: "Call",
				primaryAction: { label: "Contact", href: "#dh-contact" },
			},
		]);
		expect(doc.querySelector('a[href="#missing"],#missing,h2')).toBeNull();
		expect(doc.getElementById("call")?.hasAttribute("aria-labelledby")).toBe(
			false,
		);
		expect(doc.getElementById("call")?.textContent).toContain("Contact");
	});
});
