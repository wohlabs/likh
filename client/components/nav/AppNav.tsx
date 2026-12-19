// likh 2.0 navigation: three places — library, search, you (stats live inside you).
// Wide screens get a slim top bar; phones get a floating capsule tab bar, so the covers get the whole width.
import { C, t, Wordmark } from "@/components/brand";
import { Glass } from "@/components/Glass";
import { useNoteImages } from "@/components/manga/util";
import { TopBarSearch, useSearchSheet } from "@/components/nav/Search";
import { AuthContext } from "@/context/AuthContext";
import { ServerContext } from "@/context/ServerContext";
import { useTheme } from "@/context/ThemeContext";
import { Feather } from "@expo/vector-icons";
import { Href, usePathname, useRouter } from "expo-router";
import React, { useContext, useEffect, useRef } from "react";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { Image, Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type NavItem = { key: string; label: string; icon: keyof typeof Feather.glyphMap; href: Href; match: (path: string) => boolean };

export const NAV_ITEMS: NavItem[] = [
	{
		key: "library", label: "Library", icon: "book-open", href: "/app",
		// manga pages and lists open from the library, so they count as "in the library"
		match: (p) => p === "/app" || p.startsWith("/app/manga") || p.startsWith("/app/custom-lists"),
	},
	{ key: "search", label: "Search", icon: "search", href: "/app/search", match: (p) => p.startsWith("/app/search") },
	// stats open from the You page, so they count as "you"
	{ key: "you", label: "You", icon: "user", href: "/app/settings", match: (p) => p.startsWith("/app/settings") || p.startsWith("/app/analytics") },
];

/**
 * Moving between tabs without piling up pages: library is always the bottom page (go back to it),
 * search and you replace each other, and opening one from the library goes on top of it.
 */
export function useGoTab()
{
	const path = usePathname();
	const router = useRouter();
	return (item: NavItem) =>
	{
		const current = NAV_ITEMS.find((i) => i.match(path));
		if (item.key === "library") return path === "/app" ? undefined : router.dismissTo("/app");
		if (current?.key === item.key && path === item.href) return;
		if (current && current.key !== "library") router.replace(item.href);
		else router.push(item.href);
	};
}

/** Window width where the top bar replaces the floating tab bar. */
export const WIDE_MIN_WIDTH = 768;

export const TOP_BAR_HEIGHT = 68;
export const WAKING_HEIGHT = 32;

/**
 * Room to leave at the top of a screen. With glass on (wide screens), the top bar floats over the page so
 * covers scroll under it; screens add this to their top padding so nothing starts hidden. Otherwise 0.
 */
export function useTopSpace()
{
	const { glassOn } = useTheme();
	const { width } = useWindowDimensions();
	const { token } = useContext(AuthContext);
	const { isAvailable } = useContext(ServerContext);
	if (!glassOn || width < WIDE_MIN_WIDTH || !token) return 0;
	return TOP_BAR_HEIGHT + (isAvailable ? 0 : WAKING_HEIGHT);
}

export function TopBar()
{
	const path = usePathname();
	const { username, avatar } = useContext(AuthContext);
	const { isAvailable } = useContext(ServerContext);
	const { glassOn } = useTheme();
	const goTab = useGoTab();
	const you = NAV_ITEMS.find((i) => i.key === "you")!;
	const onYou = you.match(path);

	return (
		// with glass, the bar floats over the page (see useTopSpace) and the waking notice rides under it
		<View style={glassOn ? { position: "absolute", top: 0, left: 0, right: 0, zIndex: 20 } : { zIndex: 20 }}>
			<Glass
				role="navigation"
				className="flex-row items-center justify-between"
				solid={{ height: TOP_BAR_HEIGHT, paddingHorizontal: 28, backgroundColor: C.ink, borderBottomWidth: 1, borderColor: C.line }}
				style={glassOn ? { borderWidth: 0, borderBottomWidth: 1, borderRadius: 0 } : undefined}
			>
				<View style={{ width: 200 }}>
					<Wordmark size={28} onPress={() => goTab(NAV_ITEMS[0])} />
				</View>

				<View style={{ flex: 1, alignItems: "center", paddingHorizontal: 24 }}>
					{/* the search page has its own big field, so the bar doesn't show a second one there */}
					{!path.startsWith("/app/search") && <TopBarSearch />}
				</View>

				<View style={{ width: 200, alignItems: "flex-end" }}>
					<Pressable
						accessibilityRole="link"
						accessibilityLabel="You: account and settings"
						accessibilityState={{ selected: onYou }}
						onPress={() => goTab(you)}
						className="flex-row items-center gap-2.5 rounded-full hover:bg-[var(--c-panel)]"
						style={{ paddingLeft: 14, paddingRight: 5, paddingVertical: 5, borderWidth: 1, borderColor: onYou ? C.accentInk : C.line }}
					>
						<Text numberOfLines={1} style={[t("semibold", 14, C.soft), { maxWidth: 120 }]}>{username ?? "you"}</Text>
						<Avatar name={username} imageId={avatar} size={30} />
					</Pressable>
				</View>
			</Glass>
			{glassOn && !isAvailable && <WakingBanner height={WAKING_HEIGHT} />}
		</View>
	);
}

/** Floats over the content; screens add bottom padding (FLOATING_BAR_SPACE) so nothing hides under it. */
export function FloatingTabBar()
{
	const path = usePathname();
	const goTab = useGoTab();
	const sheet = useSearchSheet();
	const insets = useSafeAreaInsets();
	const reduce = useReducedMotion();
	// while the search sheet is up, search is the active tab
	const isActive = (item: NavItem) => (sheet.open ? item.key === "search" : item.match(path));
	const activeIndex = NAV_ITEMS.findIndex(isActive);

	// one yellow pill that glides to the picked tab (rather than one fading out while another fades in)
	const x = useSharedValue(Math.max(activeIndex, 0));
	const shown = useSharedValue(activeIndex >= 0 ? 1 : 0);
	useEffect(() =>
	{
		if (activeIndex < 0)
		{
			shown.value = withTiming(0, { duration: reduce ? 0 : 150 });
			return;
		}
		x.value = withTiming(activeIndex, { duration: reduce ? 0 : TAB_GLIDE_MS, easing: EASE });
		shown.value = withTiming(1, { duration: reduce ? 0 : 150 });
	}, [activeIndex, reduce, x, shown]);
	const pill = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateX: x.value * (TAB_W + TAB_GAP) }] }));

	return (
		<View pointerEvents="box-none" className="absolute left-0 right-0 items-center" style={{ bottom: Math.max(insets.bottom, 14) }}>
			<Glass
				accessibilityRole="tablist"
				interactive
				className="flex-row items-center"
				solid={{ backgroundColor: C.bar, borderWidth: 1, borderColor: C.lineStrong, boxShadow: "0 16px 40px -12px rgba(0,0,0,0.8)", backdropFilter: "blur(12px)" } as object}
				style={{ padding: BAR_PAD, borderRadius: 999 }}
			>
				{/* the pill is placed against the row of tabs, so it lines up however the bar is padded */}
				<View className="flex-row items-center" style={{ gap: TAB_GAP }}>
					<Animated.View
						pointerEvents="none"
						style={[{ position: "absolute", top: 0, left: 0, width: TAB_W, height: TAB_H, borderRadius: 999, backgroundColor: C.accent }, pill]}
					/>
					{NAV_ITEMS.map((item) => (
						<FloatingTab
							key={item.key}
							item={item}
							active={isActive(item)}
							onPress={() =>
							{
							// search again closes it, so leaving never needs a reach to the top of the screen
								if (item.key === "search") return sheet.setOpen(!sheet.open);
								sheet.setOpen(false);
								goTab(item);
							}}
						/>
					))}
				</View>
			</Glass>
		</View>
	);
}

