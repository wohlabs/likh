// Theme choice: dark (default), light, or follow the system.
// It's saved to your account, so it follows you to every device and browser. A copy is kept on the
// device too, so pages before log in (landing, log in) and the first paint after it look right.
// The palette lives in components/brand.tsx (C); this switches it and redraws the app.
import { Scheme, setPalette } from "@/components/brand";
import { AuthContext } from "@/context/AuthContext";
import { ServerContext } from "@/context/ServerContext";
import api from "@/services/AxiosInstance";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { useColorScheme } from "react-native";

export type ThemeMode = Scheme | "system";
const STORAGE_KEY = "likh_theme"; // new key: the old "APP_THEME" belonged to the 1.0 colours
const isMode = (m: unknown): m is ThemeMode => m === "dark" || m === "light" || m === "system";

type ThemeContextValue = { mode: ThemeMode; scheme: Scheme; setMode: (m: ThemeMode) => void; ready: boolean };

const ThemeContext = createContext<ThemeContextValue>({ mode: "dark", scheme: "dark", setMode: () => {}, ready: false });
export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }: { children: ReactNode })
{
	const system = useColorScheme();
	const { token } = useContext(AuthContext);
	const { isAvailable } = useContext(ServerContext);
	const [mode, setModeState] = useState<ThemeMode>("dark");
	const [ready, setReady] = useState(false);

	const keep = useCallback((m: ThemeMode) =>
	{
		setModeState(m);
		AsyncStorage.setItem(STORAGE_KEY, m);
	}, []);

	// the device's copy first: instant
	useEffect(() =>
	{
		AsyncStorage.getItem(STORAGE_KEY)
			.then((saved) => { if (isMode(saved)) setModeState(saved); })
			.finally(() => setReady(true));
	}, []);

	// then the account's choice, once logged in and the server is up
	useEffect(() =>
	{
		if (!token || !isAvailable) return;
		let cancelled = false;
		api.get("/users/me/settings")
			.then((res) =>
			{
				const saved = res.data?.theme;
				if (cancelled) return;
				if (isMode(saved)) keep(saved);
				// an account from before themes were saved: give it this device's choice
				else AsyncStorage.getItem(STORAGE_KEY).then((local) => { if (isMode(local)) api.put("/users/me/settings", { theme: local }).catch(() => {}); });
			})
			.catch(() => {});
		return () => { cancelled = true; };
	}, [token, isAvailable, keep]);

	const setMode = useCallback((m: ThemeMode) =>
	{
		keep(m);
		if (token) api.put("/users/me/settings", { theme: m }).catch(() => {}); // the device copy still holds it if this fails
	}, [keep, token]);

	const scheme: Scheme = mode === "system" ? (system === "light" ? "light" : "dark") : mode;
	// switch the palette before anything below renders, so every C.* read gets the new colours
	setPalette(scheme);

	return (
		<ThemeContext.Provider value={{ mode, scheme, setMode, ready }}>
			{children}
		</ThemeContext.Provider>
	);
}
