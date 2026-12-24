import { COUNTRY_SITES, type CountrySite } from "../lib/country-site";

export type LinkOwner = {
	_type?: string;
	publishingScope?: unknown;
	sections?: unknown;
};

/** Sanity uses keyed paths in the form and can use indexes during validation. */
export function pageSites(
	document: LinkOwner | undefined,
	path: readonly unknown[] = [],
): readonly CountrySite[] {
	const scope = document?.publishingScope;
	const sections = document?.sections;
	const key = path[1];
	const section =
		path[0] === "sections" && Array.isArray(sections)
			? typeof key === "number"
				? sections[key]
				: key && typeof key === "object" && "_key" in key
					? sections.find((item) => item?._key === key._key)
					: undefined
			: undefined;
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
		return sites.filter(
			(site) =>
				!path.some(
					(part) =>
						typeof part === "string" &&
						part.endsWith(site === "AU" ? "NZ" : "AU"),
				),
		);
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
