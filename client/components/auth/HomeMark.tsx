// The likh wordmark on the log in / sign up screen. It links home; hovering it slides a back arrow
// in on its left so that's clear. On touch screens (no hover) the arrow is always shown, a little softer.
import { C, t } from "@/components/brand";
import { Feather } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";

const canHover = () => Platform.OS === "web" && typeof window !== "undefined" && !!window.matchMedia?.("(hover: hover)").matches;

export default function HomeMark({ size, onPress }: { size: number; onPress: () => void })
{
	const [hover, setHover] = useState(false);
	const [hoverable] = useState(canHover);
	const reduce = useReducedMotion();
	const shown = hoverable ? hover : true;
	const p = useSharedValue(shown ? 1 : 0);

	useEffect(() =>
	{
		p.value = withTiming(shown ? 1 : 0, { duration: reduce ? 0 : 200, easing: Easing.bezier(0.2, 0.8, 0.2, 1) });
	}, [shown, reduce, p]);

	const resting = hoverable ? 1 : 0.6; // read outside the worklet
	const arrow = useAnimatedStyle(() => ({ opacity: p.value * resting, transform: [{ translateX: -8 * (1 - p.value) }] }));
	const icon = Math.round(size * 0.62);

	return (
		<Pressable
			accessibilityRole="link"
			accessibilityLabel="back to the likh home page"
			onPress={onPress}
			onHoverIn={() => setHover(true)}
			onHoverOut={() => setHover(false)}
			className="self-center"
			style={{ paddingHorizontal: 4 }}
		>
			<View className="flex-row items-center">
				{/* hangs off the left edge, so the wordmark stays centred and never moves */}
				<Animated.View pointerEvents="none" style={[{ position: "absolute", right: "100%", marginRight: size * 0.28 }, arrow]}>
					<Feather name="arrow-left" size={icon} color={C.text} />
				</Animated.View>
				<Text style={t("xbold", size, C.text, { letterSpacing: -size * 0.04 })}>
					likh<Text style={{ color: C.accent }}>.</Text>
				</Text>
			</View>
		</Pressable>
	);
}
