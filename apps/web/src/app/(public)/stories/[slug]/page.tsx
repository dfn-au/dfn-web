import { notFound } from "next/navigation";
import { PageBody } from "@/components/portable-text";
import { NavigationLink } from "@/components/site/navigation-link";
import type { PreviewParams } from "@/components/site/page-preview";
import { Photo } from "@/components/site/primitives";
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
			<NavigationLink href="/stories">All stories</NavigationLink>
			<article>
				<h1 className="mt-8 font-display text-5xl">{story.title}</h1>
				<p className="my-6 text-xl">{story.summary}</p>
				<Photo image={story.image} className="my-8 w-full object-cover" />
				{story.body && <PageBody value={story.body} />}
				<StoryGiving story={story} />
			</article>
		</StoriesFrame>
	);
}
