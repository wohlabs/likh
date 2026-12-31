// likh landing page — bold "sticker book" style, in the dark or light theme.
// The app screens behind login stay calmer; they share the palette, font and accent.
import { Button, C, currentScheme, t, tilt, Wordmark } from "@/components/brand";
import { AuthContext } from "@/context/AuthContext";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useContext, useEffect, useRef, useState } from "react";
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View, ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import "../../global.css";
import WaitlistForm, { WaitlistFormHandle } from "./WaitlistForm";
import WaitlistHero from "./WaitlistHero";

// ---------- palette & type ----------
// Page colours come from the shared palette (C, dark or light). The "stickers" (recap note,
// feature cards) are drawn objects and keep their own colours in both themes (S).

const S = {
	paper: "#F4F1EA",
	ink: "#141414",
	beige: "#E4DCC6", // feature cards
	pink: "#F2A7C9",
	blue: "#2D3F73",
	accent: "#F8E04E",
	recap: "#4A4740",
};
// secondary text inside the mock-ups
const softer = () => (currentScheme() === "light" ? "#57534C" : "#B9B5AC");

// ---------- building blocks ----------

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

// A drawn preview of the app (a manga page with its notes timeline), so visitors see what likh looks like.
// Keep it close to the real one: components/manga/NoteTimeline.tsx
const PREVIEW_NOTES: { day: string; month: string; ch: string; text: string; tags: string; shot?: boolean }[] = [
	{ day: "20", month: "Dec", ch: "Ch. 62", text: "Every one of them is lying, and somehow the family still feels real.", tags: "#theme" },
	{ day: "18", month: "Dec", ch: "Ch. 13", text: "Anya's reaction in the last panel. Had to save it.", tags: "#favorite #art", shot: true },
	{ day: "4", month: "Dec", ch: "Ch. 1–3", text: "A spy, an assassin and a telepath play house. Gold.", tags: "#first-read" },
];

type TimelineNoteProps = { day: string; month: string; ch: string; text: string; tags: string; first?: boolean; last?: boolean; bg: string; children?: React.ReactNode };

/** One drawn note on the line: the day on the left, a circle, then the note. */
function PreviewNote({ day, month, ch, text, tags, first, last, bg, children }: TimelineNoteProps)
{
	const ring = currentScheme() === "light" ? C.text : C.accent;
	return (
		<View className="flex-row gap-2.5">
			<View className="items-end" style={{ width: 28 }}>
				<Text style={t("xbold", 19, C.text, { letterSpacing: -0.6, lineHeight: 21 })}>{day}</Text>
				<Text style={t("medium", 11, softer())}>{month}</Text>
			</View>
			<View style={{ width: 18 }}>
				{!(first && last) && <View style={[{ position: "absolute", left: 8, top: first ? 11 : 0, width: 2, backgroundColor: C.lineStrong }, last ? { height: 11 } : { bottom: 0 }]} />}
				<View className="items-center justify-center" style={{ marginTop: 2, width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: ring, backgroundColor: bg }}>
					<View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent }} />
				</View>
			</View>
			<View className="flex-1 gap-2" style={{ paddingBottom: last ? 0 : 22 }}>
				<View className="flex-row flex-wrap items-center gap-2">
					<View className="rounded-full px-2 py-0.5" style={{ backgroundColor: C.accent }}>
						<Text style={t("bold", 11, C.dark)}>{ch}</Text>
					</View>
					<Text style={t("medium", 12, softer())}>{tags}</Text>
				</View>
				<Text style={t("medium", 15, C.text, { lineHeight: 21 })}>{text}</Text>
				{children}
			</View>
		</View>
	);
}

/** a drawn screenshot under a note */
function PreviewShot()
{
	return (
		<View className="rounded-xl p-1.5 gap-1.5" style={{ width: "100%", maxWidth: 200, aspectRatio: 1.7, backgroundColor: C.panel2 }}>
			<View className="flex-1 flex-row gap-1.5">
				<View className="flex-1 rounded" style={{ backgroundColor: C.lineStrong }} />
				<View className="flex-1 rounded" style={{ backgroundColor: C.text }} />
			</View>
			<View className="flex-1 rounded" style={{ backgroundColor: C.lineStrong }} />
		</View>
	);
}

