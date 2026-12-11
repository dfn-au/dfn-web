import type { SchemaTypeDefinition } from "sanity";
import { homePage } from "./documents/homePage";
import { impactFigure } from "./documents/impactFigure";
import { page } from "./documents/page";
import { blockContent } from "./objects/blockContent";
import { homepageObjects } from "./objects/homepage";
import { pageSections } from "./objects/pageSections";

export const schema: { types: SchemaTypeDefinition[] } = {
	types: [
		homePage,
		page,
		impactFigure,
		blockContent,
		...homepageObjects,
		...pageSections,
	],
};
