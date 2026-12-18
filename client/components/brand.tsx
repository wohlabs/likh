// likh 2.0 brand pieces shared by the dark pages (auth, 404, privacy…):
// palette, type helper, wordmark, pill button.
// The landing page (components/landing/Landing.tsx) still has its own copy of the palette and helpers.
import { Feather } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, Pressable, Text, TextStyle, ViewStyle } from "react-native";

export const C = {
	ink: "#141414", // page
	panel: "#1E1E1E",
	panel2: "#272727",
	line: "#2F2F2F",
	lineStrong: "#4A4842",
	text: "#F4F1EA",
	muted: "#A19E97",
	soft: "#D4D0C7", // lighter body text
	dark: "#141414", // text on light surfaces
	accent: "#F8E04E", // highlighter yellow
	error: "#F28B82",
};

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

export function Wordmark({ size, onPress, align = "start" }: { size: number; onPress?: () => void; align?: "start" | "center" })
{
	const mark = (
		<Text style={t("xbold", size, C.text, { letterSpacing: -size * 0.04 })}>
			likh<Text style={{ color: C.accent }}>.</Text>
		</Text>
	);
	if (!onPress) return mark;
	return (
		<Pressable accessibilityRole="link" accessibilityLabel="likh home" onPress={onPress} className={`${align === "center" ? "self-center" : "self-start"} hover:opacity-80`}>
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
	label, onPress, bg = C.text, fg = C.dark, icon, size = "md", loading, disabled, full,
}: {
	label: string; onPress: () => void; bg?: string; fg?: string; icon?: keyof typeof Feather.glyphMap;
	size?: "md" | "lg"; loading?: boolean; disabled?: boolean; full?: boolean;
})
{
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
				opacity: off ? 0.6 : 1,
				alignSelf: full ? "stretch" : "flex-start",
			}}
		>
			{loading ? <ActivityIndicator size="small" color={fg} /> : icon && <Feather name={icon} size={lg ? 18 : 15} color={fg} />}
			<Text style={t("semibold", lg ? 17 : 15, fg)}>{label}</Text>
		</Pressable>
	);
}
