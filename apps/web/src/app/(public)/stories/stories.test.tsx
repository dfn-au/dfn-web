import { evaluate, parse } from "groq-js";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { HOME_PAGE_QUERY, PAGE_QUERY } from "@/sanity/lib/queries";
import Detail from "./[slug]/page";
import Stories from "./page";

const tag = { _type: "storyTag", _id: "education", title: "Education" };
const otherTag = { ...tag, _id: "health", title: "Healthcare" };
const reference = (id: string) => ({ _type: "reference", _ref: id });
const story = {
	_type: "story",
	_id: "sample",
	slug: { current: "sample" },
	title: "Shared narrative",
	summary: "Shared summary",
	publishingScope: ["AU", "NZ"],
	tags: [reference(tag._id)],
	choices: [
		{
			_key: "au",
			country: "AU",
			label: "Give to Education",
			frequency: "Monthly",
			destination: "Education",
			amount: 40,
		},
	],
};
const photo = {
	_id: "photo",
	_type: "sanity.imageAsset",
	url: "https://example.com/photo.jpg",
};
const local = {
	image: {
		_type: "sectionImage",
		asset: reference(photo._id),
		alt: "A workshop",
		caption: "Illustrative photograph",
	},
	...story,
	_id: "local",
	slug: { current: "local" },
	title: "Local narrative",
	publishingScope: ["NZ"],
	tags: [reference(otherTag._id)],
};
const home = {
	_type: "homePage",
	_id: "homePage",
	featuredStory: reference(story._id),
};
const education = {
	_type: "page",
	_id: "page",
	slug: { current: "education" },
	publishingScope: ["AU", "NZ"],
	featuredStory: reference(story._id),
};
const listing = {
	...education,
	_id: "listing",
	slug: { current: "stories" },
	title: "Stories",
	sections: [
		{
			_key: "intro",
			_type: "introSection",
			headline: "Stories from our work",
			fullWidthPhoto: true,
			image: local.image,
		},
	],
};
const fixtures = [listing, tag, otherTag, story, local, home, education, photo];
async function run(
	query: string,
	params: Record<string, unknown>,
	dataset = fixtures,
) {
	return (await evaluate(parse(query), { params, dataset })).get();
}
vi.mock("@/sanity/lib/live", () => ({
	sanityFetch: async ({
		query,
		params,
	}: {
		query: string;
		params: Record<string, unknown>;
	}) => ({ data: await run(query, params) }),
}));
vi.mock("./frame", () => ({
	StoriesFrame: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/sanity/lib/image", () => ({
	urlFor: () => ({ url: () => photo.url }),
}));

describe("Stories", () => {
	it("renders only eligible stories and giving choices, with no placeholder image", async () => {
		vi.stubEnv("COUNTRY_SITE", "AU");
		try {
			const markup = renderToStaticMarkup(
				await Stories({ searchParams: Promise.resolve({}) }),
			);
			expect(markup).toContain("Shared narrative");
			expect(markup).not.toContain("Local narrative");
			expect(markup).toContain("Give to Education");
			expect(markup).toContain("Stories from our work");
			expect(markup).toContain("<figcaption");
			expect(markup.match(/<img /g)).toHaveLength(1);
			expect(markup.split("<article")[1]).not.toContain("<img");
			await expect(
				Detail({
					params: Promise.resolve({ slug: "local" }),
					searchParams: Promise.resolve({}),
				}),
			).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
		} finally {
			vi.unstubAllEnvs();
		}
	});
	it("filters by a tag identity and renders a text-only detail", async () => {
		vi.stubEnv("COUNTRY_SITE", "NZ");
		try {
			const markup = renderToStaticMarkup(
				await Stories({ searchParams: Promise.resolve({ tag: "health" }) }),
			);
			expect(markup).toContain("Local narrative");
			expect(markup).toContain("Illustrative photograph");
			const pictured = renderToStaticMarkup(
				await Detail({
					params: Promise.resolve({ slug: "local" }),
					searchParams: Promise.resolve({}),
				}),
			);
			expect(pictured).toContain("<figcaption");
			expect(pictured).toContain("Illustrative photograph");
			expect(markup).not.toContain("Shared narrative");
			expect(markup).not.toContain("Give to Education");
			const detail = renderToStaticMarkup(
				await Detail({
					params: Promise.resolve({ slug: "sample" }),
					searchParams: Promise.resolve({}),
				}),
			);
			expect(detail).toContain("Shared narrative");
			expect(detail).not.toContain("<img");
			expect(detail).not.toContain("Give to Education");
		} finally {
			vi.unstubAllEnvs();
		}
	});
	it.each([HOME_PAGE_QUERY, PAGE_QUERY])(
		"resolves a feature across the full owner scope",
		async (query) => {
			const params = { countrySite: "AU", slug: "education" };
			const changed = fixtures.map((doc) =>
				doc === story ? { ...story, title: "Updated title" } : doc,
			);
			expect((await run(query, params, changed)).featuredStory?.title).toBe(
				"Updated title",
			);
			const narrowed = fixtures.map((doc) =>
				doc === story ? { ...story, publishingScope: ["AU"] } : doc,
			);
			expect((await run(query, params, narrowed)).featuredStory).toBeNull();
		},
	);
});
