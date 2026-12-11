import { stegaClean } from "next-sanity";
import { ImpactFigures } from "@/components/page-sections/impact-figures";
import { Footer } from "@/components/site/footer";
import { Hero } from "@/components/site/hero";
import { Involvement } from "@/components/site/involvement";
import { Headline } from "@/components/site/primitives";
import {
	Enterprise,
	Evidence,
	Introduction,
	Programme,
} from "@/components/site/programmes";
import { Signup } from "@/components/site/signup";
import { areaAnchor, type HomepageContent } from "./content";
import { SiteHeader } from "./site-header";

export function Homepage({ content }: { content: HomepageContent }) {
	const areas = content.areas ?? [];
	let photographIndex = 0;
	return (
		<>
			{content.hero && (
				<Hero
					content={content.hero}
					headerElement={<SiteHeader content={content.header} overlay />}
				/>
			)}
			<main id="dh-main">
				{content.introduction && (
					<Introduction
						content={content.introduction}
						areas={areas.map((area) => ({
							id: areaAnchor(area),
							label: area.label,
						}))}
					/>
				)}
				{areas.map((area, index) => {
					const number = String(index + 1).padStart(2, "0");
					if (stegaClean(area.contentType) === "pathways") {
						return (
							<Enterprise
								key={area._key}
								id={areaAnchor(area)}
								number={number}
								content={area}
								href="#"
							/>
						);
					}
					const position = photographIndex++;
					return (
						<Programme
							key={area._key}
							id={areaAnchor(area)}
							number={number}
							label={area.label}
							title={<Headline text={area.headline} />}
							body={area.body ?? []}
							photograph={area.photograph}
							alt={area.photograph?.alt ?? ""}
							href="#"
							linkLabel={area.actionLabel}
							framed={position === 0}
							imageRight={position % 2 === 1}
							crop={
								position === 0
									? "object-[center_52%]"
									: position === 1
										? "object-[center_45%]"
										: "object-[42%_38%]"
							}
						/>
					);
				})}
				{content.impact && (
					<section
						id="dh-impact"
						aria-labelledby="dh-impact-title"
						className="mb-12 @desktop:mb-section"
					>
						<ImpactFigures content={content.impact} titleId="dh-impact-title" />
					</section>
				)}
				{content.featuredExample && (
					<Evidence content={content.featuredExample} href="#" />
				)}
				{content.involvement && <Involvement content={content.involvement} />}
				{content.signup && <Signup content={content.signup} />}
			</main>
			{content.footer && <Footer content={content.footer} />}
		</>
	);
}
