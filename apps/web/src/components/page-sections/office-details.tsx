import { stegaClean } from "next-sanity";
import { RichTextBody } from "@/components/homepage/rich-text-body";
import { DesignLink } from "@/components/site/primitives";
import type { PageSection } from "./types";

type Office = NonNullable<
	Extract<PageSection, { _type: "officeSection" }>["office"]
>;

const row =
	"grid grid-cols-[72px_1fr] items-baseline gap-4 border-b border-rule py-2";
const link =
	"inline-flex min-h-11 items-center font-display text-[23px] leading-[1.3] text-accent wrap-anywhere";

export function OfficeDetails({ office }: { office: Office }) {
	return (
		<address className="self-start border-t border-rule not-italic">
			<dl>
				{office.phone && office.tel && (
					<div className={row}>
						<dt className="text-sm text-muted">Phone</dt>
						<dd>
							<DesignLink
								href={`tel:${stegaClean(office.tel)}`}
								className={link}
							>
								{office.phone}
							</DesignLink>
						</dd>
					</div>
				)}
				{office.email && (
					<div className={row}>
						<dt className="text-sm text-muted">Email</dt>
						<dd>
							<DesignLink
								href={`mailto:${stegaClean(office.email)}`}
								className={link}
							>
								{office.email}
							</DesignLink>
						</dd>
					</div>
				)}
				{Boolean(office.address?.length) && (
					<div className={row}>
						<dt className="text-sm text-muted">Post</dt>
						<dd className="py-2.5 text-copy [&_p:last-child]:mb-0">
							<RichTextBody value={office.address} variant="address" />
						</dd>
					</div>
				)}
			</dl>
		</address>
	);
}
