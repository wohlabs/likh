// Manga page: the manga up top, your notes as the main thing, one "+ note" action.
// Phones stack everything; wide screens put the manga on the left and notes on the right.
import { Button, C, F, t } from "@/components/brand";
import ListSheet, { SheetState } from "@/components/library/ListSheet";
import { useLibrary } from "@/components/library/useLibrary";
import About from "@/components/manga/About";
import MangaHero, { Actions, HeroProps } from "@/components/manga/MangaHero";
import NoteCard from "@/components/manga/NoteCard";
import NoteComposer from "@/components/manga/NoteComposer";
import NoteViewerSheet from "@/components/manga/NoteViewerSheet";
import { FLOATING_BAR_SPACE } from "@/components/nav/AppNav";
import { AuthContext } from "@/context/AuthContext";
import { ServerContext } from "@/context/ServerContext";
import { addMangaToLibrary, getMangaData, getMangaDetails, MangaProps } from "@/services/manga.service";
import { getMangaStatus, updateMangaStatus } from "@/services/media_entry.service";
import { deleteMangaNote } from "@/services/notes.service";
import { getMangaTitle, IMangaDetails } from "@/types/IManga";
import { IMangaNotes, INoteEntry } from "@/types/INotes";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import Fuse from "fuse.js";
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import Toast from "react-native-toast-message";

const TWO_COLUMN_MIN = 900;
type SortBy = "chapter" | "newest" | "edited";

