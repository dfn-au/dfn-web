import type { HomepageContent } from "@/components/homepage/content";
import { COUNTRY_SITE_ORIGINS, getCountrySite } from "@/lib/country-site";
import { NavigationLink } from "./navigation-link";
import { Eyebrow, Headline } from "./primitives";
import { SignupFrame } from "./signup-frame";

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
			data-palette="charcoal"
			className="grid items-start gap-4 bg-page px-stack py-12 text-ink @desktop:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @desktop:gap-10 @desktop:px-content @desktop:py-section"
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
				{form && widgetId ? (
					<div className="-mx-4 @desktop:mx-0">
						<SignupFrame src={form.href} widgetId={widgetId} />
					</div>
				) : (
					<p>Newsletter signup is temporarily unavailable.</p>
				)}
				<div className="mx-auto flex max-w-[520px] flex-wrap items-center gap-x-5 text-sm text-muted underline underline-offset-4">
					<NavigationLink
						href="/privacy"
						className="inline-flex min-h-11 items-center"
					>
						Privacy policy
					</NavigationLink>
					{form && (
						<a className="inline-flex min-h-11 items-center" href={form.href}>
							Open form separately
						</a>
					)}
				</div>
			</div>
		</section>
	);
}
