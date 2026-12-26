import Landing from "@/components/landing/Landing";
import { setSignupsPreview, signupsClosed } from "@/components/landing/signups";
import StaticLayouts from "@/components/StaticLayouts";
import { removeStaticPage } from "@/components/StaticPage";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect } from "react";

// The landing page's own breakpoints are 640, 960 and 1080.
const LAYOUTS = { "static-phone": 390, "static-tablet": 768, "static-laptop": 1000, "static-desktop": 1280 };

export default function LandingPage()
{
	// dev only: "/?v=waitlist" or "/?v=signup" previews a version (see app/dev/compare.tsx)
	// "/?join=1": arrived from a "join the waitlist" link, so put the cursor in the email field
	const { v, join } = useLocalSearchParams<{ v?: string; join?: string }>();
	setSignupsPreview(v);
	useEffect(removeStaticPage, []); // this live page is drawn now
	return (
		<StaticLayouts layouts={LAYOUTS} who="both">
			<Landing variant={signupsClosed() ? "waitlist" : "signup"} focusWaitlist={join === "1"} />
		</StaticLayouts>
	);
}
