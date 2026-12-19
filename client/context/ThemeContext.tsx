// Theme choice: dark (default), light, or follow the system.
// It's saved to your account, so it follows you to every device and browser. A copy is kept on the
// device too, so pages before log in (landing, log in) and the first paint after it look right.
// The palette lives in components/brand.tsx (C); this switches it and redraws the app.
// Glass (see-through bars, components/Glass.tsx) is a separate on/off, saved the same way. It works
// with both themes, and stays off when the device asks for less transparency.
import { Scheme, setPalette } from "@/components/brand";
import { AuthContext } from "@/context/AuthContext";
import { ServerContext } from "@/context/ServerContext";
import api from "@/services/AxiosInstance";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { AccessibilityInfo, Platform, useColorScheme } from "react-native";
import { GLASS_SUPPORTED } from "@/components/glassSupport";

export type ThemeMode = Scheme | "system";
const STORAGE_KEY = "likh_theme"; // new key: the old "APP_THEME" belonged to the 1.0 colours
const GLASS_KEY = "likh_glass";
const isMode = (m: unknown): m is ThemeMode => m === "dark" || m === "light" || m === "system";

// dev preview on web: ?glass=1 or ?glass=0 forces it for this page load (the compare page uses it); never saved
const GLASS_PREVIEW: boolean | null = (() =>
{
	if (!__DEV__ || Platform.OS !== "web" || typeof window === "undefined") return null;
	const v = new URLSearchParams(window.location.search).get("glass");
	return v === "1" ? true : v === "0" ? false : null;
})();

type ThemeContextValue = {
	mode: ThemeMode; scheme: Scheme; setMode: (m: ThemeMode) => void; ready: boolean;
	/** your choice */ glass: boolean; setGlass: (on: boolean) => void;
	/** whether glass is drawn: your choice, if this device can, and it hasn't asked for less transparency */ glassOn: boolean;
};

const ThemeContext = createContext<ThemeContextValue>({ mode: "dark", scheme: "dark", setMode: () => {}, ready: false, glass: false, setGlass: () => {}, glassOn: false });
export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }: { children: ReactNode })
{
	const system = useColorScheme();
	const { token } = useContext(AuthContext);
	const { isAvailable } = useContext(ServerContext);
	const [mode, setModeState] = useState<ThemeMode>("dark");
	const [ready, setReady] = useState(false);
	const [glass, setGlassState] = useState(false);
	const reduceTransparency = useReduceTransparency();

	const keep = useCallback((m: ThemeMode) =>
	{
		setModeState(m);
		AsyncStorage.setItem(STORAGE_KEY, m);
	}, []);

	const keepGlass = useCallback((on: boolean) =>
	{
		setGlassState(on);
		AsyncStorage.setItem(GLASS_KEY, on ? "1" : "0");
	}, []);

	// the device's copy first: instant
	useEffect(() =>
	{
		AsyncStorage.getItem(GLASS_KEY).then((g) => g !== null && setGlassState(g === "1"));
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
				if (typeof res.data?.glass === "boolean") keepGlass(res.data.glass);
				if (isMode(saved)) keep(saved);
				// an account from before themes were saved: give it this device's choice
				else AsyncStorage.getItem(STORAGE_KEY).then((local) => { if (isMode(local)) api.put("/users/me/settings", { theme: local }).catch(() => {}); });
			})
			.catch(() => {});
		return () => { cancelled = true; };
	}, [token, isAvailable, keep, keepGlass]);

	const setMode = useCallback((m: ThemeMode) =>
	{
		keep(m);
		if (token) api.put("/users/me/settings", { theme: m }).catch(() => {}); // the device copy still holds it if this fails
	}, [keep, token]);

	const setGlass = useCallback((on: boolean) =>
	{
		keepGlass(on);
		if (token) api.put("/users/me/settings", { glass: on }).catch(() => {});
	}, [keepGlass, token]);

	const glassOn = GLASS_SUPPORTED && !reduceTransparency && (GLASS_PREVIEW ?? glass);

	const scheme: Scheme = mode === "system" ? (system === "light" ? "light" : "dark") : mode;
	// switch the palette before anything below renders, so every C.* read gets the new colours
	setPalette(scheme);

	return (
		<ThemeContext.Provider value={{ mode, scheme, setMode, ready, glass, setGlass, glassOn }}>
			{children}
		</ThemeContext.Provider>
	);
}

/** True when the device asks for less transparency (iOS setting, or the browser's prefers-reduced-transparency). */
function useReduceTransparency()
{
	const [reduce, setReduce] = useState(false);
	useEffect(() =>
	{
		if (Platform.OS === "web")
		{
			if (typeof window === "undefined" || !window.matchMedia) return;
			const q = window.matchMedia("(prefers-reduced-transparency: reduce)");
			setReduce(q.matches);
			const on = (e: MediaQueryListEvent) => setReduce(e.matches);
			q.addEventListener?.("change", on);
			return () => q.removeEventListener?.("change", on);
		}
		if (Platform.OS !== "ios") return;
		AccessibilityInfo.isReduceTransparencyEnabled().then(setReduce);
		const sub = AccessibilityInfo.addEventListener("reduceTransparencyChanged", setReduce);
		return () => sub.remove();
	}, []);
	return reduce;
}
