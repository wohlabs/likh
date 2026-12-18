// likh 2.0 search: one live search everywhere.
// Desktop: a bar in the top bar with results dropping down. Phones: the search tab opens it full screen.
// Results: your own manga first (instant, no server), then every manga (with "add"), your notes and your lists
// from the server's combined search (GET /search), with "see all" into the full search page.
import { C, F, t } from "@/components/brand";
import { useLibrary } from "@/components/library/useLibrary";
import { addMangaToLibrary, MangaProps } from "@/services/manga.service";
import { performAdvancedSearch } from "@/services/search.service";
import { getMangaTitle } from "@/types/IManga";
import { Feather } from "@expo/vector-icons";
import { Href, useRouter } from "expo-router";
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const SEARCH_PLACEHOLDER = "find a manga, note or list";

type Category = "manga" | "notes" | "lists";
type Title = { userPreferred?: string | null; english?: string | null };
type MangaHit = { id: number; title: Title; coverImage?: { large?: string }; inLibrary?: boolean };
// the server sends `manga` on notes and lists; mock data sends ids instead
type NoteHit = { id: string; text: string; startChapter: number; endChapter?: number; manga?: { _id: number; title?: Title }; mangaId?: number };
type ListHit = { id: string; name: string; isFavorite?: boolean; manga?: { id: number; title?: Title }[]; mangaIds?: number[] };
type Results = { manga: MangaHit[]; notes: NoteHit[]; lists: ListHit[] };

const DEBOUNCE_MS = 300;
const MIN_SERVER_CHARS = 2;
const titleOf = (m: { title?: Title }) => getMangaTitle(m as never) ?? "untitled";
const chapterLabel = (n: NoteHit) =>
	n.startChapter === -1 ? "all chapters" : `ch. ${n.startChapter}${n.endChapter && n.endChapter !== n.startChapter ? `–${n.endChapter}` : ""}`;

// ---------- the search itself ----------

function useLiveSearch()
{
	const lib = useLibrary();
	const [query, setQuery] = useState("");
	const [loading, setLoading] = useState(false);
	const [results, setResults] = useState<Results | null>(null);
	const [failed, setFailed] = useState(false);
	const [adding, setAdding] = useState<Record<number, boolean>>({});
	const latest = useRef(0);
	const q = query.trim();

	// server search: wait for a pause in typing, and ignore answers to older queries
	useEffect(() =>
	{
		if (q.length < MIN_SERVER_CHARS)
		{
			latest.current++;
			setResults(null);
			setLoading(false);
			return;
		}
		const ticket = ++latest.current;
		setLoading(true);
		const timer = setTimeout(async () =>
		{
			const res = await performAdvancedSearch(q);
			if (ticket !== latest.current) return;
			setFailed(!res.success);
			setResults(res.success ? (res.data as unknown as Results) : null);
			setLoading(false);
		}, DEBOUNCE_MS);
		return () => clearTimeout(timer);
	}, [q]);

	// your own manga, matched on the spot
	const needle = q.toLowerCase();
	const libraryHits: MangaProps[] = !needle ? [] : lib.libraryIds
		.map((id) => lib.manga[id])
		.filter((m): m is MangaProps => !!m && [m.title?.userPreferred, m.title?.english].some((s) => s?.toLowerCase().includes(needle)))
		.slice(0, 5);

	const inLibrary = (id: number) => lib.libraryIds.includes(id);
	const add = async (id: number) =>
	{
		setAdding((a) => ({ ...a, [id]: true }));
		const ok = await addMangaToLibrary(String(id));
		if (ok) await lib.load(); // the library page and "in your library" pick it up
		setAdding((a) => ({ ...a, [id]: false }));
	};

	return { query, setQuery, q, loading, results, failed, libraryHits, inLibrary, adding, add };
}
type LiveSearch = ReturnType<typeof useLiveSearch>;

