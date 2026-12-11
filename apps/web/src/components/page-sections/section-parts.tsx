import { NavigationLink } from "@/components/site/navigation-link";
import { Arrow, buttonClasses } from "@/components/site/primitives";
import { PageBody } from "../portable-text";
import type { PageSection, SectionLink } from "./types";

// Shared by every Page section renderer, so sections keep one heading, body
// and link style wherever they are shown.
export const heading =
	"font-display text-[34px] leading-[1.15] font-normal tracking-[-.8px] @desktop:text-[40px]";
export const bodyClass =
	"max-w-[60ch] text-copy leading-[1.75] text-muted [&_p]:mt-0 [&_p]:mb-5 [&_p:last-child]:mb-0 [&_p]:leading-[1.75]";
export function Body({
	value,
	className = bodyClass,
}: {
	value?: Extract<PageSection, { _type: "richTextSection" }>["body"];
	className?: string;
}) {
	return value?.length ? (
		<div className={className}>
			<PageBody value={value} />
		</div>
	) : null;
}
export function Link({
	link,
	className,
	button = false,
}: {
	link?: SectionLink | null;
	className?: string;
	button?: boolean;
}) {
	if (!link?.label || !link.href) return null;
	return (
		<NavigationLink
			href={link.href}
			className={
				button
					? `${buttonClasses} bg-action text-action-text`
					: (className ??
						"inline-flex min-h-11 items-center gap-[18px] py-2.5 text-label leading-normal font-medium text-accent")
			}
		>
			{link.label}
			<Arrow />
		</NavigationLink>
	);
}
