import { defineQuery, type StegaBranded } from "next-sanity";
import { HOME_PAGE_DOCUMENT_ID } from "../singletons";
import type {
	HOME_PAGE_QUERY_RESULT,
	PAGE_QUERY_RESULT,
	SITE_CHROME_QUERY_RESULT,
} from "../types";

const RICH_TEXT_PROJECTION = `[]{
  ...,
  _type == "image" => {
    ...,
    asset->{
      _id,
      url,
      metadata {
        lqip,
        dimensions { width, height }
      }
    }
  }
}`;

const HOMEPAGE_IMAGE_PROJECTION = `{
  _type, alt, crop, hotspot, asset->{_id, url}
}`;

// A separate menu never falls back to the shared or other country's list.
// Missing mode uses existing shared menus saved before country choices existed.
const menuValue = <Name extends string>(name: Name) =>
	`select(${name}Mode == "country" => select(
    $countrySite == "AU" => ${name}AU,
    $countrySite == "NZ" => ${name}NZ
  ), ${name})` as const;

// A selected page is authoritative. An unavailable target must not revive a
// previously entered URL. Scope is checked again when public content is read.
const linkHref = <PageField extends string, UrlField extends string>(
	pageField: PageField,
	urlField: UrlField,
) =>
	`select(defined(${pageField}) => ${pageField}->{
    "path": select(
      _type == "homePage" && _id == "homePage" => "/",
      _type == "page" && defined(slug.current) &&
        (!defined(publishingScope) || $countrySite in publishingScope) => "/" + slug.current
    )
  }.path, ${urlField})` as const;
const LINK_FIELDS = `label, "href": ${linkHref("page", "href")}` as const;

const countryDonateHref =
	'select($countrySite == "NZ" => "https://dfn.org.au/nzdonate/", "https://dfn.org.au/donate/")';
const headerGiveFallback =
	`select(!defined(giveHref) || giveHref in ["https://dfn.org.au/donate/", "https://dfn.org.au/donate"] => ${countryDonateHref}, giveHref)` as const;
const localChoices =
	"choices[country == $countrySite && defined(label) && defined(frequency) && defined(destination)]";

// A site shows a figure only when the figure's own scope includes it, and only
// with everything a visitor needs to judge it, including a kind it can label
// (IMPACT_FIGURE_KINDS). Placement validation keeps both sites of a shared spot
// in step; this check still holds if a figure's scope is narrowed after the
// spot was published.
const shownFigures = <Path extends string>(path: Path) =>
	`(${path}[]->)[$countrySite in publishingScope &&
  kind in ["need", "result"] && defined(value) && defined(wording) && defined(period) && defined(source)]` as const;
const IMPACT_FIGURES_FIELDS =
	`eyebrow, headline, body${RICH_TEXT_PROJECTION}, link{${LINK_FIELDS}},
  "figures": ${shownFigures("figures")}{_id, kind, value, wording, period, source, sourceUrl}` as const;

const HEADER_PROJECTION = `header {
  "navigation": ${menuValue("navigation")}[]{_key, label, "href": ${linkHref("page", "href")}, headline, description,
    children[]{_key, label, "href": ${linkHref("page", "href")}, groupLabel}[defined(href)]
  }[defined(href) || count(children) > 0],
  menuHeading, give, "giveHref": select(defined(givePage) => ${linkHref("givePage", "null")}, ${headerGiveFallback})
}` as const;

const FOOTER_PROJECTION = `footer {
  summary, navigationTitle,
  "navigation": ${menuValue("navigation")}[]{_key, ${LINK_FIELDS}}[defined(href)],
  "legalNavigation": ${menuValue("legalNavigation")}[]{_key, ${LINK_FIELDS}}[defined(href)],
  copyright,
  offices[country == select($countrySite == "AU" => "Australia", $countrySite == "NZ" => "New Zealand")]{
    _key, country, address, phone, tel, email
  }
}` as const;