export default function MangaPage()
{
	const { mangaId, error, note: noteParam } = useLocalSearchParams<{ mangaId: string; error?: string; note?: string }>();
	const id = Number(mangaId);
	const router = useRouter();
	const { width } = useWindowDimensions();
	const wide = width >= TWO_COLUMN_MIN;
	const pad = width >= 768 ? 40 : 16;
	const anilistToken = useContext(AuthContext).anilistToken || "";
	const lib = useLibrary();
	const { isAvailable } = useContext(ServerContext);

	const [manga, setManga] = useState<IMangaDetails>();
	const [mangaState, setMangaState] = useState<"loading" | "ok" | "missing">("loading");
	const [notes, setNotes] = useState<IMangaNotes>([]);
	const [notesLoaded, setNotesLoaded] = useState(false);
	const [status, setStatus] = useState<string>();
	const [adding, setAdding] = useState(false);
	const [composing, setComposing] = useState(false);
	const [viewing, setViewing] = useState<number | null>(null);
	const [sheet, setSheet] = useState<SheetState>(null);
	const [query, setQuery] = useState("");
	const [tag, setTag] = useState<string | null>(null);
	const [sortBy, setSortBy] = useState<SortBy>("chapter");
	const [ascending, setAscending] = useState(true);

	// --- data ---
	useEffect(() =>
	{
		if (!isAvailable) return; // wait for a sleeping server to wake up
		let live = true;
		setMangaState("loading");
		getMangaDetails(String(id), anilistToken).then((m) =>
		{
			if (!live) return;
			setManga(m);
			setMangaState(m ? "ok" : "missing");
		});
		return () => { live = false; };
	}, [id, anilistToken, isAvailable]);

	const loadNotes = useCallback(async () =>
	{
		setNotes(await getMangaData(String(id), anilistToken));
		setNotesLoaded(true);
	}, [id, anilistToken]);

	const loadStatus = useCallback(async () =>
	{
		const r = await getMangaStatus(String(id));
		setStatus(r.success && r.data ? r.data.status : undefined);
	}, [id]);

	// reload when coming back from the note editor
	useFocusEffect(useCallback(() => { if (isAvailable) { loadNotes(); loadStatus(); } }, [loadNotes, loadStatus, isAvailable]));

	// errors passed in the url (e.g. from the editor)
	useEffect(() =>
	{
		if (!error) return;
		Toast.show({ type: "error", text1: error });
		router.setParams({ error: undefined });
	}, [error, router]);

	// --- notes shown ---
	const allTags = useMemo(() => Array.from(new Set(notes.flatMap((n) => n.tags ?? []))).sort(), [notes]);
	useEffect(() => { if (tag && !allTags.includes(tag)) setTag(null); }, [allTags, tag]);

	const shown = useMemo(() =>
	{
		let list = tag ? notes.filter((n) => n.tags?.includes(tag)) : notes;
		const q = query.trim();
		if (q.length >= 2)
		{
			const fuse = new Fuse(list, { keys: ["text", "ocrText", "tags"], ignoreLocation: true, threshold: 0.3, minMatchCharLength: 2 });
			list = fuse.search(q).map((r) => r.item);
		}
		const time = (s: string) => new Date(s).getTime() || 0;
		const dir = ascending ? 1 : -1; // ascending = low chapter / old date first
		return [...list].sort((a, b) =>
			sortBy === "chapter" ? dir * (a.startChapter - b.startChapter || (a.endChapter ?? a.startChapter) - (b.endChapter ?? b.startChapter))
				: sortBy === "newest" ? dir * (time(a.createdAt) - time(b.createdAt))
					: dir * (time(a.modifiedAt) - time(b.modifiedAt)));
	}, [notes, tag, query, sortBy, ascending]);

	// ?note=<id> (from search) opens that note once the notes are in
	useEffect(() =>
	{
		if (!noteParam || !notesLoaded) return;
		const i = shown.findIndex((n) => n.id === noteParam);
		if (i >= 0) setViewing(i);
		router.setParams({ note: undefined });
	}, [noteParam, notesLoaded, shown, router]);

	const lastChapter = useMemo(() => Math.max(0, ...notes.map((n) => n.endChapter ?? n.startChapter)), [notes]);

	// --- actions ---
	const add = async () =>
	{
		setAdding(true);
		const ok = await addMangaToLibrary(String(id));
		if (ok) await Promise.all([lib.load(), loadStatus()]);
		else Toast.show({ type: "error", text1: "couldn't add it to your library" });
		setAdding(false);
	};

	const changeStatus = async (value: string) =>
	{
		const r = await updateMangaStatus(String(id), value);
		if (!r.success) { Toast.show({ type: "error", text1: "couldn't change the status" }); return false; }
		setStatus(value);
		if (!lib.libraryIds.includes(id)) lib.load();
		return true;
	};

	const openNote = (note: INoteEntry) => setViewing(shown.indexOf(note));
	const editNote = (note: INoteEntry) =>
	{
		setViewing(null);
		router.push(`/app/manga/${id}/edit_note/${note.id}`);
	};
	const removeNote = async (note: INoteEntry) =>
	{
		await deleteMangaNote(String(id), note.id);
		setNotes((prev) => prev.filter((n) => n.id !== note.id));
		setViewing((i) => (i === null || shown.length <= 1 ? null : Math.min(i, shown.length - 2)));
		Toast.show({ type: "success", text1: "note deleted" });
	};
	const saved = async () =>
	{
		setComposing(false);
		Toast.show({ type: "success", text1: "note saved" });
		await loadNotes();
		if (!lib.libraryIds.includes(id)) lib.load(); // a first note adds the manga to the library
	};

	const asProps: MangaProps | undefined = manga && {
		id: String(id), title: { english: manga.title.english ?? "", userPreferred: manga.title.userPreferred ?? "" },
		coverImage: { large: manga.coverImage?.large ?? "", medium: manga.coverImage?.large ?? "" },
	};

	const back = () => (router.canGoBack() ? router.back() : router.dismissTo("/app"));

	// --- render ---
	if (mangaState === "missing")
	{
		return (
			<View className="flex-1 items-center justify-center gap-4" style={{ backgroundColor: C.ink, padding: 24 }}>
				<Text style={t("xbold", 26, C.text)}>couldn&apos;t find this manga.</Text>
				<Text style={t("regular", 15, C.muted, { textAlign: "center" })}>it may have been removed from anilist, or the server is having a moment.</Text>
				<Button label="back to library" icon="arrow-left" onPress={() => router.dismissTo("/app")} />
			</View>
		);
	}

	const heroProps: HeroProps | undefined = manga && {
		manga, wide, inLibrary: lib.libraryIds.includes(id), adding, status,
		favorite: lib.isFavorite(id), listCount: lib.customLists.filter((l) => lib.isInList(l, id)).length,
		onAdd: add, onStatus: changeStatus, onFavorite: () => lib.toggleFavorite(id), onLists: () => asProps && setSheet({ mode: "manga", manga: asProps }),
	};

	const notesSection = (
		<NotesSection
			loaded={notesLoaded} total={notes.length} shown={shown} query={query} setQuery={setQuery}
			tags={allTags} tag={tag} setTag={setTag} sortBy={sortBy} ascending={ascending}
			onSort={(s) => (s === sortBy ? setAscending(!ascending) : (setSortBy(s), setAscending(s === "chapter")))}
			onOpen={openNote} onEdit={editNote} onNew={() => setComposing(true)} wide={wide}
		/>
	);

	return (
		<View style={{ flex: 1, backgroundColor: C.ink }}>
			<ScrollView contentContainerStyle={{ paddingBottom: wide ? 64 : FLOATING_BAR_SPACE + 40 }} keyboardShouldPersistTaps="handled">
				<View style={{ width: "100%", maxWidth: 1180, alignSelf: "center", paddingHorizontal: pad, paddingTop: wide ? 28 : 12 }}>
					<Pressable accessibilityRole="link" accessibilityLabel="back" onPress={back} className="flex-row items-center gap-1.5 self-start rounded-full hover:bg-[var(--c-panel)]" style={{ paddingVertical: 8, paddingRight: 12, paddingLeft: 6, marginLeft: -6, marginBottom: wide ? 14 : 8 }}>
						<Feather name="arrow-left" size={18} color={C.soft} />
						<Text style={t("medium", 15, C.soft)}>back</Text>
					</Pressable>

					{!heroProps
						? <HeroSkeleton wide={wide} />
						: wide
							? (
								<View className="flex-row" style={{ gap: 48, alignItems: "flex-start" }}>
									<View style={{ width: 300 }} className="gap-6">
										<MangaHero {...heroProps} />
										<About mangaId={String(id)} description={manga?.description} noteCount={notes.length} />
									</View>
									<View style={{ flex: 1, minWidth: 0 }}>{notesSection}</View>
								</View>
							)
							: (
								<View className="gap-6">
									<View>
										<MangaHero {...heroProps} />
										<Actions {...heroProps} />
									</View>
									{notes.length === 0 && <About mangaId={String(id)} description={manga?.description} noteCount={0} />}
									{notesSection}
									{notes.length > 0 && <About mangaId={String(id)} description={manga?.description} noteCount={notes.length} />}
								</View>
							)}
				</View>
			</ScrollView>

			{!wide && manga && (
				<View pointerEvents="box-none" className="absolute" style={{ right: 18, bottom: FLOATING_BAR_SPACE - 8 }}>
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="new note"
						onPress={() => setComposing(true)}
						className="flex-row items-center gap-2 rounded-full active:opacity-80"
						style={{ backgroundColor: C.accent, paddingHorizontal: 20, height: 52, boxShadow: "0px 6px 18px rgba(0,0,0,0.45)" } as object}
					>
						<Feather name="plus" size={20} color={C.dark} />
						<Text style={t("bold", 16, C.dark)}>note</Text>
					</Pressable>
				</View>
			)}

			{manga && (
				<NoteComposer
					visible={composing}
					mangaId={String(id)}
					mangaTitle={getMangaTitle(manga)}
					suggestedChapter={lastChapter || undefined}
					knownTags={allTags}
					onClose={() => setComposing(false)}
					onSaved={saved}
				/>
			)}
			<NoteViewerSheet notes={shown} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} onEdit={editNote} onDelete={removeNote} />
			<ListSheet
				state={sheet}
				lists={lib.customLists}
				isFavorite={lib.isFavorite}
				isInList={lib.isInList}
				onClose={() => setSheet(null)}
				onToggleFavorite={lib.toggleFavorite}
				onToggleList={lib.toggleList}
				onCreateList={async (name, mid) => !!(await lib.createList(name, mid))}
			/>
		</View>
	);
}

