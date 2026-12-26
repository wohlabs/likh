// The images of a note in the viewer: one at a time, side by side in a strip you can slide through.
// With more than one image, a still arrow sits on each edge that has more to see:
// on phones they hint that you can slide, on wider screens they're the buttons you click.
import Tap from "@/components/Tap";
import { C } from "@/components/brand";
import { Glass } from "@/components/Glass";
import { WIDE_MIN_WIDTH } from "@/components/nav/AppNav";
import { Feather } from "@expo/vector-icons";
import { useRef, useState } from "react";
import { Image, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, useWindowDimensions, View } from "react-native";

const HEIGHT = 300;
const solid = () => ({ backgroundColor: C.panel2, borderWidth: 1, borderColor: C.lineStrong, boxShadow: "0px 6px 16px rgba(0,0,0,0.35)" }) as object; // read per render: the palette follows the theme

export default function NoteImages({ images }: { images: string[] })
{
	const { width: screen } = useWindowDimensions();
	const wide = screen >= WIDE_MIN_WIDTH;
	const [w, setW] = useState(0);
	const [shown, setShown] = useState(0);
	const strip = useRef<ScrollView>(null);
	const many = images.length > 1;

	const go = (i: number) =>
	{
		const next = Math.max(0, Math.min(images.length - 1, i));
		setShown(next);
		strip.current?.scrollTo({ x: next * w, animated: true });
	};

	const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
	{
		if (!w) return;
		const i = Math.round(e.nativeEvent.contentOffset.x / w);
		if (i !== shown && i >= 0 && i < images.length) setShown(i);
	};

	return (
		<View className="gap-2">
			<View style={{ height: HEIGHT, borderRadius: 18, overflow: "hidden" }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
				{w > 0 && (
					<ScrollView
						ref={strip}
						horizontal
						pagingEnabled
						showsHorizontalScrollIndicator={false}
						scrollEnabled={many}
						onScroll={onScroll}
						scrollEventThrottle={32}
						accessibilityLabel={many ? `image ${shown + 1} of ${images.length}` : "image"}
					>
						{images.map((img, i) => (
							<View key={i} style={{ width: w, height: HEIGHT, alignItems: "center", justifyContent: "center" }}>
								{img
									? <Image source={{ uri: img }} resizeMode="contain" style={{ width: "100%", height: "100%" }} accessibilityLabel={`image ${i + 1} of ${images.length}`} />
									: <View style={{ width: "100%", height: "100%", backgroundColor: C.panel2 }} />}
							</View>
						))}
					</ScrollView>
				)}

				{many && shown > 0 && <EdgeArrow side="left" wide={wide} onPress={() => go(shown - 1)} />}
				{many && shown < images.length - 1 && <EdgeArrow side="right" wide={wide} onPress={() => go(shown + 1)} />}
			</View>

			{many && (
				<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
					{images.map((img, i) => (
						<Pressable key={i} accessibilityRole="button" accessibilityLabel={`show image ${i + 1}`} onPress={() => go(i)}
							style={{ width: 56, height: 56, borderRadius: 12, overflow: "hidden", borderWidth: 2, borderColor: i === shown ? C.accentInk : "transparent", backgroundColor: C.panel2 }}>
							{!!img && <Image source={{ uri: img }} resizeMode="cover" style={{ width: "100%", height: "100%" }} />}
						</Pressable>
					))}
				</ScrollView>
			)}
		</View>
	);
}

// A round glass arrow on the edge of the image: a still hint on phones (slide), the button on wider screens.
function EdgeArrow({ side, wide, onPress }: { side: "left" | "right"; wide: boolean; onPress: () => void })
{
	const size = wide ? 40 : 34;
	return (
		<View style={{ position: "absolute", top: 0, bottom: 0, [side]: 10, justifyContent: "center" }} pointerEvents="box-none">
			<Tap accessibilityRole="button" accessibilityLabel={side === "right" ? "next image" : "previous image"} onPress={onPress} hitSlop={8}
				className="active:opacity-70 hover:opacity-90">
				<Glass strength="panel" solid={solid()} style={{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center" }}>
					<Feather name={side === "right" ? "chevron-right" : "chevron-left"} size={wide ? 22 : 19} color={C.text} />
				</Glass>
			</Tap>
		</View>
	);
}
