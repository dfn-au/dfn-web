import {
	type ConditionalPropertyCallbackContext,
	defineField,
	type FieldDefinition,
	type StringInputProps,
	useFormValue,
} from "sanity";
import { COUNTRY_SITE_NAMES, COUNTRY_SITES } from "../../lib/country-site";
import { type LinkOwner, pageSites } from "../link-scope";

export const siteOptions = COUNTRY_SITES.map((site) => ({
	title: `${COUNTRY_SITE_NAMES[site]} (${site})`,
	value: site,
}));

export function describeScope(scope: readonly string[] | null | undefined) {
	// Older pages without a saved scope are published to both sites.
	const sites = scope ?? COUNTRY_SITES;
	if (!sites.length) return "No sites selected";
	return COUNTRY_SITES.every((site) => sites.includes(site))
		? "Shared (AU and NZ)"
		: `${sites.join(", ")} only`;
}

/** The Country Sites that publish a page. Other sites return 404 for it. */
export const pagePublishingScope = defineField({
	name: "publishingScope",
	title: "Publishing Scope",
	description:
		"The sites that publish this page at its slug. Other sites return 404 for it.",
	type: "array",
	of: [{ type: "string" }],
	options: { list: siteOptions, layout: "grid" },
	initialValue: [...COUNTRY_SITES],
	// Clearing the last checkbox unsets this field, just like an older page
	// with no saved scope. Neither state can be published without a selection.
	validation: (rule) =>
		rule
			.unique()
			.custom((scope) =>
				scope?.length
					? true
					: "Select Australia, New Zealand, or both before publishing.",
			),
});

// Keep an incompatible saved selection visible so the editor can resolve it.
// Section visibility is limited by the page. Giving choices also respect the section.
export function SiteInput(props: StringInputProps) {
	const sectionScope = props.path.at(-1) === "showOn";
	const path = sectionScope ? [] : props.path;
	const sites = pageSites(useFormValue([]) as LinkOwner, path);
	const options = props.schemaType.options;
	const list = options?.list?.filter((option) => {
		const value = typeof option === "string" ? option : option.value;
		return (
			value === props.value ||
			!COUNTRY_SITES.some((site) => site === value && !sites.includes(site))
		);
	});
	return props.renderDefault({
		...props,
		// Existing sections inherit the page without a stored selection.
		value: props.value ?? (sectionScope ? "page" : undefined),
		schemaType: { ...props.schemaType, options: { ...options, list } },
	});
}

// Single-site pages still need Keep hidden when a section has no local content.
export const showOn = defineField({
	name: "showOn",
	title: "Show on",
	type: "string",
	description:
		"Follow the page unless this section belongs to one site. Keep hidden leaves it off both sites.",
	options: {
		list: [
			{ title: "Same sites as page", value: "page" },
			...siteOptions.map(({ value }) => ({ title: `${value} only`, value })),
			{ title: "Keep hidden", value: "hidden" },
		],
	},
	initialValue: "page",
	components: { input: SiteInput },
	validation: (rule) =>
		rule.custom(
			(value, { document }) =>
				!value ||
				value === "page" ||
				value === "hidden" ||
				pageSites(document).some((site) => site === value) ||
				"This section is outside the page’s Publishing Scope. Restore that site, change Show on or choose Keep hidden.",
		),
});

export function sectionScopeLabel(value?: string) {
	return value === "hidden"
		? "Hidden"
		: value && value !== "page"
			? `${value} only`
			: "Same sites as page";
}

// Preserve existing fields and inactive values. One checklist per form selects
// which fields use explicit country values, even when one site is later removed.
type CountryField =
	| FieldDefinition
	| { name: string; title: string; alternatives: FieldDefinition[] };
export function countryFields(fields: CountryField[], fixed: string[] = []) {
	const choices = fields
		.filter((field) => !fixed.includes(field.name))
		.map((field) => ({ title: field.title ?? field.name, value: field.name }));
	return [
		defineField({
			name: "differentByCountry",
			type: "array",
			title: "Different by country",
			description:
				"Unchecked fields are shared. Check a field to enter separate AU and NZ values. Switching keeps the previous values.",
			of: [{ type: "string" }],
			options: { list: choices, layout: "grid" },
			hidden: ({ document, path }) => pageSites(document, path).length !== 2,
		}),
		...fields.flatMap((choice) => {
			const inputs = "alternatives" in choice ? choice.alternatives : [choice];
			const variants = fixed.includes(choice.name)
				? [undefined]
				: [undefined, ...COUNTRY_SITES];
			return variants.flatMap((site) =>
				inputs.map((field) => ({
					...field,
					name: site ? field.name + site : field.name,
					title: site ? `${field.title} (${site})` : field.title,
					hidden: ({
						document,
						parent,
						path,
					}: ConditionalPropertyCallbackContext) => {
						const sites = pageSites(document, path);
						const split = parent?.differentByCountry?.includes(choice.name);
						return (
							!sites.length ||
							(site ? !split || !sites.includes(site) : Boolean(split))
						);
					},
				})),
			);
		}),
	];
}
