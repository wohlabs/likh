// Pick manga from your library for one list: tick to add, untick to take out. Changes save as you tap.
import { Button, C, F, t } from "@/components/brand";
import Sheet, { CloseButton } from "@/components/Sheet";
import { MangaProps } from "@/services/manga.service";
import { ICustomList } from "@/types/ICustomList";
import { getMangaTitle } from "@/types/IManga";
import { Feather } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";

export default function AddToListSheet({ list, libraryIds, manga, isInList, onToggle, onClose }: {
	list: ICustomList | null;
	libraryIds: number[];
	manga: Record<number, MangaProps>;
	isInList: (list: ICustomList, mangaId: number) => boolean;
	onToggle: (list: ICustomList, mangaId: number) => void;
	onClose: () => void;
})
{
	const [query, setQuery] = useState("");
	useEffect(() => { setQuery(""); }, [list?._id]);

	const shown = useMemo(() =>
	{
		const q = query.trim().toLowerCase();
		return libraryIds.filter((id) => manga[id] && (!q || getMangaTitle(manga[id]).toLowerCase().includes(q)));
	}, [libraryIds, manga, query]);

	const count = list ? libraryIds.filter((id) => isInList(list, id)).length : 0;

	return (
		<Sheet visible={!!list} onClose={onClose} width={480}>
			{list && (
				<>
					<View className="flex-row items-center gap-3" style={{ paddingHorizontal: 18, paddingTop: 16 }}>
						<View style={{ flex: 1, minWidth: 0 }}>
							<Text style={t("semibold", 13, C.muted)}>add manga to</Text>
							<Text accessibilityRole="header" numberOfLines={1} style={t("xbold", 24, C.text, { letterSpacing: -0.5, textTransform: "none" })}>{list.name}</Text>
						</View>
						<CloseButton onPress={onClose} />
					</View>

					{libraryIds.length > 6 && (
						<View className="flex-row items-center gap-2 rounded-full" style={{ marginHorizontal: 18, marginTop: 12, height: 42, paddingHorizontal: 14, backgroundColor: C.panel2 }}>
							<Feather name="search" size={15} color={C.muted} />
							<TextInput
								accessibilityLabel="find in your library"
								value={query}
								onChangeText={setQuery}
								placeholder="find in your library"
								placeholderTextColor={C.muted}
								style={{ flex: 1, minWidth: 0, color: C.text, fontFamily: F.regular, fontSize: 15, outlineStyle: "none" } as object}
							/>
						</View>
					)}

					<ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 8, paddingVertical: 8 }} keyboardShouldPersistTaps="handled">
						{libraryIds.length === 0 && <Text style={[t("regular", 15, C.muted), { padding: 14 }]}>your library is empty. find a manga first, then add it here.</Text>}
						{libraryIds.length > 0 && shown.length === 0 && <Text style={[t("regular", 15, C.muted), { padding: 14 }]}>nothing in your library matches “{query.trim()}”.</Text>}
						{shown.map((id) =>
						{
							const m = manga[id];
							const checked = isInList(list, id);
							const title = getMangaTitle(m);
							return (
								<Pressable key={id} accessibilityRole="checkbox" accessibilityLabel={title} accessibilityState={{ checked }} onPress={() => onToggle(list, id)}
									className="flex-row items-center gap-3 rounded-2xl hover:bg-[var(--c-panel2)] active:opacity-80" style={{ paddingHorizontal: 10, paddingVertical: 8 }}>
									<View style={{ width: 36, height: 52, borderRadius: 7, overflow: "hidden", backgroundColor: C.panel2 }}>
										{!!m.coverImage?.large && <Image source={{ uri: m.coverImage.large }} style={{ width: "100%", height: "100%" }} />}
									</View>
									<Text numberOfLines={2} style={[t("medium", 15, C.text), { flex: 1 }]}>{title}</Text>
									<View className="items-center justify-center rounded-md" style={{ width: 22, height: 22, borderWidth: 1.5, borderColor: checked ? C.accent : C.lineStrong, backgroundColor: checked ? C.accent : "transparent" }}>
										{checked && <Feather name="check" size={14} color={C.dark} />}
									</View>
								</Pressable>
							);
						})}
					</ScrollView>

					<View className="flex-row items-center gap-3" style={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 4, borderTopWidth: 1, borderColor: C.line }}>
						<Text style={[t("regular", 14, C.muted), { flex: 1 }]}>{count} in this list</Text>
						<Button label="done" icon="check" onPress={onClose} />
					</View>
				</>
			)}
		</Sheet>
	);
}
