// likh 2.0 brand pieces: palette (dark + light), type helper, wordmark, pill button.
import { Feather } from "@expo/vector-icons";
import React from "react";
import { AccessibilityRole, ActivityIndicator, Platform, Pressable, Text, TextStyle, ViewStyle } from "react-native";

// Two palettes with the same keys. `C` always reads the active one (see setPalette),
// so components just use C.ink, C.text… and get the right colour after a theme switch.
const DARK = {
	ink: "#141414", // page
	panel: "#1E1E1E",
	panel2: "#272727",
	line: "#2F2F2F",
	lineStrong: "#4A4842",
	text: "#F4F1EA",
	muted: "#A19E97",
	soft: "#D4D0C7", // lighter body text
	softer: "#B9B5AC", // small text inside the landing page's mock-ups
	dark: "#141414", // text on yellow (accent) surfaces, in both themes
	onText: "#141414", // text on surfaces filled with C.text (selected chips, default buttons)
	accent: "#F8E04E", // highlighter yellow, as a fill
	accentInk: "#F8E04E", // yellow as text, icon or border colour (darker in light mode so it reads)
	error: "#F28B82",
	onError: "#141414", // text on error-filled buttons
	bar: "rgba(30,30,30,0.94)", // floating tab bar
	countOnText: "#5A5750", // small counts inside a selected chip
	dots: "rgba(255,255,255,0.09)", // landing halftone
};

const LIGHT: typeof DARK = {
	ink: "#F7F5F0", // warm paper
	panel: "#FFFFFF",
	panel2: "#EFECE6",
	line: "#E4E0D7",
	lineStrong: "#CBC5B9",
	text: "#1A1917",
	muted: "#6B675F",
	soft: "#3B3934",
	softer: "#57534C",
	dark: "#141414",
	onText: "#F7F5F0",
	accent: "#F8E04E",
	accentInk: "#7A6200",
	error: "#C2382D",
	onError: "#FFFFFF",
	bar: "rgba(255,255,255,0.94)",
	countOnText: "#B9B4A9",
	dots: "rgba(20,20,20,0.07)",
};

export type Palette = typeof DARK;
export type Scheme = "dark" | "light";
export const PALETTES: Record<Scheme, Palette> = { dark: DARK, light: LIGHT };

let active: Palette = DARK;
let activeScheme: Scheme = "dark";

// While the build draws pages into the HTML, no theme is known yet: use the CSS variables (app/+html.tsx)
const drawingHtml = Platform.OS === "web" && typeof window === "undefined";

export const C = {} as Palette;
for (const key of Object.keys(DARK) as (keyof Palette)[])
	Object.defineProperty(C, key, { get: () => (drawingHtml ? `var(--c-${key})` : active[key]), enumerable: true });

export const currentScheme = () => activeScheme;

/**
 * Background for something that also has a hover colour. On web the colour comes from a class
 * (bg-[var(--c-…)]) so `hover:` can override it; an inline style would always win.
 * Elsewhere there is no hover, so it's inline. Use with className `bg-[var(--c-<key>)]`.
 */
export const hoverableBg = (key: keyof Palette): ViewStyle => (Platform.OS === "web" ? {} : { backgroundColor: C[key] });

/** Switch the palette. On web it also sets CSS variables (--c-ink, --c-panel…) for hover classes and the page. */
export function setPalette(scheme: Scheme)
{
	activeScheme = scheme;
	active = PALETTES[scheme];
	if (typeof document !== "undefined")
	{
		const root = document.documentElement;
		(Object.keys(active) as (keyof Palette)[]).forEach((k) => root.style.setProperty(`--c-${k}`, active[k]));
		root.style.colorScheme = scheme;
		document.body && (document.body.style.backgroundColor = active.ink);
		document.querySelector('meta[name="theme-color"]')?.setAttribute("content", active.ink);
	}
}

export const F = {
	regular: "Outfit_400Regular",
	medium: "Outfit_500Medium",
	semibold: "Outfit_600SemiBold",
	bold: "Outfit_700Bold",
	xbold: "Outfit_800ExtraBold",
};

/** Text style in the brand voice: Outfit, lowercase. */
export const t = (font: keyof typeof F, size: number, color: string, extra: TextStyle = {}): TextStyle => ({
	fontFamily: F[font],
	fontSize: size,
	color,
	textTransform: "lowercase",
	...extra,
});

export const tilt = (deg: number): ViewStyle & TextStyle => ({ transform: [{ rotate: `${deg}deg` }] }) as ViewStyle & TextStyle;

export function Wordmark({ size, onPress, align = "start", accessibilityRole }: { size: number; onPress?: () => void; align?: "start" | "center"; accessibilityRole?: AccessibilityRole })
{
	const mark = (
		<Text accessibilityRole={accessibilityRole} style={t("xbold", size, C.text, { letterSpacing: -size * 0.04 })}>
			likh<Text style={{ color: C.accent }}>.</Text>
		</Text>
	);
	if (!onPress) return mark;
	return (
		<Pressable accessibilityRole="link" accessibilityLabel="likh home" onPress={onPress} hitSlop={{ top: 6, bottom: 6 }} className={`hit-y-6 ${align === "center" ? "self-center" : "self-start"} hover:opacity-80`}>
			{mark}
		</Pressable>
	);
}

/** Yellow tilted highlight block, as on the landing headline. */
export function Highlight({ children, size, align = "start" }: { children: string; size: number; align?: "start" | "center" })
{
	return (
		<Text
			style={[
				t("xbold", size, C.dark, { letterSpacing: -size * 0.035, lineHeight: size * 1.1 }),
				{ backgroundColor: C.accent, paddingHorizontal: size * 0.22, borderRadius: size * 0.18, alignSelf: align === "center" ? "center" : "flex-start", overflow: "hidden" },
				tilt(-2),
			]}
		>
			{children}
		</Text>
	);
}

export function Button({
	label, onPress, bg, fg, icon, size = "md", loading, disabled, full,
}: {
	label: string; onPress: () => void; bg?: string; fg?: string; icon?: keyof typeof Feather.glyphMap;
	size?: "md" | "lg"; loading?: boolean; disabled?: boolean; full?: boolean;
})
{
	bg ??= C.text;
	fg ??= bg === C.text ? C.onText : C.dark;
	const lg = size === "lg";
	const off = disabled || loading;
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			accessibilityState={{ disabled: !!off, busy: !!loading }}
			onPress={off ? undefined : onPress}
			className={`flex-row items-center justify-center gap-2 rounded-full ${off ? "" : "hover:opacity-90 active:opacity-75"}`}
			style={{
				backgroundColor: bg,
				paddingHorizontal: lg ? 26 : 18,
				paddingVertical: lg ? 15 : 10,
				...(off && { opacity: 0.6 }),
				alignSelf: full ? "stretch" : "flex-start",
			}}
		>
			{loading ? <ActivityIndicator size="small" color={fg} /> : icon && <Feather name={icon} size={lg ? 18 : 15} color={fg} />}
			<Text style={t("semibold", lg ? 17 : 15, fg)}>{label}</Text>
		</Pressable>
	);
}
