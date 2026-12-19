// Account block for the "You" page: who you are, AniList, theme, log out.
// These used to live in the header's user menu.
import { openAnilistLogin, useAnilistStatus } from "@/components/AnilistRelink";
import { Avatar } from "@/components/nav/AppNav";
import { C, t } from "@/components/brand";
import { AuthContext } from "@/context/AuthContext";
import { ThemeMode, useTheme } from "@/context/ThemeContext";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useContext } from "react";
import { Image, Pressable, Text, View } from "react-native";

export const isAnilistLinked = (token?: string | null) => !!token && token !== "undefined" && token !== "null";

export default function AccountPanel()
{
	const router = useRouter();
	const { username, anilistToken, logout } = useContext(AuthContext);
	const { status } = useAnilistStatus();
	const linked = isAnilistLinked(anilistToken);
	const expired = linked && status === "expired";

	return (
		<View className="rounded-3xl gap-1" style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, padding: 8 }}>
			<View className="flex-row items-center gap-4" style={{ padding: 14 }}>
				<Avatar name={username} size={52} />
				<View style={{ flex: 1 }}>
					<Text numberOfLines={1} style={t("xbold", 24, C.text, { letterSpacing: -0.6 })}>{username ?? "you"}</Text>
					<Text style={t("regular", 14, C.muted)}>your likh account</Text>
				</View>
			</View>

			<Row
				left={<Image source={{ uri: "https://docs.anilist.co/anilist.png" }} style={{ width: 22, height: 22, borderRadius: 5 }} />}
				title={expired ? "anilist link expired" : linked ? "anilist linked" : "link anilist"}
				titleColor={expired ? C.error : C.text}
				sub={expired ? "favorites and reading status aren't syncing. sign in to anilist again to fix it." : linked ? "favorites and reading status sync both ways" : "sync favorites and reading status"}
				right={expired
					? <Text style={[t("bold", 13, C.dark), { backgroundColor: C.accent, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, overflow: "hidden" }]}>relink</Text>
					: linked ? <Feather name="check" size={18} color={C.accentInk} /> : <Feather name="external-link" size={16} color={C.muted} />}
				onPress={expired || !linked ? openAnilistLogin : undefined}
			/>
			<ThemeRow />
			<Row
				left={<Feather name="log-out" size={19} color={C.error} />}
				title="log out"
				titleColor={C.error}
				onPress={async () =>
				{
					await logout();
					router.replace("/app/users/login");
				}}
			/>
		</View>
	);
}

function Row({ left, title, sub, right, onPress, titleColor = C.text }: {
	left: React.ReactNode; title: string; sub?: string; right?: React.ReactNode; onPress?: () => void; titleColor?: string;
})
{
	return (
		<Pressable
			accessibilityRole={onPress ? "button" : "text"}
			accessibilityLabel={title}
			onPress={onPress}
			disabled={!onPress}
			className={`flex-row items-center gap-4 rounded-2xl ${onPress ? "hover:bg-[var(--c-panel2)] active:opacity-80" : ""}`}
			style={{ paddingHorizontal: 14, paddingVertical: 13 }}
		>
			<View style={{ width: 24, alignItems: "center" }}>{left}</View>
			<View style={{ flex: 1 }}>
				<Text style={t("semibold", 16, titleColor)}>{title}</Text>
				{sub && <Text style={t("regular", 13, C.muted)}>{sub}</Text>}
			</View>
			{right}
		</Pressable>
	);
}

const MODES: { value: ThemeMode; label: string; icon: keyof typeof Feather.glyphMap }[] = [
	{ value: "dark", label: "dark", icon: "moon" },
	{ value: "light", label: "light", icon: "sun" },
	{ value: "system", label: "system", icon: "monitor" },
];

function ThemeRow()
{
	const { mode, scheme, setMode } = useTheme();
	return (
		<View className="flex-row items-center gap-4 flex-wrap" style={{ paddingHorizontal: 14, paddingVertical: 11 }}>
			<View style={{ width: 24, alignItems: "center" }}><Feather name={scheme === "dark" ? "moon" : "sun"} size={19} color={C.soft} /></View>
			<View style={{ flex: 1, minWidth: 120 }}>
				<Text style={t("semibold", 16, C.text)}>theme</Text>
				<Text style={t("regular", 13, C.muted)}>{mode === "system" ? `following your device (${scheme})` : "saved on this device"}</Text>
			</View>
			<View accessibilityRole="radiogroup" accessibilityLabel="theme" className="flex-row rounded-full" style={{ backgroundColor: C.ink, borderWidth: 1, borderColor: C.line, padding: 3 }}>
				{MODES.map((m) =>
				{
					const on = m.value === mode;
					return (
						<Pressable key={m.value} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${m.label} theme`} onPress={() => setMode(m.value)}
							className="flex-row items-center gap-1.5 rounded-full" style={{ paddingHorizontal: 11, paddingVertical: 7, backgroundColor: on ? C.text : "transparent" }}>
							<Feather name={m.icon} size={13} color={on ? C.onText : C.soft} />
							<Text style={t("semibold", 13, on ? C.onText : C.soft)}>{m.label}</Text>
						</Pressable>
					);
				})}
			</View>
		</View>
	);
}
