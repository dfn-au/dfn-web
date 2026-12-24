import { COUNTRY_SITES, type CountrySite } from "../lib/country-site";

export type LinkOwner = {
	_type?: string;
	publishingScope?: unknown;
	sections?: unknown;
};

/** Sanity uses keyed paths in the form and can use indexes during validation. */
function sectionAt(
	sections: unknown,
	key: unknown,
): { showOn?: string } | undefined {
	if (!Array.isArray(sections)) return;
	if (typeof key === "number") return sections[key];
	if (key && typeof key === "object" && "_key" in key)
		return sections.find((item) => item?._key === key._key);
}

export function pageSites(
	document: LinkOwner | undefined,
	path: readonly unknown[] = [],
): readonly CountrySite[] {
	const scope = document?.publishingScope;
	const section =
		path[0] === "sections" ? sectionAt(document?.sections, path[1]) : undefined;
	return COUNTRY_SITES.filter(
		(site) =>
			(scope == null || (Array.isArray(scope) && scope.includes(site))) &&
			(!section?.showOn ||
				section.showOn === "page" ||
				section.showOn === site),
	);
}

/** Menu scope belongs to the containing list, including its submenu links. */
export function linkCountries(
	document: LinkOwner | undefined,
	path: readonly unknown[],
): readonly CountrySite[] {
	if (document?._type === "page") {
		const sites = pageSites(document, path);
		// A split link (or list of links) belongs to just one site.
		const field = path[2];
		const country =
			typeof field === "string" &&
			COUNTRY_SITES.find((site) => field.endsWith(site));
		return country ? sites.filter((site) => site === country) : sites;
	}
	const countryList = path.find(
		(part) =>
			typeof part === "string" &&
			/^(navigation|legalNavigation)(AU|NZ)$/.test(part),
	);
	return typeof countryList === "string"
		? COUNTRY_SITES.filter((site) => countryList.endsWith(site))
		: COUNTRY_SITES;
}

// The homepage is a singleton on both sites. Older pages without scope are shared.
export const LINK_TARGET_FILTER = `(
  (_type == "homePage" && _id in ["homePage", "drafts.homePage"]) ||
  (_type == "page" && defined(slug.current) &&
    (!defined(publishingScope) ||
      (!("AU" in $sites) || "AU" in publishingScope) &&
      (!("NZ" in $sites) || "NZ" in publishingScope)))
)`;
