import { defineArrayMember } from "sanity";
import { COUNTRY_SITE_NAMES } from "../../lib/country-site";
import { COVERS_SITES, linkCountries } from "../link-scope";

/**
 * A reference to a document with its own Publishing Scope. It can be placed
 * only where every site showing the spot can show the target: the picker
 * offers only those targets, and validation rechecks them before publishing.
 *
 * Validation checks the published target, which is what visitors see. It
 * checks a draft only before the target is first published, so an unpublished
 * page can preview it; Sanity's own reference check still holds the page's
 * publication until the target is published. A later unpublished draft of the
 * target is not checked: it must not block publishing this spot, and public
 * queries hide a target from any site its published scope leaves out.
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
					.fetch<{ _id: string; covers: boolean | null }[]>(
						`*[_id in $ids]{_id, "covers": ${COVERS_SITES}}`,
						{ ids: [id, `drafts.${id}`], sites },
					);
				const target =
					versions.find(({ _id }) => _id === id) ??
					versions.find(({ _id }) => _id === `drafts.${id}`);
				return (
					target?.covers === true ||
					`Choose ${noun} available on ${sites.map((site) => COUNTRY_SITE_NAMES[site]).join(" and ")}.`
				);
			}),
	});
}
