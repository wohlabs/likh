// For pages that are drawn into the HTML (components/StaticPage.web.tsx). The build doesn't know the
// visitor's screen, or whether they're logged in, so it draws one copy for each case. global.css shows the
// one that fits, before any JavaScript has loaded. In the running app this is just `children`.
import { AuthContext } from "@/context/AuthContext";
import { ReactNode, useContext } from "react";
import { Platform, View } from "react-native";
import { PageWidth } from "./pageWidth";

/** class in global.css → the width to lay the page out for */
type Layouts = Record<string, number>;
export const SPLIT_AT_640: Layouts = { "static-under-640": 390, "static-from-640": 1280 };
export const SPLIT_AT_768: Layouts = { "static-under-768": 390, "static-from-768": 1280 };

export default function StaticLayouts({ layouts, who = "everyone", children }: {
	layouts: Layouts;
	/** "both": the page differs once you're logged in, so draw each version. "in" / "out": only those visitors see it. */
	who?: "everyone" | "both" | "in" | "out";
	children: ReactNode;
}): ReactNode
{
	const auth = useContext(AuthContext);
	if (Platform.OS !== "web" || typeof window !== "undefined") return children;

	const versions = who === "both" ? ["in", "out"] : [who];
	return versions.flatMap((version) => Object.entries(layouts).map(([name, width]) => (
		<AuthContext.Provider key={version + name} value={version === "in" ? { ...auth, token: "someone" } : auth}>
			<PageWidth.Provider value={width}>
				<View className={`${name} static-${version}`} style={{ flex: 1 }}>{children}</View>
			</PageWidth.Provider>
		</AuthContext.Provider>
	)));
}
