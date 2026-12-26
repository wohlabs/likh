import { ServerContext } from '@/context/ServerContext';
import api, { onLoginRejected } from '@/services/AxiosInstance';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type Profile = { username: string; avatar: string | null };

export const AuthContext = createContext({
	token: null as string | null,
	username: null as string | null,
	anilistToken: "" as string | null,
	loading: true,
	login: async (_userData: any) => {},
	logout: async () => {},
	setAnilistLink: async (_anilistToken: string) => {},
	avatar: null as string | null, // id of your profile picture (an image file), or null
	setProfile: async (_profile: Profile) => {},
});

// a missing token must not be saved: the browser would store it as the text "undefined"
const saveAnilistToken = async (anilistToken?: string | null) =>
{
	if (anilistToken) await AsyncStorage.setItem('anilist_token', anilistToken);
	else await AsyncStorage.removeItem('anilist_token');
};

const saveAvatar = async (avatar?: string | null) =>
{
	if (avatar) await AsyncStorage.setItem('avatar', avatar);
	else await AsyncStorage.removeItem('avatar');
};

export const AuthProvider = ({ children }: any) => 
{
	const [token, setToken] = useState<string | null>(null);
	const [username, setUsername] = useState<string | null>(null);
	const [anilistToken, setAnilistToken] = useState<string | null>(null);
	const [avatar, setAvatar] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);
	const { isAvailable } = useContext(ServerContext);

	// Load token from storage
	useEffect(() => 
	{
		const loadUser = async () => 
		{
			try 
			{
				const storedToken = await AsyncStorage.getItem('token');
				const storedUsername = await AsyncStorage.getItem('username');
				setAvatar(await AsyncStorage.getItem('avatar'));
				const stored = await AsyncStorage.getItem('anilist_token');
				// clear the "undefined" / "null" text older versions saved
				const storedAnilistToken = stored && stored !== 'undefined' && stored !== 'null' ? stored : null;
				if (stored !== storedAnilistToken) await AsyncStorage.removeItem('anilist_token');
				setToken(storedToken);
				setUsername(storedUsername);
				setAnilistToken(storedAnilistToken);
			}
			catch (error) 
			{
				console.error('Failed to load user:', error);
			}
			finally 
			{
				setLoading(false);
			}
		};
		loadUser();
	}, []);

	const login = async (userData: any) => 
	{
		try 
		{
			await AsyncStorage.setItem('token', userData.token);
			await AsyncStorage.setItem('username', userData.username);
			await saveAvatar(userData.avatar);
			setAvatar(userData.avatar || null);
			await saveAnilistToken(userData.anilist_token);
			setToken(userData.token);
			setUsername(userData.username);
			setAnilistToken(userData.anilist_token || null);
		}
		catch (error) 
		{
			console.error('Failed to login:', error);
		}
	};

	const logout = async () => 
	{
		try 
		{
			await AsyncStorage.removeItem('token');
			await AsyncStorage.removeItem('username');
			await AsyncStorage.removeItem('anilist_token');
			await AsyncStorage.removeItem('avatar');
			setAvatar(null);
			setToken(null);
			setUsername(null);
			setAnilistToken(null);
		}
		catch (error) 
		{
			console.error('Failed to logout:', error);
		}
	};

	// `logout` only calls setters, so the first one stays good
	// eslint-disable-next-line react-hooks/exhaustive-deps
	useEffect(() => onLoginRejected(logout), []);

	// after changing your name or picture here, or to pick up a change made on another device
	const setProfile = useCallback(async (profile: Profile) =>
	{
		await AsyncStorage.setItem('username', profile.username);
		await saveAvatar(profile.avatar);
		setUsername(profile.username);
		setAvatar(profile.avatar || null);
	}, []);

	useEffect(() =>
	{
		if (!token || !isAvailable) return;
		api.get('/users/me').then((res) => setProfile(res.data)).catch(() => {});
	}, [token, isAvailable, setProfile]);

	// after (re)linking AniList
	const setAnilistLink = async (newToken: string) =>
	{
		await saveAnilistToken(newToken);
		setAnilistToken(newToken || null);
	};

	return (
		<AuthContext.Provider value={{ token, username, anilistToken, loading, login, logout, setAnilistLink, avatar, setProfile }}>
			{children}
		</AuthContext.Provider>
	);
};
