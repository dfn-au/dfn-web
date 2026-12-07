"use client";

import { useEffect, useRef, useState } from "react";

// The hosted widget reports its white loading panel as 98px on both mobile and desktop.
const loadingPanelHeight = 98;

export function SignupFrame({
	src,
	widgetId,
}: {
	src: string;
	widgetId: string;
}) {
	const frame = useRef<HTMLIFrameElement>(null);
	const [height, setHeight] = useState<number>();
	const [showFallback, setShowFallback] = useState(false);
	const visible = height !== undefined || showFallback;
	useEffect(() => {
		const origin = new URL(src).origin;
		// An unavailable widget or a missed resize message must still be visible.
		const fallback = window.setTimeout(() => setShowFallback(true), 8000);
		function resize(event: MessageEvent) {
			if (
				event.origin !== origin ||
				event.source !== frame.current?.contentWindow
			) {
				return;
			}
			const message = event.data;
			if (
				message?.token === widgetId &&
				(message.type === "fundraiz-cf-resize" ||
					message.type === "fundraiz-cf-submitted") &&
				Number.isFinite(message.height) &&
				message.height > 0
			) {
				const next = Math.ceil(message.height);
				setHeight((previous) =>
					previous === undefined && next === loadingPanelHeight
						? undefined
						: next,
				);
			}
		}
		window.addEventListener("message", resize);
		return () => {
			window.clearTimeout(fallback);
			window.removeEventListener("message", resize);
		};
	}, [src, widgetId]);

	return (
		<div className="@container relative">
			{!visible && (
				<p
					role="status"
					className="absolute inset-0 grid place-items-center text-sm text-muted"
				>
					Loading signup form…
				</p>
			)}
			<iframe
				ref={frame}
				src={src}
				title="Newsletter signup"
				loading="eager"
				className={`block h-[366px] w-full border-0 bg-page scheme-light @min-[640px]:h-[302px] ${visible ? "" : "invisible"}`}
				style={{ height }}
			/>
		</div>
	);
}
