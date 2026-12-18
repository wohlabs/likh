import { LoadingScreen } from "@/components/LoadingScreen";
import ThemeButton from "@/components/ThemeButton";
import ThemeText from "@/components/ThemeText";
import { toastConfig } from "@/components/ThemeToast";
import { ThemeMenu, ThemeMenuItem } from "@/components/ThemeMenu";
import { AuthContext } from "@/context/AuthContext";
import { ServerContext } from "@/context/ServerContext";
import { usePersistentTheme } from "@/context/usePersistentTheme";
import api from "@/services/AxiosInstance";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useRouter, useSegments } from "expo-router";
import * as WebBrowser from 'expo-web-browser';
import { VariableContextProvider } from "nativewind";
import { useContext, useEffect, useState } from "react";
import { Image, Linking, Platform, Text, View } from "react-native";
import { PaperProvider } from "react-native-paper";
import Toast from "react-native-toast-message";

// lets the web popup hand the redirect back to the opener
WebBrowser.maybeCompleteAuthSession();

export default function AppLayout()
{
	const {theme, toggleTheme, themeScheme} = usePersistentTheme()
	const {token, username, anilistToken, setAnilistToken, logout} = useContext(AuthContext);
	const [optionsVisible, setOptionsVisible] = useState<boolean>(false);
	const segments = useSegments();
	const router = useRouter();
	const { isAvailable } = useContext(ServerContext)
	
	const handleRedirect = (event: { url: string }) => 
	{
		// AniList sends token in URL fragment (#)
		const [, fragment] = event.url.split('#');
		if (!fragment) return;
		const anilist = new URLSearchParams(fragment).get('access_token');
		if (!anilist) return;
		api.post('/users/me/anilist/link', { anilist_token: anilist })
			.then(async () => 
			{
				await AsyncStorage.setItem('anilist_token', anilist);
				setAnilistToken(anilist);
				// reload so every screen picks up the linked account
				if (Platform.OS === 'web')
				{
					// drop the #access_token fragment so it isn't re-processed
					window.location.replace(window.location.pathname);
				}
				else
				{
					router.replace('/app');
				}
			})
			.catch(error => console.error('Error linking Anilist:', error));
	};

	useEffect(() => 
	{
		const subscription = Linking.addEventListener('url', handleRedirect);
		Linking.getInitialURL().then((url) => 
		{
			if (url) handleRedirect({ url });
		});
		return () => subscription.remove();
	}, []);

	useEffect(() => 
	{
		if (!token || !anilistToken || anilistToken === "undefined") return;
		console.log(token, anilistToken)
		api.get('/users/me/anilist/status')
			.then(({ data }) => 
			{
				if (data.linked && !data.valid)
				{
					Toast.show({
						type: 'anilistExpired',
						text1: 'Your Anilist token has expired',
						text2: 'Please log in to Anilist again to keep syncing.',
						position: 'top',
						autoHide: false,
						props: {
							actionLabel: 'Relogin to Anilist',
							onAction: () => 
							{
								Toast.hide();
								linkAnilist();
							},
						},
					});
				}
			})
			.catch(() => {}); // can't verify right now, so stay quiet
	}, [token, anilistToken]);

	useEffect(() => 
	{
		const inAuthGroup = segments[0] === "app" && segments[1] === "users";
		if (!inAuthGroup && !token) 
		{
			router.replace("/app/users/login");
			return;
		}
	}, [token, segments, router]);
	
	const onTitleClicked = () => 
	{
		const inAuthGroup = segments[0] === "app" && segments[1] === "users";
		if (inAuthGroup)
		{
			router.navigate("/")
		}
		else
		{
			router.navigate("/app/users/login")
		}
	}

	const linkAnilist = () => 
	{
		// AniList only redirects to the URL registered on the client, so dev uses its own client id
		const clientId = process.env.EXPO_PUBLIC_ANILIST_CLIENT_ID ?? 32540;
		const authUrl = `https://anilist.co/api/v2/oauth/authorize?client_id=${clientId}&response_type=token`;
		// Open the URL in the device's browser
		WebBrowser.openAuthSessionAsync(authUrl).then((result) => 
		{
			if (result.type === 'success') handleRedirect(result);
		});
	};
	
	if (segments[0] === "app" && !isAvailable)
	{
		return (
			<LoadingScreen text="booting up the server. please wait..." />
		);
	}

	return (

		<VariableContextProvider value={theme}>
			<PaperProvider>
				<Stack
					screenOptions={{
						contentStyle: {backgroundColor: theme["--color-background"]},
						headerStyle: {
							backgroundColor: theme["--color-surface"],
						},
						headerTintColor: theme["--color-onSurface"],
						headerLeft: () => <ThemeText className="text-primary text-2xl font-extrabold tracking-wider ml-2" onPress={onTitleClicked}>likh</ThemeText>,
						headerTitleAlign: "center",
						headerTitle: () => null,
						headerRight: () =>
							(
								<View className="mr-2 flex-row items-center">
									{
										token &&
										<Ionicons
											name="bookmarks-sharp"
											size={24}
											onPress={() => router.push("/app/custom-lists")}
											style={{ margin: 10 }}
											className="text-primary icon-button"
										/>
									}
									<Ionicons
										size={24}
										name={themeScheme === "dark" ? 'moon-sharp' : 'sunny-sharp'}
										onPress={toggleTheme}
										style={[Platform.OS === 'ios' && {margin: 'auto'}]}
										className="text-primary auto icon-button"
									/>
									{
										<ThemeMenu
											visible={optionsVisible}
											onDismiss={() => setOptionsVisible(false)}
											anchorPosition="bottom"
											anchor={
												<ThemeButton
													onPress={() => setOptionsVisible(true)}
													mode="text"
												>
													<Ionicons name="person"
														className="color-onSurfaceVariant"
													/>
													<Text
														className="text-onSurfaceVariant"
													>{username}</Text>
												</ThemeButton>
											}
										>
											<ThemeMenuItem 
												onPress={() => 
												{
													if (anilistToken == null || anilistToken === undefined || anilistToken === "undefined" || anilistToken === '')
													{
														setOptionsVisible(false);
														linkAnilist();
													}
												}}
												leadingIcon={() => (
													<Image
														source={{ uri: 'https://docs.anilist.co/anilist.png' }}
														className="w-6 h-6 rounded"
													/>
												)}
												title={anilistToken == null || anilistToken === undefined || anilistToken === "undefined" || anilistToken === '' ? "Link your Anilist account" : "Anilist linked"}
											/>
											<ThemeMenuItem 
												onPress={async () => 
												{
													setOptionsVisible(false);
													router.navigate('/app/settings')
												}} title="Settings" leadingIcon={"cog"}
											/>
											<ThemeMenuItem 
												onPress={async () => 
												{
													setOptionsVisible(false);
													await logout();
													router.navigate('/app/users/login') // may not be ideal to refresh
												}} title="Logout" leadingIcon={"logout"}
											/>
										</ThemeMenu>
									}
								</View>
							)
					}}
				>
				</Stack>
				<Toast config={toastConfig}/>
			</PaperProvider>
		</VariableContextProvider>
	)
}