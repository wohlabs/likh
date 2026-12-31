// Version B's first screen: one centred ask (just an email) with pieces of likh floating around it,
// a note, tags, a saved screenshot, a recap, the notes chart. The stickers keep their own colours in both themes.
import { C, t, tilt } from "@/components/brand";
import { Feather } from "@expo/vector-icons";
import React, { forwardRef, useEffect } from "react";
import { Image, Pressable, Text, useWindowDimensions, View, ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";
import WaitlistForm, { WaitlistFormHandle } from "./WaitlistForm";

const S = { paper: "#F4F1EA", ink: "#141414", soft: "#57534C", pink: "#F2A7C9", blue: "#2D3F73", beige: "#E4DCC6", recap: "#4A4740", accent: "#F8E04E", term: "#101113" };

const shadow = { boxShadow: "0 18px 40px -18px rgba(0,0,0,0.45)" } as object;

/** Drifts gently up and down. */
function Float({ children, style, delay = 0, angle = 0 }: { children: React.ReactNode; style: ViewStyle; delay?: number; angle?: number })
{
	const reduce = useReducedMotion();
	const p = useSharedValue(0);
	useEffect(() =>
	{
		if (reduce) return;
		p.value = withDelay(delay, withRepeat(withTiming(1, { duration: 3200 + delay, easing: Easing.inOut(Easing.sin) }), -1, true));
	}, [reduce, delay, p]);
	const drift = useAnimatedStyle(() => ({ transform: [{ translateY: -10 * p.value }, { rotate: `${angle}deg` }] }));
	return <Animated.View pointerEvents="none" aria-hidden style={[{ position: "absolute" }, style, drift]}>{children}</Animated.View>;
}

// a note on its timeline: the day, the line, then the note
function NoteSticker()
{
	return (
		<View className="rounded-2xl flex-row overflow-hidden" style={[{ width: 244, paddingHorizontal: 14, gap: 9, backgroundColor: S.paper }, shadow]}>
			<View className="items-end" style={{ paddingTop: 13 }}>
				<Text style={t("xbold", 20, S.ink, { letterSpacing: -0.6, lineHeight: 22 })}>27</Text>
				<Text style={t("medium", 11, S.soft)}>nov</Text>
			</View>
			<View style={{ width: 18 }}>
				<View style={{ position: "absolute", left: 8, top: 0, bottom: 0, width: 2, backgroundColor: "#CBC5B9" }} />
				<View className="items-center justify-center" style={{ marginTop: 15, width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: S.ink, backgroundColor: S.paper }}>
					<View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: S.accent }} />
				</View>
			</View>
			<View className="flex-1" style={{ paddingVertical: 14, gap: 8 }}>
				<View className="self-start rounded-full" style={{ paddingHorizontal: 8, paddingVertical: 2, backgroundColor: S.accent }}>
					<Text style={t("bold", 11, S.ink)}>ch. 54</Text>
				</View>
				<Text style={t("semibold", 14, S.ink, { lineHeight: 19 })}>didn&apos;t see that coming. re-reading the whole arc.</Text>
			</View>
		</View>
	);
}

function TagSticker()
{
	return (
		<View style={{ gap: 8, alignItems: "flex-start" }}>
			<View className="rounded-full" style={[{ paddingHorizontal: 14, paddingVertical: 8, backgroundColor: S.pink }, shadow]}>
				<Text style={t("bold", 14, S.ink)}>#plot-twist</Text>
			</View>
			<View className="rounded-full" style={[{ paddingHorizontal: 14, paddingVertical: 8, backgroundColor: S.beige, marginLeft: 26 }, shadow]}>
				<Text style={t("bold", 14, S.ink)}>#favorite</Text>
			</View>
		</View>
	);
}

function PanelSticker()
{
	return (
		<View className="rounded-2xl" style={[{ width: 150, padding: 10, gap: 8, backgroundColor: S.blue }, shadow]}>
			<View className="rounded-lg" style={{ height: 92, padding: 6, gap: 6, backgroundColor: "#3B4E86" }}>
				<View className="flex-1 flex-row" style={{ gap: 6 }}>
					<View className="flex-1 rounded" style={{ backgroundColor: "#5468A6" }} />
					<View className="flex-1 rounded items-center justify-center" style={{ backgroundColor: S.paper }}>
						<View style={{ width: 26, height: 4, borderRadius: 2, backgroundColor: S.accent }} />
					</View>
				</View>
				<View className="flex-1 rounded" style={{ backgroundColor: "#5468A6" }} />
			</View>
			<View className="flex-row items-center" style={{ gap: 5 }}>
				<Feather name="image" size={11} color={S.paper} />
				<Text style={t("semibold", 11, S.paper)}>screenshot saved</Text>
			</View>
		</View>
	);
}

