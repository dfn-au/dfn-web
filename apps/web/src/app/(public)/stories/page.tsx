import { notFound } from "next/navigation";
import { RenderSections } from "@/components/page-sections/render-sections";
import { NavigationLink } from "@/components/site/navigation-link";
import type { PreviewParams } from "@/components/site/page-preview";
import { StoryCard } from "@/components/site/story-card";
import { getCountrySite } from "@/lib/country-site";
import { sanityFetch } from "@/sanity/lib/live";
import { PAGE_QUERY, STORIES_QUERY } from "@/sanity/lib/queries";
import { StoriesFrame } from "./frame";

const filterClass = (selected: boolean) =>
	`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium ${selected ? "border-ink bg-ink text-page" : "border-rule text-muted hover:border-ink hover:text-ink"}`;

export const metadata = { title: "Stories | Dignity Freedom Network" };
export default async function Stories({
	searchParams,
}: {
	searchParams: Promise<PreviewParams & { tag?: string }>;
}) {
	const [options, { data: stories }, { data: listing }] = await Promise.all([
		searchParams,
		sanityFetch({
			query: STORIES_QUERY,
			params: { countrySite: getCountrySite() },
		}),
		sanityFetch({
			query: PAGE_QUERY,
			params: { countrySite: getCountrySite(), slug: "stories" },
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
			<RenderSections
				title={listing?.title || "Stories"}
				sections={
					listing?.sections?.length
						? listing.sections
						: [
								{
									_type: "pageTitle",
									_key: "stories-title",
									headline: "Stories",
									navigationLabel: null,
								},
							]
				}
			/>
			<div className="mx-auto w-[calc(100%-48px)] max-w-reading pb-16 @desktop:w-[calc(100%-116px)]">
				<nav
					aria-label="Filter stories by focus area"
					className="mb-8 flex flex-wrap items-center gap-2"
				>
					<NavigationLink
						href="/stories"
						aria-current={!options.tag ? "true" : undefined}
						className={filterClass(!options.tag)}
					>
						All stories
					</NavigationLink>
					{[...tags].map(([id, title]) => (
						<NavigationLink
							key={id}
							aria-current={options.tag === id ? "true" : undefined}
							className={filterClass(options.tag === id)}
							href={`/stories?tag=${encodeURIComponent(id)}`}
						>
							{title}
						</NavigationLink>
					))}
				</nav>
				<div className="grid gap-x-12 gap-y-6 @tablet:grid-cols-2">
					{visible.map((story) => (
						<StoryCard key={story._id} story={story} />
					))}
				</div>
				{!visible.length && <p>No stories match this filter.</p>}
			</div>
		</StoriesFrame>
	);
}
