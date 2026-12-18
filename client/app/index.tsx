// Landing page. Two designs exist while we compare them:
//   A = previous (tilted feature cards, three slogans)
//   B = current  (app preview, AniList, AI wording)
// Users always get B. In development, add ?v=a to see A, or open /dev/compare for both side by side.
// Once a winner is picked, delete the other file in components/landing/.
import LandingA from "@/components/landing/LandingA";
import LandingB from "@/components/landing/LandingB";
import { useLocalSearchParams } from "expo-router";
import React from "react";

export default function LandingPage()
{
	const { v } = useLocalSearchParams<{ v?: string }>();
	if (__DEV__ && v === "a") return <LandingA />;
	return <LandingB />;
}
