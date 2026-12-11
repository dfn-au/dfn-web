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
**Call to action**, **Impact figures** and **On this page** sections. Each section
retains its own responsive design. Add a section navigation label to include it in an On this
page menu; menu links follow section order and stable section keys.

## Impact figures

Enter each figure once under **Impact figures**: the figure, its approved
wording, reporting period, source and Publishing Scope. Mark it as **Evidence
of need** (research about the problem DFN responds to) or **DFN result** (an
outcome DFN can attribute to its own work). Visitors see that label, the period
and the source with every figure.

Show figures by selecting them in an **Impact figures** section on any Page, or
in **Impact figures** on the Home Page. Editing a figure changes every place
that selects it. A figure can be selected only where every site showing that
spot is in its scope, so an AU-only figure fits an AU-only Page but not Home or
a shared Page. A site shows only the figures in its scope and leaves out a
section with none.

## AU and NZ sites

In Studio, **Pages** opens the page list with **All pages**, **Shared pages**,
**AU only** and **NZ only** filters at the top. The selected filter stays in the
URL when opening a page or refreshing. Shared pages publish to both sites, including
older pages with no saved Publishing Scope. Each page's list entry shows its scope before
its URL path.

Each page's **Publishing Scope** chooses the sites that publish it; other sites
return 404 at its slug. Pages saved before Publishing Scope existed are published
to both until an editor chooses. The page's title, search description and every
section use the same content on all selected sites. Country-specific field
values and section visibility belong to a later delivery slice.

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