function SearchResults({ s, onGo, compact }: { s: LiveSearch; onGo: (href: Href) => void; compact: boolean })
{
	const seeAll = (category: Category) => onGo({ pathname: "/app/search", params: { category, query: s.q } });
	const libIds = new Set(s.libraryHits.map((m) => Number(m.id)));
	// manga already shown under "in your library" don't need repeating
	const others = (s.results?.manga ?? []).filter((m) => !libIds.has(m.id)).slice(0, 4);
	const notes = (s.results?.notes ?? []).slice(0, 4);
	const lists = (s.results?.lists ?? []).slice(0, 4);
	const waiting = s.q.length >= MIN_SERVER_CHARS && !s.results;
	const nothing = !!s.results && !s.libraryHits.length && !others.length && !notes.length && !lists.length;

	if (!s.q)
	{
		return <Text style={[t("regular", 15, C.muted, { lineHeight: 22 }), { padding: 16 }]}>search your library, every manga out there, your notes and your lists.</Text>;
	}

	return (
		<View>
			{s.libraryHits.length > 0 && (
				<Section title="in your library">
					{s.libraryHits.map((m) => (
						<Row key={`lib${m.id}`} label={`open ${titleOf(m)}`} onPress={() => onGo(`/app/manga/${m.id}`)} trailing={<Feather name="chevron-right" size={16} color={C.muted} />}>
							<Cover uri={m.coverImage?.large} />
							<Text numberOfLines={1} style={[t("semibold", 15, C.text), { flex: 1 }]}>{titleOf(m)}</Text>
						</Row>
					))}
				</Section>
			)}

			{others.length > 0 && (
				<Section title="manga" onSeeAll={() => seeAll("manga")}>
					{others.map((m) =>
					{
						const have = m.inLibrary || s.inLibrary(m.id);
						return (
							<Row
								key={`m${m.id}`}
								label={`open ${titleOf(m)}`}
								onPress={() => onGo(`/app/manga/${m.id}`)}
								trailing={have ? (
									<View className="flex-row items-center gap-1 rounded-full" style={{ backgroundColor: C.panel2, paddingHorizontal: 10, paddingVertical: 5 }}>
										<Feather name="check" size={13} color={C.accent} />
										<Text style={t("semibold", 12, C.soft)}>in library</Text>
									</View>
								) : (
									<Pressable
										accessibilityRole="button"
										accessibilityLabel={`add ${titleOf(m)} to library`}
										onPress={() => s.add(m.id)}
										disabled={s.adding[m.id]}
										className="flex-row items-center gap-1 rounded-full hover:opacity-90"
										style={{ backgroundColor: C.accent, paddingHorizontal: 12, paddingVertical: compact ? 5 : 7 }}
									>
										{s.adding[m.id] ? <ActivityIndicator size="small" color={C.dark} /> : <Feather name="plus" size={13} color={C.dark} />}
										<Text style={t("bold", 12, C.dark)}>add</Text>
									</Pressable>
								)}
							>
								<Cover uri={m.coverImage?.large} />
								<Text numberOfLines={1} style={[t("semibold", 15, C.text), { flex: 1 }]}>{titleOf(m)}</Text>
							</Row>
						);
					})}
				</Section>
			)}

			{notes.length > 0 && (
				<Section title="your notes" onSeeAll={() => seeAll("notes")}>
					{notes.map((n) =>
					{
						const mangaId = n.manga?._id ?? n.mangaId;
						const title = n.manga?.title ? titleOf(n.manga) : undefined;
						return (
							<Row key={`n${n.id}`} label={`note: ${n.text}`} onPress={() => mangaId && onGo(`/app/manga/${mangaId}`)}>
								<IconTile icon="edit-3" />
								<View style={{ flex: 1, gap: 2 }}>
									<Text numberOfLines={1} style={t("medium", 12, C.muted)}>{[title, chapterLabel(n)].filter(Boolean).join(" · ")}</Text>
									<Text numberOfLines={compact ? 1 : 2} style={[t("regular", 14, C.soft), { textTransform: "none" }]}>{n.text}</Text>
								</View>
							</Row>
						);
					})}
				</Section>
			)}

			{lists.length > 0 && (
				<Section title="your lists" onSeeAll={() => seeAll("lists")}>
					{lists.map((l) => (
						<Row key={`l${l.id}`} label={`list ${l.name}`} onPress={() => onGo({ pathname: "/app/custom-lists/[listId]", params: { listId: l.id } })}>
							<IconTile icon={l.isFavorite ? "heart" : "bookmark"} />
							<Text numberOfLines={1} style={[t("semibold", 15, C.text), { flex: 1 }]}>{l.name}</Text>
							<Text style={t("regular", 13, C.muted)}>{l.manga?.length ?? l.mangaIds?.length ?? 0} manga</Text>
						</Row>
					))}
				</Section>
			)}

			{waiting && (
				<View className="flex-row items-center gap-2" style={{ padding: 14 }}>
					<ActivityIndicator size="small" color={C.muted} />
					<Text style={t("regular", 14, C.muted)}>{s.libraryHits.length ? "looking further…" : `searching for “${s.q}”…`}</Text>
				</View>
			)}
			{s.failed && <Text style={[t("regular", 14, C.error), { padding: 14 }]}>couldn&apos;t search everything right now. try again?</Text>}
			{nothing && <Text style={[t("regular", 14, C.muted), { padding: 14 }]}>nothing found for “{s.q}”.</Text>}
		</View>
	);
}