function AppPreview({ wide }: { wide: boolean })
{
	return (
		<View className="relative w-full self-center" style={{ maxWidth: 1000 }}>
			<View className="rounded-[28px] overflow-hidden" style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, boxShadow: "0 40px 80px -40px rgba(0,0,0,0.8)" }}>
				{/* window bar */}
				<View className="flex-row items-center justify-between px-5 py-3.5" style={{ borderBottomWidth: 1, borderColor: C.line }}>
					<Text style={t("xbold", 18, C.text, { letterSpacing: -0.6 })}>likh<Text style={{ color: C.accent }}>.</Text></Text>
					{wide && (
						<View className="flex-row items-center gap-2 rounded-full px-4 py-2" style={{ backgroundColor: C.ink, borderWidth: 1, borderColor: C.line, width: 280 }}>
							<Feather name="search" size={13} color={C.muted} />
							<Text style={t("regular", 13, C.muted)}>Search your notes</Text>
						</View>
					)}
					<View className="w-7 h-7 rounded-full" style={{ backgroundColor: C.panel2 }} />
				</View>

				<View className={wide ? "flex-row gap-6 p-6" : "gap-4 p-4"}>
					{/* manga */}
					<View className={wide ? "gap-3" : "flex-row gap-4 items-center"} style={{ width: wide ? 210 : undefined }}>
						<View className="rounded-xl items-center justify-center" style={{ width: wide ? 210 : 72, height: wide ? 290 : 100, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line }}>
							<Feather name="book" size={wide ? 28 : 18} color={C.muted} />
						</View>
						<View className="gap-1.5 flex-1">
							<Text style={t("xbold", wide ? 22 : 18, C.text, { letterSpacing: -0.5 })}>Spy x Family</Text>
							<View className="flex-row items-center gap-2">
								<View className="rounded-full px-2.5 py-0.5" style={{ backgroundColor: C.text }}>
									<Text style={t("bold", 11, C.onText)}>Reading</Text>
								</View>
								<Text style={t("regular", 12, softer())}>3 notes</Text>
							</View>
							<View className="flex-row items-center gap-1.5 mt-1">
								<Feather name="link" size={11} color={softer()} />
								<Text style={t("regular", 12, softer())}>Synced with AniList</Text>
							</View>
						</View>
					</View>

					{/* notes */}
					<View className="flex-1 gap-4">
						<View className="flex-row items-center justify-between">
							<Text style={t("xbold", wide ? 22 : 18, C.text, { letterSpacing: -0.5 })}>Your notes.</Text>
							<View className="flex-row items-center gap-1 rounded-full px-3 py-1.5" style={{ backgroundColor: C.accent }}>
								<Feather name="plus" size={13} color={C.dark} />
								<Text style={t("bold", 12, C.dark)}>New note</Text>
							</View>
						</View>
						<View className="flex-row items-center gap-1.5">
							<View className="flex-row rounded-full" style={{ padding: 3, backgroundColor: C.ink, borderWidth: 1, borderColor: C.line }}>
								<View className="flex-row items-center gap-1 rounded-full px-2.5 py-1" style={{ backgroundColor: C.text }}>
									<Text style={t("semibold", 12, C.onText)}>Newest</Text>
									<Feather name="arrow-down" size={11} color={C.onText} />
								</View>
								<View className="px-2.5 py-1"><Text style={t("semibold", 12, softer())}>Chapter</Text></View>
							</View>
							{(wide ? ["#favorite", "#theme"] : ["#favorite"]).map((f) => (
								<View key={f} className="rounded-full px-3 py-1.5" style={{ backgroundColor: C.panel2 }}>
									<Text style={t("semibold", 12, softer())}>{f}</Text>
								</View>
							))}
						</View>
						<View>
							{(wide ? PREVIEW_NOTES : PREVIEW_NOTES.slice(0, 2)).map(({ shot, ...n }, i, all) => (
								<PreviewNote key={n.ch} {...n} first={i === 0} last={i === all.length - 1} bg={C.panel}>{shot && <PreviewShot />}</PreviewNote>
							))}
						</View>
					</View>
				</View>
			</View>

			{/* floating AI recap sticker */}
			<View
				className={`${wide ? "absolute -right-6 -bottom-14" : "self-end -mt-4 mr-2"} rounded-2xl p-4 gap-1.5`}
				style={[{ backgroundColor: S.paper, width: wide ? 280 : 240, boxShadow: "0 20px 40px -16px rgba(0,0,0,0.7)" }, tilt(wide ? 3 : 2)]}
			>
				<View className="flex-row items-center gap-1.5">
					<Feather name="star" size={13} color={C.dark} />
					<Text style={t("bold", 13, C.dark)}>AI recap of your notes</Text>
				</View>
				<Text style={t("regular", 13, S.recap, { lineHeight: 19 })}>A fake family of liars that slowly becomes a real one.</Text>
			</View>
		</View>
	);
}

