// /app/settings: the You page.
// dev only: "?v=current" shows the version from before the redesign, for dev/compare.
import YouPage from "@/components/you/YouPage";
import YouPageCurrent from "@/components/you/YouPageCurrent";
import { useLocalSearchParams } from "expo-router";
import React from "react";

export default function You()
{
	const { v } = useLocalSearchParams<{ v?: string }>();
	if (__DEV__ && v === "current") return <YouPageCurrent />;
	return <YouPage />;
}