function NotesSection({ loaded, total, shown, query, setQuery, tags, tag, setTag, sortBy, ascending, onSort, onOpen, onEdit, onNew, wide }: {
	loaded: boolean; total: number; shown: INoteEntry[]; query: string; setQuery: (q: string) => void;
	tags: string[]; tag: string | null; setTag: (t: string | null) => void;
	sortBy: SortBy; ascending: boolean; onSort: (s: SortBy) => void;
	onOpen: (n: INoteEntry) => void; onEdit: (n: INoteEntry) => void; onNew: () => void; wide: boolean;
})
{
	const searchRef = useRef<TextInput>(null);
	const filtering = !!query.trim() || !!tag;

	return (
		<View className="gap-4">
			<View className="flex-row items-end gap-3">
				<View style={{ flex: 1 }}>
					<Text accessibilityRole="header" style={t("xbold", wide ? 28 : 24, C.text, { letterSpacing: -0.6 })}>your notes.</Text>
					<Text style={t("regular", 14, C.muted)}>
						{!loaded ? "loading…" : total === 0 ? "nothing yet" : filtering ? `${shown.length} of ${total}` : `${total} note${total === 1 ? "" : "s"}`}
					</Text>
				</View>
				{wide && <Button label="new note" icon="plus" bg={C.accent} fg={C.dark} onPress={onNew} />}
			</View>

			{total > 0 && (
				<>
					<View className="flex-row items-center gap-2 flex-wrap">
						<View className="flex-row items-center gap-2 rounded-full" style={{ flexGrow: 1, flexBasis: 220, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, minWidth: 0 }}>
							<Feather name="search" size={16} color={C.muted} />
							<TextInput
								ref={searchRef}
								accessibilityLabel="search your notes"
								value={query}
								onChangeText={setQuery}
								placeholder="search these notes"
								placeholderTextColor={C.muted}
								style={{ flex: 1, minWidth: 0, color: C.text, fontFamily: F.regular, fontSize: 15, paddingVertical: 10, outlineStyle: "none" } as object}
							/>
							{!!query && (
								<Pressable accessibilityRole="button" accessibilityLabel="clear search" onPress={() => { setQuery(""); searchRef.current?.focus(); }} hitSlop={8}>
									<Feather name="x" size={16} color={C.muted} />
								</Pressable>
							)}
						</View>
						<View className="flex-row items-center rounded-full" style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, padding: 3 }}>
							{(["chapter", "newest", "edited"] as SortBy[]).map((s) =>
							{
								const on = s === sortBy;
								const arrow = ascending ? "arrow-up" : "arrow-down";
								return (
									<Pressable key={s} accessibilityRole="button" accessibilityState={{ selected: on }}
										accessibilityLabel={on ? `sorted by ${s}. reverse order` : `sort by ${s}`}
										onPress={() => onSort(s)}
										className="flex-row items-center gap-1 rounded-full" style={{ paddingHorizontal: 12, paddingVertical: 7, backgroundColor: on ? C.text : "transparent" }}>
										<Text style={t("semibold", 13, on ? C.onText : C.soft)}>{s}</Text>
										{on && <Feather name={arrow} size={12} color={C.onText} />}
									</Pressable>
								);
							})}
						</View>
					</View>

					{tags.length > 0 && (
						<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
							{tags.map((x) =>
							{
								const on = x === tag;
								return (
									<Pressable key={x} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={on ? `stop filtering by ${x}` : `only notes tagged ${x}`}
										onPress={() => setTag(on ? null : x)}
										className="rounded-full hover:opacity-90" style={{ paddingHorizontal: 12, paddingVertical: 6, backgroundColor: on ? C.accent : "transparent", borderWidth: 1, borderColor: on ? C.accent : C.lineStrong }}>
										<Text style={t("semibold", 13, on ? C.dark : C.soft)}>#{x}</Text>
									</Pressable>
								);
							})}
						</ScrollView>
					)}
				</>
			)}

			{!loaded
				? [0, 1, 2].map((i) => <View key={i} style={{ height: 112, borderRadius: 24, backgroundColor: C.panel, opacity: 1 - i * 0.25 }} />)
				: total === 0
					? (
						<View className="items-center gap-3 rounded-3xl" style={{ borderWidth: 1, borderStyle: "dashed", borderColor: C.lineStrong, paddingVertical: 36, paddingHorizontal: 20 }}>
							<Feather name="edit-3" size={26} color={C.accentInk} />
							<Text style={t("bold", 18, C.text)}>no notes for this one yet.</Text>
							<Text style={t("regular", 15, C.muted, { textAlign: "center", maxWidth: 340, lineHeight: 22 })}>jot down a line you loved, a theory, or where you stopped.</Text>
							<Button label="write the first note" icon="plus" bg={C.accent} fg={C.dark} onPress={onNew} />
						</View>
					)
					: shown.length === 0
						? (
							<View className="items-center gap-3" style={{ paddingVertical: 28 }}>
								<Text style={t("medium", 16, C.soft)}>no notes match that.</Text>
								<Button label="clear filters" bg={C.panel2} fg={C.text} onPress={() => { setQuery(""); setTag(null); }} />
							</View>
						)
						: (
							<View className="gap-3">
								{shown.map((n) => (
									<NoteCard key={n.id} note={n} query={query} onOpen={() => onOpen(n)} onEdit={n.fromAnilist ? undefined : () => onEdit(n)} />
								))}
							</View>
						)}
			{Platform.OS === "web" && wide && total > 0 && <Text style={t("regular", 13, C.muted)}>tip: paste or drop images straight into a new note.</Text>}
		</View>
	);
}

function HeroSkeleton({ wide }: { wide: boolean })
{
	return (
		<View style={{ flexDirection: wide ? "column" : "row", gap: 16 }}>
			<View style={{ width: wide ? 300 : 116, aspectRatio: 0.7, borderRadius: 18, backgroundColor: C.panel }} />
			<View style={{ flex: wide ? undefined : 1, gap: 10, paddingTop: 6 }}>
				<View style={{ height: 26, width: "80%", borderRadius: 8, backgroundColor: C.panel }} />
				<View style={{ height: 14, width: "45%", borderRadius: 6, backgroundColor: C.panel }} />
			</View>
		</View>
	);
}