// Four tilted cards, one per feature (fanned on wide screens, a 2×2 grid on phones).
function FeatureCards({ wide }: { wide: boolean })
{
	const cards: { title: string; sub: string; icon: keyof typeof Feather.glyphMap; bg: string; fg: string; sub2: string; rot: number; lift: number }[] = [
		{ title: "Notes", sub: "pinned to chapters", icon: "edit-3", bg: S.pink, fg: S.ink, sub2: S.ink, rot: -7, lift: 14 },
		{ title: "Screenshots", sub: "with searchable text", icon: "image", bg: S.blue, fg: S.paper, sub2: S.accent, rot: -2, lift: 0 },
		{ title: "Recaps", sub: "from your own notes", icon: "rotate-ccw", bg: C.panel2, fg: C.text, sub2: C.muted, rot: 2, lift: 0 },
		{ title: "Lists", sub: "favorites, re-reads, more", icon: "bookmark", bg: S.beige, fg: S.ink, sub2: S.ink, rot: 7, lift: 14 },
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
const miniBox = (): ViewStyle => ({ backgroundColor: C.ink, borderWidth: 1, borderColor: C.line, borderRadius: 16, minHeight: 140, justifyContent: "center" });

function MiniSearch()
{
	const narrow = useWindowDimensions().width < 640;
	return (
		<View className="p-4 flex-row items-center gap-3" style={miniBox()}>
			<View className="rounded-lg" style={{ width: narrow ? 54 : 76, height: narrow ? 76 : 106, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line }} />
			<View className="flex-1 gap-1">
				<Text style={t("bold", 15, C.text)}>Spy x Family</Text>
				<Text style={t("regular", 12, softer())}>Manga · ongoing</Text>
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
		<View className="p-4" style={miniBox()}>
			<PreviewNote day="27" month="Nov" ch="Ch. 54" text="He finally stops running." tags="#favorite" first bg={C.ink} />
			<PreviewNote day="24" month="Nov" ch="Ch. 13" text="The duel staging is perfect." tags="#art" last bg={C.ink} />
		</View>
	);
}

function MiniPanel()
{
	return (
		<View className="p-3 flex-row gap-3" style={miniBox()}>
			<View className="w-24 h-24 rounded-lg p-1.5 gap-1.5" style={{ backgroundColor: C.panel2 }}>
				<View className="flex-1 flex-row gap-1.5">
					<View className="flex-1 rounded-sm" style={{ backgroundColor: C.lineStrong }} />
					<View className="flex-1 rounded-sm items-center justify-center" style={{ backgroundColor: C.text }}>
						<View className="w-6 h-1 rounded-full" style={{ backgroundColor: C.accent }} />
					</View>
				</View>
				<View className="flex-1 rounded-sm" style={{ backgroundColor: C.lineStrong }} />
			</View>
			<View className="flex-1 justify-center gap-1.5">
				<Text style={t("semibold", 11, softer())}>TEXT DETECTED</Text>
				<Text style={t("medium", 14, C.text)}>&ldquo;We&apos;re not done yet.&rdquo;</Text>
				<View className="flex-row items-center gap-1">
					<Feather name="search" size={11} color={C.accentInk} />
					<Text style={t("regular", 11, softer())}>searchable</Text>
				</View>
			</View>
		</View>
	);
}

function MiniRecap()
{
	return (
		<View className="p-4 gap-2" style={miniBox()}>
			<View className="flex-row items-center gap-1.5">
				<Feather name="star" size={13} color={C.accentInk} />
				<Text style={t("bold", 13, C.text)}>AI recap · 23 notes</Text>
			</View>
			{["Ch. 1–8: revenge is all he has", "Ch. 54: the turning point", "Ch. 100+: learning to live"].map((line) => (
				<View key={line} className="flex-row items-center gap-2">
					<View className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: C.accent }} />
					<Text style={t("regular", 13, softer())}>{line}</Text>
				</View>
			))}
		</View>
	);
}

