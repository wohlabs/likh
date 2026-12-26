// The web's small stand-in for react-native-reanimated. See index.tsx.
import { ComponentType, Ref, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { Easing, Text as RNText, TextProps, TextStyle, View as RNView, ViewProps, ViewStyle } from "react-native";
import { COVER_ID } from "@/components/StaticPage.web";
import { SharedValue, track } from "./engine";

export { interpolateColor, withDelay, withRepeat, withSequence, withSpring, withTiming } from "./engine";
export { Easing };

const onServer = typeof window === "undefined";
const useBeforePaint = onServer ? useEffect : useLayoutEffect;
const prefersLess = () => !onServer && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function useReducedMotion() { return useState(prefersLess)[0]; }
export const ReduceMotion = { System: "system" } as const;

// ---------- values and styles ----------

export function useSharedValue(initial: number)
{
	const [value] = useState(() => new SharedValue(initial));
	useEffect(() => () => value.stop(), [value]);
	return value;
}

type Moving = { read: () => ViewStyle };
const isMoving = (style: unknown): style is Moving => !!style && typeof (style as Moving).read === "function";

/** Give the result to an Animated component: it follows the shared values without re-rendering. */
export function useAnimatedStyle(read: () => ViewStyle): ViewStyle
{
	return { read } as Moving as ViewStyle;
}

type Transform = Record<string, string | number>;
const px = (value: string | number) => (typeof value === "number" ? `${value}px` : value);

function apply(el: HTMLElement, style: ViewStyle)
{
	for (const [key, value] of Object.entries(style))
	{
		const css = key === "transform"
			? (value as Transform[]).map((part) => Object.entries(part).map(([name, x]) => `${name}(${name.startsWith("translate") ? px(x) : x})`).join(" ")).join(" ")
			: String(value);
		(el.style as unknown as Record<string, string>)[key] = css;
	}
}

// ---------- entering, leaving, resizing ----------

class Fade
{
	constructor(readonly from: string, readonly ms = 300, readonly wait = 0) {}
	duration(ms: number) { return new Fade(this.from, ms, this.wait); }
	delay(wait: number) { return new Fade(this.from, this.ms, wait); }
	/** always follows the visitor's setting here */
	reduceMotion(_: string) { return this as Fade; }
	play(el: HTMLElement, leaving = false)
	{
		const away = { opacity: 0, transform: this.from };
		return el.animate(leaving ? [{}, away] : [away, {}], { duration: this.ms, delay: this.wait, easing: "linear", fill: leaving ? "forwards" : "backwards" });
	}
}
export const FadeIn = new Fade("none");
export const FadeOut = new Fade("none");
export const FadeInDown = new Fade("translateY(25px)");
export const FadeInLeft = new Fade("translateX(-25px)");
export const FadeInRight = new Fade("translateX(25px)");
export const LinearTransition = new Fade("none"); // only its duration is used: how long a resize takes

type Motion = { entering?: Fade; exiting?: Fade; layout?: Fade };

function animated<P extends { style?: unknown }>(Component: ComponentType<P & { ref?: Ref<unknown> }>)
{
	return function Animated({ entering, exiting, layout, style, ref, ...props }: P & Motion & { ref?: Ref<unknown> })
	{
		const node = useRef<HTMLElement>(null);
		useImperativeHandle(ref, () => node.current, []);
		const all = [style].flat(3);
		const moving = all.filter(isMoving);
		const latest = useRef(moving);
		latest.current = moving;

		// follow the shared values the styles read, writing straight to the element
		useBeforePaint(() =>
		{
			const { used } = track(() => latest.current.forEach((m) => m.read()));
			const update = () => node.current && latest.current.forEach((m) => apply(node.current!, m.read()));
			update();
			used.forEach((value) => value.listeners.add(update));
			return () => used.forEach((value) => value.listeners.delete(update));
		});

		// coming and going. A leaving element is already gone for React, so a copy fades out in its place.
		const motion = useRef({ entering, exiting });
		motion.current = { entering, exiting };
		useBeforePaint(() =>
		{
			const el = node.current;
			if (!el || prefersLess()) return;
			// already showing, as the page in the HTML: don't fade it in a second time
			if (!document.getElementById(COVER_ID)) motion.current.entering?.play(el);
			return () =>
			{
				const { exiting: leave } = motion.current;
				if (!leave || !el.parentElement) return;
				const copy = el.cloneNode(true) as HTMLElement;
				Object.assign(copy.style, { position: "absolute", top: `${el.offsetTop}px`, left: `${el.offsetLeft}px`, width: `${el.offsetWidth}px`, pointerEvents: "none" });
				copy.setAttribute("aria-hidden", "true");
				copy.removeAttribute("role");
				el.parentElement.appendChild(copy);
				leave.play(copy, true).finished.finally(() => copy.remove());
			};
		}, []);

		// growing and shrinking smoothly when the content changes
		const size = useRef<{ height?: number; running?: globalThis.Animation }>({});
		useBeforePaint(() =>
		{
			const el = node.current;
			if (!layout || !el) return;
			const { running } = size.current;
			const shown = running?.playState === "running" ? el.offsetHeight : size.current.height;
			const target = running?.playState === "running" ? (running.cancel(), el.offsetHeight) : el.offsetHeight;
			size.current = { height: target };
			if (shown === undefined || shown === target || prefersLess()) return;
			size.current.running = el.animate([{ height: `${shown}px` }, { height: `${target}px` }], { duration: layout.ms, easing: "linear" });
		});

		const still = all.map((s) => (isMoving(s) ? s.read() : s));
		return <Component {...(props as unknown as P)} ref={node} style={still} />;
	};
}

const Animated = {
	View: animated<ViewProps>(RNView as unknown as ComponentType<ViewProps>),
	Text: animated<TextProps & { style?: TextStyle }>(RNText as unknown as ComponentType<TextProps & { style?: TextStyle }>),
};
export default Animated;