export const FLOATING_BAR_SPACE = 110;

const EASE = Easing.bezier(0.2, 0.8, 0.2, 1);

const TAB_W = 64;
const TAB_H = 48;
const TAB_GAP = 4;
const BAR_PAD = 6;
const TAB_GLIDE_MS = 320;

/**
 * One tab of the phone capsule. Every tab is the same size and shows only its icon, so the bar never
 * changes shape; the yellow pill behind (in FloatingTabBar) glides over, and the icon turns dark as it lands.
 */
function FloatingTab({ item, active, onPress }: { item: NavItem; active: boolean; onPress: () => void })
{
	const reduce = useReducedMotion();
	const p = useSharedValue(active ? 1 : 0);

	useEffect(() =>
	{
		p.value = withTiming(active ? 1 : 0, { duration: reduce ? 0 : TAB_GLIDE_MS, easing: EASE });
	}, [active, reduce, p]);

	const on = useAnimatedStyle(() => ({ opacity: p.value }));
	const off = useAnimatedStyle(() => ({ opacity: 1 - p.value }));

	return (
		<Pressable
			accessibilityRole="tab"
			accessibilityLabel={item.label}
			accessibilityState={{ selected: active }}
			onPress={onPress}
			className="active:opacity-70"
			style={{ width: TAB_W, height: TAB_H, alignItems: "center", justifyContent: "center" }}
		>
			{/* two icons crossfade, since an icon's colour can't animate */}
			<View style={{ width: 22, height: 22 }}>
				<Animated.View style={[{ position: "absolute" }, off]}><Feather name={item.icon} size={22} color={C.soft} /></Animated.View>
				<Animated.View style={[{ position: "absolute" }, on]}><Feather name={item.icon} size={22} color={C.dark} /></Animated.View>
			</View>
		</Pressable>
	);
}