// bright yellow stays bright in both themes: on light paper it becomes a marker swipe behind dark text
function marker()
{
	return currentScheme() === "light"
		? { color: C.dark, backgroundColor: C.accent, paddingHorizontal: 6, borderRadius: 6 }
		: { color: C.accent };
}

function StepCard({ n, title, body, children, wide }: { n: string; title: string; body: string; children: React.ReactNode; wide: boolean })
{
	return (
		<View
			className="rounded-[28px] p-7 justify-between gap-8"
			style={{ backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line, width: wide ? "48.5%" : "100%", minHeight: 340 }}
		>
			<View className="gap-3">
				<Text style={[t("xbold", 44, C.accent, { letterSpacing: -1.5, lineHeight: 44 }), marker(), { alignSelf: "flex-start" }]}>{n}</Text>
				<Text style={t("xbold", 26, C.text, { letterSpacing: -0.6 })}>{title}</Text>
				<Text style={t("regular", 15, C.soft, { lineHeight: 22, maxWidth: 360 })}>{body}</Text>
			</View>
			<View style={{ maxWidth: 400, width: "100%", alignSelf: "center" }}>{children}</View>
		</View>
	);
}

/** AniList's mark, sitting in a line of text at the text's size. The "A" is white on dark pages and near-black on light ones. */
function AnilistMark({ size }: { size: number })
{
	const h = Math.round(size);
	return (
		<Image
			accessibilityLabel="AniList"
			source={currentScheme() === "light" ? require("@/assets/images/anilist-on-light.png") : require("@/assets/images/anilist-on-dark.png")}
			style={{ height: h, width: Math.round(h * (417 / 318)), marginBottom: -Math.round(size * 0.12) }}
			resizeMode="contain"
		/>
	);
}

// ---------- page ----------

/**
 * variant "signup": anyone can make an account (live today).
 * variant "waitlist": sign-ups are closed; the buttons lead to a waitlist form instead, and log in stays for existing accounts.
 */
