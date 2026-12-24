import { BlockContentIcon } from "@sanity/icons/BlockContent";
import { DocumentTextIcon } from "@sanity/icons/DocumentText";
import { ImageIcon } from "@sanity/icons/Image";
import { LinkIcon } from "@sanity/icons/Link";
import { defineArrayMember, defineField, defineType } from "sanity";
import {
	countryFields,
	sectionScopeLabel,
	showOn,
	siteOptions,
} from "../country-fields";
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
		fields: [
			showOn,
			...countryFields(
				[navigationLabel, ...fields],
				["items", "downloads", "choices", "fullWidthPhoto"],
			),
		],
		preview: {
			select: {
				title: "headline",
				label: "navigationLabel",
				media: "image",
				scope: "showOn",
				split: "differentByCountry",
			},
			prepare({ title: heading, label, media, scope, split }) {
				return {
					title:
						(!split?.includes("headline") && heading) ||
						(!split?.includes("navigationLabel") && label) ||
						title,
					subtitle: `${title} · ${sectionScopeLabel(scope)}`,
					media: split?.includes("image") ? undefined : media,
				};
			},
		},
	});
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
				validation: (rule, context) =>
					context?.hidden ? rule.skip() : rule.required(),
			}),
			text("caption", "Caption"),
		],
	}),
	defineType({
		name: "sectionItem",
		title: "Item",
		type: "object",
		icon: DocumentTextIcon,
		fields: countryFields([text("title", "Title"), body()]),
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
			showOn,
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
			select: { scope: "showOn" },
			prepare: ({ scope }) => ({
				title: "On this page",
				subtitle: sectionScopeLabel(scope),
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
		defineField({
			...headline,
			validation: (rule, context) =>
				context?.hidden ? rule.skip() : rule.required(),
		}),
		defineField({
			name: "choices",
			type: "array",
			validation: (rule, context) =>
				context?.hidden ? rule.skip() : rule.required().min(1),
			of: [
				defineArrayMember({
					name: "givingChoice",
					type: "object",
					fields: [
						defineField({
							name: "label",
							type: "string",
							validation: (rule, context) =>
								context?.hidden ? rule.skip() : rule.required(),
						}),
						defineField({
							name: "country",
							title: "Country Site",
							type: "string",
							options: { list: siteOptions },
							validation: (rule, context) =>
								context?.hidden ? rule.skip() : rule.required(),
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
							validation: (rule, context) =>
								context?.hidden ? rule.skip() : rule.required(),
						}),
						defineField({
							name: "amount",
							type: "number",
							description:
								"Use local dollars. Leave blank for a supporter-chosen amount.",
							validation: (rule, context) =>
								context?.hidden ? rule.skip() : rule.positive().precision(2),
						}),
						defineField({
							name: "frequency",
							type: "string",
							options: { list: ["Monthly", "One-off", "Supporter choice"] },
							validation: (rule, context) =>
								context?.hidden ? rule.skip() : rule.required(),
						}),
					],
					preview: { select: { title: "label", subtitle: "country" } },
				}),
			],
		}),
	]),
	section("downloadListSection", "Download list", [
		defineField({
			...headline,
			validation: (rule, context) =>
				context?.hidden ? rule.skip() : rule.required(),
		}),
		body(),
		defineField({
			name: "downloads",
			title: "Downloads",
			type: "array",
			description:
				"Drag entries to set their order on the page. A single resource uses the same list.",
			of: [defineArrayMember({ type: "downloadItem" })],
			validation: (rule, context) =>
				context?.hidden ? rule.skip() : rule.required().min(1),
		}),
	]),
	section("officeSection", "Local office", [
		defineField({
			...headline,
			description:
				"Each site shows its own office phone, email and address below this headline. Edit those details under Home Page → Header and footer → Footer → Offices.",
			validation: (rule, context) =>
				context?.hidden ? rule.skip() : rule.required(),
		}),
		body(),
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
	"downloadListSection",
	"officeSection",
];
