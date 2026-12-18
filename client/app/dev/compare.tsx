// Dev-only: landing page A and B side by side (web).
// Each version loads in its own frame at a real desktop or phone width, scaled to fit,
// so its layout behaves exactly as it would on that screen.
import { Redirect } from "expo-router";
import React, { useState } from "react";
import { Platform, Pressable, Text, useWindowDimensions, View } from "react-native";

const DEVICES = {
	desktop: { width: 1280, label: "Desktop · 1280px" },
	phone: { width: 390, label: "Phone · 390px" },
} as const;
type Device = keyof typeof DEVICES;

const VERSIONS = [
	{ key: "a", title: "A · previous", note: "tilted feature cards, three slogans", src: "/?v=a" },
	{ key: "b", title: "B · current", note: "app preview, AniList, AI wording", src: "/?v=b" },
];

function Frame({ src, device, columnWidth, height }: { src: string; device: Device; columnWidth: number; height: number })
{
	const frameWidth = DEVICES[device].width;
	const scale = Math.min(1, columnWidth / frameWidth);
	return (
		<View style={{ width: frameWidth * scale, height, overflow: "hidden", borderRadius: 12, borderWidth: 1, borderColor: "#2F2F2F", alignSelf: "center" }}>
			{React.createElement("iframe", {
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
	const [device, setDevice] = useState<Device>("desktop");

	if (!__DEV__ || Platform.OS !== "web") return <Redirect href="/" />;

	const gap = 16;
	const columnWidth = (width - gap * 3) / 2;
	const frameHeight = height - 96;

	return (
		<View style={{ flex: 1, backgroundColor: "#0B0B0B", padding: gap, gap: 12 }}>
			<View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
				<Text style={{ color: "#F4F1EA", fontSize: 18, fontWeight: "700" }}>likh landing · A / B</Text>
				<View style={{ flexDirection: "row", gap: 6, backgroundColor: "#1E1E1E", padding: 4, borderRadius: 999 }}>
					{(Object.keys(DEVICES) as Device[]).map((d) => (
						<Pressable key={d} onPress={() => setDevice(d)} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: device === d ? "#F4F1EA" : "transparent" }}>
							<Text style={{ color: device === d ? "#141414" : "#A19E97", fontWeight: "600" }}>{DEVICES[d].label}</Text>
						</Pressable>
					))}
				</View>
			</View>

			<View style={{ flex: 1, flexDirection: "row", gap }}>
				{VERSIONS.map((ver) => (
					<View key={ver.key} style={{ width: columnWidth, gap: 8 }}>
						<View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
							<Text style={{ color: "#F8E04E", fontSize: 15, fontWeight: "700" }}>{ver.title}</Text>
							<Text style={{ color: "#A19E97", fontSize: 13 }}>{ver.note}</Text>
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
			</View>
		</View>
	);
}
