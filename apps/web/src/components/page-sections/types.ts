import type { Page } from "@/sanity/lib/queries";

export type PageSection = NonNullable<Page["sections"]>[number];
export type SectionImage = NonNullable<
	Extract<PageSection, { _type: "introSection" }>["image"]
>;
export type SectionLink = NonNullable<
	Extract<PageSection, { _type: "actionSection" }>["primaryAction"]
>;
export type SectionBody = NonNullable<
	Extract<PageSection, { _type: "richTextSection" }>["body"]
>;
