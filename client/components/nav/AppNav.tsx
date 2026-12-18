// likh 2.0 navigation: three places — library, search, you.
// Wide screens get a slim left sidebar; phones get a bottom tab bar.
import { C, t, Wordmark } from "@/components/brand";
import { AuthContext } from "@/context/AuthContext";
import { Feather } from "@expo/vector-icons";
import { Href, usePathname, useRouter } from "expo-router";
import React, { useContext } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type NavItem = { key: string; label: string; icon: keyof typeof Feather.glyphMap; href: Href; match: (path: string) => boolean };

export const NAV_ITEMS: NavItem[] = [
	{
		key: "library", label: "Library", icon: "book-open", href: "/app",
		// manga pages and lists open from the library, so they count as "in the library"
		match: (p) => p === "/app" || p.startsWith("/app/manga") || p.startsWith("/app/custom-lists"),
	},
	{ key: "search", label: "Search", icon: "search", href: "/app/search", match: (p) => p.startsWith("/app/search") },
	{ key: "you", label: "You", icon: "user", href: "/app/settings", match: (p) => p.startsWith("/app/settings") },
];

/** Breakpoint (content width) where the sidebar replaces the bottom tab bar. */
export const SIDEBAR_MIN_WIDTH = 768;

export function Sidebar()
{
	const path = usePathname();
	const router = useRouter();
	const { username } = useContext(AuthContext);
	const onYou = path.startsWith("/app/settings");

	return (
		<View
			role="navigation"
			style={{ width: 232, backgroundColor: C.ink, borderRightWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 22 }}
		>
			<View style={{ paddingHorizontal: 10, marginBottom: 28 }}>
				<Wordmark size={30} onPress={() => router.navigate("/app")} />
			</View>

			<View style={{ gap: 4 }}>
				{NAV_ITEMS.filter((i) => i.key !== "you").map((item) => (
					<SidebarLink key={item.key} item={item} active={item.match(path)} onPress={() => router.navigate(item.href)} />
				))}
			</View>

			<View style={{ flex: 1 }} />

			{/* you: the account lives at the bottom, like most apps */}
			<Pressable
				accessibilityRole="link"
				accessibilityLabel="You: account and settings"
				accessibilityState={{ selected: onYou }}
				onPress={() => router.navigate("/app/settings")}
				className="flex-row items-center gap-3 rounded-2xl hover:opacity-90"
				style={{ padding: 10, backgroundColor: onYou ? C.panel2 : "transparent" }}
			>
				<Avatar name={username} size={34} />
				<View style={{ flex: 1 }}>
					<Text numberOfLines={1} style={t("semibold", 15, C.text)}>{username ?? "you"}</Text>
					<Text style={t("regular", 12, C.muted)}>account & settings</Text>
				</View>
				<Feather name="chevron-right" size={16} color={C.muted} />
			</Pressable>
		</View>
	);
}

function SidebarLink({ item, active, onPress }: { item: NavItem; active: boolean; onPress: () => void })
{
	return (
		<Pressable
			accessibilityRole="link"
			accessibilityLabel={item.label}
			accessibilityState={{ selected: active }}
			onPress={onPress}
			className={`flex-row items-center gap-3 rounded-full ${active ? "" : "hover:bg-[#1E1E1E]"}`}
			style={{ paddingHorizontal: 14, paddingVertical: 11, backgroundColor: active ? C.text : undefined }}
		>
			<Feather name={item.icon} size={18} color={active ? C.dark : C.soft} />
			<Text style={t(active ? "bold" : "medium", 16, active ? C.dark : C.soft)}>{item.label}</Text>
		</Pressable>
	);
}

export function TabBar()
{
	const path = usePathname();
	const router = useRouter();
	const insets = useSafeAreaInsets();

	return (
		<View
			accessibilityRole="tablist"
			className="flex-row"
			style={{ backgroundColor: C.panel, borderTopWidth: 1, borderColor: C.line, paddingBottom: Math.max(insets.bottom, 8), paddingTop: 8 }}
		>
			{NAV_ITEMS.map((item) =>
			{
				const active = item.match(path);
				return (
					<Pressable
						key={item.key}
						accessibilityRole="tab"
						accessibilityLabel={item.label}
						accessibilityState={{ selected: active }}
						onPress={() => router.navigate(item.href)}
						className="flex-1 items-center gap-1"
						style={{ paddingVertical: 4 }}
					>
						<View className="items-center justify-center rounded-full" style={{ width: 56, height: 30, backgroundColor: active ? C.accent : "transparent" }}>
							<Feather name={item.icon} size={19} color={active ? C.dark : C.muted} />
						</View>
						<Text style={t(active ? "bold" : "medium", 12, active ? C.text : C.muted)}>{item.label}</Text>
					</Pressable>
				);
			})}
		</View>
	);
}

export function Avatar({ name, size }: { name?: string | null; size: number })
{
	return (
		<View className="items-center justify-center rounded-full" style={{ width: size, height: size, backgroundColor: C.accent }}>
			<Text style={t("xbold", size * 0.46, C.dark)}>{(name ?? "?").slice(0, 1)}</Text>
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
