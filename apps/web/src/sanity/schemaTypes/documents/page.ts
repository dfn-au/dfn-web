import { DocumentTextIcon } from "@sanity/icons/DocumentText";
import { defineArrayMember, defineField, defineType } from "sanity";
import { pageSites } from "../../link-scope";
import {
	countryFields,
	describeScope,
	pagePublishingScope,
} from "../country-fields";
import { pageSectionNames } from "../objects/pageSections";

export const page = defineType({
	name: "page",
	title: "Page",
	type: "document",
	icon: DocumentTextIcon,
	initialValue: {
		sections: [
			{ _key: "page-title", _type: "pageTitle" },
			{ _key: "page-body", _type: "richTextSection", body: [] },
		],
	},
	fields: [
		defineField({
			name: "title",
			title: "Title",
			type: "string",
			validation: (rule) => rule.required().regex(/\S/, "non-blank title"),
		}),
		defineField({
			name: "slug",
			title: "Slug",
			type: "slug",
			options: {
				source: "title",
			},
			validation: (rule) =>
				rule.required().custom((slug) => {
					if (!slug?.current) return true;
					if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.current))
						return "Use a single path such as privacy or our-story.";
					if (["admin", "api"].includes(slug.current))
						return "This path is reserved by the website.";
					return true;
				}),
		}),
		pagePublishingScope,
		...countryFields([
			defineField({
				name: "browserTitle",
				title: "Browser title",
				type: "string",
				description: "Leave blank to use the page title.",
			}),
			defineField({
				name: "description",
				title: "Search description",
				type: "text",
				rows: 3,
				description: "A short summary for search results and link previews.",
			}),
		]),
		defineField({
			name: "sections",
			title: "Sections",
			type: "array",
			of: pageSectionNames.map((type) => defineArrayMember({ type })),
			validation: (rule) =>
				rule
					.required()
					.min(1)
					.custom<{ _type: string; showOn?: string }[]>(
						(sections, { document }) => {
							if (!sections?.length) return true;
							for (const site of pageSites(document)) {
								const visible = sections.filter(
									(section) =>
										!section.showOn ||
										section.showOn === "page" ||
										section.showOn === site,
								);
								const openings = visible.filter(
									(section) =>
										section._type === "pageTitle" ||
										section._type === "introSection",
								);
								if (openings.length !== 1 || openings[0] !== visible[0])
									return (
										"Start with one Page title or Introduction with image section on " +
										site +
										"."
									);
							}
							return true;
						},
					),
		}),
	],
	preview: {
		select: {
			title: "title",
			slug: "slug.current",
			scope: "publishingScope",
		},
		prepare({ title, slug, scope }) {
			return {
				title,
				subtitle: `${describeScope(scope)} · ${slug ? `/${slug}` : "No slug"}`,
			};
		},
	},
});
