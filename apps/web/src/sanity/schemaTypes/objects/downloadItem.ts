import { DocumentTextIcon } from "@sanity/icons/DocumentText";
import { defineField, defineType, type FileValue } from "sanity";
import { pageSites } from "../../link-scope";
import { countryFields } from "../country-fields";

export const downloadItem = defineType({
	name: "downloadItem",
	title: "Download",
	type: "object",
	icon: DocumentTextIcon,
	fields: countryFields([
		defineField({
			name: "title",
			title: "Title",
			type: "string",
			description: "Use a descriptive title, such as Annual report 2025.",
			validation: (rule, context) =>
				context?.hidden ? rule.skip() : rule.required(),
		}),
		defineField({
			name: "date",
			title: "Publication date",
			type: "date",
			description:
				"Optional. Leave empty if the publication date is not known.",
		}),
		{
			name: "resource",
			title: "File or URL",
			alternatives: [
				defineField({
					name: "file",
					title: "File",
					type: "file",
					description:
						"Upload an approved public resource, or use the resource URL below. Uploaded files are publicly accessible.",
				}),
				defineField({
					name: "url",
					title: "Existing resource URL",
					type: "url",
					description:
						"Use a permanent public http or https URL. Do not use private or expiring sharing links.",
					validation: (rule, context) =>
						context?.hidden
							? rule.skip()
							: rule.uri({ scheme: ["http", "https"] }),
				}),
			],
		},
	]),
	validation: (rule, context) =>
		context?.hidden
			? rule.skip()
			: rule.custom<{
					differentByCountry?: string[];
					file?: FileValue;
					url?: string;
					fileAU?: FileValue;
					urlAU?: string;
					fileNZ?: FileValue;
					urlNZ?: string;
				}>((value, { document, path }) => {
					if (!value) return true;
					const sites = value.differentByCountry?.includes("resource")
						? pageSites(document, path ?? [])
						: ([""] as const);
					for (const site of sites) {
						const file = value[`file${site}` as const]?.asset?._ref;
						const url = value[`url${site}` as const];
						if (Boolean(file) === Boolean(url))
							return (
								(site ? `${site} - ` : "") +
								"Choose either a file or an existing resource URL, not both."
							);
					}
					return true;
				}),
	preview: {
		select: {
			title: "title",
			split: "differentByCountry",
			date: "date",
			filename: "file.asset.originalFilename",
			url: "url",
		},
		prepare({ title, date, filename, url, split }) {
			return {
				title: split?.includes("title")
					? "Country-specific download"
					: title || "Untitled download",
				subtitle: [
					!split?.includes("date") && date,
					split?.includes("resource")
						? "Different by country"
						: filename || url,
				]
					.filter(Boolean)
					.join(" · "),
			};
		},
	},
});
