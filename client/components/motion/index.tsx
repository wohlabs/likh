// Animations. iOS and Android use react-native-reanimated as it is. On the web that library is about
// 690 KB on every page, so index.web.tsx has a small version of just the parts likh uses, with the same
// names. Import from "@/components/motion", never from react-native-reanimated, and if you need
// something new from it, add it to both files. (Both must end in .tsx, or the web picks up this one.)
export {
	default, Easing, FadeIn, FadeInDown, FadeInLeft, FadeInRight, FadeOut, interpolateColor, LinearTransition, ReduceMotion,
	useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
} from "react-native-reanimated";
