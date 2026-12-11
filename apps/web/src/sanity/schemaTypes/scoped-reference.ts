import { defineArrayMember } from "sanity";
import { COUNTRY_SITE_NAMES } from "../../lib/country-site";
import { linkCountries } from "../link-scope";

/** True when a document's Publishing Scope includes every site in `$sites`. */
export const COVERS_SITES =
	'(!("AU" in $sites) || "AU" in publishingScope) && (!("NZ" in $sites) || "NZ" in publishingScope)';

/**
 * A reference to a document with its own Publishing Scope. It can be placed
 * only where every site showing the spot can show the target: the picker
 * offers only those targets, and validation rechecks them before publishing.
 *
 * Validation checks the draft and the published target, because publishing
 * either makes it live. A draft-only target passes this check, so an
 * unpublished page can preview it; Sanity's own reference check still holds
 * the page's publication until the target is published.
 */
export function scopedReference({
	type,
	noun,
}: {
	type: string;
	noun: string;
}) {
	return defineArrayMember({
		type: "reference",
		to: [{ type }],
		options: {
			filter: ({ document }) => ({
				filter: COVERS_SITES,
				params: { sites: linkCountries(document, []) },
			}),
		},
		validation: (rule) =>
			rule.custom(async (reference, context) => {
				if (!reference?._ref) return true;
				const sites = linkCountries(context.document, []);
				const id = reference._ref.replace(/^drafts\./, "");
				const versions = await context
					.getClient({ apiVersion: "2026-06-10" })
					.withConfig({ perspective: "raw", useCdn: false })
					.fetch<{ covers: boolean | null }[]>(
						`*[_id in $ids]{"covers": ${COVERS_SITES}}`,
						{ ids: [id, `drafts.${id}`], sites },
					);
				return (
					(versions.length > 0 && versions.every(({ covers }) => covers)) ||
					`Choose ${noun} whose draft and published scope include ${sites.map((site) => COUNTRY_SITE_NAMES[site]).join(" and ")}.`
				);
			}),
	});
}
