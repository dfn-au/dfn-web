import { type StegaBranded, stegaClean } from "next-sanity";
import type { STORIES_QUERY_RESULT } from "@/sanity/types";
import { NavigationLink } from "./navigation-link";
import { Arrow, Eyebrow, Photo } from "./primitives";

type Story =
	| STORIES_QUERY_RESULT[number]
	| StegaBranded<STORIES_QUERY_RESULT[number]>;
function StoryPhoto({ image }: { image: Story["image"] }) {
	if (!image?.asset) return null;
	return (
		<figure className="mb-5">
			<Photo image={image} className="aspect-[3/2] w-full object-cover" />
			{image.caption && (
				<figcaption className="mt-2 text-sm text-muted">
					{image.caption}
				</figcaption>
			)}
		</figure>
	);
}
export function StoryGiving({ story }: { story: Story }) {
	if (!story.choices?.length) return null;
	return (
		<ul className="flex flex-wrap gap-x-6">
			{story.choices.map((choice) => {
				const destination = stegaClean(choice.destination ?? "");
				const label =
					choice.label || (destination ? `Give to ${destination}` : "Donate");
				const details: string[] = [];
				if (
					destination &&
					!stegaClean(label).toLowerCase().includes(destination.toLowerCase())
				)
					details.push(destination);
				if (choice.amount != null) {
					const nz = stegaClean(choice.country) === "NZ";
					details.push(
						new Intl.NumberFormat(nz ? "en-NZ" : "en-AU", {
							style: "currency",
							currency: nz ? "NZD" : "AUD",
							currencyDisplay: "code",
							minimumFractionDigits: 0,
							maximumFractionDigits: 2,
						}).format(choice.amount),
					);
				}
				const frequency = stegaClean(choice.frequency);
				if (frequency && frequency !== "Supporter choice")
					details.push(frequency);
				return (
					<li key={choice._key}>
						<NavigationLink
							href={story.donateHref}
							className="inline-flex min-h-11 flex-wrap items-center gap-x-2 py-2 text-label text-accent"
						>
							<span className="underline underline-offset-4">{label}</span>
							{details.length > 0 && (
								<span className="text-sm text-muted">
									{details.join(" · ")}
								</span>
							)}
							<Arrow />
						</NavigationLink>
					</li>
				);
			})}
		</ul>
	);
}
export function StoryCard({
	story,
	variant = "listing",
}: {
	story: Story;
	variant?: "listing" | "featured" | "related";
}) {
	const featured = variant === "featured";
	const Heading = variant === "related" ? "h3" : "h2";
	const tags = story.tags
		?.filter((tag) => tag?.title)
		.map((tag) => tag.title)
		.join(" · ");
	return (
		<article
			className={
				featured
					? "mx-auto my-12 w-[calc(100%-48px)] max-w-reading border-y border-rule py-8 @desktop:my-16"
					: "min-w-0 border-t border-rule pt-6 pb-4"
			}
		>
			<StoryPhoto image={story.image} />
			{(featured || tags) && (
				<Eyebrow className="mb-3 text-muted">
					{featured
						? ["Featured story", tags].filter(Boolean).join(" · ")
						: tags}
				</Eyebrow>
			)}
			<Heading className="max-w-[26ch] font-display text-[clamp(28px,4cqi,40px)] leading-[1.12] text-balance break-words">
				<NavigationLink href={`/stories/${stegaClean(story.slug)}`}>
					{story.title}
					<span className="ml-2 whitespace-nowrap text-accent">
						<Arrow />
					</span>
				</NavigationLink>
			</Heading>
			<p className="mt-3 mb-4 max-w-[55ch] text-copy leading-relaxed text-muted">
				{story.summary}
			</p>
			{variant === "listing" && <StoryGiving story={story} />}
		</article>
	);
}
