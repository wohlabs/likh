// Glass: see-through, light-catching material for things that float over the page (tab bar, top bar,
// search). Never for covers, notes or charts: those stay solid so they're easy to read.
// - iOS 26+: Apple's Liquid Glass (expo-glass-effect), in likh's own light/dark, not the phone's.
// - web: a CSS version: blur, a bit more colour from what's behind, a bright top edge and a soft sheen.
// - everywhere else, or with glass off: the solid look the bar had before (`solid`).
import { NATIVE_GLASS } from "@/components/glassSupport";
import { Scheme } from "@/components/brand";
import { useTheme } from "@/context/ThemeContext";
import { GlassView } from "expo-glass-effect";
import React from "react";
import { Platform, StyleProp, StyleSheet, View, ViewProps, ViewStyle } from "react-native";

/**
 * How see-through it is. "bar" for bars over moving content; "panel" for small things you read on top of,
 * like menus: about as clear, but blurred harder so text stays easy to read. "header" (the top bar) and
 * "results" (search results under it) lie over whole lines of text: nearly solid, so they read well even when
 * the browser skips the blur.
 */
export type GlassStrength = "bar" | "panel" | "header" | "results";

const WEB: Record<Scheme, Record<GlassStrength, ViewStyle>> = {
	dark: {
		bar: {
			backgroundColor: "rgba(32,32,32,0.42)",
			borderColor: "rgba(255,255,255,0.13)",
			backdropFilter: "blur(22px) saturate(180%)",
			boxShadow: "inset 0 1px 0 rgba(255,255,255,0.16), inset 0 -1px 0 rgba(255,255,255,0.04), 0 18px 44px -14px rgba(0,0,0,0.75)",
			backgroundImage: "linear-gradient(160deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 38%, rgba(255,255,255,0) 60%)",
		} as ViewStyle,
		panel: {
			backgroundColor: "rgba(28,28,28,0.5)",
			borderColor: "rgba(255,255,255,0.13)",
			// a heavier blur than the bars, so what's behind turns to soft colour and the text stays easy to read
			backdropFilter: "blur(36px) saturate(180%)",
			boxShadow: "inset 0 1px 0 rgba(255,255,255,0.16), 0 30px 60px -20px rgba(0,0,0,0.8)",
			backgroundImage: "linear-gradient(160deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 45%)",
		} as ViewStyle,
		header: {
			backgroundColor: "rgba(22,22,22,0.95)",
			borderColor: "rgba(255,255,255,0.10)",
			backdropFilter: "blur(22px)",
			boxShadow: "0 10px 28px -16px rgba(0,0,0,0.7)",
		} as ViewStyle,
		results: {
			backgroundColor: "rgba(28,28,28,0.96)",
			borderColor: "rgba(255,255,255,0.13)",
			backdropFilter: "blur(36px)",
			boxShadow: "0 30px 60px -20px rgba(0,0,0,0.8)",
		} as ViewStyle,
	},
	light: {
		bar: {
			backgroundColor: "rgba(255,255,255,0.48)",
			borderColor: "rgba(255,255,255,0.85)",
			backdropFilter: "blur(22px) saturate(180%)",
			boxShadow: "inset 0 1px 0 rgba(255,255,255,0.9), 0 0 0 1px rgba(26,25,23,0.06), 0 18px 40px -16px rgba(26,25,23,0.28)",
			backgroundImage: "linear-gradient(160deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.1) 40%, rgba(255,255,255,0) 60%)",
		} as ViewStyle,
		panel: {
			backgroundColor: "rgba(255,255,255,0.52)",
			borderColor: "rgba(255,255,255,0.85)",
			backdropFilter: "blur(36px) saturate(180%)",
			boxShadow: "inset 0 1px 0 rgba(255,255,255,0.9), 0 0 0 1px rgba(26,25,23,0.07), 0 30px 60px -24px rgba(26,25,23,0.3)",
			backgroundImage: "linear-gradient(160deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 45%)",
		} as ViewStyle,
		header: {
			backgroundColor: "rgba(250,248,244,0.95)",
			borderColor: "rgba(26,25,23,0.10)",
			backdropFilter: "blur(22px)",
			boxShadow: "0 10px 28px -18px rgba(26,25,23,0.25)",
		} as ViewStyle,
		results: {
			backgroundColor: "rgba(255,255,255,0.97)",
			borderColor: "rgba(26,25,23,0.10)",
			backdropFilter: "blur(36px)",
			boxShadow: "0 30px 60px -24px rgba(26,25,23,0.3)",
		} as ViewStyle,
	},
};

