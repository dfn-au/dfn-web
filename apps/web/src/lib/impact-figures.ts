/**
 * What an impact figure is evidence of. The public label travels with each
 * figure, so research about the need is never read as a result of DFN's work,
 * whichever page or heading shows it.
 */
export const IMPACT_FIGURE_KINDS = [
	{
		value: "need",
		title: "Evidence of need",
		description: "Research about the problem DFN's work responds to.",
	},
	{
		value: "result",
		title: "DFN result",
		description: "An outcome DFN can attribute to its own work.",
	},
] as const;

export type ImpactFigureKind = (typeof IMPACT_FIGURE_KINDS)[number]["value"];

export function impactFigureKindLabel(kind: string | null | undefined) {
	return IMPACT_FIGURE_KINDS.find((option) => option.value === kind)?.title;
}
