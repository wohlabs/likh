// Tells the user when their AniList link has expired, and lets them link it again.
// AniList tokens last a year, and AniList now refuses expired ones; likh keeps working without AniList,
// but favorites and reading status stop syncing. Without this nothing told the user.
import { C, t } from "@/components/brand";
import { Glass } from "@/components/Glass";
import { AuthContext } from "@/context/AuthContext";
import { ServerContext } from "@/context/ServerContext";
import { getAnilistStatus } from "@/services/users.service";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as WebBrowser from "expo-web-browser";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState, Image, Platform, Pressable, Text, View } from "react-native";
import Toast from "react-native-toast-message";

const ANILIST_CLIENT_ID = process.env.EXPO_PUBLIC_ANILIST_CLIENT_ID ?? 30897;
console.log(ANILIST_CLIENT_ID)
const SNOOZE_KEY = "anilist_relink_snoozed_until";
const SNOOZE_MS = 24 * 60 * 60 * 1000; // "not now" = ask again tomorrow
export const RELINK_TOAST = "anilistRelink";

/** Opens AniList's sign-in; it comes back with a new token (handled in app/app/_layout.tsx). */
export function openAnilistLogin()
{
	Toast.hide();
	const url = `https://anilist.co/api/v2/oauth/authorize?client_id=${ANILIST_CLIENT_ID}&response_type=token`;
	// On web the auth session opens a popup, so the redirect (and its token) lands in that window and this tab never updates.
	// Navigating this tab instead brings the token back here, where _layout.tsx picks it up from the URL.
	if (Platform.OS === "web") window.location.assign(url);
	else WebBrowser.openAuthSessionAsync(url);
}

type Status = "unlinked" | "valid" | "expired" | "unknown";
const AnilistStatusContext = createContext<{ status: Status; recheck: () => void }>({ status: "unknown", recheck: () => {} });
export const useAnilistStatus = () => useContext(AnilistStatusContext);

export function AnilistStatusProvider({ children }: { children: React.ReactNode })
{
	const { token, anilistToken } = useContext(AuthContext);
	const { isAvailable } = useContext(ServerContext);
	const [status, setStatus] = useState<Status>("unknown");
	const showing = useRef(false);

	const recheck = useCallback(async () =>
	{
		if (!token || !isAvailable) return;
		const res = await getAnilistStatus();
		if (!res.success) return; // couldn't ask: say nothing
		const next: Status = !res.data.linked ? "unlinked" : res.data.valid === false ? "expired" : res.data.valid ? "valid" : "unknown";
		setStatus(next);

		if (next === "expired")
		{
			const snoozedUntil = Number(await AsyncStorage.getItem(SNOOZE_KEY) ?? 0);
			if (Date.now() < snoozedUntil || showing.current) return;
			showing.current = true;
			Toast.show({
				type: RELINK_TOAST,
				position: "top",
				autoHide: false,
				onHide: () => { showing.current = false; },
				props: {
					onRelink: openAnilistLogin,
					onLater: async () =>
					{
						await AsyncStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));
						Toast.hide();
					},
				},
			});
		}
		else if (showing.current)
		{
			Toast.hide(); // fixed (relinked, or unlinked): take the prompt away
		}
	}, [token, isAvailable]);

	// check when the app opens, after log in, after (re)linking ...
	useEffect(() =>
	{
		recheck();
	}, [recheck, anilistToken]);

	// ... and when you come back to the app or tab (e.g. after signing in to AniList elsewhere)
	useEffect(() =>
	{
		const sub = AppState.addEventListener("change", (state) => state === "active" && recheck());
		const onVisible = () => document.visibilityState === "visible" && recheck();
		if (Platform.OS === "web") document.addEventListener("visibilitychange", onVisible);
		return () =>
		{
			sub.remove();
			if (Platform.OS === "web") document.removeEventListener("visibilitychange", onVisible);
		};
	}, [recheck]);

	return <AnilistStatusContext.Provider value={{ status, recheck }}>{children}</AnilistStatusContext.Provider>;
}

/** The toast itself (registered in components/ThemeToast.tsx). Glass when glass is on, like the other toasts. */
export function AnilistRelinkToast({ props }: { props?: { onRelink: () => void; onLater: () => void } })
{
	return (
		<Glass
			accessibilityRole="alert"
			strength="panel"
			solid={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.lineStrong, boxShadow: "0 20px 40px -16px rgba(0,0,0,0.7)" } as object}
			style={{ width: "92%", maxWidth: 460, borderRadius: 20, padding: 16, gap: 12 }}
		>
			<View className="flex-row items-start gap-3">
				<Image source={{ uri: "https://docs.anilist.co/anilist.png" }} style={{ width: 28, height: 28, borderRadius: 6 }} />
				<View style={{ flex: 1, gap: 3 }}>
					<Text style={t("bold", 16, C.text)}>your anilist link expired.</Text>
					<Text style={t("regular", 14, C.muted, { lineHeight: 20 })}>
						likh still works, but favorites and reading status won&apos;t sync with anilist until you link it again.
					</Text>
				</View>
			</View>
			<View className="flex-row justify-end gap-2">
				<Pressable accessibilityRole="button" accessibilityLabel="not now" onPress={props?.onLater} className="rounded-full hover:opacity-80" style={{ paddingHorizontal: 16, paddingVertical: 9 }}>
					<Text style={t("semibold", 14, C.soft)}>not now</Text>
				</Pressable>
				<Pressable accessibilityRole="button" accessibilityLabel="relink anilist" onPress={props?.onRelink} className="rounded-full hover:opacity-90" style={{ backgroundColor: C.accent, paddingHorizontal: 18, paddingVertical: 9 }}>
					<Text style={t("bold", 14, C.dark)}>relink anilist</Text>
				</Pressable>
			</View>
		</Glass>
	);
}
