// likh landing page, version A (previous): tilted feature cards, three slogans.
// likh landing page — bold "sticker book" style, always dark.
// The app screens behind login stay calmer; they share the font and accent.
import { AuthContext } from "@/context/AuthContext";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useContext, useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextStyle, useWindowDimensions, View, ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import "../../global.css";

// ---------- palette & type ----------

const C = {
	ink: "#141414", // page
	panel: "#1E1E1E",
	panel2: "#272727",
	line: "#2F2F2F",
	text: "#F4F1EA",
	muted: "#A19E97",
	soft: "#D4D0C7", // lighter body text
	softer: "#B9B5AC", // secondary text inside mock-ups
	dark: "#141414", // text on light stickers
	beige: "#E4DCC6",
	pink: "#F2A7C9",
	blue: "#2D3F73",
	accent: "#F8E04E", // highlighter yellow
};

const F = {
	regular: "Outfit_400Regular",
	medium: "Outfit_500Medium",
	semibold: "Outfit_600SemiBold",
	bold: "Outfit_700Bold",
	xbold: "Outfit_800ExtraBold",
};

const t = (font: keyof typeof F, size: number, color: string, extra: TextStyle = {}): TextStyle => ({
	fontFamily: F[font],
	fontSize: size,
	color,
	textTransform: "lowercase", // brand voice: everything lowercase
	...extra,
});

const tilt = (deg: number): ViewStyle => ({ transform: [{ rotate: `${deg}deg` }] });

// ---------- building blocks ----------

function Wordmark({ size }: { size: number })
{
	return (
		<Text accessibilityRole="header" style={t("xbold", size, C.text, { letterSpacing: -size * 0.04 })}>
			likh<Text style={{ color: C.accent }}>.</Text>
		</Text>
	);
}

function Button({ label, onPress, bg, fg, icon, size = "md" }: { label: string; onPress: () => void; bg: string; fg: string; icon?: keyof typeof Feather.glyphMap; size?: "md" | "lg" })
{
	const lg = size === "lg";
	return (
		<Pressable
			accessibilityRole="button"
			onPress={onPress}
			className="flex-row items-center justify-center gap-2 rounded-full hover:opacity-90 active:opacity-75"
			style={{
				backgroundColor: bg,
				paddingHorizontal: lg ? 26 : 18,
				paddingVertical: lg ? 15 : 10,
			}}
		>
			{icon && <Feather name={icon} size={lg ? 18 : 15} color={fg} />}
			<Text style={t("semibold", lg ? 17 : 15, fg)}>{label}</Text>
		</Pressable>
	);
}

// A sideways-scrolling strip that loops forever.
// Repeats its content enough times to cover any screen width, so no gap ever shows.
function Marquee({ children, reverse, speed = 40 }: { children: React.ReactNode; reverse?: boolean; speed?: number })
{
	const { width: screen } = useWindowDimensions();
	const [w, setW] = useState(0); // width of one copy of the content
	const x = useSharedValue(0);
	const copies = w ? Math.ceil(screen / w) + 1 : 2;

	useEffect(() =>
	{
		if (!w) return;
		x.value = reverse ? -w : 0;
		x.value = withRepeat(withTiming(reverse ? 0 : -w, { duration: (w / speed) * 1000, easing: Easing.linear }), -1, false);
	}, [w, reverse, speed, x]);

	const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

	return (
		<View className="overflow-hidden w-full">
			<Animated.View style={[{ flexDirection: "row", alignSelf: "flex-start" }, style]}>
				<View className="flex-row shrink-0" onLayout={(e) => setW(e.nativeEvent.layout.width)}>{children}</View>
				{Array.from({ length: copies - 1 }, (_, i) => <View key={i} className="flex-row shrink-0">{children}</View>)}
			</Animated.View>
			{/* soft fade at both edges */}
			<LinearGradient pointerEvents="none" colors={[C.ink, "transparent"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 96 }} />
			<LinearGradient pointerEvents="none" colors={["transparent", C.ink]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 96 }} />
		</View>
	);
}

