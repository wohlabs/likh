// The app's frame while it loads (web only, drawn into the HTML): the top bar on wide screens, the tab bar
// on phones, and empty covers for the library. "needs-login" sends logged-out visitors to log in (StaticPage.web.tsx).
// Pages show their own placeholders once they're running.
import { C, Wordmark } from "@/components/brand";
import StaticLayouts, { SPLIT_AT_768 } from "@/components/StaticLayouts";
import { TOP_BAR_HEIGHT, WIDE_MIN_WIDTH } from "@/components/nav/AppNav";
import { usePageWidth } from "@/components/pageWidth";
import { View, ViewStyle } from "react-native";

export default function AppSkeleton({ library }: { library: boolean })
{
	return <StaticLayouts layouts={SPLIT_AT_768} who="in"><Frame library={library} /></StaticLayouts>;
}

function Frame({ library }: { library: boolean })
{
	const wide = usePageWidth() >= WIDE_MIN_WIDTH;
	return (
		<View className="needs-login" style={{ flex: 1, overflow: "hidden", backgroundColor: C.ink }}>
			{wide && (
				<View className="flex-row items-center justify-between" style={{ height: TOP_BAR_HEIGHT, paddingHorizontal: 28, borderBottomWidth: 1, borderColor: C.line }}>
					<View style={{ width: 200 }}><Wordmark size={28} /></View>
					<View style={{ flex: 1, alignItems: "center", paddingHorizontal: 24 }}>
						<View className="rounded-full" style={{ width: "100%", maxWidth: 560, height: 44, backgroundColor: C.panel }} />
					</View>
					<View style={{ width: 200, alignItems: "flex-end", paddingRight: 4 }}>
						<View className="rounded-full" style={{ width: 40, height: 40, backgroundColor: C.panel2 }} />
					</View>
				</View>
			)}
			{library && <LibraryShape wide={wide} />}
			{!wide && (
				<View className="absolute left-0 right-0 items-center" style={{ bottom: 14 }}>
					<View className="rounded-full" style={{ width: 214, height: 62, backgroundColor: C.panel, borderWidth: 1, borderColor: C.lineStrong }} />
				</View>
			)}
		</View>
	);
}

/** Same sizes as components/library/Library.tsx while it loads. */
function LibraryShape({ wide }: { wide: boolean })
{
	const pad = wide ? 40 : 16;
	const gap = wide ? 22 : 14;
	const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(150px, 45%), 1fr))", columnGap: gap, rowGap: gap + 8 } as unknown as ViewStyle;
	return (
		<>
			<View style={{ paddingHorizontal: pad, paddingTop: wide ? 44 : 22, gap: 6 }}>
				<View className="rounded-xl" style={{ width: wide ? 260 : 180, height: wide ? 42 : 28, backgroundColor: C.panel }} />
				<View className="rounded-lg" style={{ width: 110, height: 16, backgroundColor: C.panel }} />
			</View>
			<View style={[{ paddingHorizontal: pad, paddingTop: 30 }, grid]}>
				{Array.from({ length: wide ? 14 : 4 }, (_, i) => (
					<View key={i} className="gap-2.5">
						<View className="rounded-2xl" style={{ aspectRatio: 0.7, backgroundColor: C.panel }} />
						<View className="rounded-full" style={{ height: 12, width: "75%", backgroundColor: C.panel }} />
					</View>
				))}
			</View>
		</>
	);
}
