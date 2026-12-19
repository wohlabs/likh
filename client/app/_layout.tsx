import { C } from "@/components/brand";
import { Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold, Outfit_800ExtraBold, useFonts } from "@expo-google-fonts/outfit";
import { AnilistStatusProvider } from "@/components/AnilistRelink";
import { LoadingScreen } from "@/components/LoadingScreen";
import { toastConfig } from "@/components/ThemeToast";
import { AuthContext, AuthProvider } from "@/context/AuthContext";
import { ServerContext, ServerProvider } from "@/context/ServerContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { Stack, useSegments } from "expo-router";
import { useContext, useEffect } from "react";
import { KeyboardAvoidingView, View } from "react-native";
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
							<KeyboardAvoidingView
								style={{ flex: 1 }}
								// behavior={Platform.OS === "ios" ? "padding" : "height"}
							>
								<AppGate />
							</KeyboardAvoidingView>
						</ThemeProvider>
					</AnilistStatusProvider>
				</AuthProvider>
			</ServerProvider>
		</GestureHandlerRootView>
	);
}

const AppGate = () => 
{
	const { loading } = useContext(AuthContext);
	const { ready, scheme } = useTheme();
	const { loading: isServerLoading } = useContext(ServerContext)
	const segments = useSegments()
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
			<Stack screenOptions={{ contentStyle: { backgroundColor: C.ink }, headerShown: false }} />
			<Toast config={toastConfig} />
		</View>
	);
};