function StripItem({ icon, label, strong }: { icon?: keyof typeof Feather.glyphMap; label: string; strong?: boolean })
{
	return (
		<View className="flex-row items-center gap-3 shrink-0 pr-8">
			{icon ? (
				<View className="w-11 h-11 rounded-2xl items-center justify-center" style={{ backgroundColor: C.panel2 }}>
					<Feather name={icon} size={18} color={C.text} />
				</View>
			) : (
				<View className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: C.muted }} />
			)}
			<Text style={t(strong ? "bold" : "regular", 22, strong ? C.text : C.muted, { letterSpacing: -0.4 })}>{label}</Text>
		</View>
	);
}

// ---------- sections ----------

function FeatureCards({ wide }: { wide: boolean })
{
	const cards: { title: string; sub: string; icon: keyof typeof Feather.glyphMap; bg: string; fg: string; sub2: string; rot: number; lift: number }[] = [
		{ title: "Notes", sub: "pinned to chapters", icon: "edit-3", bg: C.pink, fg: C.dark, sub2: C.dark, rot: -7, lift: 14 },
		{ title: "Screenshots", sub: "with searchable text", icon: "image", bg: C.blue, fg: C.text, sub2: C.accent, rot: -2, lift: 0 },
		{ title: "Recaps", sub: "from your own notes", icon: "rotate-ccw", bg: C.panel2, fg: C.text, sub2: C.muted, rot: 2, lift: 0 },
		{ title: "Lists", sub: "favorites, re-reads, more", icon: "bookmark", bg: C.beige, fg: C.dark, sub2: C.dark, rot: 7, lift: 14 },
	];

	if (!wide)
	{
		return (
			<View className="flex-row flex-wrap justify-center gap-3">
				{cards.map((c, idx) => (
					<View key={c.title} className="rounded-3xl p-4 justify-between" style={[{ backgroundColor: c.bg, width: "47%", aspectRatio: 0.9 }, tilt(idx % 2 ? 3 : -3)]}>
						<View>
							<Text style={t("xbold", 24, c.fg, { letterSpacing: -0.6 })}>{c.title}</Text>
							<Text style={t("medium", 13, c.sub2)}>{c.sub}</Text>
						</View>
						<Feather name={c.icon} size={34} color={c.fg} />
					</View>
				))}
			</View>
		);
	}

	return (
		<View className="flex-row justify-center">
			{cards.map((c, idx) => (
				<View
					key={c.title}
					className="rounded-[28px] p-6 justify-between"
					style={[
						{ backgroundColor: c.bg, width: 230, height: 290, marginLeft: idx ? -18 : 0, marginTop: c.lift, zIndex: idx === 1 || idx === 2 ? 2 : 1, boxShadow: "0 20px 40px -20px rgba(0,0,0,0.6)" },
						tilt(c.rot),
					]}
				>
					<View>
						<Text style={t("xbold", 30, c.fg, { letterSpacing: -0.9 })}>{c.title}</Text>
						<Text style={t("medium", 15, c.sub2)}>{c.sub}</Text>
					</View>
					<Feather name={c.icon} size={52} color={c.fg} />
				</View>
			))}
		</View>
	);
}

function StickerLabel()
{
	return (
		<View className="self-center rounded-full px-4 py-1.5" style={[{ backgroundColor: C.accent }, tilt(-2)]}>
			<Text style={t("xbold", 20, C.dark, { letterSpacing: -0.4 })}>how likh works</Text>
		</View>
	);
}

// Mini UI drawings shown inside each step card — dark "screens" with yellow details.
// Same height for every mock-up so the four step cards line up.
const miniBox: ViewStyle = { backgroundColor: C.ink, borderWidth: 1, borderColor: C.line, borderRadius: 16, minHeight: 140, justifyContent: "center" };

