import { Footer } from "@/components/site/footer";
import type { Page, SiteChrome } from "@/sanity/lib/queries";
import { SiteHeader } from "./homepage/site-header";
import { RenderSections } from "./page-sections/render-sections";
import { StoryCard } from "./site/story-card";

export function ContentPage({
	page,
	chrome,
}: {
	page: Page;
	chrome: SiteChrome | null;
}) {
	return (
		<>
			<div className="mx-auto max-w-[1920px] px-2.5 @desktop:px-frame">
				<SiteHeader
					content={chrome?.header}
					activePage={page.slug?.current ?? ""}
				/>
			</div>
			<main id="dh-main">
				<RenderSections
					title={page.title ?? ""}
					sections={page.sections ?? []}
				/>
				{page.featuredStory && (
					<StoryCard featured story={page.featuredStory} />
				)}
			</main>
			{chrome?.footer && <Footer content={chrome.footer} homepagePath="/" />}
		</>
	);
}
