import { C } from "@/components/brand";
import { Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold, Outfit_800ExtraBold } from "@expo-google-fonts/outfit";
import { AnilistStatusProvider } from "@/components/AnilistRelink";
import { LibraryProvider } from "@/components/library/useLibrary";
import { LoadingScreen } from "@/components/LoadingScreen";
import StaticPage, { removeStaticPage } from "@/components/StaticPage";
import { TOP_BAR_HEIGHT, WAKING_HEIGHT, WIDE_MIN_WIDTH } from "@/components/nav/AppNav";
import { toastConfig } from "@/components/ThemeToast";
import { AuthContext, AuthProvider } from "@/context/AuthContext";
import { ServerContext, ServerProvider } from "@/context/ServerContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { queryClient } from "@/services/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { FontDisplay, FontSource, useFonts } from "expo-font";
import { Stack, useSegments } from "expo-router";
import { useContext, useEffect } from "react";
import { KeyboardAvoidingView, Platform, useWindowDimensions, View } from "react-native";
import Toast from "react-native-toast-message";
import GestureRoot from "@/components/GestureRoot";

// "swap": show text in a system font until Outfit arrives, instead of nothing
const font = (uri: number): FontSource => ({ uri, display: FontDisplay.SWAP });
const FONTS = {
	Outfit_400Regular: font(Outfit_400Regular),
	Outfit_500Medium: font(Outfit_500Medium),
	Outfit_600SemiBold: font(Outfit_600SemiBold),
	Outfit_700Bold: font(Outfit_700Bold),
	Outfit_800ExtraBold: font(Outfit_800ExtraBold),
};

export default function RootLayout() 
{
	return (
		<GestureRoot>
			<QueryClientProvider client={queryClient}>
				<ServerProvider>
					<AuthProvider>
						<AnilistStatusProvider>
							<ThemeProvider>
								{/* above the theme redraw (AppGate is keyed on the theme), so switching theme keeps your library loaded */}
								<LibraryProvider>
									<KeyboardAvoidingView
										style={{ flex: 1 }}
									// behavior={Platform.OS === "ios" ? "padding" : "height"}
									>
										<AppGate />
									</KeyboardAvoidingView>
								</LibraryProvider>
							</ThemeProvider>
						</AnilistStatusProvider>
					</AuthProvider>
				</ServerProvider>
			</QueryClientProvider>
		</GestureRoot>
	);
}

const AppGate = () => 
{
	const { loading, token } = useContext(AuthContext);
	const { ready, scheme } = useTheme();
	const { loading: isServerLoading, isAvailable } = useContext(ServerContext)
	const segments = useSegments()
	const { width } = useWindowDimensions();
	// the one toast host for the whole app (a second one would take over). In the app on wide screens,
	// toasts drop in under the top bar (and the waking notice under it) instead of on top of it.
	const underTopBar = segments[0] === "app" && segments[1] !== "users" && !!token && width >= WIDE_MIN_WIDTH;
	const toastTop = underTopBar ? TOP_BAR_HEIGHT + (isAvailable ? 0 : WAKING_HEIGHT) + 14 : undefined;
	const [fontsLoaded, fontError] = useFonts(FONTS); // expo-font's own hook: the build puts these fonts in the HTML

	useEffect(() => 
	{
		if (isServerLoading && segments[0] !== "app")
		{
			Toast.show({
				type: 'loading',
				text1: 'booting up the server. please wait...',
				position: 'top',
				autoHide: false,
			}); 
		}
		else
		{
			Toast.hide()
		}
	}, [isServerLoading, segments]);
	
	// Wait until the theme is known (and on the web the saved login too, so the page in the HTML is replaced once)
	const waiting = !ready || (!fontsLoaded && !fontError) || (loading && Platform.OS === "web");

	// On the web, the page in the HTML covers the app until its live version is drawn. The landing page
	// removes the cover itself; anywhere else it's a spinner, which can go as soon as the app is ready.
	const landing = !segments[0];
	useEffect(() =>
	{
		if (waiting) return;
		const id = setTimeout(removeStaticPage, landing ? 3000 : 0); // 3 s: never leave it stuck if the live page fails to load
		return () => clearTimeout(id);
	}, [waiting, landing]);

	const stack = <Stack screenOptions={{ contentStyle: { backgroundColor: C.ink }, headerShown: false }} />;

	if (waiting) return <StaticPage>{landing ? stack : <LoadingScreen />}</StaticPage>;

	if (loading) 
	{
		return <LoadingScreen />;  // splash or spinner
	}

	// keyed on the theme: switching it redraws everything in the new colours (navigation state is kept)
	return (
		<View key={scheme} style={{ flex: 1, backgroundColor: C.ink }}>
			{stack}
			<Toast config={toastConfig} topOffset={toastTop} />
		</View>
	);
};
