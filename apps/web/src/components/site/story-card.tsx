import { type StegaBranded, stegaClean } from "next-sanity";
import type { STORIES_QUERY_RESULT } from "@/sanity/types";
import { GivingChoices } from "./giving-choices";
import { NavigationLink } from "./navigation-link";
import { Photo } from "./primitives";

type Story =
	| STORIES_QUERY_RESULT[number]
	| StegaBranded<STORIES_QUERY_RESULT[number]>;
export function StoryGiving({ story }: { story: Story }) {
	return (
		<GivingChoices
			choices={story.choices}
			href={stegaClean(story.donateHref)}
		/>
	);
}
export function StoryCard({ story }: { story: Story }) {
	return (
		<article className="mx-auto w-full max-w-4xl border-t border-rule px-6 py-10">
			<Photo
				image={story.image}
				className="mb-6 aspect-[3/2] w-full object-cover"
			/>
			<h2 className="font-display text-3xl">
				<NavigationLink href={`/stories/${stegaClean(story.slug)}`}>
					{story.title}
				</NavigationLink>
			</h2>
			<p className="mt-3 text-copy text-muted">{story.summary}</p>
			<StoryGiving story={story} />
		</article>
	);
}
