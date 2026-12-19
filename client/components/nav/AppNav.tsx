// likh 2.0 navigation: three places — library, search, you (stats live inside you).
// Wide screens get a slim top bar; phones get a floating capsule tab bar, so the covers get the whole width.
import { C, t, Wordmark } from "@/components/brand";
import { useNoteImages } from "@/components/manga/util";
import { TopBarSearch, useSearchSheet } from "@/components/nav/Search";
import { AuthContext } from "@/context/AuthContext";
import { Feather } from "@expo/vector-icons";
import { Href, usePathname, useRouter } from "expo-router";
import React, { useContext, useEffect, useRef, useState } from "react";
import Animated, { Easing, interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { Image, Pressable, Text, View } from "react-native";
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

export function TopBar()
{
	const path = usePathname();
	const { username, avatar } = useContext(AuthContext);
	const goTab = useGoTab();
	const you = NAV_ITEMS.find((i) => i.key === "you")!;
	const onYou = you.match(path);

	return (
		<View
			role="navigation"
			className="flex-row items-center justify-between"
			style={{ zIndex: 20, height: 68, paddingHorizontal: 28, backgroundColor: C.ink, borderBottomWidth: 1, borderColor: C.line }}
		>
			<View style={{ width: 200 }}>
				<Wordmark size={28} onPress={() => goTab(NAV_ITEMS[0])} />
			</View>

			<View style={{ flex: 1, alignItems: "center", paddingHorizontal: 24 }}>
				<TopBarSearch />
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

	return (
		<View pointerEvents="box-none" className="absolute left-0 right-0 items-center" style={{ bottom: Math.max(insets.bottom, 14) }}>
			<View
				accessibilityRole="tablist"
				className="flex-row items-center rounded-full"
				style={{ backgroundColor: C.bar, borderWidth: 1, borderColor: C.lineStrong, padding: 6, gap: 4, boxShadow: "0 16px 40px -12px rgba(0,0,0,0.8)", backdropFilter: "blur(12px)" } as object}
			>
				{NAV_ITEMS.map((item) => (
					<FloatingTab
						key={item.key}
						item={item}
						// while the search sheet is up, search is the active tab
						active={sheet.open ? item.key === "search" : item.match(path)}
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
		</View>
	);
}

export const FLOATING_BAR_SPACE = 110;

const EASE = Easing.bezier(0.2, 0.8, 0.2, 1);

/** One tab of the phone capsule. Picking it fades the yellow in and unfolds the label; the old tab folds closed. */
function FloatingTab({ item, active, onPress }: { item: NavItem; active: boolean; onPress: () => void })
{
	const reduce = useReducedMotion();
	const p = useSharedValue(active ? 1 : 0);
	const [labelWidth, setLabelWidth] = useState(0);

	useEffect(() =>
	{
		p.value = withTiming(active ? 1 : 0, { duration: reduce ? 0 : 300, easing: EASE });
	}, [active, reduce, p]);

	const accent = C.accent; // read outside the worklet: C is a live object
	const tab = useAnimatedStyle(() => ({
		backgroundColor: interpolateColor(p.value, [0, 1], ["rgba(248,224,78,0)", accent]),
		paddingHorizontal: 16 + 4 * p.value,
	}));
	const label = useAnimatedStyle(() => ({ width: (labelWidth + 8) * p.value, opacity: p.value }));
	const onIcon = useAnimatedStyle(() => ({ opacity: p.value }));
	const offIcon = useAnimatedStyle(() => ({ opacity: 1 - p.value }));

	return (
		<Pressable
			accessibilityRole="tab"
			accessibilityLabel={item.label}
			accessibilityState={{ selected: active }}
			onPress={onPress}
			className="active:opacity-80"
		>
			<Animated.View style={[{ height: 48, minWidth: 56, borderRadius: 999, flexDirection: "row", alignItems: "center", justifyContent: "center" }, tab]}>
				{/* two icons crossfade, since an icon's colour can't animate */}
				<View style={{ width: 20, height: 20 }}>
					<Animated.View style={[{ position: "absolute" }, offIcon]}><Feather name={item.icon} size={20} color={C.soft} /></Animated.View>
					<Animated.View style={[{ position: "absolute" }, onIcon]}><Feather name={item.icon} size={20} color={C.dark} /></Animated.View>
				</View>
				<Animated.View style={[{ height: 20, overflow: "hidden" }, label]}>
					<Text
						numberOfLines={1}
						onLayout={(e) => setLabelWidth(e.nativeEvent.layout.width)}
						style={[t("bold", 15, C.dark, { lineHeight: 20 }), { position: "absolute", left: 8, whiteSpace: "nowrap" } as object]}
					>
						{item.label}
					</Text>
				</Animated.View>
			</Animated.View>
		</Pressable>
	);
}

/**
 * Wraps the screens. When you move between library, search and you, the new page eases in
 * (a quick fade and lift), so switching tabs doesn't snap.
 */
export function TabTransition({ children }: { children: React.ReactNode })
{
	const path = usePathname();
	const reduce = useReducedMotion();
	const tabKey = NAV_ITEMS.find((i) => i.match(path))?.key; // undefined on log in / sign up
	const p = useSharedValue(1);
	const last = useRef(tabKey);

	useEffect(() =>
	{
		if (last.current === tabKey) return;
		const fromTab = last.current;
		last.current = tabKey;
		if (reduce || !fromTab || !tabKey) return;
		p.value = 0;
		p.value = withTiming(1, { duration: 260, easing: EASE });
	}, [tabKey, reduce, p]);

	const style = useAnimatedStyle(() => ({ flex: 1, opacity: 0.35 + 0.65 * p.value, transform: [{ translateY: 8 * (1 - p.value) }] }));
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
export function WakingBanner()
{
	return (
		<View accessibilityRole="alert" className="flex-row items-center justify-center gap-2" style={{ backgroundColor: C.accent, paddingVertical: 7, paddingHorizontal: 14 }}>
			<Feather name="coffee" size={14} color={C.dark} />
			<Text style={t("semibold", 13, C.dark)}>waking up the server… this can take up to a minute.</Text>
		</View>
	);
}
