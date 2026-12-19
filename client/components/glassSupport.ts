// Which devices can draw glass. Its own file so ThemeContext can read it without pulling in the views.
import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { Platform } from "react-native";

/** iPhone/iPad on iOS 26 or later: Apple's real Liquid Glass. */
export const NATIVE_GLASS = Platform.OS === "ios" && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

/** Web gets a CSS version (blur + light edge). Android and older iPhones keep the solid look, and don't show the setting. */
export const GLASS_SUPPORTED = NATIVE_GLASS || Platform.OS === "web";
