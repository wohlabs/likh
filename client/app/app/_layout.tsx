import { C, F, t } from "@/components/brand";
import { LibraryProvider } from "@/components/library/useLibrary";
import { FloatingTabBar, TabTransition, TopBar, WakingBanner, WIDE_MIN_WIDTH } from "@/components/nav/AppNav";
import { SearchSheet, SearchSheetProvider } from "@/components/nav/Search";
import { toastConfig } from "@/components/ThemeToast";
import { AuthContext } from "@/context/AuthContext";
import { ServerContext } from "@/context/ServerContext";
import { usePersistentTheme } from "@/context/usePersistentTheme";
import api from "@/services/AxiosInstance";
import { Feather } from "@expo/vector-icons";
import { Stack, usePathname, useRouter, useSegments } from "expo-router";
import { VariableContextProvider } from "nativewind";
import { useContext, useEffect, useRef } from "react";
import { ActivityIndicator, Linking, Text, useWindowDimensions, View } from "react-native";
import { PaperProvider } from "react-native-paper";
import Toast from "react-native-toast-message";

// Old screens that still need a back button until they are redesigned.
const DEEP_SCREEN_HEADER = {
	headerShown: true,
	title: "",
	headerStyle: { backgroundColor: C.ink },
	headerTintColor: C.text,
	headerShadowVisible: false,
	headerTitleStyle: { fontFamily: F.semibold, fontSize: 17 },
	headerBackTitle: "back",
} as const;

export default function AppLayout()
{
	const { theme } = usePersistentTheme();
	const { token, setAnilistLink } = useContext(AuthContext);
	// the redirect listener below is set up once, so it reads the latest setter through a ref
	const setAnilistLinkRef = useRef(setAnilistLink);
	setAnilistLinkRef.current = setAnilistLink;
	const { isAvailable } = useContext(ServerContext);
	const segments = useSegments();
	const path = usePathname();
	const router = useRouter();
	const { width } = useWindowDimensions();

	const inAuthGroup = segments[0] === "app" && segments[1] === "users";
	const showNav = !inAuthGroup && !!token;
	const wide = width >= WIDE_MIN_WIDTH;
	const inEditor = path.includes("/edit_note/");
	// redesigned screens handle a sleeping server themselves; older ones wait behind a panel
	const handlesWaking = inAuthGroup || path === "/app" || path.startsWith("/app/settings");

	// AniList sends the token back in the URL fragment (#access_token=…)
	useEffect(() =>
	{
		const handleRedirect = (event: { url: string }) =>
		{
			const [, fragment] = event.url.split("#");
			if (!fragment) return;
			const anilistToken = new URLSearchParams(fragment).get("access_token");
			if (!anilistToken) return;
			api.post("/users/me/anilist/link", { anilist_token: anilistToken })
				.then(() => setAnilistLinkRef.current(anilistToken)) // also re-checks the link and clears the "expired" prompt
				.catch((error) => console.error("Error linking Anilist:", error));
		};
		const subscription = Linking.addEventListener("url", handleRedirect);
		Linking.getInitialURL().then((url) => url && handleRedirect({ url }));
		return () => subscription.remove();
	}, []);

	useEffect(() =>
	{
		if (!inAuthGroup && !token) router.replace("/app/users/login");
	}, [token, inAuthGroup, router]);

	return (
		<VariableContextProvider value={theme}>
			<PaperProvider>
				<LibraryProvider>
					<SearchSheetProvider>
						<View style={{ flex: 1, backgroundColor: C.ink }}>
							{showNav && wide && <TopBar />}
							<View style={{ flex: 1 }}>
								{!isAvailable && <WakingBanner />}
								<View style={{ flex: 1 }}>
									<TabTransition>
										<Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.ink } }}>
											<Stack.Screen name="manga/[mangaId]" options={DEEP_SCREEN_HEADER} />
											<Stack.Screen name="manga/[mangaId]/edit_note/[noteId]" options={DEEP_SCREEN_HEADER} />
											<Stack.Screen name="custom-lists/index" options={DEEP_SCREEN_HEADER} />
											<Stack.Screen name="custom-lists/[listId]" options={DEEP_SCREEN_HEADER} />
										</Stack>
									</TabTransition>
									{!isAvailable && !handlesWaking && <WaitingPanel />}
								</View>
								{showNav && !wide && !inEditor && <FloatingTabBar />}
							</View>
						</View>
						{showNav && !wide && <SearchSheet />}
					</SearchSheetProvider>
				</LibraryProvider>
				<Toast config={toastConfig} />
			</PaperProvider>
		</VariableContextProvider>
	);
}

/** Covers screens that can't work until the server answers. The nav stays usable. */
function WaitingPanel()
{
	return (
		<View className="absolute inset-0 items-center justify-center gap-4" style={{ backgroundColor: C.ink, padding: 24 }}>
			<View className="items-center justify-center rounded-full" style={{ width: 56, height: 56, backgroundColor: C.panel2 }}>
				<Feather name="coffee" size={24} color={C.accent} />
			</View>
			<Text style={t("xbold", 24, C.text, { textAlign: "center", letterSpacing: -0.5 })}>the server is waking up.</Text>
			<Text style={t("regular", 15, C.muted, { textAlign: "center", maxWidth: 340, lineHeight: 22 })}>
				it naps when no one is around. this page opens as soon as it&apos;s up.
			</Text>
			<ActivityIndicator color={C.muted} />
		</View>
	);
}
