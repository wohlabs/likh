// likh 2.0 library. Three ways to look at the same manga:
// gallery (chips over one cover grid, the default), shelves (one sideways row per list) and list (compact rows).
import Tap from "@/components/Tap";
import { Button, C, t } from "@/components/brand";
import Empty from "@/components/Empty";
import CoverCard, { CoverSkeleton } from "@/components/library/CoverCard";
import AddToListSheet from "@/components/library/AddToListSheet";
import EditListSheet from "@/components/library/EditListSheet";
import ListSheet, { SheetState } from "@/components/library/ListSheet";
import { recentCaption, RecentInfo, useRecent } from "@/components/library/useRecent";
import { Filter, useLibrary } from "@/components/library/useLibrary";
import { FLOATING_BAR_SPACE, useTopSpace, WIDE_MIN_WIDTH } from "@/components/nav/AppNav";
import { AuthContext } from "@/context/AuthContext";
import { MangaProps } from "@/services/manga.service";
import { getMangaTitle } from "@/types/IManga";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useContext, useEffect, useState } from "react";
import { Image, LayoutChangeEvent, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";

type LibraryView = "gallery" | "shelves" | "list";

export default function Library()
{
	const router = useRouter();
	const { username } = useContext(AuthContext);
	const { width: windowWidth } = useWindowDimensions();
	const [width, setWidth] = useState(0);
	const {
		libraryIds, customLists, favList, manga, covers, loading, failed, retrying,
		isFavorite, isInList, load, toggleFavorite, toggleList, createList, editList, deleteList, idsFor,
	} = useLibrary();
	const [view, setView] = useState<LibraryView>("gallery");
	const [filter, setFilter] = useState<Filter>("all");
	const [sheet, setSheet] = useState<SheetState>(null);
	const [editingList, setEditingList] = useState<string | null>(null);
	const [fillingList, setFillingList] = useState<string | null>(null); // picking manga for this list
	const { list: listParam } = useLocalSearchParams<{ list?: string }>();
	const recent = useRecent(libraryIds); // the "recent" chip and shelf: manga by your latest note
	const { reload: reloadRecent } = recent;
	useFocusEffect(reloadRecent); // back from writing a note: catch up

	// /app?list=<id> (or favorites) opens the library on that list, e.g. from search
	useEffect(() =>
	{
		if (!listParam) return;
		setFilter(listParam);
		if (view === "shelves") setView("gallery");
		router.setParams({ list: undefined });
	}, [listParam, view, router]);

	const wide = windowWidth >= WIDE_MIN_WIDTH;
	const topSpace = useTopSpace(); // room for the floating glass top bar
	const pad = wide ? 40 : 16;
	const gap = wide ? 22 : 14;
	const shelfCard = wide ? 168 : 124;
	const inner = Math.max(width - pad * 2, 0);
	const cols = Math.max(2, Math.floor((inner + gap) / (150 + gap)));
	const gridCard = inner > 0 ? (inner - gap * (cols - 1)) / cols : 0;

	const shelvesShown = view === "shelves";
	const showRecent = filter === "recent";
	const recentIds = recent.ids.filter((id) => manga[id]); // like idsFor: only manga whose title and cover have loaded
	const ids = showRecent ? recentIds : idsFor(filter);
	// how many a chip or shelf should have, so one whose covers are missing isn't called empty
	const sizeOf = (f: Filter) => f === "all" ? libraryIds.length : f === "recent" ? recent.ids.length : f === "favorites" ? favList?.manga.length ?? 0 : customLists.find((l) => l._id === f)?.manga.length ?? 0;
	const emptyShelf = (f: Filter, text: string) => (covers !== "ok" && sizeOf(f) > 0 ? "these covers haven't loaded yet." : text);
	const findManga = () => router.navigate("/app/search");
	const open = useCallback((id: number) => router.push(`/app/manga/${id}`), [router]);

	const noCovers = (
		<Empty
			alert
			icon="image"
			title="couldn't load your covers."
			body={covers === "retrying" ? "anilist is busy. your library is safe, and we'll try again in a moment." : "anilist isn't answering. your library is safe, so try again in a minute."}
			action={<Button label="try again" icon="refresh-cw" loading={retrying} onPress={load} />}
		/>
	);
	const card = (id: number, w: number) => (
		<CoverCard key={id} manga={manga[id]} width={w} isFavorite={isFavorite(id)} onOpen={() => open(id)} onToggleFavorite={() => toggleFavorite(id)} onMore={() => setSheet({ mode: "manga", manga: manga[id] })} />
	);
	const createListAndShow = async (name: string, id?: number, description?: string) =>
	{
		const newId = await createList(name, id, description);
		if (newId && id === undefined)
		{
			setFilter(newId);
			if (view === "shelves") setView("gallery");
		}
		return !!newId;
	};

	const countLine = `${libraryIds.length} manga${customLists.length ? ` · ${customLists.length} list${customLists.length === 1 ? "" : "s"}` : ""}`;
	const libraryIsEmpty = libraryIds.length === 0 && customLists.length === 0 && !favList?.manga.length;

	return (
		<View style={{ flex: 1, backgroundColor: C.ink }} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
			<ScrollView contentContainerStyle={{ paddingTop: topSpace, paddingBottom: wide ? 64 : FLOATING_BAR_SPACE }}>
				{/* header */}
				<View className="flex-row items-end justify-between gap-4" style={{ paddingHorizontal: pad, paddingTop: wide ? 44 : 22 }}>
					<View style={{ flexShrink: 1 }}>
						<Text accessibilityRole="header" numberOfLines={2} style={t("xbold", wide ? 44 : windowWidth < 360 ? 26 : 30, C.text, { letterSpacing: wide ? -1.8 : -1, lineHeight: wide ? 48 : windowWidth < 360 ? 30 : 34 })}>
							{username ? `${username}'s library` : "library"}<Text style={{ color: C.accent }}>.</Text>
						</Text>
						<Text style={t("regular", 15, C.muted)}>{loading ? "loading your manga…" : countLine}</Text>
					</View>
					<ViewSwitch value={view} onChange={(v) => { setView(v); if (v === "shelves") setFilter("all"); }} />
				</View>

				{loading ? (
					<View className="flex-row flex-wrap" style={{ paddingHorizontal: pad, paddingTop: 30, columnGap: gap, rowGap: gap + 8 }}>
						{Array.from({ length: cols * 2 }, (_, i) => <CoverSkeleton key={i} width={view === "shelves" ? shelfCard : gridCard} />)}
					</View>
				) : failed && libraryIsEmpty ? (
					<Empty icon="wifi-off" title="couldn't load your library." body="check your connection and try again." action={<Button label="try again" icon="refresh-cw" loading={retrying} onPress={load} />} />
				) : libraryIsEmpty ? (
					<Empty icon="book-open" title="your library is empty." body="find a manga you're reading and start writing about it." action={<Button label="find a manga" icon="search" bg={C.accent} onPress={findManga} />} />
				) : shelvesShown && covers !== "ok" && libraryIds.length > 0 && !libraryIds.some((id) => manga[id]) ? (
					noCovers
				) : shelvesShown ? (
					<Shelves
						pad={pad} gap={gap} wide={wide} cardWidth={shelfCard} card={card}
						shelves={[
							...(recentIds.length ? [{ key: "recent", title: "recent", icon: "clock" as const, ids: recentIds, empty: "" }] : []),
							{ key: "favorites", title: "favorites", icon: "heart", ids: idsFor("favorites"), empty: emptyShelf("favorites", "tap the heart on any cover to keep it here.") },
							...customLists.map((l) => ({ key: l._id, title: l.name, ids: idsFor(l._id), empty: emptyShelf(l._id, "nothing here yet. open the list to add manga from your library.") })),
							{ key: "all", title: "everything", icon: "layers", ids: idsFor("all"), empty: emptyShelf("all", "") },
						]}
						sizeOf={sizeOf}
						onSeeAll={(f) => { setFilter(f); setView("gallery"); }}
						onNewShelf={() => setSheet({ mode: "newList" })}
					/>
				) : (
					<View style={{ paddingTop: 24, gap: 20 }}>
						<Chips
							pad={pad}
							value={filter}
							onChange={setFilter}
							chips={[
								{ key: "all", label: "all", count: libraryIds.length },
								// only once there's something in it
								...(recent.ids.length || showRecent ? [{ key: "recent", label: "recent", count: recent.ids.length, icon: "clock" as const }] : []),
								{ key: "favorites", label: "favorites", count: favList?.manga.length ?? 0, icon: "heart" },
								...customLists.map((l) => ({ key: l._id, label: l.name, count: l.manga.length })),
							]}
							onNewList={() => setSheet({ mode: "newList" })}
						/>
						<View style={{ paddingHorizontal: pad, gap: 20 }}>
							{(() =>
							{
								const activeList = customLists.find((l) => l._id === filter);
								if (!activeList) return null;
								return (
									// wide: description on the left, actions on the right; phones: description, then the actions under it
									<View style={wide ? { flexDirection: "row", alignItems: "center", gap: 12 } : { gap: 6 }}>
										{wide || activeList.description
											? <Text numberOfLines={2} style={[t("regular", 14, C.muted), wide && { flex: 1 }]}>{activeList.description}</Text>
											: null}
										<View className="flex-row items-center" style={{ gap: 4, marginLeft: wide ? 0 : -10 }}>
											<Pressable accessibilityRole="button" accessibilityLabel={`edit details for ${activeList.name}`} onPress={() => setEditingList(activeList._id)} className="flex-row items-center gap-1.5 rounded-full hover:bg-[var(--c-panel)]" style={{ paddingHorizontal: 10, paddingVertical: 6 }}>
												<Feather name="edit-2" size={13} color={C.soft} />
												<Text style={t("semibold", 14, C.soft)}>edit details</Text>
											</Pressable>
											<AddMangaButton name={activeList.name} onPress={() => setFillingList(activeList._id)} />
										</View>
									</View>
								);
							})()}
							{ids.length === 0 && covers !== "ok" && sizeOf(filter) > 0 ? (
								noCovers
							) : ids.length === 0 ? (
								<Empty
									icon="book-open"
									{...emptyText(filter)}
									action={customLists.some((l) => l._id === filter) && libraryIds.length > 0
										? <Button label="add to list" icon="plus" onPress={() => setFillingList(filter)} />
										: undefined}
								/>
							) : view === "list" ? (
								<View className="rounded-3xl overflow-hidden" style={{ borderWidth: 1, borderColor: C.line }}>
									{ids.map((id, i) => (
										<ListRow
											key={id}
											manga={manga[id]}
											first={i === 0}
											favorite={isFavorite(id)}
											lists={customLists.filter((l) => isInList(l, id)).map((l) => l.name)}
											recent={showRecent ? recent.info[id] : undefined}
											onOpen={() => open(id)}
											onToggleFavorite={() => toggleFavorite(id)}
											onMore={() => setSheet({ mode: "manga", manga: manga[id] })}
										/>
									))}
								</View>
							) : (
								<View className="flex-row flex-wrap" style={{ columnGap: gap, rowGap: gap + 8 }}>
									{ids.map((id) => showRecent
										? <View key={id} style={{ gap: 8 }}>{card(id, gridCard)}<RecentCaption info={recent.info[id]} /></View>
										: card(id, gridCard))}
								</View>
							)}
						</View>
					</View>
				)}
			</ScrollView>

			<ListSheet
				state={sheet?.mode === "manga" ? sheet : null}
				lists={customLists}
				isFavorite={isFavorite}
				isInList={isInList}
				onClose={() => setSheet(null)}
				onToggleFavorite={toggleFavorite}
				onToggleList={toggleList}
				onCreateList={createListAndShow}
			/>
			<AddToListSheet
				list={customLists.find((l) => l._id === fillingList) ?? null}
				libraryIds={libraryIds}
				manga={manga}
				isInList={isInList}
				onToggle={toggleList}
				onClose={() => setFillingList(null)}
			/>
			{/* a new list uses the same sheet as editing one, empty */}
			<EditListSheet
				list={customLists.find((l) => l._id === editingList) ?? null}
				creating={sheet?.mode === "newList"}
				onClose={() => { setEditingList(null); if (sheet?.mode === "newList") setSheet(null); }}
				onSave={(data) => (sheet?.mode === "newList" ? createListAndShow(data.name, undefined, data.description) : editList(editingList!, data))}
				onDelete={async () =>
				{
					const ok = await deleteList(editingList!);
					if (ok) setFilter("all");
					return ok;
				}}
			/>
		</View>
	);
}

// "ch. 41 · 2d ago" under a cover or a row in "recent"
function RecentCaption({ info }: { info?: RecentInfo })
{
	if (!info) return null;
	return (
		<View className="flex-row items-center gap-1.5">
			<Feather name="clock" size={12} color={C.muted} />
			<Text numberOfLines={1} style={t("regular", 13, C.muted)}>{recentCaption(info)}</Text>
		</View>
	);
}

function emptyText(filter: Filter)
{
	if (filter === "favorites") return { title: "no favorites yet.", body: "tap the heart on any cover to add it here." };
	if (filter === "recent") return { title: "no notes yet.", body: "write a note on any manga and it shows up here, newest first." };
	return { title: "nothing here yet.", body: "pick manga from your library to put in this list." };
}

type ShelfDef = { key: Filter; title: string; icon?: keyof typeof Feather.glyphMap; ids: number[]; empty: string };

function Shelves({ shelves, sizeOf, pad, gap, wide, cardWidth, card, onSeeAll, onNewShelf }: {
	shelves: ShelfDef[]; sizeOf: (f: Filter) => number; pad: number; gap: number; wide: boolean; cardWidth: number;
	card: (id: number, w: number) => React.ReactNode; onSeeAll: (f: Filter) => void; onNewShelf: () => void;
})
{
	return (
		<View style={{ paddingTop: 30, gap: wide ? 40 : 32 }}>
			{shelves.map((s) => (
				<View key={s.key} style={{ gap: 14 }}>
					<View className="flex-row items-center justify-between" style={{ paddingHorizontal: pad }}>
						<View className="flex-row items-center gap-2.5" style={{ flexShrink: 1 }}>
							{s.icon && <Feather name={s.icon} size={18} color={C.accentInk} />}
							<Text numberOfLines={1} style={[t("xbold", wide ? 24 : 20, C.text, { letterSpacing: -0.6 }), { flexShrink: 1 }]}>{s.title}</Text>
							<Text style={t("medium", 15, C.muted)}>{sizeOf(s.key)}</Text>
						</View>
						{s.ids.length > 0 && (
							<Tap accessibilityRole="button" accessibilityLabel={`see all ${s.title}`} onPress={() => onSeeAll(s.key)} hitSlop={14} className="flex-row items-center gap-1 hover:opacity-80">
								<Text style={t("semibold", 14, C.soft)}>see all</Text>
								<Feather name="arrow-right" size={15} color={C.soft} />
							</Tap>
						)}
					</View>
					{s.ids.length === 0 ? (
						<View className="rounded-2xl items-center justify-center" style={{ marginHorizontal: pad, height: 92, borderWidth: 1, borderStyle: "dashed", borderColor: C.lineStrong, paddingHorizontal: 16 }}>
							<Text style={t("regular", 14, C.muted, { textAlign: "center" })}>{s.empty}</Text>
						</View>
					) : (
						<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: pad, gap }}>
							{s.ids.map((id) => card(id, cardWidth))}
						</ScrollView>
					)}
				</View>
			))}
			<View style={{ paddingHorizontal: pad }}>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="new shelf"
					onPress={onNewShelf}
					className="flex-row items-center justify-center gap-2 rounded-2xl hover:bg-[var(--c-panel)]"
					style={{ height: 64, borderWidth: 1, borderStyle: "dashed", borderColor: C.lineStrong }}
				>
					<Feather name="plus" size={17} color={C.soft} />
					<Text style={t("semibold", 15, C.soft)}>new shelf</Text>
				</Pressable>
			</View>
		</View>
	);
}

