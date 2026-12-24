import Image from "next/image";
import { stegaClean } from "next-sanity";
import type { ReactNode } from "react";
import { NavigationLink } from "@/components/site/navigation-link";
import {
	Arrow,
	buttonClasses,
	Eyebrow,
	Headline,
} from "@/components/site/primitives";
import { urlFor } from "@/sanity/lib/image";
import { PageBody } from "../portable-text";
import { DownloadList } from "./download-list";
import { OfficeDetails } from "./office-details";
import type { PageSection, SectionImage, SectionLink } from "./types";

const width =
	"mx-auto w-[calc(100%-48px)] max-w-[560px] @desktop:w-[calc(100%-116px)] @desktop:max-w-reading";
const reading = "mx-auto w-[calc(100%-48px)] max-w-[720px]";
const heading =
	"font-display text-[34px] leading-[1.15] font-normal tracking-[-.8px] @desktop:text-[40px]";
const bodyClass =
	"max-w-[60ch] text-copy leading-[1.75] text-muted [&_p]:mt-0 [&_p]:mb-5 [&_p:last-child]:mb-0 [&_p]:leading-[1.75]";
function openingHeadline(headline: string | null, title: string) {
	// Keep preview markers on authored text, but ignore them when checking for a blank heading.
	return stegaClean(headline)?.trim() ? headline : title;
}
function visibleItems(
	items: Extract<PageSection, { _type: "valuesSection" }>["items"],
) {
	return (items ?? []).filter(
		(item) => stegaClean(item.title)?.trim() || item.body?.length,
	);
}
function Body({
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
function SectionPhoto({
	image,
	className,
}: {
	image?: SectionImage | null;
	className: string;
}) {
	const src = image?.asset ? urlFor(image).url() : undefined;
	if (!src) return null;
	return (
		<Image
			src={src}
			alt={image?.alt ?? ""}
			width={1800}
			height={862}
			unoptimized
			className={className}
			style={
				image?.hotspot?.x != null && image.hotspot.y != null
					? {
							objectPosition: `${image.hotspot.x * 100}% ${image.hotspot.y * 100}%`,
						}
					: undefined
			}
		/>
	);
}
function Link({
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
function Breadcrumb({
	title,
	wide = false,
}: {
	title: string;
	wide?: boolean;
}) {
	return (
		<nav
			aria-label="Breadcrumb"
			className={`${wide ? "mb-8 @desktop:mb-10" : "mb-7"} flex items-center gap-3 text-sm text-muted`}
		>
			<NavigationLink href="/" className="inline-flex min-h-11 items-center">
				Home
			</NavigationLink>
			<span aria-hidden="true">/</span>
			<span aria-current="page">{title}</span>
		</nav>
	);
}
export function RenderSections({
	sections,
	title,
}: {
	sections: PageSection[];
	title: string;
}) {
	return (
		<>
			{sections.map((section, index) => {
				const id = stegaClean(section._key);
				const titleId = `${id}-title`;
				// The opening title/intro is the only h1, regardless of later reordering.
				const Heading = index === 0 ? "h1" : "h2";
				let content: ReactNode;
				switch (section._type) {
					case "pageTitle": {
						const opensDownloads =
							sections[index + 1]?._type === "downloadListSection" ||
							(sections[index + 1]?._type === "richTextSection" &&
								sections[index + 2]?._type === "downloadListSection");
						return (
							<section
								key={id}
								id={id}
								className={`${reading} pt-6 @desktop:pt-10`}
								aria-labelledby={titleId}
							>
								{index === 0 && <Breadcrumb title={title} />}
								<Heading
									id={titleId}
									className={`font-display leading-[1.08] font-normal tracking-[-1.2px] ${opensDownloads ? "mb-2 text-[clamp(40px,6cqi,52px)]" : "mb-9 text-[clamp(40px,8cqi,64px)]"}`}
								>
									<Headline text={openingHeadline(section.headline, title)} />
								</Heading>
							</section>
						);
					}
					case "richTextSection":
						return (
							<section
								id={id}
								key={id}
								className={`${reading} wrap-anywhere ${sections[index + 1]?._type === "downloadListSection" ? "" : "pb-16 @desktop:pb-24"}`}
							>
								<PageBody value={section.body ?? []} />
							</section>
						);
					case "introSection": {
						const hasPhoto = Boolean(section.image?.asset);
						const wide = hasPhoto && section.fullWidthPhoto;

						const introTitle = (
							<Heading
								id={titleId}
								className="font-display text-[clamp(42px,9cqi,56px)] leading-[1.04] font-medium tracking-[-1.5px] @desktop:text-[64px]"
							>
								<Headline text={openingHeadline(section.headline, title)} />
								{section.accentText && (
									<>
										<br />
										<span className={wide ? "text-white" : "text-accent"}>
											{section.accentText}
										</span>
									</>
								)}
							</Heading>
						);
						const caption = section.image?.caption && (
							<figcaption
								className={`mt-3 text-sm leading-[1.6] text-muted ${wide ? width : ""}`}
							>
								{section.image.caption}
							</figcaption>
						);
						if (wide) {
							return (
								<section
									key={id}
									id={id}
									aria-labelledby={titleId}
									className="pb-10 @desktop:pb-12"
								>
									{index === 0 && (
										<div className={`${width} [&_nav]:mb-0`}>
											<Breadcrumb title={title} />
										</div>
									)}
									<figure className="mx-auto max-w-[1920px]">
										<div className="relative isolate grid overflow-hidden bg-[#252624] text-white @desktop:min-h-[clamp(360px,31cqi,510px)] @desktop:items-end">
											<SectionPhoto
												image={section.image}
												className="h-[220px] w-full object-cover @desktop:absolute @desktop:inset-0 @desktop:h-full @desktop:object-[center_45%]"
											/>
											<div
												aria-hidden="true"
												className="pointer-events-none absolute inset-0 hidden bg-linear-to-r from-transparent from-45% via-black/35 via-65% to-black/65 @desktop:block"
											/>
											<div className="relative -mt-10 justify-self-end bg-[#252624] px-6 py-3 @desktop:mt-0 @desktop:max-w-[45%] @desktop:bg-transparent @desktop:px-[5%] @desktop:pb-10">
												{section.eyebrow && (
													<Eyebrow className="mb-2">{section.eyebrow}</Eyebrow>
												)}
												{introTitle}
											</div>
										</div>
										{caption}
									</figure>
									<div
										className={`${width} grid gap-4 pt-7 @desktop:grid-cols-[0.9fr_1.1fr] @desktop:gap-16 @desktop:pt-12`}
									>
										{section.lead && (
											<p className="max-w-[24ch] font-display text-[30px] leading-[1.18] @desktop:text-[38px]">
												{section.lead}
											</p>
										)}
										<Body value={section.body} />
									</div>
								</section>
							);
						}
						const photo = hasPhoto && (
							<figure>
								<SectionPhoto
									image={section.image}
									className="aspect-4/3 h-auto w-full object-cover @desktop:aspect-[6/5]"
								/>
								{caption}
							</figure>
						);
						return (
							<section
								id={id}
								key={id}
								className="pb-10 @desktop:pb-12"
								aria-labelledby={titleId}
							>
								<div className={`${width} pt-6 @desktop:pt-8`}>
									{index === 0 && <Breadcrumb title={title} wide />}
									<div
										className={`grid gap-5 @desktop:grid-cols-2 @desktop:gap-14 ${hasPhoto ? "items-center" : "items-start"}`}
									>
										<div className={hasPhoto ? undefined : "contents"}>
											<div>
												{section.eyebrow && (
													<Eyebrow className="mb-5 text-accent">
														{section.eyebrow}
													</Eyebrow>
												)}
												{introTitle}
											</div>
											<div className={hasPhoto ? "mt-6" : undefined}>
												{section.lead && (
													<p className="mb-5 max-w-[39ch] text-[19px] leading-[1.6] @desktop:text-[21px]">
														{section.lead}
													</p>
												)}
												<Body value={section.body} />
											</div>
										</div>
										{photo}
									</div>
								</div>
							</section>
						);
					}
					case "sectionNavigation": {
						const targets = sections.filter((item) =>
							stegaClean(item.navigationLabel)?.trim(),
						);
						return targets.length ? (
							<nav
								key={id}
								aria-label="On this page"
								className={`${width} grid grid-cols-2 gap-x-6 border-y border-rule py-3 @tablet:flex @tablet:flex-wrap @tablet:gap-7`}
							>
								{targets.map((target) => (
									<a
										key={target._key}
										href={`#${stegaClean(target._key)}`}
										className="flex min-h-11 flex-1 items-center justify-between gap-3 py-2 text-label hover:underline hover:underline-offset-4"
									>
										{target.navigationLabel}
										<span className="text-accent">
											<Arrow />
										</span>
									</a>
								))}
							</nav>
						) : null;
					}
					case "imageTextSection":
						content = (
							<div
								className={`${width} grid items-center gap-8 py-12 @desktop:grid-cols-[.85fr_1.15fr] @desktop:gap-20 @desktop:py-20`}
							>
								<div>
									{section.eyebrow && (
										<Eyebrow className="mb-4 text-accent">
											{section.eyebrow}
										</Eyebrow>
									)}
									<h2 id={titleId} className={`${heading} mb-6`}>
										<Headline text={section.headline} />
									</h2>
									<Body value={section.body} />
								</div>
								<div>
									<SectionPhoto
										image={section.image}
										className="aspect-[3/2] h-auto w-full object-cover object-center"
									/>
									{section.image?.caption && (
										<p className="mt-3 text-sm text-muted">
											{section.image.caption}
										</p>
									)}
									{(section.noteTitle || section.noteBody?.length) && (
										<div className="mt-5 border-l-2 border-accent pl-5">
											<h3 className="mb-2 text-label font-medium">
												{section.noteTitle}
											</h3>
											<Body value={section.noteBody} />
										</div>
									)}
								</div>
							</div>
						);
						break;
					case "statementSection": {
						const hasAside =
							section.statement ||
							section.statementLabel ||
							section.attribution;
						content = (
							<div
								className={`mx-frame bg-paper px-stack-band py-8 @desktop:px-band @desktop:py-10 ${hasAside ? "grid gap-8 @desktop:grid-cols-[1.2fr_1fr] @desktop:gap-20" : ""}`}
							>
								<div>
									{section.eyebrow && (
										<Eyebrow className="mb-4 text-accent">
											{section.eyebrow}
										</Eyebrow>
									)}
									<h2 id={titleId} className={heading}>
										<Headline text={section.headline} />
									</h2>
									<Body value={section.body} className={`${bodyClass} mt-3`} />
								</div>
								{hasAside && (
									<div className="border-t border-rule pt-7 @desktop:self-center @desktop:border-t-0 @desktop:border-l @desktop:pt-0 @desktop:pl-12">
										<h3
											data-brand-label
											className="mb-4 text-caption font-medium tracking-[1.5px] text-accent uppercase"
										>
											{section.statementLabel}
										</h3>
										<p className="max-w-[26ch] font-display text-[27px] leading-[1.4] @desktop:text-[30px]">
											{section.statement}
										</p>
										<p className="mt-5 text-sm text-muted">
											{section.attribution}
										</p>
									</div>
								)}
							</div>
						);
						break;
					}
					case "numberedSection": {
						const items = visibleItems(section.items);
						content = (
							<div
								className={`${width} grid gap-8 py-12 @desktop:grid-cols-[.8fr_1.2fr] @desktop:gap-20 @desktop:py-20`}
							>
								<div>
									{section.eyebrow && (
										<Eyebrow className="mb-4 text-accent">
											{section.eyebrow}
										</Eyebrow>
									)}
									<h2 id={titleId} className={`${heading} mb-6`}>
										<Headline text={section.headline} />
									</h2>
									<Body value={section.body} />
									<Link
										link={section.link}
										className="mt-5 inline-flex min-h-11 items-center gap-5 text-label font-medium text-accent"
									/>
								</div>
								{items.length > 0 && (
									<ol>
										{items.map((item, i) => (
											<li
												key={item._key}
												className="grid grid-cols-[28px_1fr] gap-4 border-t border-rule py-6 first:pt-0 first:border-t-0 last:pb-0 @tablet:grid-cols-[36px_1fr] @tablet:gap-5"
											>
												<span
													aria-hidden="true"
													className="pt-1 text-sm text-accent"
												>
													{String(i + 1).padStart(2, "0")}
												</span>
												<div>
													<h3 className="mb-2 font-display text-[24px] leading-[1.3]">
														{item.title}
													</h3>
													<Body value={item.body} />
												</div>
											</li>
										))}
									</ol>
								)}
							</div>
						);
						break;
					}
					case "valuesSection": {
						const items = visibleItems(section.items);
						content = (
							<div
								className={`mx-frame bg-sand px-stack-band py-7 @desktop:px-band @desktop:py-8${index === sections.length - 1 ? " mb-10" : ""}`}
							>
								<div
									className={`mb-5 grid gap-3 ${section.body?.length ? "@desktop:grid-cols-2 @desktop:items-end @desktop:gap-14" : ""}`}
								>
									<div>
										{section.eyebrow && (
											<Eyebrow className="mb-4 text-accent">
												{section.eyebrow}
											</Eyebrow>
										)}
										<h2 id={titleId} className={heading}>
											<Headline text={section.headline} />
										</h2>
									</div>
									<Body value={section.body} />
								</div>
								{items.length > 0 && (
									<dl className="grid gap-4 @tablet:grid-cols-[repeat(auto-fit,minmax(180px,1fr))] @desktop:gap-8">
										{items.map((item) => (
											<div
												key={item._key}
												className="border-t border-rule pt-3"
											>
												<dt className="mb-1 font-display text-[23px] leading-[1.3]">
													{item.title}
												</dt>
												<dd>
													<Body value={item.body} />
												</dd>
											</div>
										))}
									</dl>
								)}
							</div>
						);
						break;
					}
					case "givingChoicesSection":
						content = (
							<div
								className={`${width} border-t border-rule py-10 @desktop:py-14`}
							>
								<h2 id={titleId} className={heading}>
									<Headline text={section.headline} />
								</h2>
								<ul className="mt-6 grid gap-x-5 @tablet:grid-cols-2 @desktop:grid-cols-[repeat(auto-fit,minmax(165px,1fr))]">
									{section.choices?.map((choice) => {
										const nz = stegaClean(choice.country) === "NZ";
										const currency = nz ? "NZD" : "AUD";
										const frequency = stegaClean(choice.frequency);
										return (
											<li key={choice._key}>
												<NavigationLink
													href={section.donateHref}
													className="flex h-full items-center justify-between gap-3 border-t border-rule py-4 text-accent hover:underline @desktop:flex-col @desktop:items-start"
												>
													<span>
														<strong className="font-display text-xl leading-tight font-medium text-ink">
															{choice.label}
														</strong>
														<span className="mt-2 block text-sm text-muted">
															{choice.destination} ·{" "}
															{choice.amount == null
																? `Any amount in ${currency}`
																: `${currency} $${choice.amount.toLocaleString("en-AU", { minimumFractionDigits: Number.isInteger(choice.amount) ? 0 : 2 })}`}
															{frequency !== "Supporter choice" &&
																` · ${frequency}`}
														</span>
													</span>
													<Arrow />
												</NavigationLink>
											</li>
										);
									})}
								</ul>
							</div>
						);
						break;
					case "downloadListSection": {
						// Line up with the text column when the list continues it, and with
						// the full-width sections otherwise.
						const lead = sections
							.slice(0, index)
							.findLast((item) => item._type !== "downloadListSection")?._type;
						const column =
							lead === "pageTitle" || lead === "richTextSection"
								? reading
								: width;
						content = (
							<div
								className={`${column} pt-7 @desktop:pt-8${index === sections.length - 1 ? " pb-10" : ""}`}
							>
								<h2
									id={titleId}
									className="mb-2 font-display text-[25px] leading-tight tracking-[-.4px] @desktop:text-[28px]"
								>
									<Headline text={section.headline} />
								</h2>
								<Body value={section.body} />
								<DownloadList downloads={section.downloads} />
							</div>
						);
						break;
					}
					case "officeSection":
						if (!section.office) return null;
						content = (
							<div
								className={`${width} grid gap-6 pb-7 @desktop:grid-cols-2 @desktop:gap-14 @desktop:pb-9 ${sections[index - 1]?._type === "introSection" ? "" : "pt-7 @desktop:pt-9"}`}
							>
								<div>
									<h2 id={titleId} className={`${heading} mb-3`}>
										<Headline text={section.headline} />
									</h2>
									<Body value={section.body} />
								</div>
								<OfficeDetails office={section.office} />
							</div>
						);
						break;
					case "actionSection": {
						const detailed =
							section.actionTitle ||
							section.actionBody?.length ||
							section.secondaryAction?.href;
						content = (
							<div
								className={`${width} grid gap-4 py-7 @desktop:items-center @desktop:gap-12 @desktop:py-9 ${detailed ? "@desktop:grid-cols-2" : "@desktop:grid-cols-[1fr_auto]"}`}
							>
								<div>
									{section.eyebrow && (
										<Eyebrow className="mb-4 text-accent">
											{section.eyebrow}
										</Eyebrow>
									)}
									<h2 id={titleId} className={`${heading} mb-2`}>
										<Headline text={section.headline} />
									</h2>
									<Body value={section.body} />
									{Boolean(section.links?.length) && (
										<div className="mt-5 flex flex-col items-start">
											{(section.links ?? []).map((link) => (
												<Link key={link._key} link={link} />
											))}
										</div>
									)}
								</div>
								<div
									className={
										detailed
											? "self-center border-t border-rule pt-7 @desktop:border-t-0 @desktop:border-l @desktop:pt-0 @desktop:pl-12"
											: undefined
									}
								>
									{section.actionTitle && (
										<h3 className="mb-4 font-display text-[29px] leading-[1.2]">
											{section.actionTitle}
										</h3>
									)}
									<Body
										value={section.actionBody}
										className={`${bodyClass} mb-6`}
									/>
									<Link link={section.primaryAction} button />
									<Link
										link={section.secondaryAction}
										className="mt-4 flex min-h-11 items-center gap-5 text-label text-accent"
									/>
								</div>
							</div>
						);
						break;
					}
					default:
						return null;
				}
				return (
					<section
						id={id}
						key={id}
						aria-labelledby={titleId}
						className="scroll-mt-6 wrap-anywhere"
					>
						{content}
					</section>
				);
			})}
		</>
	);
}