function RecapSticker()
{
	return (
		<View className="rounded-2xl" style={[{ width: 200, padding: 14, gap: 7, backgroundColor: S.recap }, shadow]}>
			<View className="flex-row items-center" style={{ gap: 6 }}>
				<Feather name="star" size={12} color={S.accent} />
				<Text style={t("bold", 12, S.paper)}>ai recap · 23 notes</Text>
			</View>
			{["ch. 1–8: all anger", "ch. 54: the turn", "ch. 100+: learning to live"].map((line) => (
				<View key={line} className="flex-row items-center" style={{ gap: 6 }}>
					<View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: S.accent }} />
					<Text style={t("regular", 12, "#D9D4C9")}>{line}</Text>
				</View>
			))}
		</View>
	);
}

const CANDLES = [1, 2, 2, 3, 1, 0, 2, 3, 2, 1, 2, 3];
function ChartSticker()
{
	return (
		<View className="rounded-2xl" style={[{ width: 176, padding: 12, gap: 8, backgroundColor: S.term }, shadow]}>
			<Text style={t("semibold", 11, "#8A877F")}>notes by chapter</Text>
			<View className="flex-row items-end" style={{ height: 46, gap: 4 }}>
				{CANDLES.map((v, i) =>
				{
					const up = v >= (CANDLES[i - 1] ?? 0);
					return <View key={i} style={{ flex: 1, height: 8 + v * 12, borderRadius: 2, backgroundColor: up ? "#4ADE80" : "#F87171" }} />;
				})}
			</View>
		</View>
	);
}

function CountSticker()
{
	return (
		<View className="rounded-2xl items-start" style={[{ width: 132, padding: 14, gap: 2, backgroundColor: S.beige }, shadow]}>
			<Text style={t("xbold", 34, S.ink, { letterSpacing: -1 })}>68</Text>
			<Text style={t("semibold", 12, S.soft)}>chapters with notes</Text>
		</View>
	);
}

const WaitlistHero = forwardRef<WaitlistFormHandle, { onLogin: () => void; minHeight: number }>(function WaitlistHeroImpl({ onLogin, minHeight }, formRef)
{
	const { width } = useWindowDimensions();
	const wide = width >= 1080;
	const mid = width >= 640;
	const h1 = wide ? 76 : mid ? 58 : 42;

	return (
		<View className="dot-grid overflow-hidden" style={{ minHeight, justifyContent: "center" }}>
			{wide && (
				<>
					<Float style={{ left: "7%", top: "12%" }} angle={-6}><NoteSticker /></Float>
					<Float style={{ left: "13%", top: "50%" }} angle={4} delay={500}><TagSticker /></Float>
					<Float style={{ left: "4%", bottom: "8%" }} angle={3} delay={900}><ChartSticker /></Float>
					<Float style={{ right: "8%", top: "10%" }} angle={5} delay={300}><PanelSticker /></Float>
					<Float style={{ right: "4%", top: "46%" }} angle={-4} delay={700}><RecapSticker /></Float>
					<Float style={{ right: "14%", bottom: "7%" }} angle={-5} delay={1100}><CountSticker /></Float>
				</>
			)}

			<View className="items-center self-center" style={{ paddingHorizontal: mid ? 40 : 20, paddingVertical: mid ? 72 : 48, maxWidth: 860, width: "100%" }}>
				{/* app tile: the pen mark, the same as the app icon, so it stays dark in both themes */}
				<View className="rounded-3xl overflow-hidden" style={[{ width: 76, height: 76, borderWidth: 1, borderColor: C.line }, shadow]}>
					<Image source={require("@/assets/images/pen-tile.png")} accessibilityLabel="likh" style={{ width: "100%", height: "100%" }} />
				</View>

				<Text style={t("xbold", h1, C.text, { textAlign: "center", letterSpacing: -h1 * 0.045, lineHeight: h1 * 1.04, marginTop: 30 })}>
					Your manga journal
				</Text>
				<View className="rounded-2xl mt-2 px-4" style={[{ backgroundColor: C.accent }, tilt(-1.5)]}>
					<Text style={t("xbold", h1, C.dark, { textAlign: "center", letterSpacing: -h1 * 0.045, lineHeight: h1 * 1.12 })}>is almost here.</Text>
				</View>

				<Text style={t("regular", mid ? 19 : 17, C.muted, { textAlign: "center", lineHeight: mid ? 28 : 25, maxWidth: 520, marginTop: 26, marginBottom: 30 })}>
					Notes for every chapter, screenshots you can search, and a recap when you come back. Join the waitlist and we&apos;ll email you when your spot opens.
				</Text>

				<WaitlistForm ref={formRef} stacked={!mid} source="landing-b-hero" />

				{/* the whole line is the tap target, so it's easy to hit on a phone */}
				<Pressable accessibilityRole="link" accessibilityLabel="have an account? log in" onPress={onLogin}
					className="self-center justify-center rounded-full hover:opacity-80 active:opacity-70" style={{ minHeight: 44, paddingHorizontal: 16, marginTop: 14 }}>
					<Text style={t("regular", 16, C.muted, { textAlign: "center" })}>
						private beta · have an account?{" "}
						<Text style={{ color: C.text, textDecorationLine: "underline" }}>{"Log\u00a0in"}</Text>
					</Text>
				</Pressable>
			</View>
		</View>
	);
});

export default WaitlistHero;
