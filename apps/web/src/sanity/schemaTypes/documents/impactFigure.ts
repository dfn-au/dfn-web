import { ChartUpwardIcon } from "@sanity/icons/ChartUpward";
import { defineField, defineType } from "sanity";
import {
	IMPACT_FIGURE_KINDS,
	impactFigureKindLabel,
} from "../../../lib/impact-figures";
import { describeScope, pagePublishingScope } from "../country-fields";

/**
 * One sourced figure, entered once and selected wherever it appears. Every
 * field a visitor needs to judge the figure is required, so a figure without
 * its reporting period or source cannot be published.
 */
export const impactFigure = defineType({
	name: "impactFigure",
	title: "Impact figure",
	type: "document",
	icon: ChartUpwardIcon,
	fields: [
		defineField({
			name: "kind",
			title: "Kind",
			type: "string",
			description: IMPACT_FIGURE_KINDS.map(
				(kind) => `${kind.title}: ${kind.description}`,
			).join(" "),
			options: {
				list: IMPACT_FIGURE_KINDS.map(({ title, value }) => ({ title, value })),
				layout: "radio",
			},
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: "value",
			title: "Figure",
			type: "string",
			description: "The number as visitors see it, such as 27% or 1,200.",
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: "wording",
			title: "Approved wording",
			type: "text",
			rows: 3,
			description:
				"The sentence that follows the figure, such as “of girls aged 15–19 were outside education”.",
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: "period",
			title: "Reporting period",
			type: "string",
			description:
				"The period the figure describes, such as 2023 or July 2024 to June 2025.",
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: "source",
			title: "Source",
			type: "string",
			description:
				"The publication or record the figure comes from, with its publisher and year.",
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: "sourceUrl",
			title: "Source link",
			type: "url",
			description: "Optional. Link to the page or file holding the figure.",
			validation: (rule) => rule.uri({ scheme: ["http", "https"] }),
		}),
		defineField({
			...pagePublishingScope,
			description:
				"The sites that can show this figure. It can be placed only where every site showing that spot is selected here. Home is shown on both sites.",
		}),
	],
	preview: {
		select: {
			value: "value",
			wording: "wording",
			kind: "kind",
			scope: "publishingScope",
		},
		prepare({ value, wording, kind, scope }) {
			return {
				title: [value, wording].filter(Boolean).join(" "),
				// Unlike an older page, a figure with no saved scope is shown nowhere.
				subtitle: [impactFigureKindLabel(kind), describeScope(scope ?? [])]
					.filter(Boolean)
					.join(" · "),
			};
		},
	},
});