export const HOME_PAGE_QUERY = defineQuery(
	`*[_type == "homePage" && _id == "${HOME_PAGE_DOCUMENT_ID}"][0]{
    _id, title, description,
    hero { eyebrow, headline, description, actionLabel, photograph ${HOMEPAGE_IMAGE_PROJECTION} },
    introduction { eyebrow, headline, description },
    areas[] { _key, _type, label, headline, body, actionLabel, contentType,
      photograph ${HOMEPAGE_IMAGE_PROJECTION},
      pathways[] { _key, title, description }
    },
    "impact": select(count(${shownFigures("impact.figures")}) > 0 => impact{${IMPACT_FIGURES_FIELDS}}),
    featuredExample { eyebrow, headline, body, actionLabel },
    involvement { eyebrow, headline, actionLabel, opportunities[] { _key, title, description, actionLabel } },
    signup { eyebrow, headline, description, actionLabel },
    ${HEADER_PROJECTION},
    ${FOOTER_PROJECTION}
  }`,
);

// Reuse the currently authored header/footer while their editing home remains
// in Home Page. Pages do not contain copies of navigation or office details.
export const SITE_CHROME_QUERY =
	defineQuery(`*[_type == "homePage" && _id == "${HOME_PAGE_DOCUMENT_ID}"][0]{
    ${HEADER_PROJECTION},
    ${FOOTER_PROJECTION}
}`);
export type SiteChrome = NonNullable<
	SITE_CHROME_QUERY_RESULT | StegaBranded<SITE_CHROME_QUERY_RESULT>
>;

// Pages without a saved Publishing Scope remain available on both sites.
export const PAGE_QUERY = defineQuery(
	`*[_type == "page" && slug.current == $slug &&
    (!defined(publishingScope) || $countrySite in publishingScope)][0]{
    _id,
    title,
    description,
    slug,
    sections[
      (_type != "givingChoicesSection" || count(${localChoices}) > 0) &&
      (_type != "impactFiguresSection" || count(${shownFigures("figures")}) > 0)
    ]{
      _key, _type, navigationLabel,
      _type == "pageTitle" => {headline},
      _type == "richTextSection" => {body${RICH_TEXT_PROJECTION}},
      _type == "introSection" => {
        eyebrow, headline, body${RICH_TEXT_PROJECTION}, accentText, lead, fullWidthPhoto,
        image{_type, alt, caption, crop, hotspot, asset->{_id, url}}
      },
      _type == "imageTextSection" => {
        eyebrow, headline, body${RICH_TEXT_PROJECTION},
        image{_type, alt, caption, crop, hotspot, asset->{_id, url}},
        noteTitle, noteBody${RICH_TEXT_PROJECTION}
      },
      _type == "statementSection" => {
        eyebrow, headline, body${RICH_TEXT_PROJECTION}, statementLabel, statement, attribution
      },
      _type == "valuesSection" => {
        eyebrow, headline, body${RICH_TEXT_PROJECTION},
        items[]{_key, title, body${RICH_TEXT_PROJECTION}}
      },
      _type == "numberedSection" => {
        eyebrow, headline, body${RICH_TEXT_PROJECTION},
        items[]{_key, title, body${RICH_TEXT_PROJECTION}}, link{${LINK_FIELDS}}
      },
      _type == "givingChoicesSection" => {
        headline, "donateHref": ${countryDonateHref}, "choices": ${localChoices}{_key, label, country, destination, amount, frequency}
      },
      _type == "impactFiguresSection" => {${IMPACT_FIGURES_FIELDS}},
      _type == "downloadListSection" => {
        headline, body${RICH_TEXT_PROJECTION},
        downloads[]{
          _key, title, date,
          "href": select(defined(file.asset) => file.asset->url, url),
          "extension": select(defined(file.asset) => file.asset->extension)
        }
      },
      _type == "actionSection" => {
        eyebrow, headline, body${RICH_TEXT_PROJECTION},
        links[]{_key, ${LINK_FIELDS}}[defined(href)], actionTitle, actionBody${RICH_TEXT_PROJECTION},
        primaryAction{${LINK_FIELDS}}, secondaryAction{${LINK_FIELDS}}
      }
    }
  }`,
);

export type HomePage = NonNullable<
	HOME_PAGE_QUERY_RESULT | StegaBranded<HOME_PAGE_QUERY_RESULT>
>;
export type Page = NonNullable<
	PAGE_QUERY_RESULT | StegaBranded<PAGE_QUERY_RESULT>
>;