function SeeAllBar({ q, onPress, hint }: { q: string; onPress: () => void; hint?: string })
{
	return (
		<Pressable
			accessibilityRole="link"
			onPress={onPress}
			className="flex-row items-center justify-between hover:bg-[#272727]"
			style={{ paddingHorizontal: 20, paddingVertical: 14, borderTopWidth: 1, borderColor: C.line }}
		>
			<Text numberOfLines={1} style={[t("semibold", 14, C.soft), { flex: 1 }]}>see all results for “{q}”</Text>
			<View className="flex-row items-center gap-2">
				{hint && <Text style={t("medium", 12, C.muted, { textTransform: "none" })}>{hint}</Text>}
				<Feather name="arrow-right" size={15} color={C.soft} />
			</View>
		</Pressable>
	);
}

function SearchInput({ s, inputRef, onFocus, onEscape, onSubmit, autoFocus, big, right, grow }: {
	s: LiveSearch; inputRef: React.RefObject<TextInput | null>; onFocus?: () => void; onEscape?: () => void; onSubmit: () => void;
	autoFocus?: boolean; big?: boolean; right?: React.ReactNode; grow?: boolean; // grow: fill a row (phone sheet)
})
{
	return (
		<View className="flex-row items-center gap-2.5 rounded-full" style={{ flex: grow ? 1 : undefined, height: big ? 48 : 44, paddingHorizontal: 16, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line }}>
			<Feather name="search" size={16} color={C.muted} />
			<TextInput
				ref={inputRef}
				accessibilityLabel="search manga, notes and lists"
				value={s.query}
				onChangeText={s.setQuery}
				onFocus={onFocus}
				onKeyPress={(e) => e.nativeEvent.key === "Escape" && onEscape?.()}
				onSubmitEditing={() => s.q && onSubmit()}
				autoFocus={autoFocus}
				placeholder={SEARCH_PLACEHOLDER}
				placeholderTextColor={C.muted}
				returnKeyType="search"
				autoCorrect={false}
				style={{ flex: 1, minWidth: 0, color: C.text, fontFamily: F.regular, fontSize: big ? 16 : 15, outlineStyle: "none" } as object}
			/>
			{s.loading ? <ActivityIndicator size="small" color={C.muted} />
				: s.query ? (
					<Pressable accessibilityRole="button" accessibilityLabel="clear search" onPress={() => { s.setQuery(""); inputRef.current?.focus(); }} hitSlop={8}>
						<Feather name="x" size={16} color={C.muted} />
					</Pressable>
				) : right}
		</View>
	);
}

// ---------- desktop: in the top bar ----------

export function TopBarSearch()
{
	const router = useRouter();
	const s = useLiveSearch();
	const inputRef = useRef<TextInput>(null);
	const [open, setOpen] = useState(false);

	// "/" or ⌘K / Ctrl+K jumps to the search bar
	useEffect(() =>
	{
		if (Platform.OS !== "web") return;
		const onKey = (e: KeyboardEvent) =>
		{
			const typing = e.target instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(e.target.tagName);
			if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing))
			{
				e.preventDefault();
				inputRef.current?.focus();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);

	const close = () =>
	{
		setOpen(false);
		inputRef.current?.blur();
	};
	const go = (href: Href) =>
	{
		close();
		router.push(href);
	};
	const seeAll = () => go({ pathname: "/app/search", params: { category: "manga", query: s.q } });

	return (
		<View style={{ width: "100%", maxWidth: 560, zIndex: 30 }}>
			<SearchInput
				s={s}
				inputRef={inputRef}
				onFocus={() => setOpen(true)}
				onEscape={close}
				onSubmit={seeAll}
				right={<View className="rounded-md" style={{ borderWidth: 1, borderColor: C.lineStrong, paddingHorizontal: 6, paddingVertical: 1 }}><Text style={t("medium", 12, C.muted, { textTransform: "none" })}>/</Text></View>}
			/>
			{open && !!s.q && (
				<>
					{/* click anywhere else to close */}
					<Pressable accessibilityLabel="close search" onPress={close} style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: -1 } as object} />
					<View
						style={{
							position: "absolute", top: 52, left: 0, right: 0, maxHeight: 540,
							backgroundColor: C.panel, borderWidth: 1, borderColor: C.lineStrong, borderRadius: 22,
							boxShadow: "0 30px 60px -20px rgba(0,0,0,0.85)", overflow: "hidden",
						} as object}
					>
						<ScrollView contentContainerStyle={{ padding: 8 }} keyboardShouldPersistTaps="handled">
							<SearchResults s={s} onGo={go} compact />
						</ScrollView>
						{s.q.length >= MIN_SERVER_CHARS && <SeeAllBar q={s.q} onPress={seeAll} hint="enter ↵" />}
					</View>
				</>
			)}
		</View>
	);
}

