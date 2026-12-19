// Dev-only: versions of a page side by side (web). Pages: navigation + library (main vs this branch),
// the landing page (open sign-up vs waitlist), and the You page (main, current, redesign).
// Each version loads in its own frame at a real desktop or phone width, scaled to fit,
// so its layout behaves exactly as it would on that screen.
import { Redirect, router, useLocalSearchParams } from "expo-router";
import React from "react";
import { Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";

const DEVICES = {
	desktop: { width: 1280, label: "desktop · 1280px" },
	phone: { width: 390, label: "phone · 390px" },
} as const;
type Device = keyof typeof DEVICES;

type Version = { key: string; title: string; note: string; src: string };

// Version A is what's on main, served by a separate copy on port 8083
// (from the likh-main folder next to this repo: `cd ../likh-main/client && npx expo start --web --port 8083`).
// It's another origin, so log in once inside its frame.
const MAIN_URL = "http://localhost:8083";

const PAGES: Record<string, { label: string; versions: Version[] }> = {
	library: {
		label: "nav + library",
		versions: [
			{ key: "a", title: "A · main (live today)", note: "old header, gradient covers", src: `${MAIN_URL}/app` },
			{ key: "b", title: "B · likh 2.0", note: "top bar, gallery / shelves / list", src: "/app" },
		],
	},
	you: {
		label: "you page",
		versions: [
			{ key: "a", title: "A · main (live today)", note: "settings page on main", src: `${MAIN_URL}/app/settings` },
			{ key: "b", title: "B · current", note: "this branch before the redesign", src: "/app/settings?v=current" },
			{ key: "c", title: "C · redesign", note: "profile + settings, saves instantly", src: "/app/settings" },
		],
	},
	landing: {
		label: "landing: sign-up vs waitlist",
		versions: [
			{ key: "a", title: "A · open sign-up", note: "anyone can make an account (live today)", src: "/?v=signup" },
			{ key: "b", title: "B · waitlist", note: "email-only waitlist hero, floating stickers; log in stays", src: "/?v=waitlist" },
		],
	},
};

function Toggle<T extends string>({ options, value, onChange }: { options: { key: T; label: string }[]; value: T; onChange: (v: T) => void })
{
	return (
		<View style={{ flexDirection: "row", gap: 4, backgroundColor: "#1E1E1E", padding: 4, borderRadius: 999 }}>
			{options.map((o) => (
				<Pressable key={o.key} onPress={() => onChange(o.key)} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: value === o.key ? "#F4F1EA" : "transparent" }}>
					<Text style={{ color: value === o.key ? "#141414" : "#A19E97", fontWeight: "600" }}>{o.label}</Text>
				</Pressable>
			))}
		</View>
	);
}

function Frame({ src, device, columnWidth, height }: { src: string; device: Device; columnWidth: number; height: number })
{
	const frameWidth = DEVICES[device].width;
	const scale = Math.min(1, columnWidth / frameWidth);
	return (
		<View style={{ width: frameWidth * scale, height, overflow: "hidden", borderRadius: 12, borderWidth: 1, borderColor: "#2F2F2F", alignSelf: "center" }}>
			{React.createElement("iframe", {
				key: `${src}-${device}`,
				src,
				title: src,
				style: { width: frameWidth, height: height / scale, flexShrink: 0, border: 0, transform: `scale(${scale})`, transformOrigin: "top left", background: "#141414" },
			})}
		</View>
	);
}

export default function Compare()
{
	const { width, height } = useWindowDimensions();
	const params = useLocalSearchParams<{ page?: string; device?: string }>();
	const page = params.page && PAGES[params.page] ? params.page : "library";
	const device: Device = params.device === "phone" ? "phone" : "desktop";

	if (!__DEV__ || Platform.OS !== "web") return <Redirect href="/" />;

	const { versions } = PAGES[page];
	const gap = 16;
	const columnWidth = Math.max(device === "phone" ? 300 : 420, (width - gap * (versions.length + 1)) / versions.length);
	const frameHeight = height - 100;

	return (
		<View style={{ flex: 1, backgroundColor: "#0B0B0B", padding: gap, gap: 12 }}>
			<View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
				<Text style={{ color: "#F4F1EA", fontSize: 18, fontWeight: "700" }}>likh · compare</Text>
				<View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
					<Toggle
						options={Object.entries(PAGES).map(([key, p]) => ({ key, label: p.label }))}
						value={page}
						onChange={(v) => router.setParams({ page: v })}
					/>
					<Toggle
						options={(Object.keys(DEVICES) as Device[]).map((d) => ({ key: d, label: DEVICES[d].label }))}
						value={device}
						onChange={(v) => router.setParams({ device: v })}
					/>
				</View>
			</View>

			<ScrollView horizontal contentContainerStyle={{ gap }} style={{ flex: 1 }}>
				{versions.map((ver) => (
					<View key={ver.key} style={{ width: columnWidth, gap: 8 }}>
						<View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
							<Text style={{ color: "#F8E04E", fontSize: 15, fontWeight: "700" }}>{ver.title}</Text>
							<Text style={{ color: "#A19E97", fontSize: 13, flexShrink: 1 }} numberOfLines={1}>{ver.note}</Text>
							<Text
								onPress={() => window.open(ver.src, "_blank")}
								style={{ color: "#D4D0C7", fontSize: 13, textDecorationLine: "underline", marginLeft: "auto" }}
							>
								open full size
							</Text>
						</View>
						<Frame src={ver.src} device={device} columnWidth={columnWidth} height={frameHeight} />
					</View>
				))}
			</ScrollView>
		</View>
	);
}
