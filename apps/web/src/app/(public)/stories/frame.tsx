import type { ReactNode } from "react";
import { SiteHeader } from "@/components/homepage/site-header";
import { Footer } from "@/components/site/footer";
import {
	PagePreview,
	type PreviewParams,
} from "@/components/site/page-preview";
import { getCountrySite } from "@/lib/country-site";
import { sanityFetch } from "@/sanity/lib/live";
import { SITE_CHROME_QUERY } from "@/sanity/lib/queries";

export async function StoriesFrame({
	options,
	children,
}: {
	options: PreviewParams;
	children: ReactNode;
}) {
	const { data: chrome } = await sanityFetch({
		query: SITE_CHROME_QUERY,
		params: { countrySite: getCountrySite() },
	});
	return (
		<PagePreview options={options}>
			<div className="mx-auto max-w-[1920px] px-2.5 @desktop:px-frame">
				<SiteHeader content={chrome?.header} activePage="stories" />
			</div>
			<main id="dh-main" className="mx-auto max-w-4xl px-6 py-16 text-ink">
				{children}
			</main>
			{chrome?.footer && <Footer content={chrome.footer} homepagePath="/" />}
		</PagePreview>
	);
}
