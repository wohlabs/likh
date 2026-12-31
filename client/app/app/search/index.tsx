// "See all" search: one category at a time (manga / notes / lists), more results as you scroll.
import Empty from "@/components/Empty";
import Tap from "@/components/Tap";
import { Button, C, F, hoverableBg, t } from "@/components/brand";
import { useLibrary } from "@/components/library/useLibrary";
import { Marked } from "@/components/manga/NoteCard";
import { chapterLabel } from "@/components/manga/util";
import { FLOATING_BAR_SPACE, useTopSpace, WIDE_MIN_WIDTH } from "@/components/nav/AppNav";
import { Category, ListHit, MangaHit, NoteHit, titleOf } from "@/components/nav/Search";
import AdultSheet from "@/components/search/AdultSheet";
import SearchTabs, { SearchTab } from "@/components/search/SearchTabs";
import { addMangaToLibrary } from "@/services/manga.service";
import { searchCategory } from "@/services/search.service";
import { useAdultContent } from "@/services/useAdultContent";
import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { ActivityIndicator, Image, NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";

const CATEGORIES: SearchTab[] = [
	{ value: "manga", label: "manga", icon: "book" },
	{ value: "notes", label: "notes", icon: "edit-3" },
	{ value: "lists", label: "lists", icon: "bookmark" },
];
const PAGE = 24;

type Hit = MangaHit | NoteHit | ListHit;

export default function SearchPage()
{
	const params = useLocalSearchParams<{ category?: string; query?: string }>();
	const router = useRouter();
	const { width } = useWindowDimensions();
	const wide = width >= WIDE_MIN_WIDTH;
	const pad = wide ? 40 : 16;
	const lib = useLibrary();

	const category: Category = (["manga", "notes", "lists"] as const).find((c) => c === params.category) ?? "manga";
	const [query, setQuery] = useState(params.query ?? "");
	const q = query.trim();
	const [items, setItems] = useState<Hit[]>([]);
	const [itemsFor, setItemsFor] = useState<Category>(category); // which tab the items belong to
	const [totals, setTotals] = useState<Partial<Record<Category, { q: string; total: number }>>>({}); // each tab keeps its own, so one never shows another's
	const [page, setPage] = useState(1);
	const [hasMore, setHasMore] = useState(false);
	const [state, setState] = useState<"idle" | "loading" | "more" | "done" | "failed" | "moreFailed">("idle");
	const [adding, setAdding] = useState<Record<number, boolean>>({});
	const adult = useAdultContent();
	const [askingAge, setAskingAge] = useState(false);
	const latest = useRef(0);
	const inputRef = useRef<TextInput>(null);

	// the top bar hides its search box on this page, so "/" and ⌘K / Ctrl+K come here instead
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

	// keep the url in step, so back/forward and sharing work
	useEffect(() =>
	{
		const timer = setTimeout(() => { if ((params.query ?? "") !== q) router.setParams({ query: q }); }, 400);
		return () => clearTimeout(timer);
	}, [q, params.query, router]);

	const load = useCallback(async (p: number) =>
	{
		const ticket = ++latest.current;
		setState(p === 1 ? "loading" : "more");
		const r = await searchCategory(q, category, p, PAGE);
		if (ticket !== latest.current) return;
		if (!r.success) return setState(p === 1 ? "failed" : "moreFailed"); // results already on the page stay
		const data = r.data;
		setItems((prev) => (p === 1 ? (data.items as Hit[]) : [...prev, ...(data.items as Hit[])]));
		setItemsFor(category);
		setTotals((prev) => ({ ...prev, [category]: { q, total: data.total ?? 0 } }));
		setHasMore(!!data.hasMore);
		setPage(p);
		setState("done");
	}, [q, category]);

	useEffect(() =>
	{
		if (q.length < 2) { latest.current++; setItems([]); setState("idle"); return; }
		const timer = setTimeout(() => load(1), 250);
		return () => clearTimeout(timer);
	}, [q, category, load]);

	const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
	{
		const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
		if (hasMore && state === "done" && contentOffset.y + layoutMeasurement.height > contentSize.height - 600) load(page + 1);
	};

	const add = async (id: number) =>
	{
		setAdding((a) => ({ ...a, [id]: true }));
		if (await addMangaToLibrary(String(id))) await lib.load();
		setAdding((a) => ({ ...a, [id]: false }));
	};

	const cols = width >= 1200 ? 6 : width >= 900 ? 5 : width >= 600 ? 4 : 3;
	const contentW = Math.min(width, 1180) - pad * 2;
	const gap = wide ? 20 : 12;
	const coverW = Math.floor((contentW - gap * (cols - 1)) / cols);
	// the number for this tab, if it's for these words, or for the results still on the page while new ones load
	const known = totals[category];
	const total = known && q.length >= 2 && state !== "failed" && (known.q === q || itemsFor === category) ? known.total : undefined;
	const topSpace = useTopSpace(); // room for the floating glass top bar

	return (
		<ScrollView onScroll={onScroll} scrollEventThrottle={200} keyboardShouldPersistTaps="handled" style={{ flex: 1, backgroundColor: C.ink }} contentContainerStyle={{ paddingTop: topSpace, paddingBottom: wide ? 64 : FLOATING_BAR_SPACE }}>
			<View style={{ width: "100%", maxWidth: 1180, alignSelf: "center", paddingHorizontal: pad, paddingTop: wide ? 40 : 18, gap: 18 }}>
				<Text accessibilityRole="header" style={t("xbold", wide ? 40 : 30, C.text, { letterSpacing: -1 })}>search.</Text>

				<View className="flex-row items-center gap-2.5 rounded-full" style={{ height: 52, paddingHorizontal: 18, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line }}>
					<Feather name="search" size={18} color={C.muted} />
					<TextInput
						ref={inputRef}
						accessibilityLabel={`search ${category}`}
						value={query}
						onChangeText={setQuery}
						autoFocus={!params.query}
						placeholder={category === "manga" ? "any manga on anilist" : category === "notes" ? "words from your notes" : "your list names"}
						placeholderTextColor={C.muted}
						returnKeyType="search"
						autoCorrect={false}
						style={{ flex: 1, minWidth: 0, color: C.text, fontFamily: F.regular, fontSize: 17, outlineStyle: "none" } as object}
					/>
					{state === "loading" ? <ActivityIndicator size="small" color={C.muted} /> : !!query && (
						<Tap accessibilityRole="button" accessibilityLabel="clear search" onPress={() => { setQuery(""); inputRef.current?.focus(); }} hitSlop={14}>
							<Feather name="x" size={18} color={C.muted} />
						</Tap>
					)}
				</View>

				<View className="flex-row items-center gap-2" style={{ minHeight: 38 }}>
					{!wide
						? <SearchTabs tabs={CATEGORIES} value={category} count={width >= 360 ? total : undefined} onChange={(c) => router.setParams({ category: c, query: q })} />
						: CATEGORIES.map((c) =>
						{
							const on = c.value === category;
							return (
								<Pressable key={c.value} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`${c.label} results`}
									onPress={() => router.setParams({ category: c.value, query: q })}
									className="flex-row items-center gap-2 rounded-full hover:opacity-90"
									style={{ height: 38, paddingHorizontal: 16, backgroundColor: on ? C.text : C.panel, borderWidth: 1, borderColor: on ? C.text : C.line }}>
									<Feather name={c.icon} size={14} color={on ? C.onText : C.soft} />
									<Text style={t("semibold", 14, on ? C.onText : C.soft)}>{c.label}</Text>
								</Pressable>
							);
						})}
					{wide && total !== undefined && <Text style={[t("regular", 14, C.muted), { marginLeft: 6 }]}>{total} result{total === 1 ? "" : "s"}</Text>}
					{category === "manga" && (
						<Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} style={{ marginLeft: "auto" }}>
							<Pressable accessibilityRole="button" accessibilityLabel={adult.shown ? "hide 18+ covers" : "show 18+ covers"}
								onPress={() => (adult.shown ? adult.setShown(false) : setAskingAge(true))}
								className="flex-row items-center gap-2 rounded-full hover:opacity-90"
								style={{ height: 38, paddingHorizontal: wide ? 16 : 13, backgroundColor: adult.shown ? C.accent : C.panel, borderWidth: 1, borderColor: adult.shown ? C.accent : C.line }}>
								<Feather name={adult.shown ? "eye-off" : "eye"} size={14} color={adult.shown ? C.dark : C.soft} />
								<Text style={t("semibold", 14, adult.shown ? C.dark : C.soft)}>{!wide ? "18+" : adult.shown ? "hide 18+" : "show 18+"}</Text>
							</Pressable>
						</Animated.View>
					)}
				</View>

				{state === "idle"
					? <Text style={t("regular", 16, C.muted, { lineHeight: 24 })}>{q.length === 1 ? "keep typing…" : category === "manga" ? "type a title to search every manga on anilist." : category === "notes" ? "type a word, a name or a tag from your notes." : "type part of a list name."}</Text>
					: state === "failed"
						? (
							<Empty
								alert
								icon="cloud-off"
								title="couldn't search right now."
								body={category === "manga" ? "anilist may be busy. give it a moment, then try again." : "check your connection and try again."}
								action={<Button label="try again" icon="refresh-cw" onPress={() => load(1)} />}
							/>
						)
						: (state === "loading" && !items.length) || itemsFor !== category
							? <Skeleton category={category} cols={cols} coverW={coverW} gap={gap} />
							: items.length === 0
								? (
									<Empty icon="search" title={`nothing for “${q}”.`}
										body={category === "manga" ? "try the japanese or english title." : `try searching ${category === "notes" ? "manga or lists" : "manga or notes"} instead.`} />
								)
								: category === "manga"
									? (
										<View className="flex-row flex-wrap" style={{ columnGap: gap, rowGap: gap + 10 }}>
											{(items as MangaHit[]).map((m) => (
												<MangaTile key={m.id} m={m} width={coverW} hidden={!!m.isAdult && !adult.shown} onReveal={() => setAskingAge(true)} have={!!m.inLibrary || lib.libraryIds.includes(m.id)} adding={!!adding[m.id]}
													onOpen={() => router.push(`/app/manga/${m.id}`)} onAdd={() => add(m.id)} />
											))}
										</View>
									)
									: category === "notes"
										? (
											<View className="gap-3">
												{(items as NoteHit[]).map((n) => <NoteRow key={n.id} n={n} q={q} title={n.manga?.title ? titleOf(n.manga) : lib.manga[n.mangaId ?? -1] ? titleOf(lib.manga[n.mangaId!]) : undefined}
													onOpen={() => router.push({ pathname: "/app/manga/[mangaId]", params: { mangaId: String(n.manga?._id ?? n.mangaId), note: n.id } })} />)}
											</View>
										)
										: (
											<View className="gap-3">
												{(items as ListHit[]).map((l) => <ListRow key={l.id} l={l} covers={(l.manga?.map((m) => m.id) ?? l.mangaIds ?? []).map((id) => lib.manga[id]?.coverImage?.large).filter(Boolean) as string[]}
													onOpen={() => router.dismissTo({ pathname: "/app", params: { list: l.isFavorite ? "favorites" : l.id } })} />)}
											</View>
										)}

				{state === "moreFailed" && (
					<View accessibilityRole="alert" className="items-center gap-3" style={{ paddingVertical: 16 }}>
						<Text style={t("regular", 15, C.muted)}>couldn&apos;t load more.</Text>
						<View><Button label="try again" icon="refresh-cw" onPress={() => load(page + 1)} /></View>
					</View>
				)}
				<AdultSheet visible={askingAge} onNo={() => setAskingAge(false)} onYes={() => { setAskingAge(false); adult.setShown(true); }} />
				{state === "more" && <ActivityIndicator color={C.muted} style={{ paddingVertical: 16 }} />}
			</View>
		</ScrollView>
	);
}

