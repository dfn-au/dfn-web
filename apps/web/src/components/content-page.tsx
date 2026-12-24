import { Footer } from "@/components/site/footer";
import type { Page, SiteChrome } from "@/sanity/lib/queries";
import { SiteHeader } from "./homepage/site-header";
import { RenderSections } from "./page-sections/render-sections";
import { StoryCard } from "./site/story-card";

function RelatedStories({ stories }: { stories: Page["relatedStories"] }) {
	if (!stories.length) return null;
	if (stories.length === 1) {
		return <StoryCard variant="featured" story={stories[0]} />;
	}
	return (
		<section
			aria-labelledby="related-stories"
			className="mx-auto w-[calc(100%-48px)] max-w-reading pt-4 pb-10 @desktop:w-[calc(100%-116px)] @desktop:pb-14"
		>
			<h2
				id="related-stories"
				className="mb-6 font-display text-[34px] leading-tight @desktop:text-[40px]"
			>
				Related stories
			</h2>
			<div className="grid gap-x-12 gap-y-6 @tablet:grid-cols-2">
				{stories.map((story) => (
					<StoryCard key={story._id} variant="related" story={story} />
				))}
			</div>
		</section>
	);
}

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
				<RelatedStories stories={page.relatedStories} />
			</main>
			{chrome?.footer && <Footer content={chrome.footer} homepagePath="/" />}
		</>
	);
}
