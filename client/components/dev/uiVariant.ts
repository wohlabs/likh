// Dev-only switch between design versions, for the /dev/compare page.
// Open any page with ?ui=b and that browser tab (or compare frame) keeps version B while you click around.
// Kept in window.name, which each frame has to itself (sessionStorage is shared by frames in one tab).
// Production builds always get version A.
import { Platform } from "react-native";

export type UiVariant = "a" | "b";

export function getUiVariant(): UiVariant
{
	if (!__DEV__ || Platform.OS !== "web" || typeof window === "undefined") return "a";
	const fromUrl = new URLSearchParams(window.location.search).get("ui");
	if (fromUrl === "a" || fromUrl === "b") window.name = `likh-ui-${fromUrl}`;
	return window.name === "likh-ui-b" ? "b" : "a";
}
