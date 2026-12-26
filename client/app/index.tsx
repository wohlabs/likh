import Landing from "@/components/landing/Landing";
import { PageWidth } from "@/components/landing/pageSize";
import { setSignupsPreview, signupsClosed } from "@/components/landing/signups";
import { removeStaticPage } from "@/components/StaticPage";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect } from "react";
import { Platform, View } from "react-native";

// One copy per layout goes into the HTML, and global.css shows the one that fits the screen.
// The widths are the landing page's own breakpoints (640, 960 and 1080).
const STATIC_WIDTHS = { "static-phone": 390, "static-tablet": 768, "static-laptop": 1000, "static-desktop": 1280 };

export default function LandingPage()
{
	// dev only: "/?v=waitlist" or "/?v=signup" previews a version (see app/dev/compare.tsx)
	// "/?join=1": arrived from a "join the waitlist" link, so put the cursor in the email field
	const { v, join } = useLocalSearchParams<{ v?: string; join?: string }>();
	setSignupsPreview(v);
	useEffect(removeStaticPage, []); // this live page is drawn now
	const variant = signupsClosed() ? "waitlist" : "signup";

	// the build, drawing the page that shows before any JavaScript has run (components/StaticPage.web.tsx)
	if (Platform.OS === "web" && typeof window === "undefined")
	{
		return Object.entries(STATIC_WIDTHS).map(([name, width]) => (
			<PageWidth.Provider key={name} value={width}>
				<View className={name} style={{ flex: 1 }}><Landing variant={variant} /></View>
			</PageWidth.Provider>
		));
	}
	return <Landing variant={variant} focusWaitlist={join === "1"} />;
}
