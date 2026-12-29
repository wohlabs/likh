// likh 2.0 search: one live search everywhere.
// Desktop: a bar in the top bar with results dropping down. Phones: the search tab opens it full screen.
// Before you type: your recent manga (by latest note, #79).
// Results: your own manga first (instant, no server), then every manga (with "add"), your notes and your lists
// from the server's combined search (GET /search), with "see all" into the full search page.
import Tap from "@/components/Tap";
import { C, F, t } from "@/components/brand";
import { Glass, glassField } from "@/components/Glass";
import { useLibrary } from "@/components/library/useLibrary";
import { recentCaption, useRecent } from "@/components/library/useRecent";
import { chapterLabel } from "@/components/manga/util";
import { FLOATING_BAR_SPACE } from "@/components/nav/AppNav";
import { addMangaToLibrary, MangaProps } from "@/services/manga.service";
import { performAdvancedSearch } from "@/services/search.service";
import { useTheme } from "@/context/ThemeContext";
import { getMangaTitle } from "@/types/IManga";
import { Feather } from "@expo/vector-icons";
import { Href, useRouter } from "expo-router";
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { ActivityIndicator, BackHandler, Image, Platform, Pressable, ScrollView, Text, TextInput, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const SEARCH_PLACEHOLDER = "find a manga, note or list";

export type Category = "manga" | "notes" | "lists";
export type Title = { userPreferred?: string | null; english?: string | null };
export type MangaHit = { id: number; title: Title; coverImage?: { large?: string; medium?: string }; isAdult?: boolean; inLibrary?: boolean };
// the server sends `manga` on notes and lists; mock data sends ids instead
export type NoteHit = { id: string; text: string; startChapter: number; endChapter?: number; manga?: { _id: number; title?: Title }; mangaId?: number };
export type ListHit = { id: string; name: string; isFavorite?: boolean; manga?: { id: number; title?: Title }[]; mangaIds?: number[] };
type Results = { manga: MangaHit[]; notes: NoteHit[]; lists: ListHit[] };

const DEBOUNCE_MS = 300;
const MIN_SERVER_CHARS = 2;
export const titleOf = (m: { title?: Title }) => getMangaTitle(m as never) ?? "untitled";

// ---------- the search itself ----------

function useLiveSearch()
{
	const lib = useLibrary();
	const recent = useRecent(lib.libraryIds); // shown before you type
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

	return { query, setQuery, q, loading, results, failed, libraryHits, inLibrary, adding, add, recent, manga: lib.manga };
}
type LiveSearch = ReturnType<typeof useLiveSearch>;

function SearchResults({ search, onGo, compact }: { search: LiveSearch; onGo: (href: Href) => void; compact: boolean })
{
	const seeAll = (category: Category) => onGo({ pathname: "/app/search", params: { category, query: search.q } });
	const libIds = new Set(search.libraryHits.map((m) => Number(m.id)));
	// manga already shown under "in your library" don't need repeating
	const others = (search.results?.manga ?? []).filter((m) => !libIds.has(m.id)).slice(0, 4);
	const notes = (search.results?.notes ?? []).slice(0, 4);
	const lists = (search.results?.lists ?? []).slice(0, 4);
	const waiting = search.q.length >= MIN_SERVER_CHARS && !search.results;
	const nothing = !!search.results && !search.libraryHits.length && !others.length && !notes.length && !lists.length;

	// when search bar is empty and there are recent mangas, show a list of recent mangas
	if (!search.q && search.recent.ids.length)
	{
		return <RecentSection recent={search.recent} manga={search.manga} onGo={onGo} />;
	}
	// when search bar is empty and there are no recent mangas yet, show a simple text
	if (!search.q)
	{
		return <Text style={[t("regular", 15, C.muted, { lineHeight: 22 }), { padding: 16 }]}>search your library, every manga out there, your notes and your lists.</Text>;
	}

	return (
		<View>
			{search.libraryHits.length > 0 && (
				<Section title="in your library">
					{search.libraryHits.map((m) => (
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
						const have = m.inLibrary || search.inLibrary(m.id);
						return (
							<Row
								key={`m${m.id}`}
								label={`open ${titleOf(m)}`}
								onPress={() => onGo(`/app/manga/${m.id}`)}
								trailing={have ? (
									<View className="flex-row items-center gap-1 rounded-full" style={{ backgroundColor: C.panel2, paddingHorizontal: 10, paddingVertical: 5 }}>
										<Feather name="check" size={13} color={C.accentInk} />
										<Text style={t("semibold", 12, C.soft)}>in library</Text>
									</View>
								) : (
									<Pressable
										accessibilityRole="button"
										accessibilityLabel={`add ${titleOf(m)} to library`}
										onPress={() => search.add(m.id)}
										disabled={search.adding[m.id]}
										className="flex-row items-center gap-1 rounded-full hover:opacity-90"
										style={{ backgroundColor: C.accent, paddingHorizontal: 12, paddingVertical: compact ? 5 : 7 }}
									>
										{search.adding[m.id] ? <ActivityIndicator size="small" color={C.dark} /> : <Feather name="plus" size={13} color={C.dark} />}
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
						<Row key={`l${l.id}`} label={`list ${l.name}`} onPress={() => onGo({ pathname: "/app", params: { list: l.isFavorite ? "favorites" : l.id } })}>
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
					<Text style={t("regular", 14, C.muted)}>{search.libraryHits.length ? "looking further…" : `searching for “${search.q}”…`}</Text>
				</View>
			)}
			{search.failed && <Text accessibilityRole="alert" style={[t("regular", 14, C.muted, { textAlign: "center" }), { padding: 14 }]}>couldn&apos;t search everything right now. try again in a moment.</Text>}
			{nothing && <Text style={[t("regular", 14, C.muted), { padding: 14 }]}>nothing found for “{search.q}”.</Text>}
		</View>
	);
}

// the first few manga you last wrote a note on, shown before you type
function RecentSection({ recent, manga, onGo }: { recent: LiveSearch["recent"]; manga: LiveSearch["manga"]; onGo: (href: Href) => void })
{
	return (
		<Section title="recent" onSeeAll={recent.ids.length > 5 ? () => onGo({ pathname: "/app", params: { list: "recent" } }) : undefined}>
			{recent.ids.slice(0, 5).map((mangaId) => manga[mangaId] && (
				<Row key={`r${mangaId}`} label={`open ${titleOf(manga[mangaId])}, ${recentCaption(recent.info[mangaId])}`} onPress={() => onGo(`/app/manga/${mangaId}`)} trailing={<Feather name="chevron-right" size={16} color={C.muted} />}>
					<Cover uri={manga[mangaId].coverImage?.large} />
					<View style={{ flex: 1, minWidth: 0, gap: 2 }}>
						<Text numberOfLines={1} style={t("semibold", 15, C.text)}>{titleOf(manga[mangaId])}</Text>
						<Text numberOfLines={1} style={t("regular", 13, C.muted)}>{recentCaption(recent.info[mangaId])}</Text>
					</View>
				</Row>
			))}
		</Section>
	);
}

function SeeAllBar({ q, onPress, hint }: { q: string; onPress: () => void; hint?: string })
{
	return (
		<Pressable
			accessibilityRole="link"
			onPress={onPress}
			className="flex-row items-center justify-between hover:bg-[var(--c-panel2)]"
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

function SearchInput({ s, inputRef, onFocus, onEscape, onSubmit, autoFocus, big, right, surface }: {
	s: LiveSearch; inputRef: React.RefObject<TextInput | null>; onFocus?: () => void; onEscape?: () => void; onSubmit: () => void;
	autoFocus?: boolean; big?: boolean; right?: React.ReactNode; surface?: ViewStyle; // surface: e.g. a wash when it sits on glass
})
{
	return (
		<View className="flex-row items-center gap-2.5 rounded-full" style={[{ height: big ? 52 : 44, paddingHorizontal: big ? 18 : 16, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line }, surface]}>
			<Feather name="search" size={big ? 18 : 16} color={C.muted} />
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
				style={{ flex: 1, minWidth: 0, color: C.text, fontFamily: F.regular, fontSize: big ? 17 : 15, outlineStyle: "none" } as object}
			/>
			{s.loading ? <ActivityIndicator size="small" color={C.muted} />
				: s.query ? (
					<Tap accessibilityRole="button" accessibilityLabel="clear search" onPress={() => { s.setQuery(""); inputRef.current?.focus(); }} hitSlop={14}>
						<Feather name="x" size={big ? 18 : 16} color={C.muted} />
					</Tap>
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
	const { glassOn, scheme } = useTheme();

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
				onFocus={() => { setOpen(true); s.recent.reload(); }}
				onEscape={close}
				onSubmit={seeAll}
				surface={glassOn ? glassField(scheme) : undefined}
				right={<View className="rounded-md" style={{ borderWidth: 1, borderColor: C.lineStrong, paddingHorizontal: 6, paddingVertical: 1 }}><Text style={t("medium", 12, C.muted, { textTransform: "none" })}>/</Text></View>}
			/>
			{open && (!!s.q || s.recent.ids.length > 0) && ( // empty box: recent manga
				<>
					{/* click anywhere else to close */}
					<Pressable accessibilityLabel="close search" onPress={close} style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: -1 } as object} />
					<Glass
						strength="results"
						solid={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.lineStrong, boxShadow: "0 30px 60px -20px rgba(0,0,0,0.85)" } as object}
						style={{ position: "absolute", top: 52, left: 0, right: 0, maxHeight: 540, borderRadius: 22, overflow: "hidden" }}
					>
						<ScrollView contentContainerStyle={{ padding: 8 }} keyboardShouldPersistTaps="handled">
							<SearchResults search={s} onGo={go} compact />
						</ScrollView>
						{s.q.length >= MIN_SERVER_CHARS && <SeeAllBar q={s.q} onPress={seeAll} hint="enter ↵" />}
					</Glass>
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

/**
 * Phone search. Not a pop-up: it's drawn in place over the page (no slide), under the tab bar, which stays
 * on top so you can leave by tapping any tab, or Search again. Nothing to reach for at the top of the screen.
 */
export function SearchSheet()
{
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const { open, setOpen } = useSearchSheet();
	const s = useLiveSearch();
	const { reload: reloadRecent } = s.recent;
	useEffect(() => { if (open) reloadRecent(); }, [open, reloadRecent]); // catch up each time search opens
	const inputRef = useRef<TextInput>(null);

	const close = () => setOpen(false);
	const go = (href: Href) =>
	{
		close();
		router.push(href);
	};
	const seeAll = () => go({ pathname: "/app/search", params: { category: "manga", query: s.q } });

	// Android back button closes search first
	useEffect(() =>
	{
		if (!open || Platform.OS !== "android") return;
		const sub = BackHandler.addEventListener("hardwareBackPress", () => { setOpen(false); return true; });
		return () => sub.remove();
	}, [open, setOpen]);

	if (!open) return null;
	return (
		<View accessibilityViewIsModal className="absolute inset-0" style={{ backgroundColor: C.ink, paddingTop: Math.max(insets.top, 12) }}>
			<View style={{ paddingHorizontal: 14, paddingTop: 4, paddingBottom: 12 }}>
				<SearchInput s={s} inputRef={inputRef} onSubmit={seeAll} onEscape={close} autoFocus big />
			</View>
			<ScrollView contentContainerStyle={{ paddingHorizontal: 6, paddingBottom: FLOATING_BAR_SPACE + (s.q.length >= MIN_SERVER_CHARS ? 52 : 0) }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
				<SearchResults search={s} onGo={go} compact={false} />
			</ScrollView>
			{s.q.length >= MIN_SERVER_CHARS && (
				// sits just above the floating tab bar
				<View className="absolute left-0 right-0" style={{ bottom: FLOATING_BAR_SPACE - 26, backgroundColor: C.ink }}>
					<SeeAllBar q={s.q} onPress={seeAll} />
				</View>
			)}
		</View>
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
					<Tap accessibilityRole="link" accessibilityLabel={`see all ${title}`} onPress={onSeeAll} className="hover:opacity-80" hitSlop={14}>
						<Text style={t("semibold", 12, C.soft)}>see all</Text>
					</Tap>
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
		<View className="flex-row items-center rounded-2xl hover:bg-[var(--c-panel2)]" style={{ paddingRight: trailing ? 10 : 0 }}>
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
