import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useEffect, useState } from 'react';

export const AuthContext = createContext({
	token: null as string | null,
	username: null as string | null,
	anilistToken: "" as string | null,
	loading: true,
	login: async (_userData: any) => {},
	logout: async () => {},
	setAnilistLink: async (_anilistToken: string) => {},
});

// a missing token must not be saved: the browser would store it as the text "undefined"
const saveAnilistToken = async (anilistToken?: string | null) =>
{
	if (anilistToken) await AsyncStorage.setItem('anilist_token', anilistToken);
	else await AsyncStorage.removeItem('anilist_token');
};

export const AuthProvider = ({ children }: any) => 
{
	const [token, setToken] = useState<string | null>(null);
	const [username, setUsername] = useState<string | null>(null);
	const [anilistToken, setAnilistToken] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);

	// Load token from storage
	useEffect(() => 
	{
		const loadUser = async () => 
		{
			try 
			{
				const storedToken = await AsyncStorage.getItem('token');
				const storedUsername = await AsyncStorage.getItem('username');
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
			setToken(null);
			setUsername(null);
			setAnilistToken(null);
		}
		catch (error) 
		{
			console.error('Failed to logout:', error);
		}
	};

	// after (re)linking AniList
	const setAnilistLink = async (newToken: string) =>
	{
		await saveAnilistToken(newToken);
		setAnilistToken(newToken || null);
	};

	return (
		<AuthContext.Provider value={{ token, username, anilistToken, loading, login, logout, setAnilistLink }}>
			{children}
		</AuthContext.Provider>
	);
};
