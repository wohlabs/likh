import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000"; // Fallback to localhost if not defined. The fallback is important to avoid webpack from optimizing away the environment variable

const api = axios.create({
	baseURL: API_URL, // Replace with your backend URL
	timeout: 10000,
	headers: {
		"bypass-tunnel-reminder": true
	}
});

// Mock mode for UI work without a server: `npm run mock`. Dev builds only.
if (__DEV__ && process.env.EXPO_PUBLIC_MOCK === "1")
{
	// eslint-disable-next-line @typescript-eslint/no-require-imports
	require("@/mocks/install").installMocks(api, API_URL);
}

// Request interceptor to attach token
api.interceptors.request.use(
	async (config) => 
	{
		const token = await AsyncStorage.getItem('token');
		if (token && config.headers)
		{
			config.headers.Authorization = `Bearer ${token}`;
		}
		return config;
	},
	(error) => Promise.reject(error)
);

export default api;
