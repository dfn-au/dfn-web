import { defineArrayMember, defineField, defineType, isSlug } from "sanity";
import { linkCountries } from "../../link-scope";
import { pagePublishingScope } from "../country-fields";

const title = defineField({
	name: "title",
	type: "string",
	validation: (rule) => rule.required(),
});
export const storyTag = defineType({
	name: "storyTag",
	title: "Story tag",
	type: "document",
	fields: [title],
});

export const story = defineType({
	name: "story",
	title: "Story",
	type: "document",
	fields: [
		title,
		defineField({
			name: "slug",
			type: "slug",
			options: { source: "title" },
			validation: (rule) =>
				rule
					.required()
					.custom(
						(slug) =>
							!slug?.current ||
							/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.current) ||
							"Use lowercase words separated by hyphens.",
					),
		}),
		pagePublishingScope,
		defineField({
			name: "summary",
			type: "text",
			rows: 3,
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: "body",
			type: "blockContent",
			validation: (rule) => rule.required().min(1),
		}),
		defineField({
			name: "tags",
			type: "array",
			of: [{ type: "reference", to: [{ type: "storyTag" }] }],
			validation: (rule) => rule.required().min(1).unique(),
		}),
		defineField({
			name: "image",
			type: "sectionImage",
			description: "Use only a cleared image for this story.",
		}),
		defineField({
			name: "choices",
			title: "Giving choices",
			type: "array",
			of: [{ type: "givingChoice" }],
			validation: (rule) => rule.required().min(1),
		}),
	],
});

const eligible =
	'_type == "story" && defined(slug.current) && (!("AU" in $sites) || "AU" in publishingScope) && (!("NZ" in $sites) || "NZ" in publishingScope)';
const storyReference = defineArrayMember({
	type: "reference",
	to: [{ type: "story" }],
	options: {
		filter: ({ document }) => ({
			filter: eligible,
			params: { sites: linkCountries(document, []) },
		}),
	},
	validation: (rule) =>
		rule.custom(async (value, ctx) => {
			if (!value?._ref) return true;
			const sites = linkCountries(ctx.document, []);
			const client = ctx
				.getClient({ apiVersion: "2026-06-10" })
				.withConfig({ perspective: "raw", useCdn: false });
			const id = value._ref.replace(/^drafts\./, "");
			const matches = await client.fetch<Array<{ eligible: boolean | null }>>(
				`*[_id in $ids]{"eligible": ${eligible}}`,
				{ ids: [id, `drafts.${id}`], sites },
			);
			return (
				(matches.length > 0 && matches.every((target) => target.eligible)) ||
				"Choose a story whose draft and published scope cover every site showing this page."
			);
		}),
});

export const featuredStory = defineField({
	...storyReference,
	name: "featuredStory",
	title: "Featured story",
	description:
		"You can preview a draft story. Publish its intended country scope before publishing this placement.",
});

export const relatedStories = defineField({
	name: "relatedStories",
	title: "Related stories",
	description:
		"Stories appear below the page sections in the order you choose.",
	type: "array",
	of: [storyReference],
	validation: (rule) => rule.unique(),
	hidden: ({ document, value }) => {
		// The listing supplies its own stories. Keep any saved selections accessible after a slug change.
		if (Array.isArray(value) && value.length) return false;
		return (
			Boolean(document?.featuredStory) ||
			(isSlug(document?.slug) && document.slug.current === "stories")
		);
	},
});
