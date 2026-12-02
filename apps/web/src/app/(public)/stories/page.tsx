import { notFound } from "next/navigation";
import { NavigationLink } from "@/components/site/navigation-link";
import type { PreviewParams } from "@/components/site/page-preview";
import { StoryCard } from "@/components/site/story-card";
import { getCountrySite } from "@/lib/country-site";
import { sanityFetch } from "@/sanity/lib/live";
import { STORIES_QUERY } from "@/sanity/lib/queries";
import { StoriesFrame } from "./frame";

export const metadata = { title: "Stories | Dignity Freedom Network" };
export default async function Stories({
	searchParams,
}: {
	searchParams: Promise<PreviewParams & { tag?: string }>;
}) {
	const [options, { data: stories }] = await Promise.all([
		searchParams,
		sanityFetch({
			query: STORIES_QUERY,
			params: { countrySite: getCountrySite() },
		}),
	]);
	if (!stories.length) notFound();
	const tags = new Map(
		stories.flatMap((story) =>
			(story.tags ?? [])
				.filter((tag) => tag?.title)
				.map((tag) => [tag._id, tag.title] as const),
		),
	);
	const visible = stories.filter(
		(story) =>
			!options.tag || story.tags?.some((tag) => tag?._id === options.tag),
	);
	return (
		<StoriesFrame options={options}>
			<h1 className="font-display text-5xl">Stories</h1>
			<nav
				aria-label="Filter stories by focus area"
				className="my-8 flex flex-wrap gap-4"
			>
				<NavigationLink
					href="/stories"
					aria-current={!options.tag ? "true" : undefined}
					className={!options.tag ? "font-bold underline" : ""}
				>
					All stories
				</NavigationLink>
				{[...tags].map(([id, title]) => (
					<NavigationLink
						key={id}
						aria-current={options.tag === id ? "true" : undefined}
						className={options.tag === id ? "font-bold underline" : ""}
						href={`/stories?tag=${encodeURIComponent(id)}`}
					>
						{title}
					</NavigationLink>
				))}
			</nav>
			{visible.map((story) => (
				<StoryCard key={story._id} story={story} />
			))}
			{!visible.length && <p>No stories match this filter.</p>}
		</StoriesFrame>
	);
}
