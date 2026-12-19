import { ThemeProvider as LegacyThemeProvider, themes, usePersistentTheme } from "@/context/usePersistentTheme";
import { VariableContextProvider } from "nativewind";
import { PaperProvider } from "react-native-paper";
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
import { Stack, useSegments } from "expo-router";
import { useContext, useEffect } from "react";
import { KeyboardAvoidingView, useWindowDimensions, View } from "react-native";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Toast from "react-native-toast-message";

export default function RootLayout() 
{
	return (
		<GestureHandlerRootView>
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
	// the one toast host for the whole app (a second one would take over). In the app on wide screens,
	// toasts drop in under the top bar (and the waking notice under it) instead of on top of it.
	const underTopBar = segments[0] === "app" && segments[1] !== "users" && !!token && width >= WIDE_MIN_WIDTH;
	const toastTop = underTopBar ? TOP_BAR_HEIGHT + (isAvailable ? 0 : WAKING_HEIGHT) + 14 : undefined;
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
		<View key={scheme} style={{ flex: 1, backgroundColor: C.ink }}>
			<LegacyProviders>
				<Stack screenOptions={{ contentStyle: { backgroundColor: C.ink }, headerShown: false }} />
			</LegacyProviders>
			<Toast config={toastConfig} topOffset={toastTop} />
		</View>
	);
};

// TEMPORARY, for the 2.0 split: screens not yet moved to the new design still read the 1.0 theme
// (usePersistentTheme), its nativewind colour variables and react-native-paper. The last part of
// the split removes this, once every screen is on the new design.
function LegacyProviders({ children }: { children: React.ReactNode })
{
	return (
		<LegacyThemeProvider>
			<LegacyVars>{children}</LegacyVars>
		</LegacyThemeProvider>
	);
}

function LegacyVars({ children }: { children: React.ReactNode })
{
	const { themeScheme } = usePersistentTheme();
	return (
		<VariableContextProvider value={themes[themeScheme]}>
			<PaperProvider>{children}</PaperProvider>
		</VariableContextProvider>
	);
}
