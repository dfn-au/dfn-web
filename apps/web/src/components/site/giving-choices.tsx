import { stegaClean } from "next-sanity";
import type { PageSection } from "../page-sections/types";
import { NavigationLink } from "./navigation-link";
import { Arrow } from "./primitives";

type Choices = Extract<
	PageSection,
	{ _type: "givingChoicesSection" }
>["choices"];
export function GivingChoices({
	choices,
	href,
}: {
	choices: Choices;
	href: string;
}) {
	if (!choices?.length) return null;
	return (
		<ul className="mt-6 grid gap-x-5 @tablet:grid-cols-2 @desktop:grid-cols-[repeat(auto-fit,minmax(165px,1fr))]">
			{choices?.map((choice) => {
				const nz = stegaClean(choice.country) === "NZ";
				const currency = nz ? "NZD" : "AUD";
				const frequency = stegaClean(choice.frequency);
				return (
					<li key={choice._key}>
						<NavigationLink
							href={href}
							className="flex h-full items-center justify-between gap-3 border-t border-rule py-4 text-accent hover:underline @desktop:flex-col @desktop:items-start"
						>
							<span>
								<strong className="font-display text-xl leading-tight font-medium text-ink">
									{choice.label}
								</strong>
								<span className="mt-2 block text-sm text-balance text-muted">
									{choice.destination} ·{" "}
									{choice.amount == null
										? `Any amount in ${currency}`
										: `${currency} $${choice.amount.toLocaleString("en-AU", { minimumFractionDigits: Number.isInteger(choice.amount) ? 0 : 2 })}`}
									{frequency !== "Supporter choice" && ` · ${frequency}`}
								</span>
							</span>
							<Arrow />
						</NavigationLink>
					</li>
				);
			})}
		</ul>
	);
}