function Chips({ chips, value, onChange, onNewList, pad }: {
	chips: { key: Filter; label: string; count: number; icon?: keyof typeof Feather.glyphMap }[];
	value: Filter; onChange: (f: Filter) => void; onNewList: () => void; pad: number;
})
{
	return (
		<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: pad }}>
			{chips.map((c) =>
			{
				const active = value === c.key;
				return (
					<Pressable
						key={c.key}
						accessibilityRole="tab"
						accessibilityLabel={`${c.label}, ${c.count} manga`}
						accessibilityState={{ selected: active }}
						onPress={() => onChange(c.key)}
						className={`flex-row items-center gap-1.5 rounded-full ${active ? "" : "hover:bg-[var(--c-panel2)]"}`}
						style={{ paddingHorizontal: 15, height: 38, backgroundColor: active ? C.text : C.panel, borderWidth: 1, borderColor: active ? C.text : C.line }}
					>
						{c.icon && <Feather name={c.icon} size={14} color={active ? C.onText : C.soft} />}
						<Text numberOfLines={1} style={[t("semibold", 14, active ? C.onText : C.soft), { maxWidth: 180 }]}>{c.label}</Text>
						<Text style={t("medium", 13, active ? C.countOnText : C.muted)}>{c.count}</Text>
					</Pressable>
				);
			})}
			<Pressable
				accessibilityRole="button"
				accessibilityLabel="new list"
				onPress={onNewList}
				className="flex-row items-center gap-1.5 rounded-full hover:opacity-80"
				style={{ paddingHorizontal: 14, height: 38, borderWidth: 1, borderStyle: "dashed", borderColor: C.lineStrong }}
			>
				<Feather name="plus" size={15} color={C.soft} />
				<Text style={t("semibold", 14, C.soft)}>new list</Text>
			</Pressable>
		</ScrollView>
	);
}

