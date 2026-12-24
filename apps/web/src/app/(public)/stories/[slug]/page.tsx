import { notFound } from "next/navigation";
import { RenderSections } from "@/components/page-sections/render-sections";
import { PageBody } from "@/components/portable-text";
import { NavigationLink } from "@/components/site/navigation-link";
import type { PreviewParams } from "@/components/site/page-preview";
import { StoryGiving } from "@/components/site/story-card";
import { getCountrySite } from "@/lib/country-site";
import { sanityFetch } from "@/sanity/lib/live";
import { STORY_QUERY } from "@/sanity/lib/queries";
import { StoriesFrame } from "../frame";

type Props = {
	params: Promise<{ slug: string }>;
	searchParams: Promise<PreviewParams>;
};
async function getStory(params: Props["params"], stega?: false) {
	const { slug } = await params;
	return (
		await sanityFetch({
			query: STORY_QUERY,
			params: { slug, countrySite: getCountrySite() },
			stega,
		})
	).data;
}
export async function generateMetadata({ params }: Props) {
	const story = await getStory(params, false);
	return story
		? {
				title: `${story.title} | Dignity Freedom Network`,
				description: story.summary,
			}
		: {};
}
export default async function StoryDetail({ params, searchParams }: Props) {
	const [story, options] = await Promise.all([getStory(params), searchParams]);
	if (!story) notFound();
	return (
		<StoriesFrame options={options}>
			<article>
				<RenderSections
					title={story.title || "Story"}
					sections={[
						{
							_type: "introSection",
							_key: "story-intro",
							navigationLabel: null,
							eyebrow: null,
							headline: story.title,
							accentText: null,
							lead: story.summary,
							body: null,
							image: story.image,
							fullWidthPhoto: true,
						},
					]}
				/>
				<div className="mx-auto max-w-[720px] px-6 pb-16">
					{story.body && <PageBody value={story.body} />}
					{Boolean(story.choices?.length) && (
						<div className="mt-8 border-t border-rule pt-3">
							<StoryGiving story={story} />
						</div>
					)}
					<NavigationLink
						className="mt-6 inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-4"
						href="/stories"
					>
						All stories
					</NavigationLink>
				</div>
			</article>
		</StoriesFrame>
	);
}