/**
 * Wraps the screens. Moving between library, search and you eases the new page in: a soft fade on phones
 * (in step with the tab pill), a fade and small lift on wide screens. So switching tabs doesn't snap.
 */
export function TabTransition({ children }: { children: React.ReactNode })
{
	const path = usePathname();
	const reduce = useReducedMotion();
	const tabKey = NAV_ITEMS.find((i) => i.match(path))?.key; // undefined on log in / sign up
	const { width } = useWindowDimensions();
	const phone = width < WIDE_MIN_WIDTH;
	const p = useSharedValue(1);
	const last = useRef(tabKey);

	useEffect(() =>
	{
		if (last.current === tabKey) return;
		const fromTab = last.current;
		last.current = tabKey;
		if (reduce || !fromTab || !tabKey) return;
		p.value = 0;
		p.value = withTiming(1, { duration: phone ? 220 : 260, easing: EASE });
	}, [tabKey, reduce, phone, p]);

	// phones: just a soft fade, so the page doesn't move while the pill glides; wide: fade and a small lift
	const lift = phone ? 0 : 8;
	const style = useAnimatedStyle(() => ({ flex: 1, opacity: 0.35 + 0.65 * p.value, transform: [{ translateY: lift * (1 - p.value) }] }));
	return <Animated.View style={style}>{children}</Animated.View>;
}

/** Your picture if you've set one, otherwise your initial on yellow. */
export function Avatar({ name, size, imageId }: { name?: string | null; size: number; imageId?: string | null })
{
	const [image] = useNoteImages(imageId ? [imageId] : []);
	return (
		<View className="items-center justify-center overflow-hidden rounded-full" style={{ width: size, height: size, backgroundColor: C.accent }}>
			{image
				? <Image accessibilityIgnoresInvertColors source={{ uri: image }} style={{ width: size, height: size }} resizeMode="cover" />
				: <Text style={t("xbold", size * 0.46, C.dark)}>{(name ?? "?").slice(0, 1)}</Text>}
		</View>
	);
}

/** Slim, non-blocking notice shown while the free server wakes up. */
export function WakingBanner({ height }: { height?: number })
{
	return (
		<View accessibilityRole="alert" className="flex-row items-center justify-center gap-2" style={{ backgroundColor: C.accent, paddingVertical: height ? 0 : 7, paddingHorizontal: 14, height }}>
			<Feather name="coffee" size={14} color={C.dark} />
			<Text style={t("semibold", 13, C.dark)}>waking up the server… this can take up to a minute.</Text>
		</View>
	);
}