function MiniSearch()
{
	const narrow = useWindowDimensions().width < 640;
	return (
		<View className="p-4 flex-row items-center gap-3" style={miniBox}>
			<View className="rounded-lg" style={{ width: narrow ? 54 : 76, height: narrow ? 76 : 106, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line }} />
			<View className="flex-1 gap-1">
				<Text style={t("bold", 15, C.text)}>Spy x Family</Text>
				<Text style={t("regular", 12, C.softer)}>Manga · ongoing</Text>
			</View>
			<View className="rounded-full px-3 py-1.5" style={{ backgroundColor: C.accent }}>
				<Text style={t("semibold", 12, C.dark)}>+ Add</Text>
			</View>
		</View>
	);
}

function MiniNote()
{
	return (
		<View className="p-4 gap-2.5" style={miniBox}>
			<View className="flex-row items-center gap-2">
				<View className="rounded-full px-2 py-0.5" style={{ backgroundColor: C.accent }}>
					<Text style={t("bold", 11, C.dark)}>Ch. 54–56</Text>
				</View>
				<Text style={t("regular", 11, C.softer)}>just now</Text>
			</View>
			<Text style={t("medium", 15, C.text, { lineHeight: 21 })}>The whole series turns on this arc. He finally stops running.</Text>
			<View className="flex-row gap-1.5">
				{["#turning-point", "#favorite"].map((tag) => (
					<View key={tag} className="rounded-full px-2 py-0.5" style={{ backgroundColor: C.panel2 }}>
						<Text style={t("medium", 11, C.softer)}>{tag}</Text>
					</View>
				))}
			</View>
		</View>
	);
}

function MiniPanel()
{
	return (
		<View className="p-3 flex-row gap-3" style={miniBox}>
			<View className="w-24 h-24 rounded-lg p-1.5 gap-1.5" style={{ backgroundColor: C.panel2 }}>
				<View className="flex-1 flex-row gap-1.5">
					<View className="flex-1 rounded-sm" style={{ backgroundColor: "#3A3A3A" }} />
					<View className="flex-1 rounded-sm items-center justify-center" style={{ backgroundColor: C.text }}>
						<View className="w-6 h-1 rounded-full" style={{ backgroundColor: C.accent }} />
					</View>
				</View>
				<View className="flex-1 rounded-sm" style={{ backgroundColor: "#3A3A3A" }} />
			</View>
			<View className="flex-1 justify-center gap-1.5">
				<Text style={t("semibold", 11, C.softer)}>TEXT DETECTED</Text>
				<Text style={t("medium", 14, C.text)}>&ldquo;We&apos;re not done yet.&rdquo;</Text>
				<View className="flex-row items-center gap-1">
					<Feather name="search" size={11} color={C.accent} />
					<Text style={t("regular", 11, C.softer)}>searchable</Text>
				</View>
			</View>
		</View>
	);
}

function MiniRecap()
{
	return (
		<View className="p-4 gap-2" style={miniBox}>
			<View className="flex-row items-center gap-1.5">
				<Feather name="star" size={13} color={C.accent} />
				<Text style={t("bold", 13, C.text)}>Your recap · 23 notes</Text>
			</View>
			{["Ch. 1–8: revenge is all he has", "Ch. 54: the turning point", "Ch. 100+: learning to live"].map((line) => (
				<View key={line} className="flex-row items-center gap-2">
					<View className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: C.accent }} />
					<Text style={t("regular", 13, C.softer)}>{line}</Text>
				</View>
			))}
		</View>
	);
}

function StepCard({ n, title, body, children, wide }: { n: string; title: string; body: string; children: React.ReactNode; wide: boolean })
{
	return (
		<View
			className="rounded-[28px] p-7 justify-between gap-8"
			style={{ backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line, width: wide ? "48.5%" : "100%", minHeight: 340 }}
		>
			<View className="gap-3">
				<Text style={t("xbold", 44, C.accent, { letterSpacing: -1.5, lineHeight: 44 })}>{n}</Text>
				<Text style={t("xbold", 26, C.text, { letterSpacing: -0.6 })}>{title}</Text>
				<Text style={t("regular", 15, C.soft, { lineHeight: 22, maxWidth: 360 })}>{body}</Text>
			</View>
			<View style={{ maxWidth: 400, width: "100%", alignSelf: "center" }}>{children}</View>
		</View>
	);
}

