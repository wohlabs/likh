import { C, t } from "@/components/brand";
import { FloatingTabBar, TabTransition, TopBar, WakingBanner, WIDE_MIN_WIDTH } from "@/components/nav/AppNav";
import { SearchSheet, SearchSheetProvider } from "@/components/nav/Search";
import { removeStaticPage } from "@/components/StaticPage";
import { AuthContext } from "@/context/AuthContext";
import { ServerContext } from "@/context/ServerContext";
import { useTheme } from "@/context/ThemeContext";
import api from "@/services/AxiosInstance";
import { Feather } from "@expo/vector-icons";
import { Stack, usePathname, useRouter, useSegments } from "expo-router";
import { useContext, useEffect, useRef } from "react";
import { ActivityIndicator, Linking, Platform, Text, useWindowDimensions, View } from "react-native";

export default function AppLayout()
{
	const { token, loading, setAnilistLink } = useContext(AuthContext);
	// the redirect listener below is set up once, so it reads the latest setter through a ref
	const setAnilistLinkRef = useRef(setAnilistLink);
	setAnilistLinkRef.current = setAnilistLink;
	const { isAvailable, loading: slowToWake } = useContext(ServerContext);
	const { glassOn } = useTheme(); // with glass, the floating top bar shows the waking notice itself
	const segments = useSegments();
	const path = usePathname();
	const router = useRouter();
	const { width } = useWindowDimensions();

	const inAuthGroup = segments[0] === "app" && segments[1] === "users";
	const showNav = !inAuthGroup && !!token;
	const wide = width >= WIDE_MIN_WIDTH;
	// redesigned screens handle a sleeping server themselves; older ones wait behind a panel
	const handlesWaking = inAuthGroup || path === "/app" || path.startsWith("/app/settings") || path.startsWith("/app/analytics");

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
				.catch((error) => console.error("Error linking Anilist:", error))
				// the token is saved now; drop it from the address bar without navigating, so the page carries on as normal
				.finally(() => Platform.OS === "web" && window.history.replaceState(null, "", window.location.pathname + window.location.search));
		};
		const subscription = Linking.addEventListener("url", handleRedirect);
		Linking.getInitialURL().then((url) => url && handleRedirect({ url }));
		return () => subscription.remove();
	}, []);

	useEffect(() =>
	{
		if (loading) return; // the saved login isn't read yet; redirecting now would send a logged-in user to the login page
		if (!inAuthGroup && !token) router.replace("/app/users/login");
	}, [token, loading, inAuthGroup, router]);

	// The live nav is drawn now. The library removes the page in the HTML itself, once its own placeholders
	// are up, and so does log in.
	useEffect(() =>
	{
		if (showNav && path !== "/app") removeStaticPage();
	}, [showNav, path]);

	return (
		<>
			<SearchSheetProvider>
				<View style={{ flex: 1, backgroundColor: C.ink }}>
					{showNav && wide && <TopBar />}
					<View style={{ flex: 1 }}>
						{/* log in: only once it's taking a while, so the page doesn't jump when the server is already up */}
						{(inAuthGroup ? slowToWake : !isAvailable) && !(glassOn && showNav && wide) && <WakingBanner />}
						<View style={{ flex: 1 }}>
							<TabTransition>
								<Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.ink } }} />
							</TabTransition>
							{!isAvailable && !handlesWaking && <WaitingPanel />}
						</View>
						{/* phone search draws over the page but under the tab bar, so the tabs stay usable */}
						{showNav && !wide && <SearchSheet />}
						{showNav && !wide && <FloatingTabBar />}
					</View>
				</View>
			</SearchSheetProvider>
		</>
	);
}

/** Covers screens that can't work until the server answers. The nav stays usable. */
function WaitingPanel()
{
	return (
		<View className="absolute inset-0 items-center justify-center gap-4" style={{ backgroundColor: C.ink, padding: 24 }}>
			<View className="items-center justify-center rounded-full" style={{ width: 56, height: 56, backgroundColor: C.panel2 }}>
				<Feather name="coffee" size={24} color={C.accentInk} />
			</View>
			<Text style={t("xbold", 24, C.text, { textAlign: "center", letterSpacing: -0.5 })}>the server is waking up.</Text>
			<Text style={t("regular", 15, C.muted, { textAlign: "center", maxWidth: 340, lineHeight: 22 })}>
				it naps when no one is around. this page opens as soon as it&apos;s up.
			</Text>
			<ActivityIndicator color={C.muted} />
		</View>
	);
}