// ---------- phones: full screen, opened from the search tab ----------

const SearchSheetContext = createContext<{ open: boolean; setOpen: (v: boolean) => void }>({ open: false, setOpen: () => {} });

export function SearchSheetProvider({ children }: { children: React.ReactNode })
{
	const [open, setOpen] = useState(false);
	return <SearchSheetContext.Provider value={{ open, setOpen }}>{children}</SearchSheetContext.Provider>;
}

export const useSearchSheet = () => useContext(SearchSheetContext);

export function SearchSheet()
{
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const { open, setOpen } = useSearchSheet();
	const s = useLiveSearch();
	const inputRef = useRef<TextInput>(null);

	const close = () => setOpen(false);
	const go = (href: Href) =>
	{
		close();
		router.push(href);
	};
	const seeAll = () => go({ pathname: "/app/search", params: { category: "manga", query: s.q } });

	return (
		<Modal visible={open} animationType="slide" onRequestClose={close} onShow={() => inputRef.current?.focus()}>
			<View style={{ flex: 1, backgroundColor: C.ink, paddingTop: Math.max(insets.top, 12) }}>
				<View className="flex-row items-center gap-3" style={{ paddingHorizontal: 14, paddingBottom: 10 }}>
					<SearchInput s={s} inputRef={inputRef} onSubmit={seeAll} onEscape={close} autoFocus big grow />
					<Pressable accessibilityRole="button" accessibilityLabel="close search" onPress={close} hitSlop={8} className="active:opacity-70">
						<Text style={t("semibold", 15, C.soft)}>cancel</Text>
					</Pressable>
				</View>
				<ScrollView contentContainerStyle={{ paddingHorizontal: 6, paddingBottom: 24 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
					<SearchResults s={s} onGo={go} compact={false} />
				</ScrollView>
				{s.q.length >= MIN_SERVER_CHARS && (
					<View style={{ paddingBottom: insets.bottom }}>
						<SeeAllBar q={s.q} onPress={seeAll} />
					</View>
				)}
			</View>
		</Modal>
	);
}

// ---------- pieces ----------

function Section({ title, onSeeAll, children }: { title: string; onSeeAll?: () => void; children: React.ReactNode })
{
	return (
		<View style={{ marginBottom: 6 }}>
			<View className="flex-row items-center justify-between" style={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: 4 }}>
				<Text style={t("semibold", 12, C.muted, { letterSpacing: 0.6 })}>{title}</Text>
				{onSeeAll && (
					<Pressable accessibilityRole="link" accessibilityLabel={`see all ${title}`} onPress={onSeeAll} className="hover:opacity-80" hitSlop={8}>
						<Text style={t("semibold", 12, C.soft)}>see all</Text>
					</Pressable>
				)}
			</View>
			{children}
		</View>
	);
}

/** A result. Buttons go in `trailing`, beside the link rather than inside it, so both can be pressed. */
function Row({ children, trailing, onPress, label }: { children: React.ReactNode; trailing?: React.ReactNode; onPress: () => void; label: string })
{
	return (
		<View className="flex-row items-center rounded-2xl hover:bg-[#272727]" style={{ paddingRight: trailing ? 10 : 0 }}>
			<Pressable accessibilityRole="link" accessibilityLabel={label} onPress={onPress} className="flex-1 flex-row items-center gap-3 active:opacity-80" style={{ paddingHorizontal: 10, paddingVertical: 8 }}>
				{children}
			</Pressable>
			{trailing}
		</View>
	);
}

function Cover({ uri }: { uri?: string })
{
	return <Image source={{ uri }} style={{ width: 34, height: 48, borderRadius: 6, backgroundColor: C.panel2 }} />;
}

function IconTile({ icon }: { icon: keyof typeof Feather.glyphMap })
{
	return (
		<View className="items-center justify-center rounded-lg" style={{ width: 34, height: 34, backgroundColor: C.panel2 }}>
			<Feather name={icon} size={15} color={C.soft} />
		</View>
	);
}
