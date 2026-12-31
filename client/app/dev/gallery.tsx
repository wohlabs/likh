// Dev-only component gallery: the likh 2.0 building blocks in one place, in the current theme.
// Open /dev/gallery while running the app (mock mode works best: EXPO_PUBLIC_MOCK=1).
// Add each new/reworked component here first, then use it in screens.
import { Button, C, Highlight, PALETTES, t, Wordmark } from "@/components/brand";
import CoverCard, { CoverSkeleton } from "@/components/library/CoverCard";
import NoteCard from "@/components/manga/NoteCard";
import { Avatar, WakingBanner } from "@/components/nav/AppNav";
import Sheet from "@/components/Sheet";
import { ThemeMode, useTheme } from "@/context/ThemeContext";
import { seedNotes } from "@/mocks/fixtures";
import { MangaProps } from "@/services/manga.service";
import { INoteEntry } from "@/types/INotes";
import { Feather } from "@expo/vector-icons";
import { Redirect } from "expo-router";
import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Toast from "react-native-toast-message";

const SAMPLE_MANGA: MangaProps = {
	id: "118586",
	title: { english: "Frieren: Beyond Journey's End", userPreferred: "Sousou no Frieren" },
	coverImage: { large: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx118586-CXKgWikBFQgS.jpg", medium: "" },
};

function Section({ title, children }: { title: string; children: React.ReactNode })
{
	return (
		<View style={{ marginBottom: 44, gap: 14 }}>
			<Text style={t("semibold", 13, C.muted, { letterSpacing: 0.8 })}>{title}</Text>
			{children}
		</View>
	);
}

function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress?: () => void })
{
	return (
		<Pressable onPress={onPress} className="rounded-full" style={{ paddingHorizontal: 15, paddingVertical: 8, backgroundColor: on ? C.text : C.panel, borderWidth: 1, borderColor: on ? C.text : C.line }}>
			<Text style={t("semibold", 14, on ? C.onText : C.soft)}>{label}</Text>
		</Pressable>
	);
}

export default function Gallery()
{
	const { mode, scheme, setMode } = useTheme();
	const [sheet, setSheet] = useState(false);
	const [fav, setFav] = useState(true);

	if (!__DEV__) return <Redirect href="/" />;

	const notes = seedNotes().slice(0, 2) as unknown as INoteEntry[];

	return (
		<ScrollView style={{ flex: 1, backgroundColor: C.ink }} contentContainerStyle={{ padding: 24, maxWidth: 1000, width: "100%", alignSelf: "center" }}>
			<View className="flex-row items-center justify-between flex-wrap gap-4" style={{ marginBottom: 36 }}>
				<Text style={t("xbold", 28, C.text, { letterSpacing: -0.8 })}>component gallery</Text>
				<View className="flex-row gap-2">
					{(["dark", "light", "system"] as ThemeMode[]).map((m) => <Chip key={m} label={m} on={m === mode} onPress={() => setMode(m)} />)}
				</View>
			</View>

			<Section title={`palette · ${scheme}`}>
				<View className="flex-row flex-wrap gap-3">
					{(Object.keys(PALETTES.dark) as (keyof typeof C)[]).map((k) => (
						<View key={k} style={{ width: 120 }}>
							<View style={{ height: 48, borderRadius: 12, backgroundColor: C[k], borderWidth: 1, borderColor: C.line }} />
							<Text style={t("medium", 12, C.soft, { textTransform: "none", marginTop: 4 })}>{k}</Text>
							<Text style={t("regular", 11, C.muted, { textTransform: "none" })}>{C[k]}</Text>
						</View>
					))}
				</View>
			</Section>

			<Section title="type">
				<Wordmark size={40} />
				<Highlight size={34}>your manga, your notes</Highlight>
				<Text style={t("xbold", 30, C.text, { letterSpacing: -0.8 })}>page title.</Text>
				<Text style={t("bold", 18, C.text)}>section heading</Text>
				<Text style={t("regular", 16, C.soft, { lineHeight: 24 })}>body text, soft. everything in the interface is lowercase.</Text>
				<Text style={t("regular", 14, C.muted)}>muted text for hints and counts</Text>
				<Text style={t("semibold", 15, C.accentInk)}>accent text (links, small highlights)</Text>
				<Text style={t("regular", 14, C.error)}>error text</Text>
			</Section>

			<Section title="buttons">
				<View className="flex-row flex-wrap gap-3 items-center">
					<Button label="default" onPress={() => {}} />
					<Button label="primary" icon="plus" bg={C.accent} fg={C.dark} onPress={() => {}} />
					<Button label="secondary" bg={C.panel2} fg={C.text} onPress={() => {}} />
					<Button label="delete" icon="trash-2" bg={C.error} fg={C.onError} onPress={() => {}} />
					<Button label="loading" loading onPress={() => {}} />
					<Button label="disabled" disabled bg={C.accent} fg={C.dark} onPress={() => {}} />
					<Button label="large" size="lg" icon="edit-3" onPress={() => {}} />
				</View>
			</Section>

			<Section title="chips and pills">
				<View className="flex-row flex-wrap gap-2 items-center">
					<Chip label="all" on />
					<Chip label="favorites" />
					<Chip label="re-read" />
					<Text style={[t("bold", 13, C.dark), { backgroundColor: C.accent, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, overflow: "hidden" }]}>ch. 12–14</Text>
					<Text style={[t("medium", 12, C.soft), { borderWidth: 1, borderColor: C.lineStrong, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 }]}>#quote</Text>
					<Avatar name="ria" size={36} />
				</View>
			</Section>

			<Section title="cover cards">
				<View className="flex-row flex-wrap gap-5">
					<CoverCard manga={SAMPLE_MANGA} width={150} isFavorite={fav} onOpen={() => {}} onToggleFavorite={() => setFav(!fav)} onMore={() => {}} />
					<CoverSkeleton width={150} />
				</View>
			</Section>

			<Section title="notes timeline">
				<View>{/* no gap between notes, so the line is whole */}
					{notes.map((n, i) => <NoteCard key={n.id} note={n} by="chapter" wide marked first={i === 0} last={i === notes.length - 1} onOpen={() => {}} onEdit={() => {}} query="time" />)}
				</View>
			</Section>

			<Section title="sheet, toasts, banner">
				<View className="flex-row flex-wrap gap-3">
					<Button label="open sheet" icon="layers" bg={C.panel2} fg={C.text} onPress={() => setSheet(true)} />
					<Button label="success toast" bg={C.panel2} fg={C.text} onPress={() => Toast.show({ type: "success", text1: "note saved" })} />
					<Button label="error toast" bg={C.panel2} fg={C.text} onPress={() => Toast.show({ type: "error", text1: "couldn't save the note" })} />
					<Button label="loading toast" bg={C.panel2} fg={C.text} onPress={() => Toast.show({ type: "loading", text1: "booting up the server…", visibilityTime: 2000 })} />
				</View>
				<WakingBanner />
			</Section>

			<Sheet visible={sheet} onClose={() => setSheet(false)} title="a sheet">
				<View className="gap-3" style={{ paddingHorizontal: 18, paddingBottom: 16 }}>
					<Text style={t("regular", 15, C.soft, { lineHeight: 22 })}>slides up on phones, a centred card on wide screens.</Text>
					<Pressable onPress={() => setSheet(false)} className="flex-row items-center gap-2 self-start">
						<Feather name="check" size={16} color={C.accentInk} />
						<Text style={t("semibold", 15, C.text)}>done</Text>
					</Pressable>
				</View>
			</Sheet>
		</ScrollView>
	);
}
