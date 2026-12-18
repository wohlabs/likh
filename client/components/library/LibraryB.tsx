// Library, version B: shelves. Each list is a row you scroll sideways, with a grid and a compact list view
// one tap away. Goes with the top bar / floating tab bar navigation.
import { Button, C, F, t } from "@/components/brand";
import CoverCard, { CoverSkeleton } from "@/components/library/CoverCard";
import ListSheet, { SheetState } from "@/components/library/ListSheet";
import { Filter, useLibrary } from "@/components/library/useLibrary";
import { SIDEBAR_MIN_WIDTH } from "@/components/nav/AppNav";
import { FLOATING_BAR_SPACE } from "@/components/nav/AppNavB";
import { AuthContext } from "@/context/AuthContext";
import { MangaProps } from "@/services/manga.service";
import { getMangaTitle } from "@/types/IManga";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useContext, useState } from "react";
import { Image, LayoutChangeEvent, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";

type View_ = "shelves" | "grid" | "list";

export default function LibraryB()
{
	const router = useRouter();
	const { username } = useContext(AuthContext);
	const { width: windowWidth } = useWindowDimensions();
	const [width, setWidth] = useState(0);
	const lib = useLibrary();
	const { libraryIds, customLists, favList, manga, loading, failed, isFavorite, isInList, toggleFavorite, toggleList, createList, idsFor } = lib;
	const [view, setView] = useState<View_>("shelves");
	const [filter, setFilter] = useState<Filter>("all");
	const [query, setQuery] = useState("");
	const [sheet, setSheet] = useState<SheetState>(null);

	const wide = windowWidth >= SIDEBAR_MIN_WIDTH;
	const pad = wide ? 40 : 16;
	const shelfCard = wide ? 168 : 124;
	const gap = wide ? 22 : 14;
	const inner = Math.max(width - pad * 2, 0);
	const cols = Math.max(2, Math.floor((inner + gap) / (150 + gap)));
	const gridCard = inner > 0 ? (inner - gap * (cols - 1)) / cols : 0;

	// searching or "see all" always shows the flat results, even from the shelves view
	const showFlat = view !== "shelves" || !!query.trim();
	const flatIds = idsFor(filter, query);

	const open = useCallback((id: number) => router.push(`/app/manga/${id}`), [router]);
	const card = (id: number, w: number) => (
		<CoverCard key={id} manga={manga[id]} width={w} isFavorite={isFavorite(id)} onOpen={() => open(id)} onToggleFavorite={() => toggleFavorite(id)} onMore={() => setSheet({ mode: "manga", manga: manga[id] })} />
	);
	const seeAll = (f: Filter) =>
	{
		setFilter(f);
		setView("grid");
	};

	const shelves: { key: Filter; title: string; icon?: keyof typeof Feather.glyphMap; ids: number[]; empty: string }[] = [
		{ key: "favorites", title: "favorites", icon: "heart", ids: idsFor("favorites"), empty: "tap the heart on any cover to keep it here." },
		...customLists.map((l) => ({ key: l._id, title: l.name, ids: idsFor(l._id), empty: "use the ⋯ on any cover to add manga to this list." })),
		{ key: "all", title: "everything", icon: "layers" as const, ids: idsFor("all"), empty: "" },
	];

	return (
		<View style={{ flex: 1, backgroundColor: C.ink }} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
			<ScrollView contentContainerStyle={{ paddingBottom: wide ? 64 : FLOATING_BAR_SPACE }}>
				{/* greeting */}
				<View style={{ paddingHorizontal: pad, paddingTop: wide ? 44 : 24, gap: wide ? 24 : 18 }}>
					<View className={wide ? "flex-row items-end justify-between gap-6" : "gap-4"}>
						<View style={{ flexShrink: 1 }}>
							<Text accessibilityRole="header" numberOfLines={1} style={t("xbold", wide ? 52 : 36, C.text, { letterSpacing: wide ? -2.2 : -1.3 })}>
								hi {username ?? "there"}<Text style={{ color: C.accent }}>.</Text>
							</Text>
							<Text style={t("regular", 16, C.muted)}>
								{loading ? "getting your shelves ready…" : `${libraryIds.length} manga across ${customLists.length + 1} shelves`}
							</Text>
						</View>
						<View className="flex-row items-center gap-2.5">
							<SearchField value={query} onChange={setQuery} grow={!wide} />
							<ViewSwitch value={view} onChange={(v) => { setView(v); if (v === "shelves") setFilter("all"); }} />
						</View>
					</View>
				</View>

				{loading ? (
					<View style={{ paddingHorizontal: pad, paddingTop: 30, gap: 30 }}>
						{[0, 1].map((r) => (
							<View key={r} style={{ gap: 14 }}>
								<View className="rounded-full" style={{ width: 140, height: 18, backgroundColor: C.panel }} />
								<View className="flex-row" style={{ gap }}>{[0, 1, 2, 3, 4, 5].map((i) => <CoverSkeleton key={i} width={shelfCard} />)}</View>
							</View>
						))}
					</View>
				) : failed ? (
					<Empty icon="wifi-off" title="couldn't load your library." body="check your connection and try again." action={<Button label="try again" icon="refresh-cw" onPress={lib.load} />} />
				) : libraryIds.length === 0 && customLists.length === 0 && !favList?.manga.length ? (
					<Empty icon="book-open" title="your shelves are empty." body="find a manga you're reading and start writing about it." action={<Button label="find a manga" icon="search" bg={C.accent} onPress={() => router.navigate("/app/search")} />} />
				) : showFlat ? (
					<View style={{ paddingHorizontal: pad, paddingTop: 26, gap: 20 }}>
						{/* which shelf the grid/list shows */}
						<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
							{[{ key: "all", label: "everything" }, { key: "favorites", label: "favorites" }, ...customLists.map((l) => ({ key: l._id, label: l.name }))].map((c) => (
								<Pressable
									key={c.key}
									accessibilityRole="tab"
									accessibilityState={{ selected: filter === c.key }}
									onPress={() => setFilter(c.key)}
									className="rounded-full hover:opacity-90"
									style={{ paddingHorizontal: 15, height: 36, justifyContent: "center", backgroundColor: filter === c.key ? C.text : C.panel, borderWidth: 1, borderColor: filter === c.key ? C.text : C.line }}
								>
									<Text numberOfLines={1} style={t("semibold", 14, filter === c.key ? C.dark : C.soft)}>{c.label}</Text>
								</Pressable>
							))}
						</ScrollView>
						{flatIds.length === 0 ? (
							<Empty icon="search" title={query.trim() ? "no matches." : "nothing here yet."} body={query.trim() ? "nothing here has that in its title." : "use the ⋯ on any cover to add manga."} />
						) : view === "list" ? (
							<View className="rounded-3xl overflow-hidden" style={{ borderWidth: 1, borderColor: C.line }}>
								{flatIds.map((id, i) => (
									<ListRow
										key={id}
										manga={manga[id]}
										first={i === 0}
										favorite={isFavorite(id)}
										lists={customLists.filter((l) => isInList(l, id)).map((l) => l.name)}
										onOpen={() => open(id)}
										onToggleFavorite={() => toggleFavorite(id)}
										onMore={() => setSheet({ mode: "manga", manga: manga[id] })}
									/>
								))}
							</View>
						) : (
							<View className="flex-row flex-wrap" style={{ columnGap: gap, rowGap: gap + 8 }}>
								{flatIds.map((id) => card(id, gridCard))}
							</View>
						)}
					</View>
				) : (
					<View style={{ paddingTop: 30, gap: wide ? 40 : 32 }}>
						{shelves.map((s) => (
							<View key={s.key} style={{ gap: 14 }}>
								<View className="flex-row items-center justify-between" style={{ paddingHorizontal: pad }}>
									<View className="flex-row items-center gap-2.5" style={{ flexShrink: 1 }}>
										{s.icon && <Feather name={s.icon} size={18} color={C.accent} />}
										<Text numberOfLines={1} style={[t("xbold", wide ? 24 : 20, C.text, { letterSpacing: -0.6 }), { flexShrink: 1 }]}>{s.title}</Text>
										<Text style={t("medium", 15, C.muted)}>{s.ids.length}</Text>
									</View>
									{s.ids.length > 0 && (
										<Pressable accessibilityRole="button" accessibilityLabel={`see all ${s.title}`} onPress={() => seeAll(s.key)} className="flex-row items-center gap-1 hover:opacity-80">
											<Text style={t("semibold", 14, C.soft)}>see all</Text>
											<Feather name="arrow-right" size={15} color={C.soft} />
										</Pressable>
									)}
								</View>
								{s.ids.length === 0 ? (
									<View className="rounded-2xl items-center justify-center" style={{ marginHorizontal: pad, height: 92, borderWidth: 1, borderStyle: "dashed", borderColor: C.lineStrong }}>
										<Text style={t("regular", 14, C.muted, { textAlign: "center" })}>{s.empty}</Text>
									</View>
								) : (
									<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: pad, gap }}>
										{s.ids.map((id) => card(id, shelfCard))}
									</ScrollView>
								)}
							</View>
						))}
						<View style={{ paddingHorizontal: pad }}>
							<Pressable
								accessibilityRole="button"
								accessibilityLabel="new shelf"
								onPress={() => setSheet({ mode: "newList" })}
								className="flex-row items-center justify-center gap-2 rounded-2xl hover:bg-[#1E1E1E]"
								style={{ height: 64, borderWidth: 1, borderStyle: "dashed", borderColor: C.lineStrong }}
							>
								<Feather name="plus" size={17} color={C.soft} />
								<Text style={t("semibold", 15, C.soft)}>new shelf</Text>
							</Pressable>
						</View>
					</View>
				)}
			</ScrollView>

			<ListSheet
				state={sheet}
				lists={customLists}
				isFavorite={isFavorite}
				isInList={isInList}
				onClose={() => setSheet(null)}
				onToggleFavorite={toggleFavorite}
				onToggleList={toggleList}
				onCreateList={async (name, id) => !!(await createList(name, id))}
			/>
		</View>
	);
}