export default function Landing({ variant = "signup", focusWaitlist }: { variant?: "signup" | "waitlist"; focusWaitlist?: boolean })
{
	const { token } = useContext(AuthContext);
	const waitlist = variant === "waitlist" && !token;
	const scroller = useRef<ScrollView>(null);
	const heroForm = useRef<WaitlistFormHandle>(null);
	const { height } = useWindowDimensions();
	// the waitlist form is the first thing on the page: go back up to it and put the cursor in it
	const goWaitlist = () =>
	{
		scroller.current?.scrollTo({ y: 0, animated: true });
		setTimeout(() => heroForm.current?.focus(), 350);
	};
	// same as the top-right button when you arrive from a "join the waitlist" link (e.g. on the log in screen)
	useEffect(() =>
	{
		if (!waitlist || !focusWaitlist) return;
		const id = setTimeout(() => heroForm.current?.focus(), 400);
		return () => clearTimeout(id);
	}, [waitlist, focusWaitlist]);
	const { width } = useWindowDimensions();
	const wide = width >= 960;
	const mid = width >= 640;
	const year = new Date().getFullYear();

	const goLogin = () => router.push("/app/users/login");
	const goRegister = () => router.push("/app/users/register");
	const goLibrary = () => router.push("/app");
	const primary = token
		? { label: "Open your library", onPress: goLibrary }
		: waitlist
			? { label: "Join the waitlist", onPress: goWaitlist }
			: { label: "Start your journal", onPress: goRegister };

	const container = `w-full max-w-6xl self-center ${mid ? "px-10" : "px-5"}`;
	const h1 = wide ? 84 : mid ? 64 : 46;

	return (
		<ScrollView ref={scroller} className="flex-1" style={{ backgroundColor: C.ink }} showsVerticalScrollIndicator={false}>
			{/* Nav */}
			<View style={{ borderBottomWidth: 1, borderColor: C.line }}>
				<View className={`${container} flex-row items-center justify-between py-4`}>
					<Wordmark size={30} accessibilityRole="header" />
					<View className="flex-row items-center gap-3">
						{!token && (
							<Pressable
								accessibilityRole="button"
								onPress={goLogin}
								className="rounded-full hover:opacity-80 active:opacity-70"
								style={{ borderWidth: 1.5, borderColor: C.lineStrong, paddingHorizontal: 18, paddingVertical: 8.5 }}
							>
								<Text style={t("semibold", 15, C.text)}>Log in</Text>
							</Pressable>
						)}
						{waitlist
							? <Button label="Join waitlist" onPress={goWaitlist} bg={C.accent} fg={C.dark} />
							: <Button label={token ? "Open library" : "Get started"} onPress={primary.onPress} bg={C.text} fg={C.onText} />}
					</View>
				</View>
			</View>

			{waitlist
				? <WaitlistHero ref={heroForm} onLogin={goLogin} minHeight={Math.max(620, height - 70)} />
				: (
					<>
						{/* Hero */}
						<View className="dot-grid">
							<View className={`${container} items-center ${wide ? "pt-20 pb-24" : "pt-12 pb-16"}`}>
								<Text style={t("xbold", h1, C.text, { textAlign: "center", letterSpacing: -h1 * 0.045, lineHeight: h1 * 1.02 })}>
						Every chapter,
								</Text>
								<View className="rounded-2xl mt-2 px-4" style={[{ backgroundColor: C.accent }, tilt(-1.5)]}>
									<Text style={t("xbold", h1, C.dark, { textAlign: "center", letterSpacing: -h1 * 0.045, lineHeight: h1 * 1.12 })}>remembered.</Text>
								</View>

								<Text style={t("regular", mid ? 19 : 17, C.muted, { textAlign: "center", lineHeight: mid ? 28 : 25, maxWidth: 560, marginTop: 28 })}>
						A reading journal for manga. Write notes as you read, save screenshots of the pages that hit hardest, and get an AI recap when you come back. Works with your <AnilistMark size={mid ? 19 : 17} />
								</Text>

								<View className="mt-10">
									<Button size="lg" icon="edit-3" label={primary.label} onPress={primary.onPress} bg={C.text} fg={C.onText} />
								</View>

								<View className={`w-full ${wide ? "mt-20" : "mt-14"}`}>
									<AppPreview wide={wide} />
								</View>
							</View>
						</View>
					</>
				)}

			{/* Statement + feature cards */}
			<View className={`${container} items-center ${wide ? "pt-12 pb-28" : "pt-8 pb-20"}`}>
				<Text style={t("xbold", mid ? 52 : 36, C.text, { textAlign: "center", letterSpacing: -1.5, lineHeight: mid ? 56 : 40, maxWidth: 820 })}>
					If you read it,{"\n"}you can <Text style={marker()}>write about it.</Text>
				</Text>
				<View className={`w-full ${wide ? "mt-16" : "mt-12"}`}>
					<FeatureCards wide={wide} />
				</View>
			</View>

			{/* How it works */}
			<View className={container}>
				<View className={`rounded-[36px] ${mid ? "px-8 py-20" : "px-4 py-14"}`} style={{ backgroundColor: C.panel }}>
					<StickerLabel />
					<Text style={t("xbold", mid ? 48 : 34, C.text, { textAlign: "center", letterSpacing: -1.4, lineHeight: mid ? 52 : 38, marginTop: 26, marginBottom: mid ? 56 : 40 })}>
						Read it. Write it.{"\n"}Never lose it.
					</Text>
					<View className={wide ? "flex-row flex-wrap justify-between gap-y-5" : "gap-4"}>
						<StepCard wide={wide} n="01" title="Add a manga" body="Search any series, add it to your library, and sort it into lists like favorites or re-reads.">
							<MiniSearch />
						</StepCard>
						<StepCard wide={wide} n="02" title="Write as you read" body="Every note lands on your timeline, by day or by chapter, with tags so you can find it later.">
							<MiniNote />
						</StepCard>
						<StepCard wide={wide} n="03" title="Save screenshots" body="Drop in a screenshot of any page. likh picks up the text in it, so you can search for it later.">
							<MiniPanel />
						</StepCard>
						<StepCard wide={wide} n="04" title="Get an AI recap" body="Coming back after months? Read an AI-written summary of your own notes first.">
							<MiniRecap />
						</StepCard>
					</View>
				</View>
			</View>

			{/* Scrolling strips */}
			<View className={`gap-5 ${wide ? "pt-28" : "pt-20"}`}>
				<Marquee speed={45}>
					<StripItem icon="edit-3" label="Ch. 54 — didn't see that coming" strong />
					<StripItem label="#plot-twist" />
					<StripItem icon="image" label="Screenshot saved" strong />
					<StripItem label="#favorite" />
					<StripItem icon="repeat" label="Re-reading Monster" strong />
					<StripItem label="#art" />
				</Marquee>
				<Marquee reverse speed={35}>
					<StripItem icon="star" label="AI recap ready: 23 notes" strong />
					<StripItem label="#character" />
					<StripItem icon="bookmark" label="Added to Slow burns" strong />
					<StripItem label="#theory" />
					<StripItem icon="search" label="Found it in ch. 12" strong />
					<StripItem label="#quote" />
				</Marquee>
			</View>

			{/* Final CTA — or, while sign-ups are closed, the waitlist form */}
			<View className={`${container} ${wide ? "py-28" : "py-16"}`} nativeID="waitlist">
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
					{waitlist
						? (
							<>
								<Text style={t("regular", mid ? 18 : 16, C.muted, { textAlign: "center", lineHeight: 26, maxWidth: 520, marginTop: 22, marginBottom: 30 })}>
									likh is opening a few spots at a time. Leave your email and we&apos;ll let you know when yours is ready.
								</Text>
								<WaitlistForm stacked={!mid} source="landing-b-footer" />
							</>
						)
						: (
							<View className="mt-9">
								<Button size="lg" icon="arrow-right" label={primary.label} onPress={primary.onPress} bg={C.text} fg={C.onText} />
							</View>
						)}
				</View>
			</View>

			{/* Footer */}
			<View style={{ borderTopWidth: 1, borderColor: C.line }}>
				<View className={`${container} ${mid ? "flex-row items-center justify-between" : "gap-3"} py-8`}>
					<Wordmark size={22} accessibilityRole="header" />
					<View className="flex-row flex-wrap items-center" style={{ columnGap: 8 }}>
						<Pressable accessibilityRole="link" onPress={() => router.push("/privacy")} className="hover:opacity-75">
							<Text style={t("medium", 14, C.soft)}>Privacy</Text>
						</Pressable>
						<Text aria-hidden style={t("bold", 14, C.muted)}>·</Text>
						<Text style={t("regular", 13, C.muted)}>© {year} likh · made with 💛 by woh labs</Text>
					</View>
				</View>
			</View>
		</ScrollView>
	);
}
