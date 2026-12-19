// Top of the manga page: cover, title and the reading actions.
// Phones: the cover on the left; the title and the actions (status, favorite, lists) beside it.
// Wide screens: the cover on top with the same stack under it. Facts, synopsis and genres live in the about card.
import { Button, C, t } from "@/components/brand";
import { Dropdown } from "@/components/Dropdown";
import { NewListField, SheetRow } from "@/components/library/ListSheet";
import { ICustomList } from "@/types/ICustomList";
import { getMangaTitle, IMangaDetails } from "@/types/IManga";
import { Feather, Ionicons } from "@expo/vector-icons";
import React, { useRef, useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { STATUSES, statusLabel } from "./util";

export type HeroProps = {
	manga: IMangaDetails;
	wide: boolean;
	inLibrary: boolean;
	adding: boolean;
	status?: string;
	favorite: boolean;
	lists: ICustomList[]; // custom lists, without favorites
	isInList: (list: ICustomList) => boolean;
	onAdd: () => void;
	onStatus: (status: string) => Promise<boolean>;
	onFavorite: () => void;
	onToggleList: (list: ICustomList) => void;
	onCreateList: (name: string) => Promise<boolean>;
};

export default function MangaHero(p: HeroProps)
{
	const { manga, wide } = p;
	const title = getMangaTitle(manga);
	const coverW = wide ? 300 : 108;

	return (
		<View style={{ flexDirection: wide ? "column" : "row", gap: wide ? 20 : 14, alignItems: "flex-start" }}>
			<View style={{ width: coverW, aspectRatio: 0.7, borderRadius: wide ? 22 : 16, overflow: "hidden", backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line }}>
				{!!manga.coverImage?.large && <Image source={{ uri: manga.coverImage.large }} resizeMode="cover" style={{ width: "100%", height: "100%" }} accessibilityLabel={`${title} cover`} />}
			</View>

			<View style={{ flex: wide ? undefined : 1, minWidth: 0, alignSelf: "stretch", paddingTop: wide ? 0 : 4 }} className="gap-2">
				<Text accessibilityRole="header" style={t("xbold", wide ? 30 : 24, C.text, { letterSpacing: -0.8, lineHeight: wide ? 33 : 27 })}>{title}</Text>
				<Actions {...p} />
			</View>
		</View>
	);
}

/** Status, favorite and lists, or "add to library", under the title. Smaller on phones so they fit beside the cover. */
export function Actions(p: HeroProps)
{
	const [menu, setMenu] = useState<"status" | "lists" | null>(null);
	const [busy, setBusy] = useState<string | null>(null);
	const statusRef = useRef<View>(null);
	const listsRef = useRef<View>(null);

	if (!p.inLibrary && !p.status)
	{
		return (
			<View style={{ marginTop: p.wide ? 10 : 4 }}>
				{/* grey with the library tab's icon, so it doesn't look like a second "new note" (the one yellow action) */}
				<Button label="add to library" icon="book-open" bg={C.panel2} fg={C.text} loading={p.adding} onPress={p.onAdd} />
			</View>
		);
	}

	const choose = async (value: string) =>
	{
		if (value === p.status) return setMenu(null);
		setBusy(value);
		const ok = await p.onStatus(value);
		setBusy(null);
		if (ok) setMenu(null);
	};

	const current = STATUSES.find((s) => s.value === p.status);
	const listCount = p.lists.filter(p.isInList).length;
	const size = p.wide ? 44 : 40;

	return (
		<View className="flex-row flex-wrap items-center" style={{ marginTop: p.wide ? 10 : 4, gap: p.wide ? 8 : 6 }}>
			<View ref={statusRef} collapsable={false}>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={`reading status: ${statusLabel(p.status) ?? "not set"}. change`}
					accessibilityState={{ expanded: menu === "status" }}
					onPress={() => setMenu("status")}
					className="flex-row items-center rounded-full hover:opacity-90 active:opacity-75"
					style={{ backgroundColor: p.status ? C.text : C.panel2, paddingLeft: p.wide ? 16 : 12, paddingRight: p.wide ? 12 : 10, height: size, gap: p.wide ? 8 : 6 }}
				>
					<Feather name={(current?.icon ?? "circle") as keyof typeof Feather.glyphMap} size={16} color={p.status ? C.onText : C.soft} />
					<Text style={t("semibold", p.wide ? 15 : 14, p.status ? C.onText : C.soft)}>{statusLabel(p.status) ?? "set status"}</Text>
					<Feather name={menu === "status" ? "chevron-up" : "chevron-down"} size={16} color={p.status ? C.onText : C.soft} />
				</Pressable>
			</View>
			<RoundButton size={size} label={p.favorite ? "remove from favorites" : "add to favorites"} active={p.favorite} onPress={p.onFavorite}>
				<Ionicons name={p.favorite ? "heart" : "heart-outline"} size={20} color={p.favorite ? C.dark : C.text} />
			</RoundButton>
			<View ref={listsRef} collapsable={false}>
				<RoundButton size={size} label={listCount ? `in ${listCount} list${listCount === 1 ? "" : "s"}. change` : "add to a list"} active={listCount > 0} expanded={menu === "lists"} onPress={() => setMenu("lists")}>
					<Feather name="bookmark" size={18} color={listCount ? C.dark : C.text} />
				</RoundButton>
			</View>

			<Dropdown anchor={statusRef} visible={menu === "status"} onClose={() => setMenu(null)} width={230} label="reading status">
				<View style={{ padding: 6 }}>
					{STATUSES.map((s) =>
					{
						const on = s.value === p.status;
						return (
							<Pressable key={s.value} accessibilityRole="menuitem" accessibilityState={{ checked: on }} accessibilityLabel={s.label} onPress={() => choose(s.value)}
								className="flex-row items-center gap-3 rounded-2xl hover:bg-[var(--c-panel2)] active:opacity-80" style={{ paddingHorizontal: 12, paddingVertical: 10 }}>
								<Feather name={s.icon as keyof typeof Feather.glyphMap} size={17} color={on ? C.accentInk : C.soft} />
								<Text style={[t(on ? "semibold" : "medium", 15, on ? C.text : C.soft), { flex: 1 }]}>{s.label}</Text>
								{busy === s.value
									? <Text style={t("regular", 13, C.muted)}>saving…</Text>
									: on && <Feather name="check" size={17} color={C.accentInk} />}
							</Pressable>
						);
					})}
				</View>
			</Dropdown>

			<Dropdown anchor={listsRef} visible={menu === "lists"} onClose={() => setMenu(null)} width={240} label="your lists">
				{/* the lists scroll on their own (about 6 rows tall); the new-list field stays pinned under them */}
				<ScrollView style={{ flexShrink: 1, maxHeight: 280 }} contentContainerStyle={{ padding: 6, paddingBottom: 0 }} keyboardShouldPersistTaps="handled">
					{p.lists.length > 0
						? p.lists.map((list) => (
							<SheetRow
								key={list._id}
								label={list.name}
								checked={p.isInList(list)}
								icon={<Feather name="bookmark" size={17} color={p.isInList(list) ? C.accentInk : C.soft} />}
								onPress={() => p.onToggleList(list)}
							/>
						))
						: <Text style={[t("regular", 14, C.muted), { paddingHorizontal: 14, paddingTop: 8 }]}>no lists yet. make one:</Text>}
				</ScrollView>
				<View style={{ paddingHorizontal: 6, paddingBottom: 6 }}>
					<NewListField mangaId={0} autoFocus={false} onCreate={(name) => p.onCreateList(name)} />
				</View>
			</Dropdown>
		</View>
	);
}

function RoundButton({ size, label, active, expanded, onPress, children }: { size: number; label: string; active: boolean; expanded?: boolean; onPress: () => void; children: React.ReactNode })
{
	return (
		<Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={expanded === undefined ? undefined : { expanded }} onPress={onPress}
			className="rounded-full items-center justify-center hover:opacity-90 active:opacity-75"
			style={{ width: size, height: size, backgroundColor: active ? C.accent : C.panel2 }}>
			{children}
		</Pressable>
	);
}
