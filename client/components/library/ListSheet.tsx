// Sheet for one manga (favorite + which lists it's in) or for making a new list.
// Slides up from the bottom on phones; a centered card on wide screens.
import { C, F, t } from "@/components/brand";
import { MangaProps } from "@/services/manga.service";
import { ICustomList } from "@/types/ICustomList";
import { getMangaTitle } from "@/types/IManga";
import { Feather, Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type SheetState = { mode: "manga"; manga: MangaProps } | { mode: "newList" } | null;

export default function ListSheet({ state, lists, isFavorite, isInList, onClose, onToggleFavorite, onToggleList, onCreateList }: {
	state: SheetState;
	lists: ICustomList[]; // custom lists, without favorites
	isFavorite: (mangaId: number) => boolean;
	isInList: (list: ICustomList, mangaId: number) => boolean;
	onClose: () => void;
	onToggleFavorite: (mangaId: number) => void;
	onToggleList: (list: ICustomList, mangaId: number) => void;
	onCreateList: (name: string, mangaId?: number) => Promise<boolean>;
})
{
	const { width } = useWindowDimensions();
	const insets = useSafeAreaInsets();
	const wide = width >= 640;
	const manga = state?.mode === "manga" ? state.manga : undefined;
	const mangaId = manga ? Number(manga.id) : undefined;

	return (
		<Modal visible={!!state} transparent animationType={wide ? "fade" : "slide"} onRequestClose={onClose}>
			<View className={`flex-1 ${wide ? "items-center justify-center" : "justify-end"}`}>
				<Pressable accessibilityLabel="close" onPress={onClose} className="absolute inset-0" style={{ backgroundColor: "rgba(0,0,0,0.6)" }} />
				<View
					accessibilityViewIsModal
					style={{
						backgroundColor: C.panel, borderColor: C.line, borderWidth: 1,
						width: wide ? 420 : "100%", maxHeight: "85%",
						borderRadius: 28, borderBottomLeftRadius: wide ? 28 : 0, borderBottomRightRadius: wide ? 28 : 0,
						paddingBottom: wide ? 8 : Math.max(insets.bottom, 12),
					}}
				>
					{!wide && <View className="self-center rounded-full" style={{ width: 40, height: 4, backgroundColor: C.lineStrong, marginTop: 10 }} />}

					<View className="flex-row items-center gap-3" style={{ padding: 18, paddingBottom: 12 }}>
						{manga?.coverImage?.large && <Image source={{ uri: manga.coverImage.large }} style={{ width: 40, height: 56, borderRadius: 8 }} />}
						<Text numberOfLines={2} style={[t("xbold", 20, C.text, { letterSpacing: -0.4 }), { flex: 1 }]}>
							{manga ? getMangaTitle(manga) : "new list"}
						</Text>
						<Pressable accessibilityRole="button" accessibilityLabel="close" onPress={onClose} hitSlop={8} className="rounded-full items-center justify-center hover:opacity-80" style={{ width: 34, height: 34, backgroundColor: C.panel2 }}>
							<Feather name="x" size={17} color={C.text} />
						</Pressable>
					</View>

					<ScrollView contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 8 }}>
						{mangaId !== undefined && (
							<>
								<SheetRow
									label="favorites"
									checked={isFavorite(mangaId)}
									icon={<Ionicons name={isFavorite(mangaId) ? "heart" : "heart-outline"} size={19} color={isFavorite(mangaId) ? C.accent : C.soft} />}
									onPress={() => onToggleFavorite(mangaId)}
								/>
								{lists.length > 0 && <Text style={[t("semibold", 12, C.muted, { letterSpacing: 0.6 }), { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4 }]}>your lists</Text>}
								{lists.map((list) => (
									<SheetRow
										key={list._id}
										label={list.name}
										checked={isInList(list, mangaId)}
										icon={<Feather name="bookmark" size={18} color={isInList(list, mangaId) ? C.accent : C.soft} />}
										onPress={() => onToggleList(list, mangaId)}
									/>
								))}
							</>
						)}
						<NewListField mangaId={mangaId} autoFocus={!manga} onCreate={onCreateList} onDone={manga ? undefined : onClose} />
					</ScrollView>
				</View>
			</View>
		</Modal>
	);
}

function SheetRow({ label, checked, icon, onPress }: { label: string; checked: boolean; icon: React.ReactNode; onPress: () => void })
{
	return (
		<Pressable
			accessibilityRole="checkbox"
			accessibilityLabel={label}
			accessibilityState={{ checked }}
			onPress={onPress}
			className="flex-row items-center gap-3.5 rounded-2xl hover:bg-[#272727] active:opacity-80"
			style={{ paddingHorizontal: 14, paddingVertical: 12 }}
		>
			{icon}
			<Text numberOfLines={1} style={[t("medium", 16, C.text), { flex: 1 }]}>{label}</Text>
			<View className="items-center justify-center rounded-md" style={{ width: 22, height: 22, borderWidth: 1.5, borderColor: checked ? C.accent : C.lineStrong, backgroundColor: checked ? C.accent : "transparent" }}>
				{checked && <Feather name="check" size={14} color={C.dark} />}
			</View>
		</Pressable>
	);
}

function NewListField({ mangaId, autoFocus, onCreate, onDone }: {
	mangaId?: number; autoFocus: boolean; onCreate: (name: string, mangaId?: number) => Promise<boolean>; onDone?: () => void;
})
{
	const [name, setName] = useState("");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const ready = name.trim().length > 0 && !busy;

	const submit = async () =>
	{
		if (!ready) return;
		setBusy(true);
		setError("");
		const ok = await onCreate(name.trim(), mangaId);
		setBusy(false);
		if (!ok) return setError("couldn't make that list. try again?");
		setName("");
		onDone?.();
	};

	return (
		<View style={{ paddingHorizontal: 6, paddingTop: 10 }} className="gap-1.5">
			<View className="flex-row items-center gap-2 rounded-full" style={{ backgroundColor: C.ink, borderWidth: 1, borderColor: C.line, paddingLeft: 16, paddingRight: 5, paddingVertical: 5 }}>
				<Feather name="plus" size={16} color={C.muted} />
				<TextInput
					accessibilityLabel="new list name"
					value={name}
					onChangeText={setName}
					onSubmitEditing={submit}
					autoFocus={autoFocus}
					placeholder={mangaId !== undefined ? "new list with this manga" : "name your list"}
					placeholderTextColor={C.muted}
					returnKeyType="done"
					maxLength={60}
					style={{ flex: 1, color: C.text, fontFamily: F.regular, fontSize: 15, paddingVertical: 8, outlineStyle: "none" } as object}
				/>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="create list"
					accessibilityState={{ disabled: !ready }}
					onPress={submit}
					disabled={!ready}
					className="rounded-full items-center justify-center"
					style={{ backgroundColor: ready ? C.accent : C.panel2, paddingHorizontal: 16, height: 36 }}
				>
					{busy ? <ActivityIndicator size="small" color={C.dark} /> : <Text style={t("bold", 14, ready ? C.dark : C.muted)}>create</Text>}
				</Pressable>
			</View>
			{!!error && <Text accessibilityRole="alert" style={[t("regular", 13, C.error), { paddingHorizontal: 12 }]}>{error}</Text>}
		</View>
	);
}