function ViewSwitch({ value, onChange }: { value: LibraryView; onChange: (v: LibraryView) => void })
{
	const opts: { key: LibraryView; icon: keyof typeof Feather.glyphMap }[] = [
		{ key: "gallery", icon: "grid" },
		{ key: "shelves", icon: "columns" },
		{ key: "list", icon: "list" },
	];
	return (
		<View accessibilityRole="tablist" className="flex-row rounded-full" style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, padding: 3, gap: 2 }}>
			{opts.map((o) => (
				<Tap
					key={o.key}
					accessibilityRole="tab"
					accessibilityLabel={`${o.key} view`}
					accessibilityState={{ selected: value === o.key }}
					onPress={() => onChange(o.key)}
					hitSlop={{ top: 4, bottom: 4 }}
					className="items-center justify-center rounded-full"
					style={{ width: 40, height: 36, backgroundColor: value === o.key ? C.text : "transparent" }}
				>
					<Feather name={o.icon} size={16} color={value === o.key ? C.onText : C.muted} />
				</Tap>
			))}
		</View>
	);
}

function ListRow({ manga, first, favorite, lists, recent, onOpen, onToggleFavorite, onMore }: {
	manga: MangaProps; first: boolean; favorite: boolean; lists: string[]; recent?: RecentInfo;
	onOpen: () => void; onToggleFavorite: () => void; onMore: () => void;
})
{
	const title = getMangaTitle(manga) ?? "untitled";
	// the whole row lights up on hover, heart and ⋯ included, not just the part that opens the manga
	const [hovered, setHovered] = useState(false);
	return (
		<View className="flex-row items-center" onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}
			style={{ backgroundColor: hovered ? C.panel2 : C.panel, borderTopWidth: first ? 0 : 1, borderColor: C.line }}>
			<Pressable accessibilityRole="link" accessibilityLabel={`open ${title}`} onPress={onOpen} onLongPress={onMore} className="flex-1 flex-row items-center gap-4" style={{ padding: 12 }}>
				<Image source={{ uri: manga.coverImage?.large }} style={{ width: 46, height: 64, borderRadius: 8, backgroundColor: C.panel2 }} />
				<View style={{ flex: 1, gap: 6 }}>
					<Text numberOfLines={1} style={t("semibold", 16, C.text)}>{title}</Text>
					{recent && <RecentCaption info={recent} />}
					{lists.length > 0 && (
						<View className="flex-row flex-wrap" style={{ gap: 6 }}>
							{lists.map((l) => (
								<View key={l} className="rounded-full" style={{ backgroundColor: C.panel2, paddingHorizontal: 9, paddingVertical: 2 }}>
									<Text style={t("medium", 12, C.soft)}>{l}</Text>
								</View>
							))}
						</View>
					)}
				</View>
			</Pressable>
			<Pressable accessibilityRole="button" accessibilityLabel={favorite ? `remove ${title} from favorites` : `add ${title} to favorites`} onPress={onToggleFavorite} hitSlop={6} className="items-center justify-center hover:opacity-80" style={{ width: 44, height: 44 }}>
				<Ionicons name={favorite ? "heart" : "heart-outline"} size={19} color={favorite ? C.accentInk : C.muted} />
			</Pressable>
			<Pressable accessibilityRole="button" accessibilityLabel={`lists for ${title}`} onPress={onMore} hitSlop={6} className="items-center justify-center hover:opacity-80" style={{ width: 44, height: 44, marginRight: 6 }}>
				<Feather name="more-horizontal" size={19} color={C.muted} />
			</Pressable>
		</View>
	);
}

// "+ add to list" in a list's header: quiet until hovered, then the yellow of the main actions
function AddMangaButton({ name, onPress }: { name: string; onPress: () => void })
{
	const [hovered, setHovered] = useState(false);
	const fg = hovered ? C.dark : C.soft;
	return (
		<Pressable accessibilityRole="button" accessibilityLabel={`add manga to ${name}`} onPress={onPress} onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
			className="flex-row items-center gap-1.5 rounded-full active:opacity-80"
			style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: hovered ? C.accent : "transparent", transitionDuration: "120ms" } as object}>
			<Feather name="plus" size={14} color={fg} />
			<Text style={t("semibold", 14, fg)}>add to list</Text>
		</Pressable>
	);
}
