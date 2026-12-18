// Account block for the "You" page: who you are, AniList, theme, log out.
// These used to live in the header's user menu.
import { Avatar } from "@/components/nav/AppNav";
import { C, t } from "@/components/brand";
import { AuthContext } from "@/context/AuthContext";
import { usePersistentTheme } from "@/context/usePersistentTheme";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import React, { useContext } from "react";
import { Image, Pressable, Text, View } from "react-native";

const ANILIST_CLIENT_ID = 30897;

export const isAnilistLinked = (token?: string | null) => !!token && token !== "undefined" && token !== "null";

export function linkAnilist()
{
	const authUrl = `https://anilist.co/api/v2/oauth/authorize?client_id=${ANILIST_CLIENT_ID}&response_type=token`;
	WebBrowser.openAuthSessionAsync(authUrl);
}

export default function AccountPanel()
{
	const router = useRouter();
	const { username, anilistToken, logout } = useContext(AuthContext);
	const { themeScheme, toggleTheme } = usePersistentTheme();
	const linked = isAnilistLinked(anilistToken);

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
				title={linked ? "anilist linked" : "link anilist"}
				sub={linked ? "favorites and reading status sync both ways" : "sync favorites and reading status"}
				right={linked ? <Feather name="check" size={18} color={C.accent} /> : <Feather name="external-link" size={16} color={C.muted} />}
				onPress={linked ? undefined : linkAnilist}
			/>
			<Row
				left={<Feather name={themeScheme === "dark" ? "moon" : "sun"} size={19} color={C.soft} />}
				title="theme"
				sub="for pages that haven't been redesigned yet"
				right={<Text style={t("semibold", 14, C.text)}>{themeScheme}</Text>}
				onPress={toggleTheme}
			/>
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
			className={`flex-row items-center gap-4 rounded-2xl ${onPress ? "hover:bg-[#272727] active:opacity-80" : ""}`}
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
