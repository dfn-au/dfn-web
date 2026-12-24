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

const HEADER_PROJECTION = `header {
  "navigation": ${menuValue("navigation")}[]{_key, label, "href": ${linkHref("page", "href")}, headline, description,
    children[]{_key, label, "href": ${linkHref("page", "href")}, groupLabel}[defined(href)]
  }[defined(href) || count(children) > 0],
  menuHeading, give, "giveHref": select(defined(givePage) => ${linkHref("givePage", "null")}, ${headerGiveFallback})
}` as const;

// Office details are authored once, in the footer. Everything that shows them
// reads the current site's office from there.
const LOCAL_OFFICE =
	'offices[country == select($countrySite == "AU" => "Australia", $countrySite == "NZ" => "New Zealand")]';
const OFFICE_FIELDS = "_key, country, address, phone, tel, email";
const FOOTER_OFFICE =
	`*[_type == "homePage" && _id == "${HOME_PAGE_DOCUMENT_ID}"][0].footer.${LOCAL_OFFICE}` as const;

const FOOTER_PROJECTION = `footer {
  summary, navigationTitle,
  "navigation": ${menuValue("navigation")}[]{_key, ${LINK_FIELDS}}[defined(href)],
  "legalNavigation": ${menuValue("legalNavigation")}[]{_key, ${LINK_FIELDS}}[defined(href)],
  copyright,
  ${LOCAL_OFFICE}{${OFFICE_FIELDS}}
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

// Resolve before projecting nested links, files and rich text. A missing local
// value stays empty even when a previous shared value is still stored.
const field = <Name extends string>(name: Name) =>
	`"${name}": select("${name}" in differentByCountry => select(
    $countrySite == "AU" => ${name}AU,
    $countrySite == "NZ" => ${name}NZ
  ), ${name})` as const;
const resource = <Name extends string>(name: Name) =>
	`select("resource" in differentByCountry => select(
    $countrySite == "AU" => ${name}AU,
    $countrySite == "NZ" => ${name}NZ
  ), ${name})` as const;
const pageCopy =
	`${field("eyebrow")}, ${field("headline")}, ${field("body")}${RICH_TEXT_PROJECTION}` as const;
const sectionImage =
	`${field("image")}{_type, alt, caption, crop, hotspot, asset->{_id, url}}` as const;
const sectionItems =
	`items[]{_key, ${field("title")}, ${field("body")}${RICH_TEXT_PROJECTION}}` as const;

// Pages without a saved Publishing Scope remain available on both sites.
export const PAGE_QUERY = defineQuery(
	`*[_type == "page" && slug.current == $slug &&
    (!defined(publishingScope) || $countrySite in publishingScope)][0]{
    _id,
    title,
    ${field("browserTitle")}, ${field("description")},
    slug,
    sections[
      (!defined(showOn) || showOn == "page" || showOn == $countrySite) &&
      (_type != "givingChoicesSection" || count(${localChoices}) > 0) &&
      (_type != "officeSection" || count(${FOOTER_OFFICE}) > 0)
    ]{
      _key, _type, ${field("navigationLabel")},
      _type == "pageTitle" => {${field("headline")}},
      _type == "richTextSection" => {${field("body")}${RICH_TEXT_PROJECTION}},
      _type == "introSection" => {
        ${pageCopy}, ${field("accentText")}, ${field("lead")}, fullWidthPhoto,
        ${sectionImage}
      },
      _type == "imageTextSection" => {
        ${pageCopy},
        ${sectionImage},
        ${field("noteTitle")}, ${field("noteBody")}${RICH_TEXT_PROJECTION}
      },
      _type == "statementSection" => {
        ${pageCopy}, ${field("statementLabel")}, ${field("statement")}, ${field("attribution")}
      },
      _type == "valuesSection" => {
        ${pageCopy},
        ${sectionItems}
      },
      _type == "numberedSection" => {
        ${pageCopy},
        ${sectionItems}, ${field("link")}{${LINK_FIELDS}}
      },
      _type == "givingChoicesSection" => {
        ${field("headline")}, "donateHref": ${countryDonateHref}, "choices": ${localChoices}{_key, label, country, destination, amount, frequency}
      },
      _type == "downloadListSection" => {
        ${field("headline")}, ${field("body")}${RICH_TEXT_PROJECTION},
        downloads[]{
          _key, ${field("title")}, ${field("date")},
          "href": select(defined(${resource("file")}.asset) => ${resource("file")}.asset->url, ${resource("url")}),
          "extension": select(defined(${resource("file")}.asset) => ${resource("file")}.asset->extension)
        }
      },
      _type == "officeSection" => {
        ${field("headline")}, ${field("body")}${RICH_TEXT_PROJECTION},
        "office": ${FOOTER_OFFICE}[0]{${OFFICE_FIELDS}}
      },
      _type == "actionSection" => {
        ${pageCopy},
        ${field("links")}[]{_key, ${LINK_FIELDS}}[defined(href)], ${field("actionTitle")}, ${field("actionBody")}${RICH_TEXT_PROJECTION},
        ${field("primaryAction")}{${LINK_FIELDS}}, ${field("secondaryAction")}{${LINK_FIELDS}}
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
