// Full-screen note editor: the same form as "+ note", with room to write.
import { Button, C, t } from "@/components/brand";
import NoteForm, { NoteFormHandle } from "@/components/manga/NoteForm";
import { useTopSpace } from "@/components/nav/AppNav";
import { AuthContext } from "@/context/AuthContext";
import { getMangaData, getMangaDetails } from "@/services/manga.service";
import { getNote } from "@/services/notes.service";
import { getMangaTitle } from "@/types/IManga";
import { INoteEntry } from "@/types/INotes";
import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useContext, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

export default function EditNoteScreen()
{
	const { mangaId, noteId } = useLocalSearchParams<{ mangaId: string; noteId: string }>();
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const { width } = useWindowDimensions();
	const wide = width >= 768;
	const anilistToken = useContext(AuthContext).anilistToken || "";
	const form = useRef<NoteFormHandle>(null);
	const topSpace = useTopSpace(); // room for the floating glass top bar

	const [note, setNote] = useState<INoteEntry>();
	const [missing, setMissing] = useState(false);
	const [title, setTitle] = useState("");
	const [tags, setTags] = useState<string[]>([]);

	useEffect(() =>
	{
		let live = true;
		getNote(noteId).then((r) =>
		{
			if (!live) return;
			if (r.success) setNote({ ...r.data, id: (r.data as INoteEntry & { _id?: string })._id ?? r.data.id });
			else setMissing(true);
		});
		getMangaDetails(mangaId, anilistToken).then((m) => live && setTitle(getMangaTitle(m)));
		getMangaData(mangaId, anilistToken).then((notes) => live && setTags(Array.from(new Set(notes.flatMap((n) => n.tags ?? []))).sort()));
		return () => { live = false; };
	}, [mangaId, noteId, anilistToken]);

	const leave = () => (router.canGoBack() ? router.back() : router.dismissTo(`/app/manga/${mangaId}`));
	const saved = () =>
	{
		Toast.show({ type: "success", text1: "changes saved" });
		leave();
	};

	return (
		<View style={{ flex: 1, backgroundColor: C.ink, paddingTop: wide ? 24 + topSpace : Math.max(insets.top, 12), paddingBottom: Math.max(insets.bottom, 14) }}>
			<View style={{ flex: 1, width: "100%", maxWidth: 760, alignSelf: "center", paddingHorizontal: wide ? 40 : 16 }}>
				<Pressable accessibilityRole="link" accessibilityLabel="back to the manga" onPress={() => (form.current ? form.current.requestClose() : leave())}
					className="flex-row items-center gap-1.5 self-start rounded-full hover:bg-[var(--c-panel)]" style={{ paddingVertical: 8, paddingRight: 12, paddingLeft: 6, marginLeft: -6, marginBottom: 10 }}>
					<Feather name="arrow-left" size={18} color={C.soft} />
					<Text style={t("medium", 15, C.soft)}>back</Text>
				</Pressable>

				{missing
					? (
						<View className="flex-1 items-center justify-center gap-4">
							<Text style={t("xbold", 24, C.text)}>couldn&apos;t find this note.</Text>
							<Text style={t("regular", 15, C.muted, { textAlign: "center" })}>it may have been deleted.</Text>
							<Button label="back to the manga" icon="arrow-left" onPress={() => router.dismissTo(`/app/manga/${mangaId}`)} />
						</View>
					)
					: !note
						? <View className="flex-1 items-center justify-center"><ActivityIndicator color={C.accentInk} /></View>
						: note.fromAnilist
							? (
								<View className="flex-1 items-center justify-center gap-4">
									<Text style={t("xbold", 24, C.text)}>this note came from anilist.</Text>
									<Text style={t("regular", 15, C.muted, { textAlign: "center" })}>edit it on anilist and it will update here.</Text>
									<Button label="back" icon="arrow-left" onPress={leave} />
								</View>
							)
							: <NoteForm ref={form} page mangaId={mangaId} mangaTitle={title} note={note} knownTags={tags} onCancel={leave} onSaved={saved} />}
			</View>
		</View>
	);
}