export function Glass({ solid, strength = "bar", interactive, style, children, ...rest }: ViewProps & {
	/** the look when glass is off or can't be drawn */
	solid: ViewStyle;
	strength?: GlassStrength;
	/** iOS: the glass reacts to touch (for bars of buttons) */
	interactive?: boolean;
	style?: StyleProp<ViewStyle>;
})
{
	const { glassOn, scheme } = useTheme();

	if (glassOn && NATIVE_GLASS)
	{
		return (
			<GlassView {...rest} glassEffectStyle="regular" isInteractive={interactive} colorScheme={scheme} style={style}>
				{children}
			</GlassView>
		);
	}
	if (glassOn && Platform.OS === "web")
	{
		// The blur sits on its own layer behind the content, not on the element holding it. A browser won't let
		// anything inside a blurring element blur the page behind it, and the search results live inside the top bar.
		const { box, layer } = splitForLayer(StyleSheet.flatten([solid, style]) ?? {});
		return (
			<View {...rest} style={box}>
				<View pointerEvents="none" style={[layer, WEB[scheme][strength]]} />
				{children}
			</View>
		);
	}
	return <View {...rest} style={[solid, style]}>{children}</View>;
}

/** A field sitting on glass (the search box in the top bar): a light wash instead of a solid panel. */
export const glassField = (scheme: Scheme): ViewStyle => scheme === "dark"
	? { backgroundColor: "rgba(255,255,255,0.07)", borderColor: "rgba(255,255,255,0.10)" }
	: { backgroundColor: "rgba(255,255,255,0.55)", borderColor: "rgba(26,25,23,0.08)" };

const side = (v: unknown) => (typeof v === "number" ? v : 0);

/**
 * Turns one style into the holder (layout, padding, radius; no surface) and the glass layer filling it.
 * The holder's border becomes padding of the same size, and the layer draws that border, so the layout
 * doesn't move and nothing is clipped by the holder's `overflow: hidden`.
 */
function splitForLayer(st: ViewStyle): { box: ViewStyle; layer: ViewStyle }
{
	const bw = st.borderWidth ?? 1; // glass always has an edge
	const b = { top: st.borderTopWidth ?? bw, right: st.borderRightWidth ?? bw, bottom: st.borderBottomWidth ?? bw, left: st.borderLeftWidth ?? bw };
	const pad = (one: unknown, axis: unknown) => side(one ?? axis ?? st.padding);
	const {
		backgroundColor: _bg, borderColor: _bc, borderWidth: _bw, borderTopWidth: _bt, borderRightWidth: _br, borderBottomWidth: _bb, borderLeftWidth: _bl,
		boxShadow: _sh, backdropFilter: _bf, padding: _p, paddingHorizontal: _ph, paddingVertical: _pv, paddingTop: _pt, paddingRight: _pr, paddingBottom: _pb, paddingLeft: _pl,
		...box
	} = st as ViewStyle & { boxShadow?: unknown; backdropFilter?: unknown };
	return {
		box: {
			...box,
			paddingTop: pad(st.paddingTop, st.paddingVertical) + b.top,
			paddingBottom: pad(st.paddingBottom, st.paddingVertical) + b.bottom,
			paddingLeft: pad(st.paddingLeft, st.paddingHorizontal) + b.left,
			paddingRight: pad(st.paddingRight, st.paddingHorizontal) + b.right,
		},
		layer: {
			position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: st.borderRadius, // first child, so the content paints over it
			borderTopWidth: b.top, borderRightWidth: b.right, borderBottomWidth: b.bottom, borderLeftWidth: b.left,
		},
	};
}
