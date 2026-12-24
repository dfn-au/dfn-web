import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentPage } from "@/components/content-page";
import { PageViewTracker } from "@/components/page-view-tracker";
import {
	PagePreview,
	type PreviewParams,
} from "@/components/site/page-preview";
import { getCountrySite } from "@/lib/country-site";
import { sanityFetch } from "@/sanity/lib/live";
import { PAGE_QUERY, type Page, SITE_CHROME_QUERY } from "@/sanity/lib/queries";

type RouteProps = {
	params: Promise<{ slug: string }>;
	searchParams: Promise<PreviewParams>;
};

async function getPage(slug: string, stega?: false): Promise<Page | null> {
	const { data } = await sanityFetch({
		query: PAGE_QUERY,
		params: { slug, countrySite: getCountrySite() },
		stega,
	});
	return data;
}

export async function generateMetadata({
	params,
}: RouteProps): Promise<Metadata> {
	const { slug } = await params;
	const page = await getPage(slug, false);
	return page
		? {
				title: `${page.title} | Dignity Freedom Network`,
				description: page.description ?? undefined,
			}
		: {};
}

export default async function PageRoute({ params, searchParams }: RouteProps) {
	const { slug } = await params;
	const [page, { data: chrome }, options] = await Promise.all([
		getPage(slug),
		sanityFetch({
			query: SITE_CHROME_QUERY,
			params: { countrySite: getCountrySite() },
		}),
		searchParams,
	]);
	if (!page) notFound();
	return (
		<PagePreview options={options}>
			<PageViewTracker
				event="content_page_viewed"
				properties={{ slug, title: page.title ?? undefined }}
			/>
			<ContentPage page={page} chrome={chrome} />
		</PagePreview>
	);
}