// A result: the cover opens the manga; the round + in its corner adds it (a ✓ once it's in your library),
// like the heart and ⋯ on library covers. Titles stay on one line and end in … when they're too long.
// An 18+ one is covered until you say you're 18: it can't be opened or added, and pressing it asks.
function MangaTile({ m, width, have, adding, hidden, onOpen, onAdd, onReveal }: { m: MangaHit; width: number; have: boolean; adding: boolean; hidden: boolean; onOpen: () => void; onAdd: () => void; onReveal: () => void })
{
	const title = titleOf(m);
	if (hidden)
	{
		return (
			<Pressable accessibilityRole="button" accessibilityLabel={`${title}, 18+, hidden`} onPress={onReveal} className="gap-2 hover:opacity-90 active:opacity-80" style={{ width }}>
				<View className="items-center justify-center" style={{ width, aspectRatio: 0.7, borderRadius: 14, overflow: "hidden", backgroundColor: C.accent }}>
					{/* like a spoiler: the smallest picture, blurred until only its colours are left, with a yellow tint.
					    the blur grows with the tile, and the picture spills over the edges so they don't fade out */}
					{!!m.coverImage?.medium && <Image source={{ uri: m.coverImage.medium }} blurRadius={Math.round(width * 0.15)} resizeMode="cover" accessible={false} style={{ position: "absolute", top: "-20%", left: "-20%", width: "140%", height: "140%" }} />}
					<View className="absolute inset-0" style={{ backgroundColor: C.accent, opacity: 0.32 }} />
					<Text style={[t("xbold", Math.min(20, width * 0.15), C.dark, { letterSpacing: -0.4 }), { backgroundColor: C.accent, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, overflow: "hidden" }]}>18+</Text>
				</View>
				<Text numberOfLines={1} style={t("semibold", 14, C.text, { lineHeight: 18 })}>{title}</Text>
			</Pressable>
		);
	}
	return (
		<View style={{ width }}>
			<Pressable accessibilityRole="link" accessibilityLabel={`open ${title}`} onPress={onOpen} className="gap-2 hover:opacity-90 active:opacity-80">
				<View style={{ width, aspectRatio: 0.7, borderRadius: 14, overflow: "hidden", backgroundColor: C.panel2 }}>
					{!!m.coverImage?.large && <Image source={{ uri: m.coverImage.large }} resizeMode="cover" style={{ width: "100%", height: "100%" }} />}
				</View>
				<Text numberOfLines={1} style={t("semibold", 14, C.text, { lineHeight: 18 })}>{title}</Text>
			</Pressable>
			{/* on top of the cover, but not inside the link */}
			<View className="absolute" style={{ top: 8, right: 8 }}>
				{have
					? (
						<View accessibilityLabel={`${title} is in your library`} className="items-center justify-center rounded-full"
							style={{ width: 32, height: 32, backgroundColor: "rgba(20,20,20,0.78)" }}>
							<Feather name="check" size={16} color={C.accent} />
						</View>
					)
					: (
						<Tap accessibilityRole="button" accessibilityLabel={`add ${title} to library`} onPress={onAdd} disabled={adding} hitSlop={6}
							className="items-center justify-center rounded-full hover:opacity-90 active:opacity-75"
							style={{ width: 32, height: 32, backgroundColor: C.accent, boxShadow: "0px 2px 8px rgba(0,0,0,0.35)" } as object}>
							{adding ? <ActivityIndicator size="small" color={C.dark} /> : <Feather name="plus" size={18} color={C.dark} />}
						</Tap>
					)}
			</View>
		</View>
	);
}

