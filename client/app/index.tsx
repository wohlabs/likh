import Landing from "@/components/landing/Landing";
import { setSignupsPreview, signupsClosed } from "@/components/landing/signups";
import { useLocalSearchParams } from "expo-router";
import React from "react";

export default function LandingPage()
{
	// dev only: "/?v=waitlist" or "/?v=signup" previews a version (see app/dev/compare.tsx)
	// "/?join=1": arrived from a "join the waitlist" link, so put the cursor in the email field
	const { v, join } = useLocalSearchParams<{ v?: string; join?: string }>();
	setSignupsPreview(v);
	return <Landing variant={signupsClosed() ? "waitlist" : "signup"} focusWaitlist={join === "1"} />;
}
