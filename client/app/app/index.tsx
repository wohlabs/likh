// likh 2.0 library: everything you read, filtered by favorites or your own lists.
import { Button, C, F, t } from "@/components/brand";
import CoverCard, { CoverSkeleton } from "@/components/library/CoverCard";
import ListSheet, { SheetState } from "@/components/library/ListSheet";
import { SIDEBAR_MIN_WIDTH } from "@/components/nav/AppNav";
import { ServerContext } from "@/context/ServerContext";
import { addToCustomList, createCustomList, favoriteManga, getCustomLists } from "@/services/custom_lists";
import { getLibraryMangaThumbnails, getMyListMangaIds, MangaProps } from "@/services/manga.service";
import { ICustomList } from "@/types/ICustomList";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { FlatList, LayoutChangeEvent, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";

type Filter = "all" | "favorites" | string; // string = a custom list id

const MIN_CARD = 150;

export default function Library()
{
	const router = useRouter();
	const { isAvailable } = useContext(ServerContext);
	const { width: windowWidth } = useWindowDimensions();
	const [width, setWidth] = useState(0);

	const [libraryIds, setLibraryIds] = useState<number[]>([]);
	const [lists, setLists] = useState<ICustomList[]>([]);
	const [manga, setManga] = useState<Record<number, MangaProps>>({});
	const [loading, setLoading] = useState(true);
	const [failed, setFailed] = useState(false);
	const [filter, setFilter] = useState<Filter>("all");
	const [query, setQuery] = useState("");
	const [sheet, setSheet] = useState<SheetState>(null);

	const wide = windowWidth >= SIDEBAR_MIN_WIDTH;
	const pad = wide ? 36 : 16;
	const gap = wide ? 22 : 14;
	const inner = Math.max(width - pad * 2, 0);
	const cols = Math.max(2, Math.floor((inner + gap) / (MIN_CARD + gap)));
	const cardWidth = inner > 0 ? (inner - gap * (cols - 1)) / cols : 0;

	const favList = lists.find((l) => l.isFavorite);
	const customLists = useMemo(() => lists.filter((l) => !l.isFavorite), [lists]);
	const isInList = useCallback((list: ICustomList | undefined, id: number) => !!list?.manga?.some((m) => m.mangaId === id), []);
	const isFavorite = useCallback((id: number) => isInList(favList, id), [favList, isInList]);

	const load = useCallback(async () =>
	{
		setFailed(false);
		const [idsResult, listsResult] = await Promise.all([getMyListMangaIds(), getCustomLists()]);
		if (!idsResult.success) setFailed(true);
		const ids = (idsResult.success ? idsResult.data : []).map(Number);
		const allLists = listsResult.success ? listsResult.data : [];
		// lists can hold manga that aren't in the library (e.g. AniList favorites), so fetch those covers too
		const wanted = Array.from(new Set([...ids, ...allLists.flatMap((l) => l.manga.map((m) => m.mangaId))]));
		const covers = await getLibraryMangaThumbnails(wanted);
		const byId: Record<number, MangaProps> = {};
		if (covers.success) covers.data.forEach((m) => (byId[Number(m.id)] = m));
		setLibraryIds(ids);
		setLists(allLists);
		setManga(byId);
		setLoading(false);
	}, []);

	useEffect(() =>
	{
		if (isAvailable) load();
	}, [isAvailable, load]);

	const refreshLists = useCallback(async () =>
	{
		const res = await getCustomLists();
		if (res.success) setLists(res.data);
	}, []);

	const toggleFavorite = useCallback(async (id: number) =>
	{
		const next = !isFavorite(id);
		setLists((prev) => prev.map((l) => l.isFavorite
			? { ...l, manga: next ? [...l.manga, { mangaId: id, addedAt: new Date() }] : l.manga.filter((m) => m.mangaId !== id) }
			: l));
		await favoriteManga(id, next);
		if (!favList) refreshLists(); // the server makes the favorites list on first use
	}, [isFavorite, favList, refreshLists]);

	const toggleList = useCallback(async (list: ICustomList, id: number) =>
	{
		const next = !isInList(list, id);
		setLists((prev) => prev.map((l) => l._id === list._id
			? { ...l, manga: next ? [...l.manga, { mangaId: id, addedAt: new Date() }] : l.manga.filter((m) => m.mangaId !== id) }
			: l));
		const res = await addToCustomList(list._id, id, next);
		if (!res.success) refreshLists();
	}, [isInList, refreshLists]);

	const createList = useCallback(async (name: string, id?: number) =>
	{
		const res = await createCustomList(name, "", id !== undefined ? [id] : []);
		if (!res.success) return false;
		setLists((prev) => [...prev, res.data]);
		if (id === undefined) setFilter(res.data._id);
		return true;
	}, []);

	// what the grid shows for the chosen chip and filter text
	const visibleIds = useMemo(() =>
	{
		let ids: number[];
		if (filter === "all") ids = libraryIds;
		else if (filter === "favorites") ids = favList?.manga.map((m) => m.mangaId) ?? [];
		else ids = lists.find((l) => l._id === filter)?.manga.map((m) => m.mangaId) ?? [];
		const q = query.trim().toLowerCase();
		return ids.filter((id) =>
		{
			const m = manga[id];
			if (!m) return false;
			if (!q) return true;
			return [m.title?.userPreferred, m.title?.english].some((s) => s?.toLowerCase().includes(q));
		});
	}, [filter, libraryIds, favList, lists, manga, query]);

	const activeList = customLists.find((l) => l._id === filter);
	const chips: { key: Filter; label: string; count: number; icon?: keyof typeof Feather.glyphMap }[] = [
		{ key: "all", label: "all", count: libraryIds.length },
		{ key: "favorites", label: "favorites", count: favList?.manga.length ?? 0, icon: "heart" },
		...customLists.map((l) => ({ key: l._id, label: l.name, count: l.manga.length })),
	];

	const header = (
		<View style={{ paddingTop: wide ? 40 : 20, paddingBottom: 22, gap: wide ? 22 : 16 }}>
			<View className={wide ? "flex-row items-end justify-between gap-6" : "gap-4"}>
				<View className="flex-row items-end justify-between" style={{ flexShrink: 1 }}>
					<View>
						<Text accessibilityRole="header" style={t("xbold", wide ? 44 : 34, C.text, { letterSpacing: wide ? -1.8 : -1.2 })}>
							library<Text style={{ color: C.accent }}>.</Text>
						</Text>
						<Text style={t("regular", 15, C.muted)}>
							{loading ? "loading your manga…" : `${libraryIds.length} manga${customLists.length ? ` · ${customLists.length} list${customLists.length === 1 ? "" : "s"}` : ""}`}
						</Text>
					</View>
					{!wide && (
						<Pressable accessibilityRole="button" accessibilityLabel="add manga" onPress={() => router.navigate("/app/search")} className="rounded-full items-center justify-center active:opacity-75" style={{ width: 44, height: 44, backgroundColor: C.accent }}>
							<Feather name="plus" size={22} color={C.dark} />
						</Pressable>
					)}
				</View>
				<View className="flex-row items-center gap-3">
					<FilterField value={query} onChange={setQuery} grow={!wide} />
					{wide && <Button label="add manga" icon="plus" bg={C.accent} onPress={() => router.navigate("/app/search")} />}
				</View>
			</View>

			<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -pad }} contentInset={{ left: pad }}>
				<View style={{ width: pad - 8 }} />
				{chips.map((c) => (
					<Chip key={c.key} label={c.label} count={c.count} icon={c.icon} active={filter === c.key} onPress={() => setFilter(c.key)} />
				))}
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="new list"
					onPress={() => setSheet({ mode: "newList" })}
					className="flex-row items-center gap-1.5 rounded-full hover:opacity-80"
					style={{ paddingHorizontal: 14, height: 38, borderWidth: 1, borderStyle: "dashed", borderColor: C.lineStrong }}
				>
					<Feather name="plus" size={15} color={C.soft} />
					<Text style={t("semibold", 14, C.soft)}>new list</Text>
				</Pressable>
				<View style={{ width: pad - 8 }} />
			</ScrollView>

			{activeList && (
				<View className="flex-row items-center justify-between gap-3">
					<Text numberOfLines={2} style={[t("regular", 14, C.muted), { flex: 1 }]}>{activeList.description || "no description yet."}</Text>
					<Pressable accessibilityRole="link" onPress={() => router.push({ pathname: "/app/custom-lists/[listId]", params: { listId: activeList._id } })} className="flex-row items-center gap-1 hover:opacity-80">
						<Text style={t("semibold", 14, C.soft)}>edit list</Text>
						<Feather name="chevron-right" size={15} color={C.soft} />
					</Pressable>
				</View>
			)}
		</View>
	);

	const rows: (number | "skeleton")[] = loading ? Array(cols * 2).fill("skeleton") : visibleIds;

	return (
		<View style={{ flex: 1, backgroundColor: C.ink }} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
			{width > 0 && (
				<FlatList
					key={`grid_${cols}`}
					data={rows}
					numColumns={cols}
					keyExtractor={(item, i) => (item === "skeleton" ? `s${i}` : String(item))}
					ListHeaderComponent={header}
					ListEmptyComponent={<Empty filter={filter} hasQuery={!!query.trim()} failed={failed} onFind={() => router.navigate("/app/search")} onRetry={load} />}
					contentContainerStyle={{ paddingHorizontal: pad, paddingBottom: 48 }}
					columnWrapperStyle={{ gap }}
					ItemSeparatorComponent={() => <View style={{ height: gap + 8 }} />}
					renderItem={({ item }) =>
						item === "skeleton"
							? <CoverSkeleton width={cardWidth} />
							: (
								<CoverCard
									manga={manga[item]}
									width={cardWidth}
									isFavorite={isFavorite(item)}
									onOpen={() => router.push(`/app/manga/${item}`)}
									onToggleFavorite={() => toggleFavorite(item)}
									onMore={() => setSheet({ mode: "manga", manga: manga[item] })}
								/>
							)}
				/>
			)}

			<ListSheet
				state={sheet}
				lists={customLists}
				isFavorite={isFavorite}
				isInList={isInList}
				onClose={() => setSheet(null)}
				onToggleFavorite={toggleFavorite}
				onToggleList={toggleList}
				onCreateList={createList}
			/>
		</View>
	);
}

