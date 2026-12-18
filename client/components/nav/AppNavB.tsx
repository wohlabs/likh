// Navigation, version B: a slim top bar on wide screens and a floating capsule on phones,
// so the covers get the whole width.
import { C, t, Wordmark } from "@/components/brand";
import { Avatar, NAV_ITEMS } from "@/components/nav/AppNav";
import { AuthContext } from "@/context/AuthContext";
import { Feather } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import React, { useContext } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function TopBar()
{
	const path = usePathname();
	const router = useRouter();
	const { username } = useContext(AuthContext);
	const you = NAV_ITEMS.find((i) => i.key === "you")!;
	const onYou = you.match(path);

	return (
		<View
			role="navigation"
			className="flex-row items-center justify-between"
			style={{ height: 68, paddingHorizontal: 28, backgroundColor: C.ink, borderBottomWidth: 1, borderColor: C.line }}
		>
			<View style={{ width: 200 }}>
				<Wordmark size={28} onPress={() => router.navigate("/app")} />
			</View>

			<View className="flex-row rounded-full" style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, padding: 4, gap: 2 }}>
				{NAV_ITEMS.filter((i) => i.key !== "you").map((item) =>
				{
					const active = item.match(path);
					return (
						<Pressable
							key={item.key}
							accessibilityRole="link"
							accessibilityLabel={item.label}
							accessibilityState={{ selected: active }}
							onPress={() => router.navigate(item.href)}
							className={`flex-row items-center gap-2 rounded-full ${active ? "" : "hover:bg-[#272727]"}`}
							style={{ paddingHorizontal: 18, paddingVertical: 9, backgroundColor: active ? C.text : undefined }}
						>
							<Feather name={item.icon} size={16} color={active ? C.dark : C.soft} />
							<Text style={t(active ? "bold" : "medium", 15, active ? C.dark : C.soft)}>{item.label}</Text>
						</Pressable>
					);
				})}
			</View>

			<View style={{ width: 200, alignItems: "flex-end" }}>
				<Pressable
					accessibilityRole="link"
					accessibilityLabel="You: account and settings"
					accessibilityState={{ selected: onYou }}
					onPress={() => router.navigate(you.href)}
					className="flex-row items-center gap-2.5 rounded-full hover:bg-[#1E1E1E]"
					style={{ paddingLeft: 14, paddingRight: 5, paddingVertical: 5, borderWidth: 1, borderColor: onYou ? C.accent : C.line }}
				>
					<Text numberOfLines={1} style={[t("semibold", 14, C.soft), { maxWidth: 120 }]}>{username ?? "you"}</Text>
					<Avatar name={username} size={30} />
				</Pressable>
			</View>
		</View>
	);
}

/** Floats over the content; screens add bottom padding (FLOATING_BAR_SPACE) so nothing hides under it. */
export function FloatingTabBar()
{
	const path = usePathname();
	const router = useRouter();
	const insets = useSafeAreaInsets();

	return (
		<View pointerEvents="box-none" className="absolute left-0 right-0 items-center" style={{ bottom: Math.max(insets.bottom, 14) }}>
			<View
				accessibilityRole="tablist"
				className="flex-row items-center rounded-full"
				style={{ backgroundColor: "rgba(30,30,30,0.94)", borderWidth: 1, borderColor: C.lineStrong, padding: 6, gap: 4, boxShadow: "0 16px 40px -12px rgba(0,0,0,0.8)", backdropFilter: "blur(12px)" } as object}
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
							className="flex-row items-center justify-center gap-2 rounded-full active:opacity-80"
							style={{ height: 48, minWidth: 56, paddingHorizontal: active ? 20 : 16, backgroundColor: active ? C.accent : "transparent" }}
						>
							<Feather name={item.icon} size={20} color={active ? C.dark : C.soft} />
							{active && <Text style={t("bold", 15, C.dark)}>{item.label}</Text>}
						</Pressable>
					);
				})}
			</View>
		</View>
	);
}

export const FLOATING_BAR_SPACE = 110;