// ---------- page ----------

export default function LandingA()
{
	const { token } = useContext(AuthContext);
	const { width } = useWindowDimensions();
	const wide = width >= 960;
	const mid = width >= 640;
	const year = new Date().getFullYear();

	const goLogin = () => router.push("/app/users/login");
	const goRegister = () => router.push("/app/users/register");
	const goLibrary = () => router.push("/app");
	const primary = token
		? { label: "Open your library", onPress: goLibrary }
		: { label: "Start your journal", onPress: goRegister };

	const container = `w-full max-w-6xl self-center ${mid ? "px-10" : "px-5"}`;
	const h1 = wide ? 84 : mid ? 64 : 46;

	return (
		<ScrollView className="flex-1" style={{ backgroundColor: C.ink }} showsVerticalScrollIndicator={false}>
			{/* Nav */}
			<View style={{ borderBottomWidth: 1, borderColor: C.line }}>
				<View className={`${container} flex-row items-center justify-between py-4`}>
					<Wordmark size={30} />
					<View className="flex-row items-center gap-3">
						{!token && (
							<Pressable
								accessibilityRole="button"
								onPress={goLogin}
								className="rounded-full hover:opacity-80 active:opacity-70"
								style={{ borderWidth: 1.5, borderColor: "#6B6861", paddingHorizontal: 18, paddingVertical: 8.5 }}
							>
								<Text style={t("semibold", 15, C.text)}>Log in</Text>
							</Pressable>
						)}
						<Button label={token ? "Open library" : "Get started"} onPress={primary.onPress} bg={C.text} fg={C.dark} />
					</View>
				</View>
			</View>

			{/* Hero */}
			<View className="dot-grid">
				<View className={`${container} items-center ${wide ? "pt-20 pb-24" : "pt-12 pb-16"}`}>
					<View className="flex-row items-center gap-2 rounded-full px-3.5 py-1.5 mb-8" style={{ borderWidth: 1, borderColor: C.line, backgroundColor: C.ink }}>
						<Feather name="book-open" size={13} color={C.accent} />
						<Text style={t("medium", 13, C.muted)}>A reading journal for manga</Text>
					</View>

					<Text style={t("xbold", h1, C.text, { textAlign: "center", letterSpacing: -h1 * 0.045, lineHeight: h1 * 1.02 })}>
						Every chapter,
					</Text>
					<View className="rounded-2xl mt-2 px-4" style={[{ backgroundColor: C.accent }, tilt(-1.5)]}>
						<Text style={t("xbold", h1, C.dark, { textAlign: "center", letterSpacing: -h1 * 0.045, lineHeight: h1 * 1.12 })}>remembered.</Text>
					</View>

					<Text style={t("regular", mid ? 19 : 17, C.muted, { textAlign: "center", lineHeight: mid ? 28 : 25, maxWidth: 560, marginTop: 28 })}>
						Write notes as you read, save screenshots of the pages that hit hardest, and get a recap when you come back.
					</Text>

					<View className="flex-row flex-wrap justify-center gap-3 mt-10">
						<Button size="lg" icon="edit-3" label={primary.label} onPress={primary.onPress} bg={C.text} fg={C.dark} />
					</View>

					<View className={`w-full ${wide ? "mt-20" : "mt-14"}`}>
						<FeatureCards wide={wide} />
					</View>
				</View>
			</View>

			{/* Statement + marquee */}
			<View className={`${container} items-center ${wide ? "py-28" : "py-20"}`}>
				<Text style={t("xbold", mid ? 52 : 36, C.text, { textAlign: "center", letterSpacing: -1.5, lineHeight: mid ? 56 : 40, maxWidth: 820 })}>
					If you read it,{"\n"}you can <Text style={{ color: C.accent }}>write about it.</Text>
				</Text>
			</View>
			<View className="gap-5 pb-24">
				<Marquee speed={45}>
					<StripItem icon="edit-3" label="Ch. 54 — didn't see that coming" strong />
					<StripItem label="#plot-twist" />
					<StripItem icon="image" label="Screenshot saved" strong />
					<StripItem label="#favorite" />
					<StripItem icon="repeat" label="Re-reading Monster" strong />
					<StripItem label="#art" />
				</Marquee>
				<Marquee reverse speed={35}>
					<StripItem icon="star" label="Recap ready: 23 notes" strong />
					<StripItem label="#character" />
					<StripItem icon="bookmark" label="Added to Slow burns" strong />
					<StripItem label="#theory" />
					<StripItem icon="search" label="Found it in ch. 12" strong />
					<StripItem label="#quote" />
				</Marquee>
			</View>

			{/* How it works */}
			<View className={container}>
				<View className={`rounded-[36px] ${mid ? "px-8 py-20" : "px-4 py-14"}`} style={{ backgroundColor: C.panel }}>
					<StickerLabel />
					<Text style={t("xbold", mid ? 48 : 34, C.text, { textAlign: "center", letterSpacing: -1.4, lineHeight: mid ? 52 : 38, marginTop: 26, marginBottom: mid ? 56 : 40 })}>
						Read it. Write it.{"\n"}Never lose it.
					</Text>
					<View className={wide ? "flex-row flex-wrap justify-between gap-y-5" : "gap-4"}>
						<StepCard wide={wide} n="01" title="Add a manga" body="Search any series and add it to your library in one tap.">
							<MiniSearch />
						</StepCard>
						<StepCard wide={wide} n="02" title="Write as you read" body="Notes are pinned to chapters, with tags so you can find them later.">
							<MiniNote />
						</StepCard>
						<StepCard wide={wide} n="03" title="Save screenshots" body="Drop in a screenshot of any page. likh picks up the text in it, so you can search for it later.">
							<MiniPanel />
						</StepCard>
						<StepCard wide={wide} n="04" title="Get a recap" body="Coming back after months? Get a summary of your own notes first.">
							<MiniRecap />
						</StepCard>
					</View>
				</View>
			</View>

			{/* Final CTA */}
			<View className={`${container} ${wide ? "py-28" : "py-16"}`}>
				<View className={`dot-grid rounded-[36px] items-center ${mid ? "px-10 py-24" : "px-5 py-16"}`} style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line }}>
					<Text style={t("xbold", mid ? 60 : 40, C.text, { textAlign: "center", letterSpacing: -2, lineHeight: mid ? 64 : 44 })}>
						Your next chapter
					</Text>
					<View className="flex-row flex-wrap items-center justify-center mt-1">
						<Text style={t("xbold", mid ? 60 : 40, C.text, { letterSpacing: -2, lineHeight: mid ? 64 : 44 })}>deserves </Text>
						<View className="rounded-2xl px-3" style={[{ backgroundColor: C.accent }, tilt(-2)]}>
							<Text style={t("xbold", mid ? 60 : 40, C.dark, { letterSpacing: -2, lineHeight: mid ? 70 : 50 })}>a note.</Text>
						</View>
					</View>
					<View className="mt-9">
						<Button size="lg" icon="arrow-right" label={primary.label} onPress={primary.onPress} bg={C.text} fg={C.dark} />
					</View>
				</View>
			</View>

			{/* Footer */}
			<View style={{ borderTopWidth: 1, borderColor: C.line }}>
				<View className={`${container} ${mid ? "flex-row items-center justify-between" : "gap-4"} py-8`}>
					<Wordmark size={22} />
					<Text style={t("regular", 13, C.muted)}>© {year} likh · Made for people who read manga</Text>
				</View>
			</View>
		</ScrollView>
	);
}