function Chip({ label, count, icon, active, onPress }: { label: string; count: number; icon?: keyof typeof Feather.glyphMap; active: boolean; onPress: () => void })
{
	return (
		<Pressable
			accessibilityRole="tab"
			accessibilityLabel={`${label}, ${count} manga`}
			accessibilityState={{ selected: active }}
			onPress={onPress}
			className={`flex-row items-center gap-1.5 rounded-full ${active ? "" : "hover:bg-[#272727]"}`}
			style={{ paddingHorizontal: 15, height: 38, backgroundColor: active ? C.text : C.panel, borderWidth: 1, borderColor: active ? C.text : C.line }}
		>
			{icon && <Feather name={icon} size={14} color={active ? C.dark : C.soft} />}
			<Text numberOfLines={1} style={[t("semibold", 14, active ? C.dark : C.soft), { maxWidth: 180 }]}>{label}</Text>
			<Text style={t("medium", 13, active ? "#5A5750" : C.muted)}>{count}</Text>
		</Pressable>
	);
}

function FilterField({ value, onChange, grow }: { value: string; onChange: (v: string) => void; grow: boolean })
{
	return (
		<View className="flex-row items-center gap-2 rounded-full" style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, paddingHorizontal: 15, height: 44, flex: grow ? 1 : undefined, width: grow ? undefined : 260 }}>
			<Feather name="filter" size={15} color={C.muted} />
			<TextInput
				accessibilityLabel="filter your library by title"
				value={value}
				onChangeText={onChange}
				placeholder="filter by title"
				placeholderTextColor={C.muted}
				style={{ flex: 1, color: C.text, fontFamily: F.regular, fontSize: 15, outlineStyle: "none" } as object}
			/>
			{!!value && (
				<Pressable accessibilityRole="button" accessibilityLabel="clear filter" onPress={() => onChange("")} hitSlop={8}>
					<Feather name="x" size={15} color={C.muted} />
				</Pressable>
			)}
		</View>
	);
}