function ViewSwitch({ value, onChange }: { value: View_; onChange: (v: View_) => void })
{
	const opts: { key: View_; icon: keyof typeof Feather.glyphMap; label: string }[] = [
		{ key: "shelves", icon: "columns", label: "shelves" },
		{ key: "grid", icon: "grid", label: "grid" },
		{ key: "list", icon: "list", label: "list" },
	];
	return (
		<View accessibilityRole="tablist" className="flex-row rounded-full" style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, padding: 3, gap: 2 }}>
			{opts.map((o) => (
				<Pressable
					key={o.key}
					accessibilityRole="tab"
					accessibilityLabel={`${o.label} view`}
					accessibilityState={{ selected: value === o.key }}
					onPress={() => onChange(o.key)}
					className="items-center justify-center rounded-full"
					style={{ width: 40, height: 36, backgroundColor: value === o.key ? C.text : "transparent" }}
				>
					<Feather name={o.icon} size={16} color={value === o.key ? C.dark : C.muted} />
				</Pressable>
			))}
		</View>
	);
}

function SearchField({ value, onChange, grow }: { value: string; onChange: (v: string) => void; grow: boolean })
{
	return (
		<View className="flex-row items-center gap-2 rounded-full" style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, paddingHorizontal: 15, height: 44, flex: grow ? 1 : undefined, width: grow ? undefined : 280 }}>
			<Feather name="search" size={15} color={C.muted} />
			<TextInput
				accessibilityLabel="find in your library"
				value={value}
				onChangeText={onChange}
				placeholder="find in your library"
				placeholderTextColor={C.muted}
				style={{ flex: 1, color: C.text, fontFamily: F.regular, fontSize: 15, outlineStyle: "none" } as object}
			/>
			{!!value && (
				<Pressable accessibilityRole="button" accessibilityLabel="clear search" onPress={() => onChange("")} hitSlop={8}>
					<Feather name="x" size={15} color={C.muted} />
				</Pressable>
			)}
		</View>
	);
}

