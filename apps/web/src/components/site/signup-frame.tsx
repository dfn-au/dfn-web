"use client";

import { useEffect, useRef, useState } from "react";

export function SignupFrame({
	src,
	widgetId,
}: {
	src: string;
	widgetId: string;
}) {
	const frame = useRef<HTMLIFrameElement>(null);
	const [height, setHeight] = useState<number>();
	useEffect(() => {
		const origin = new URL(src).origin;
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
				setHeight(Math.ceil(message.height));
			}
		}
		window.addEventListener("message", resize);
		return () => window.removeEventListener("message", resize);
	}, [src, widgetId]);

	return (
		<iframe
			ref={frame}
			src={src}
			title="Newsletter signup"
			loading="lazy"
			className="block h-[390px] w-full border-0 bg-page scheme-light"
			style={{ height }}
		/>
	);
}