function Empty({ filter, hasQuery, failed, onFind, onRetry }: { filter: Filter; hasQuery: boolean; failed: boolean; onFind: () => void; onRetry: () => void })
{
	let title = "your library is empty.";
	let body = "find a manga you're reading and start writing about it.";
	let action = <Button label="find a manga" icon="search" bg={C.accent} onPress={onFind} />;
	if (failed)
	{
		title = "couldn't load your library.";
		body = "check your connection and try again.";
		action = <Button label="try again" icon="refresh-cw" onPress={onRetry} />;
	}
	else if (hasQuery)
	{
		title = "no matches.";
		body = "nothing here has that in its title.";
		action = <></>;
	}
	else if (filter === "favorites")
	{
		title = "no favorites yet.";
		body = "tap the heart on any cover to add it here.";
		action = <></>;
	}
	else if (filter !== "all")
	{
		title = "this list is empty.";
		body = "use the ⋯ on any cover to add manga to it.";
		action = <></>;
	}
	return (
		<View className="items-center gap-3" style={{ paddingVertical: 64, paddingHorizontal: 16 }}>
			<View className="items-center justify-center rounded-full" style={{ width: 56, height: 56, backgroundColor: C.panel2 }}>
				<Feather name={failed ? "wifi-off" : "book-open"} size={22} color={C.accent} />
			</View>
			<Text style={t("xbold", 24, C.text, { textAlign: "center", letterSpacing: -0.5 })}>{title}</Text>
			<Text style={t("regular", 15, C.muted, { textAlign: "center", maxWidth: 340, lineHeight: 22 })}>{body}</Text>
			<View style={{ marginTop: 6 }}>{action}</View>
		</View>
	);
}
