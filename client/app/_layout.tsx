import { C } from "@/components/brand";
import { Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold, Outfit_800ExtraBold, useFonts } from "@expo-google-fonts/outfit";
import { AnilistStatusProvider } from "@/components/AnilistRelink";
import { LibraryProvider } from "@/components/library/useLibrary";
import { LoadingScreen } from "@/components/LoadingScreen";
import { TOP_BAR_HEIGHT, WAKING_HEIGHT, WIDE_MIN_WIDTH } from "@/components/nav/AppNav";
import { toastConfig } from "@/components/ThemeToast";
import { AuthContext, AuthProvider } from "@/context/AuthContext";
import { ServerContext, ServerProvider } from "@/context/ServerContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { queryClient } from "@/services/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, useSegments } from "expo-router";
import { useContext, useEffect } from "react";
import { KeyboardAvoidingView, StatusBar, useWindowDimensions, View } from "react-native";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

export default function RootLayout() 
{
	return (
		<GestureHandlerRootView>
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
		</GestureHandlerRootView>
	);
}

const AppGate = () => 
{
	const { loading, token } = useContext(AuthContext);
	const { ready, scheme } = useTheme();
	const { loading: isServerLoading, isAvailable } = useContext(ServerContext)
	const segments = useSegments()
	const { width } = useWindowDimensions();
	const { top } = useSafeAreaInsets(); // the phone's clock and battery; 0 on the web
	// the one toast host for the whole app (a second one would take over). In the app on wide screens,
	// toasts drop in under the top bar (and the waking notice under it) instead of on top of it.
	const underTopBar = segments[0] === "app" && segments[1] !== "users" && !!token && width >= WIDE_MIN_WIDTH;
	const toastTop = underTopBar ? TOP_BAR_HEIGHT + (isAvailable ? 0 : WAKING_HEIGHT) + 14 : top ? top + 8 : undefined;
	const [fontsLoaded, fontError] = useFonts({ Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold, Outfit_800ExtraBold })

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
	
	// Wait until theme is resolved
	if (!ready || (!fontsLoaded && !fontError))
	{
		return null; // or a blank view with safe default background
	}

	if (loading) 
	{
		return <LoadingScreen />;  // splash or spinner
	}

	// keyed on the theme: switching it redraws everything in the new colours (navigation state is kept)
	return (
		// every page starts below the clock and battery: iOS keeps taps up there for itself, so buttons under them do nothing
		<View key={scheme} style={{ flex: 1, backgroundColor: C.ink, paddingTop: top }}>
			<StatusBar barStyle={scheme === "light" ? "dark-content" : "light-content"} />
			<Stack screenOptions={{ contentStyle: { backgroundColor: C.ink }, headerShown: false }} />
			<Toast config={toastConfig} topOffset={toastTop} />
		</View>
	);
};