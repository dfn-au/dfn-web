import type { ReactNode } from "react";
import {
	resolveBodyPreview,
	resolveBrandPreview,
	resolveHeadingPreview,
	resolveIconPreview,
	resolveLabelPreview,
	resolveLogoPreview,
} from "@/components/site/brand-preview";
import { PalettePreview } from "@/components/site/palette-preview";
import { resolvePalette } from "@/components/site/palettes";
export type PreviewParams = {
	variant?: string | string[];
	clean?: string | string[];
	brand?: string | string[];
	headings?: string | string[];
	body?: string | string[];
	logo?: string | string[];
	labels?: string | string[];
	icons?: string | string[];
};
export function PagePreview({
	options,
	children,
}: {
	options: PreviewParams;
	children: ReactNode;
}) {
	const { variant, clean, brand, headings, body, logo, labels, icons } =
		options;
	return (
		<PalettePreview
			initialPalette={resolvePalette(variant)}
			showControls={clean !== "1"}
			initialBrandPreview={resolveBrandPreview(brand)}
			initialHeadingPreview={resolveHeadingPreview(headings)}
			initialBodyPreview={resolveBodyPreview(body)}
			initialLogoPreview={resolveLogoPreview(logo)}
			initialLabelPreview={resolveLabelPreview(labels)}
			initialIconPreview={resolveIconPreview(icons)}
		>
			{children}
		</PalettePreview>
	);
}
