import { stegaClean } from "next-sanity";
import { ExternalLink } from "@/components/external-link";
import { NavigationLink } from "@/components/site/navigation-link";
import { Arrow, Eyebrow, Headline } from "@/components/site/primitives";
import { impactFigureKindLabel } from "@/lib/impact-figures";
import { PageBody } from "../portable-text";
import type { PageSection } from "./types";

export type ImpactFiguresContent = Omit<
	Extract<PageSection, { _type: "impactFiguresSection" }>,
	"_key" | "_type" | "navigationLabel"
>;
type ImpactFigure = NonNullable<ImpactFiguresContent["figures"]>[number];

/** Each figure carries its kind, reporting period and source wherever it is placed. */
function Figure({ figure }: { figure: ImpactFigure }) {
	return (
		<li className="border-t border-rule pt-5">
			<p
				data-brand-label
				className="mb-3 text-caption font-medium tracking-[1.5px] text-accent uppercase"
			>
				{impactFigureKindLabel(stegaClean(figure.kind))}
			</p>
			<p className="max-w-[30ch] text-[19px] leading-[1.5] @desktop:text-[21px]">
				<strong className="mb-2 block font-display text-[52px] leading-none font-medium tracking-[-1px] @desktop:text-[60px]">
					{figure.value}
				</strong>{" "}
				{figure.wording}
			</p>
			<p className="mt-4 text-sm leading-[1.6] text-muted">
				{figure.period} · Source:{" "}
				{figure.sourceUrl ? (
					<ExternalLink
						href={stegaClean(figure.sourceUrl)}
						className="underline underline-offset-4 hover:text-ink"
					>
						{figure.source}
					</ExternalLink>
				) : (
					figure.source
				)}
			</p>
		</li>
	);
}

/**
 * Sourced figures with their introduction. One figure sits beside its copy;
 * several follow it in a grid.
 */
export function ImpactFigures({
	content,
	titleId,
}: {
	content: ImpactFiguresContent;
	titleId: string;
}) {
	const figures = content.figures ?? [];
	const single = figures.length === 1;
	return (
		<div
			className={`mx-frame grid gap-8 bg-paper px-stack-band py-8 @desktop:px-band @desktop:py-10 ${single ? "@desktop:grid-cols-[1.2fr_1fr] @desktop:gap-20" : ""}`}
		>
			<div>
				{content.eyebrow && (
					<Eyebrow className="mb-4 text-accent">{content.eyebrow}</Eyebrow>
				)}
				<h2
					id={titleId}
					className="font-display text-[34px] leading-[1.15] font-normal tracking-[-.8px] @desktop:text-[40px]"
				>
					<Headline text={content.headline} />
				</h2>
				{Boolean(content.body?.length) && (
					<div className="mt-3 max-w-[60ch] [&_p:first-child]:mt-0">
						<PageBody value={content.body ?? []} />
					</div>
				)}
				{content.link?.label && content.link.href && (
					<NavigationLink
						href={content.link.href}
						className="mt-5 inline-flex min-h-11 items-center gap-5 text-label font-medium text-accent"
					>
						{content.link.label}
						<Arrow />
					</NavigationLink>
				)}
			</div>
			<ul
				className={
					single
						? "@desktop:self-center @desktop:border-l @desktop:border-rule @desktop:pl-12 @desktop:[&>li]:border-t-0 @desktop:[&>li]:pt-0"
						: "grid gap-x-10 gap-y-8 @tablet:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]"
				}
			>
				{figures.map((figure) => (
					<Figure key={figure._id} figure={figure} />
				))}
			</ul>
		</div>
	);
}
