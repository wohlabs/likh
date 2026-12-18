// Library, version A: sidebar-era layout — chips over one cover grid.
import { Button, C, F, t } from "@/components/brand";
import CoverCard, { CoverSkeleton } from "@/components/library/CoverCard";
import ListSheet, { SheetState } from "@/components/library/ListSheet";
import { Filter, useLibrary } from "@/components/library/useLibrary";
import { SIDEBAR_MIN_WIDTH } from "@/components/nav/AppNav";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { FlatList, LayoutChangeEvent, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";

const MIN_CARD = 150;

export default function LibraryA()
{
	const router = useRouter();
	const { width: windowWidth } = useWindowDimensions();
	const [width, setWidth] = useState(0);
	const {
		libraryIds, customLists, loading, failed, manga,
		isFavorite, isInList, load, toggleFavorite, toggleList, createList, idsFor, favList,
	} = useLibrary();
	const [filter, setFilter] = useState<Filter>("all");
	const [query, setQuery] = useState("");
	const [sheet, setSheet] = useState<SheetState>(null);

	const wide = windowWidth >= SIDEBAR_MIN_WIDTH;
	const pad = wide ? 36 : 16;
	const gap = wide ? 22 : 14;
	const inner = Math.max(width - pad * 2, 0);
	const cols = Math.max(2, Math.floor((inner + gap) / (MIN_CARD + gap)));
	const cardWidth = inner > 0 ? (inner - gap * (cols - 1)) / cols : 0;

	const createListAndShow = useCallback(async (name: string, id?: number) =>
	{
		const newId = await createList(name, id);
		if (newId && id === undefined) setFilter(newId);
		return !!newId;
	}, [createList]);

	const visibleIds = useMemo(() => idsFor(filter, query), [idsFor, filter, query]);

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
				onCreateList={createListAndShow}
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
