// A manga in the library: cover first, title underneath, quick actions on the cover.
import Tap from "@/components/Tap";
import { C, t } from "@/components/brand";
import { MangaProps } from "@/services/manga.service";
import { getMangaTitle } from "@/types/IManga";
import { Feather, Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Image, Platform, Pressable, Text, View } from "react-native";

const CAN_HOVER = Platform.OS === "web" && typeof window !== "undefined" && !!window.matchMedia?.("(hover: hover)").matches;

export default function CoverCard({ manga, width, isFavorite, onOpen, onToggleFavorite, onMore }: {
	manga: MangaProps; width: number; isFavorite: boolean;
	onOpen: () => void; onToggleFavorite: () => void; onMore: () => void;
})
{
	const [hovered, setHovered] = useState(false);
	const title = getMangaTitle(manga) ?? "untitled";
	// on touch screens (apps and phone browsers) there's no hover, so the buttons are always there
	const showActions = !CAN_HOVER || hovered;

	return (
		<View style={{ width }} onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
			<Pressable
				accessibilityRole="link"
				accessibilityLabel={`open ${title}`}
				onPress={onOpen}
				onLongPress={onMore}
				className="gap-2.5"
			>
				<View
					className="rounded-2xl overflow-hidden"
					style={{
						aspectRatio: 0.7, backgroundColor: C.panel2, borderWidth: 1, borderColor: hovered ? C.lineStrong : C.line,
						transform: [{ translateY: hovered ? -3 : 0 }], transitionDuration: "150ms",
					} as object}
				>
					{manga.coverImage?.large
						? <Image source={{ uri: manga.coverImage.large }} resizeMode="cover" style={{ width: "100%", height: "100%" }} accessibilityIgnoresInvertColors />
						: <View className="flex-1 items-center justify-center"><Feather name="book" size={26} color={C.muted} /></View>}
				</View>
				<Text numberOfLines={2} style={t("semibold", 15, C.text, { lineHeight: 19 })}>{title}</Text>
			</Pressable>
			{/* on top of the cover, but not inside the link */}
			<View className="absolute top-2 right-2 flex-row gap-1.5" style={{ transform: [{ translateY: hovered ? -3 : 0 }], transitionDuration: "150ms" } as object}>
				{(showActions || isFavorite) && (
					<CoverButton label={isFavorite ? `remove ${title} from favorites` : `add ${title} to favorites`} onPress={onToggleFavorite} active={isFavorite}>
						<Ionicons name={isFavorite ? "heart" : "heart-outline"} size={15} color={isFavorite ? C.dark : ON_COVER} />
					</CoverButton>
				)}
				{showActions && (
					<CoverButton label={`lists for ${title}`} onPress={onMore}>
						<Feather name="more-horizontal" size={15} color={ON_COVER} />
					</CoverButton>
				)}
			</View>
		</View>
	);
}

const ON_COVER = "#fff"; // the circles on covers are dark in both themes, so their icons stay white

function CoverButton({ label, onPress, active, children }: { label: string; onPress: () => void; active?: boolean; children: React.ReactNode })
{
	return (
		<Tap
			accessibilityRole="button"
			accessibilityLabel={label}
			onPress={onPress}
			hitSlop={8}
			className="items-center justify-center rounded-full hover:opacity-90 active:opacity-75"
			style={{ width: 30, height: 30, backgroundColor: active ? C.accent : "rgba(20,20,20,0.78)" }}
		>
			{children}
		</Tap>
	);
}

/** Grey stand-in while the library loads. */
export function CoverSkeleton({ width }: { width: number })
{
	return (
		<View style={{ width }} className="gap-2.5" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
			<View className="rounded-2xl animate-pulse" style={{ aspectRatio: 0.7, backgroundColor: C.panel }} />
			<View className="rounded-full animate-pulse" style={{ height: 12, width: "75%", backgroundColor: C.panel }} />
		</View>
	);
}
