# General content pages

In Studio, open **Pages**, create a Page and set its title, slug, optional search
summary and ordered **Sections**. Publishing makes it available at `/<slug>` without
a code change or rebuild. Slugs are single path segments; system paths are
reserved. Missing pages return 404. Studio Presentation supports draft preview.

The template shares the homepage's fonts, palettes, header, footer and office
information. Edit those shared items under **Home Page** for now. Pages contain
no copies of that content. Add the page's path to an authored navigation list
when ready. Homepage section links on other pages return to the homepage;
Contact targets the footer on the current page. Unfinished links remain `#`.

Start with a **Page title** or **Introduction with image**, followed by any mix
of **Rich text**, **Text with image**, **Statement**, **Numbered items**, **Values**,
**Download list**, **Local office**, **Call to action** and **On this page** sections. Each section retains its own
responsive design. Add a section navigation label to include it in an On this
page menu; menu links follow section order and stable section keys.

## Local office

Add a **Local office** section wherever a page asks visitors to get in touch. It
shows the current site's phone, email and address from **Home Page → Header and
footer → Footer → Offices**, so one edit there updates the footer and every page
with this section. Only the headline and text belong to the page.

## AU and NZ sites

In Studio, **Pages** opens the page list with **All pages**, **Shared pages**,
**AU only** and **NZ only** filters at the top. The selected filter stays in the
URL when opening a page or refreshing. Shared pages publish to both sites, including
older pages with no saved Publishing Scope. Each page's list entry shows its scope before
its URL path.

**Publishing Scope** chooses which sites publish the page at the same slug.
Other sites return 404. Older pages without a saved scope appear on both sites
until an editor chooses. Publishing a shared page updates both sites together.

- **Shared guidance.** Edit the Body of a Rich text section once. Leave Body
  unchecked under **Different by country**.
- **Separate booklets.** Add a Download list and open a Download. Under
  **Different by country**, check **File or URL**. Supply a file or URL for
  each site. Replace only the NZ resource when the NZ booklet changes.
  The title and publication date can stay shared.
- **Local sections.** Set **Show on** to **AU only** or **NZ only**. By default
  sections follow the page. **On this page** follows the same rule and links
  only to visible sections with a navigation label.
- **Headings and search.** Start each site's section list with exactly one
  Page title or Introduction with image. An empty opening headline or browser
  title uses the required page title. An empty search description is omitted.

Only fields shown on both sites offer **Different by country**. Switching
between shared and separate values retains both sets without copying them.
A blank country value never uses the inactive shared or other country's value.
When you narrow the page, only the active country's inputs appear. Unsplit
fields still follow the page, so review them before adding a site.

If a section is set to a country you remove, Studio blocks publication.
Restore the country, change the section's scope or choose **Keep hidden**.
The last option retains its contents and keeps it off both sites until you
choose a new scope.

Rich-text fields support paragraphs, two heading levels, bold, italic, quotes,
bullet and numbered lists, links and images with alt text/captions. Typography
and layout stay in the shared section components. The palette selector remains
available and its selection is carried between public-page navigation links.

## Content and development

About uses the reviewed design content. Privacy was imported unchanged from
https://dfn.org.au/privacy-policy/ on 2026-09-12, including its legacy donation-domain
reference. The authored content now lives in Sanity.

During development, keep one-off content imports and schema-iteration scripts in
ignored `tmp/` directories. Commit migrations when deployed content needs a
repeatable upgrade, rather than preserving each development step.
