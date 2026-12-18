// Dev-only component gallery: every UI building block in one place, in the current theme.
// Open http://localhost:8081/dev/gallery while running `npm run mock` (or `npm run web`).
// Add each new/reworked component here first, then use it in screens.
import MangaCard from "@/components/MangaCard";
import NotePreviewCard from "@/components/NotePreviewCard";
import ThemeBadge from "@/components/ThemeBadge";
import ThemeButton from "@/components/ThemeButton";
import ThemeSearchbar from "@/components/ThemeSearchbar";
import ThemeText from "@/components/ThemeText";
import { themes, usePersistentTheme } from "@/context/usePersistentTheme";
import { seedLists, seedNotes } from "@/mocks/fixtures";
import { MangaProps } from "@/services/manga.service";
import { Redirect } from "expo-router";
import React, { useState } from "react";
import { ScrollView, View } from "react-native";

const SAMPLE_MANGA: MangaProps = {
	id: "118586",
	title: { english: "Frieren: Beyond Journey's End", userPreferred: "Sousou no Frieren" },
	coverImage: {
		large: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx118586-CXKgWikBFQgS.jpg",
		medium: "",
	},
};

function Section({ title, children }: { title: string; children: React.ReactNode })
{
	return (
		<View className="mb-10">
			<ThemeText className="text-xs uppercase tracking-widest text-onSurfaceVariant mb-3">{title}</ThemeText>
			{children}
		</View>
	);
}

export default function Gallery()
{
	const { themeScheme, toggleTheme } = usePersistentTheme();
	const [search, setSearch] = useState("");

	if (!__DEV__) return <Redirect href="/" />;

	const notes = seedNotes();
	const lists = seedLists();

	return (
		<ScrollView className="flex-1 bg-background" contentContainerClassName="p-6 max-w-5xl w-full self-center">
			<View className="flex-row items-center justify-between mb-8">
				<ThemeText className="text-2xl font-semibold text-onBackground">likh · component gallery</ThemeText>
				<ThemeButton mode="outlined" onPress={toggleTheme}>{themeScheme === "dark" ? "light mode" : "dark mode"}</ThemeButton>
			</View>

			<Section title="Color tokens">
				<View className="flex-row flex-wrap gap-3">
					{Object.entries(themes[themeScheme]).map(([name, value]) => (
						<View key={name} className="w-36">
							<View className="h-12 rounded-lg border border-outlineVariant" style={{ backgroundColor: String(value) }} />
							<ThemeText className="text-xs text-onSurfaceVariant mt-1" numberOfLines={1}>{name.replace("--color-", "")}</ThemeText>
						</View>
					))}
				</View>
			</Section>

			<Section title="Type">
				<ThemeText className="text-3xl font-semibold text-onBackground">Your manga, your notes.</ThemeText>
				<ThemeText className="text-xl font-semibold text-onBackground mt-2">Section heading</ThemeText>
				<ThemeText className="text-base text-onBackground mt-2">Body text. {notes[0].text}</ThemeText>
				<ThemeText className="text-sm text-onSurfaceVariant mt-2">Secondary text · Ch. 12–14 · 3 days ago</ThemeText>
			</Section>

			<Section title="Buttons">
				<View className="flex-row flex-wrap gap-3 items-center">
					<ThemeButton mode="contained">contained</ThemeButton>
					<ThemeButton mode="contained-tonal">tonal</ThemeButton>
					<ThemeButton mode="outlined">outlined</ThemeButton>
					<ThemeButton mode="text">text</ThemeButton>
					<ThemeButton mode="contained" disabled>disabled</ThemeButton>
				</View>
			</Section>

			<Section title="Tags">
				<View className="flex-row flex-wrap gap-2">
					{["theme", "quote", "favorite", "character", "arc"].map((t) => (
						<ThemeBadge key={t} labelForColor={t} className="border-2 p-1! border-outlineVariant">{t}</ThemeBadge>
					))}
				</View>
			</Section>

			<Section title="Search">
				<ThemeSearchbar value={search} onChangeText={setSearch} placeholder="Search manga or notes" />
				<View className="h-3" />
				<ThemeSearchbar value="frieren" placeholder="Search" loading />
			</Section>

			<Section title="Manga card">
				<View className="flex-row gap-4">
					<View className="w-48"><MangaCard item={SAMPLE_MANGA} allCustomLists={lists} /></View>
					<View className="w-48"><MangaCard item={{ ...SAMPLE_MANGA, id: "0", title: { english: "", userPreferred: "A very long title that should wrap or truncate gracefully" }, coverImage: { large: "", medium: "" } }} allCustomLists={lists} /></View>
				</View>
			</Section>

			<Section title="Note cards">
				<View className="gap-3">
					{notes.slice(0, 3).map((n) => <NotePreviewCard key={n.id} note={n} />)}
				</View>
			</Section>
		</ScrollView>
	);
}
