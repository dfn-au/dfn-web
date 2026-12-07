import type { HomepageContent } from "@/components/homepage/content";
import { COUNTRY_SITE_ORIGINS, getCountrySite } from "@/lib/country-site";
import { NavigationLink } from "./navigation-link";
import { Eyebrow, Headline } from "./primitives";

export function Signup({
	content,
}: {
	content: NonNullable<HomepageContent["signup"]>;
}) {
	const widgetId = process.env.FUNDRAIZ_NEWSLETTER_WIDGET_ID?.trim();
	const form = widgetId
		? new URL(`https://www.fundraiz.ai/cf/${encodeURIComponent(widgetId)}`)
		: null;
	form?.searchParams.set(
		"page_url",
		`${COUNTRY_SITE_ORIGINS[getCountrySite()]}/`,
	);

	return (
		<section
			id="dh-signup"
			className="grid gap-7 px-stack py-12 @desktop:grid-cols-[1fr_1.1fr] @desktop:gap-[58px] @desktop:px-content @desktop:py-section"
		>
			<div>
				<Eyebrow className="mb-[15px] text-accent">{content.eyebrow}</Eyebrow>
				<h2 className="mb-4 font-display text-[33px] leading-[1.15] font-normal tracking-[-.6px] @tablet:text-[36px]">
					<Headline text={content.headline} />
				</h2>
				<p className="max-w-[350px] text-copy leading-[1.65] text-muted">
					{content.description}
				</p>
			</div>
			<div className="min-w-0">
				{form ? (
					<>
						<iframe
							title="Newsletter signup"
							src={form.href}
							loading="lazy"
							className="h-[500px] w-full border-0"
						/>
						<a className="text-sm underline" href={form.href}>
							{content.actionLabel || "Sign up"} on Fundraiz
						</a>
					</>
				) : (
					<p>Newsletter signup is temporarily unavailable.</p>
				)}
				<NavigationLink
					href="/privacy"
					className="mt-2 block w-fit text-sm leading-normal text-muted underline"
				>
					Privacy policy
				</NavigationLink>
			</div>
		</section>
	);
}