function NoteRow({ n, q, title, onOpen }: { n: NoteHit; q: string; title?: string; onOpen: () => void })
{
	return (
		<Pressable accessibilityRole="link" accessibilityLabel={`note on ${title ?? "a manga"}, ${chapterLabel(n)}`} onPress={onOpen}
			className="gap-2 rounded-3xl bg-[var(--c-panel)] hover:bg-[var(--c-panel2)] active:opacity-80" style={{ ...hoverableBg("panel"), borderWidth: 1, borderColor: C.line, padding: 16 }}>
			<View className="flex-row items-center gap-2">
				<Text style={[t("bold", 12, C.dark), { backgroundColor: C.accent, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, overflow: "hidden" }]}>{chapterLabel(n)}</Text>
				{!!title && <Text numberOfLines={1} style={[t("semibold", 14, C.soft), { flex: 1 }]}>{title}</Text>}
			</View>
			<Text numberOfLines={3} style={t("regular", 15, C.text, { lineHeight: 22, textTransform: "none" })}><Marked text={n.text} query={q} /></Text>
		</Pressable>
	);
}

function ListRow({ l, covers, onOpen }: { l: ListHit; covers: string[]; onOpen: () => void })
{
	const count = l.manga?.length ?? l.mangaIds?.length ?? 0;
	return (
		<Pressable accessibilityRole="link" accessibilityLabel={`list ${l.name}`} onPress={onOpen}
			className="flex-row items-center gap-4 rounded-3xl bg-[var(--c-panel)] hover:bg-[var(--c-panel2)] active:opacity-80" style={{ ...hoverableBg("panel"), borderWidth: 1, borderColor: C.line, padding: 14 }}>
			<View className="flex-row" style={{ width: 42 + Math.max(0, Math.min(covers.length, 3) - 1) * 22, height: 60 }}>
				{covers.slice(0, 3).map((uri, i) => (
					<Image key={i} source={{ uri }} style={{ position: "absolute", left: i * 22, width: 42, height: 60, borderRadius: 8, borderWidth: 2, borderColor: C.panel, backgroundColor: C.panel2 }} />
				))}
				{!covers.length && (
					<View className="items-center justify-center rounded-lg" style={{ width: 42, height: 60, backgroundColor: C.panel2 }}>
						<Feather name={l.isFavorite ? "heart" : "bookmark"} size={16} color={C.soft} />
					</View>
				)}
			</View>
			<View style={{ flex: 1 }}>
				<Text numberOfLines={1} style={t("bold", 17, C.text)}>{l.name}</Text>
				<Text style={t("regular", 14, C.muted)}>{count} manga</Text>
			</View>
			<Feather name="chevron-right" size={18} color={C.muted} />
		</Pressable>
	);
}

function Skeleton({ category, cols, coverW, gap }: { category: Category; cols: number; coverW: number; gap: number })
{
	if (category === "manga")
	{
		return (
			<View className="flex-row flex-wrap" style={{ columnGap: gap, rowGap: gap + 10 }}>
				{Array.from({ length: cols * 2 }, (_, i) => <View key={i} style={{ width: coverW, aspectRatio: 0.7, borderRadius: 14, backgroundColor: C.panel }} />)}
			</View>
		);
	}
	return <View className="gap-3">{[0, 1, 2].map((i) => <View key={i} style={{ height: 96, borderRadius: 24, backgroundColor: C.panel, opacity: 1 - i * 0.25 }} />)}</View>;
}
