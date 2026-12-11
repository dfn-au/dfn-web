import { BlockContentIcon } from "@sanity/icons/BlockContent";
import { DocumentTextIcon } from "@sanity/icons/DocumentText";
import { ImageIcon } from "@sanity/icons/Image";
import { LinkIcon } from "@sanity/icons/Link";
import { defineArrayMember, defineField, defineType } from "sanity";
import { siteOptions } from "../country-fields";
import { scopedReference } from "../scoped-reference";
import { downloadItem } from "./downloadItem";

const text = (name: string, title: string) =>
	defineField({ name, title, type: "string" });
const headline = defineField({
	name: "headline",
	title: "Headline",
	type: "text",
	rows: 2,
});
const body = (name = "body", title = "Body") =>
	defineField({ name, title, type: "blockContent" });
const navigationLabel = defineField({
	name: "navigationLabel",
	title: "Section navigation label",
	type: "string",
	description:
		"Fill this in to include this section in an On this page menu. Links follow the page's section order.",
	// Home reuses the Impact figures section as a field and has no On this page menu.
	hidden: ({ document }) => document?._type === "homePage",
});
const copy = [text("eyebrow", "Eyebrow"), headline, body()];
const image = defineField({
	name: "image",
	title: "Image",
	type: "sectionImage",
});
const items = defineField({
	name: "items",
	title: "Items",
	type: "array",
	of: [defineArrayMember({ type: "sectionItem" })],
});
const link = (name: string, title: string) =>
	defineField({ name, title, type: "homepageNavigationLink" });
const section = (
	name: string,
	title: string,
	fields: ReturnType<typeof defineField>[],
) =>
	defineType({
		name,
		title,
		type: "object",
		icon: BlockContentIcon,
		fields: [navigationLabel, ...fields],
		preview: {
			select: { title: "headline", label: "navigationLabel", media: "image" },
			prepare({ title: heading, label, media }) {
				return { title: heading || label || title, subtitle: title, media };
			},
		},
	});
// Home's optional Impact figures block can be left holding only its type once
// an editor clears every field. It shows nothing, so it must not block
// publishing Home; any content in the block makes its required fields apply.
function isEmptyBlock(parent: unknown) {
	return Object.keys(parent ?? {}).every((key) => key.startsWith("_"));
}
export const pageSections = [
	downloadItem,
	defineType({
		name: "sectionImage",
		title: "Image",
		type: "image",
		icon: ImageIcon,
		options: { hotspot: true },
		fields: [
			defineField({
				name: "alt",
				title: "Alternative text",
				type: "string",
				validation: (rule) => rule.required(),
			}),
			text("caption", "Caption"),
		],
	}),
	defineType({
		name: "sectionItem",
		title: "Item",
		type: "object",
		icon: DocumentTextIcon,
		fields: [text("title", "Title"), body()],
		preview: { select: { title: "title" } },
	}),
	section("pageTitle", "Page title", [headline]),
	section("richTextSection", "Rich text", [body()]),
	section("introSection", "Introduction with image", [
		defineField({
			name: "fullWidthPhoto",
			title: "Full-width photo above the introduction",
			type: "boolean",
			initialValue: false,
		}),
		text("eyebrow", "Eyebrow"),
		headline,
		text("accentText", "Highlighted headline ending"),
		defineField({ name: "lead", title: "Introduction", type: "text", rows: 3 }),
		body(),
		image,
	]),
	defineType({
		name: "sectionNavigation",
		title: "On this page",
		type: "object",
		icon: LinkIcon,
		fields: [
			defineField({
				name: "label",
				title: "Menu label",
				type: "string",
				initialValue: "On this page",
				readOnly: true,
				hidden: true,
			}),
		],
		preview: {
			prepare: () => ({
				title: "On this page",
				subtitle: "Links to sections with navigation labels",
			}),
		},
	}),
	section("imageTextSection", "Text with image", [
		...copy,
		image,
		text("noteTitle", "Image note heading"),
		body("noteBody", "Image note"),
	]),
	section("statementSection", "Statement", [
		...copy,
		text("statementLabel", "Statement label"),
		defineField({
			name: "statement",
			title: "Statement",
			type: "text",
			rows: 4,
		}),
		text("attribution", "Attribution"),
	]),
	section("numberedSection", "Numbered items", [
		...copy,
		link("link", "Link"),
		items,
	]),
	section("valuesSection", "Values", [...copy, items]),
	section("givingChoicesSection", "Giving choices", [
		defineField({ ...headline, validation: (rule) => rule.required() }),
		defineField({
			name: "choices",
			type: "array",
			validation: (rule) => rule.required().min(1),
			of: [
				defineArrayMember({
					name: "givingChoice",
					type: "object",
					fields: [
						defineField({
							name: "label",
							type: "string",
							validation: (rule) => rule.required(),
						}),
						defineField({
							name: "country",
							title: "Country Site",
							type: "string",
							options: { list: siteOptions },
							validation: (rule) => rule.required(),
						}),
						defineField({
							name: "destination",
							type: "string",
							options: {
								list: [
									"Where most needed",
									"Education",
									"Healthcare",
									"Economic empowerment",
									"Freedom from exploitation",
								],
							},
							validation: (rule) => rule.required(),
						}),
						defineField({
							name: "amount",
							type: "number",
							description:
								"Use local dollars. Leave blank for a supporter-chosen amount.",
							validation: (rule) => rule.positive().precision(2),
						}),
						defineField({
							name: "frequency",
							type: "string",
							options: { list: ["Monthly", "One-off", "Supporter choice"] },
							validation: (rule) => rule.required(),
						}),
					],
					preview: { select: { title: "label", subtitle: "country" } },
				}),
			],
		}),
	]),
	section("impactFiguresSection", "Impact figures", [
		text("eyebrow", "Eyebrow"),
		defineField({
			...headline,
			validation: (rule) =>
				rule.custom(
					(value, { parent }) =>
						isEmptyBlock(parent) || Boolean(value) || "Add a headline.",
				),
		}),
		body(),
		defineField({
			name: "figures",
			title: "Figures",
			type: "array",
			description:
				"Select figures from Impact figures. Edit a figure there to change it everywhere it appears.",
			of: [scopedReference({ type: "impactFigure", noun: "figure" })],
			validation: (rule) =>
				rule
					.unique()
					.custom(
						(value, { parent }) =>
							isEmptyBlock(parent) ||
							Boolean(value?.length) ||
							"Select at least one figure.",
					),
		}),
		link("link", "Link"),
	]),
	section("downloadListSection", "Download list", [
		defineField({ ...headline, validation: (rule) => rule.required() }),
		body(),
		defineField({
			name: "downloads",
			title: "Downloads",
			type: "array",
			description:
				"Drag entries to set their order on the page. A single resource uses the same list.",
			of: [defineArrayMember({ type: "downloadItem" })],
			validation: (rule) => rule.required().min(1),
		}),
	]),
	section("actionSection", "Call to action", [
		...copy,
		defineField({
			name: "links",
			title: "Links",
			type: "array",
			of: [defineArrayMember({ type: "homepageNavigationLink" })],
		}),
		text("actionTitle", "Action heading"),
		body("actionBody", "Action body"),
		link("primaryAction", "Primary action"),
		link("secondaryAction", "Secondary action"),
	]),
];
export const pageSectionNames = [
	"pageTitle",
	"introSection",
	"sectionNavigation",
	"richTextSection",
	"imageTextSection",
	"statementSection",
	"numberedSection",
	"valuesSection",
	"actionSection",
	"givingChoicesSection",
	"impactFiguresSection",
	"downloadListSection",
];