function ListRow({ manga, first, favorite, lists, onOpen, onToggleFavorite, onMore }: {
	manga: MangaProps; first: boolean; favorite: boolean; lists: string[];
	onOpen: () => void; onToggleFavorite: () => void; onMore: () => void;
})
{
	const title = getMangaTitle(manga) ?? "untitled";
	return (
		<View className="flex-row items-center" style={{ backgroundColor: C.panel, borderTopWidth: first ? 0 : 1, borderColor: C.line }}>
			<Pressable accessibilityRole="link" accessibilityLabel={`open ${title}`} onPress={onOpen} onLongPress={onMore} className="flex-1 flex-row items-center gap-4 hover:bg-[#272727]" style={{ padding: 12 }}>
				<Image source={{ uri: manga.coverImage?.large }} style={{ width: 46, height: 64, borderRadius: 8, backgroundColor: C.panel2 }} />
				<View style={{ flex: 1, gap: 6 }}>
					<Text numberOfLines={1} style={t("semibold", 16, C.text)}>{title}</Text>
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
				<Ionicons name={favorite ? "heart" : "heart-outline"} size={19} color={favorite ? C.accent : C.muted} />
			</Pressable>
			<Pressable accessibilityRole="button" accessibilityLabel={`lists for ${title}`} onPress={onMore} hitSlop={6} className="items-center justify-center hover:opacity-80" style={{ width: 44, height: 44, marginRight: 6 }}>
				<Feather name="more-horizontal" size={19} color={C.muted} />
			</Pressable>
		</View>
	);
}

function Empty({ icon, title, body, action }: { icon: keyof typeof Feather.glyphMap; title: string; body: string; action?: React.ReactNode })
{
	return (
		<View className="items-center gap-3" style={{ paddingVertical: 64, paddingHorizontal: 16 }}>
			<View className="items-center justify-center rounded-full" style={{ width: 56, height: 56, backgroundColor: C.panel2 }}>
				<Feather name={icon} size={22} color={C.accent} />
			</View>
			<Text style={t("xbold", 24, C.text, { textAlign: "center", letterSpacing: -0.5 })}>{title}</Text>
			<Text style={t("regular", 15, C.muted, { textAlign: "center", maxWidth: 340, lineHeight: 22 })}>{body}</Text>
			{action && <View style={{ marginTop: 6 }}>{action}</View>}
		</View>
	);
}
