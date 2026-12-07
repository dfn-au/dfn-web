// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { SignupFrame } from "./signup-frame";

it("fits the signup and confirmation to heights reported by the embedded form", async () => {
	vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
	vi.useFakeTimers();
	const container = document.body.appendChild(document.createElement("div"));
	const root = createRoot(container);
	const origin = "https://www.fundraiz.ai";
	try {
		await act(() =>
			root.render(<SignupFrame src={`${origin}/cf/test`} widgetId="test" />),
		);
		const frame = container.querySelector("iframe");
		if (!frame) throw new Error("Missing signup iframe");
		expect(frame.classList.contains("invisible")).toBe(true);
		const resize = (
			type: string,
			height: number,
			source = frame.contentWindow,
		) =>
			act(() => {
				window.dispatchEvent(
					new MessageEvent("message", {
						data: { type, token: "test", height },
						origin,
						source,
					}),
				);
			});
		await resize("fundraiz-cf-resize", 366, window);
		expect(frame.style.height).toBe("");
		await resize("fundraiz-cf-resize", 98);
		expect(frame.classList.contains("invisible")).toBe(true);
		await resize("fundraiz-cf-resize", 366);
		expect(frame.style.height).toBe("366px");
		expect(frame.classList.contains("invisible")).toBe(false);
		expect(container.querySelector('[role="status"]')).toBeNull();
		await resize("fundraiz-cf-submitted", 280);
		expect(frame.style.height).toBe("280px");
		await act(() =>
			root.render(
				<SignupFrame
					key="unavailable"
					src={`${origin}/cf/unavailable`}
					widgetId="unavailable"
				/>,
			),
		);
		await act(() => vi.advanceTimersByTime(8000));
		expect(
			container.querySelector("iframe")?.classList.contains("invisible"),
		).toBe(false);
		expect(container.querySelector('[role="status"]')).toBeNull();
	} finally {
		await act(() => root.unmount());
		container.remove();
		vi.useRealTimers();
		vi.unstubAllGlobals();
	}
});
