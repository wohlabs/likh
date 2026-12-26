// Sheet for one manga: favorite + which lists it's in, with a field to add it to a new list. (A new list on its own uses EditListSheet.)
// Uses the shared Sheet: slides up from the bottom on phones, a centered card on wide screens.
import Tap from "@/components/Tap";
import { C, F, t } from "@/components/brand";
import { MangaProps } from "@/services/manga.service";
import { ICustomList } from "@/types/ICustomList";
import { getMangaTitle } from "@/types/IManga";
import { Feather, Ionicons } from "@expo/vector-icons";
import React, { useRef, useState } from "react";
import Sheet from "@/components/Sheet";
import { ActivityIndicator, Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";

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
	const manga = state?.mode === "manga" ? state.manga : undefined;
	const mangaId = manga ? Number(manga.id) : undefined;

	return (
		<Sheet
			visible={!!state}
			onClose={onClose}
			width={420}
			title={manga ? getMangaTitle(manga) : "new list"}
			leading={manga?.coverImage?.large ? <Image source={{ uri: manga.coverImage.large }} style={{ width: 40, height: 56, borderRadius: 8 }} /> : undefined}
		>
			{/* the lists scroll; the new-list field stays pinned under them, so it's never pushed off screen */}
			<ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 8 }} keyboardShouldPersistTaps="handled">
				{mangaId !== undefined && (
					<>
						<SheetRow
							label="favorites"
							checked={isFavorite(mangaId)}
							icon={<Ionicons name={isFavorite(mangaId) ? "heart" : "heart-outline"} size={19} color={isFavorite(mangaId) ? C.accentInk : C.soft} />}
							onPress={() => onToggleFavorite(mangaId)}
						/>
						{lists.length > 0 && <Text style={[t("semibold", 12, C.muted, { letterSpacing: 0.6 }), { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4 }]}>your lists</Text>}
						{lists.map((list) => (
							<SheetRow
								key={list._id}
								label={list.name}
								checked={isInList(list, mangaId)}
								icon={<Feather name="bookmark" size={18} color={isInList(list, mangaId) ? C.accentInk : C.soft} />}
								onPress={() => onToggleList(list, mangaId)}
							/>
						))}
					</>
				)}
			</ScrollView>
			<View style={{ paddingHorizontal: 8, paddingBottom: 8 }}>
				<NewListField mangaId={mangaId} autoFocus={!manga} onCreate={onCreateList} onDone={manga ? undefined : onClose} />
			</View>
		</Sheet>
	);
}

export function SheetRow({ label, checked, icon, onPress }: { label: string; checked: boolean; icon: React.ReactNode; onPress: () => void })
{
	return (
		<Pressable
			accessibilityRole="checkbox"
			accessibilityLabel={label}
			accessibilityState={{ checked }}
			onPress={onPress}
			className="flex-row items-center gap-3.5 rounded-2xl hover:bg-[var(--c-panel2)] active:opacity-80"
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

export function NewListField({ mangaId, autoFocus, onCreate, onDone }: {
	mangaId?: number; autoFocus: boolean; onCreate: (name: string, mangaId?: number) => Promise<boolean>; onDone?: () => void;
})
{
	const [name, setName] = useState("");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const ready = name.trim().length > 0 && !busy;
	// Enter can fire submit twice before the busy state lands (seen on the web), so guard with a ref too
	const sending = useRef(false);

	const submit = async () =>
	{
		if (!ready || sending.current) return;
		sending.current = true;
		setBusy(true);
		setError("");
		const ok = await onCreate(name.trim(), mangaId);
		sending.current = false;
		setBusy(false);
		if (!ok) return setError("couldn't make that list. try again?");
		setName("");
		onDone?.();
	};

	return (
		<View style={{ paddingHorizontal: 6, paddingTop: 10 }} className="gap-1.5">
			<View className="flex-row items-center gap-2 rounded-full" style={{ backgroundColor: C.ink, borderWidth: 1, borderColor: C.line, paddingLeft: 16, paddingRight: 5, paddingVertical: 5 }}>
				<TextInput
					accessibilityLabel="new list name"
					value={name}
					onChangeText={setName}
					onSubmitEditing={submit}
					autoFocus={autoFocus}
					placeholder={mangaId !== undefined ? "add to new list" : "name your list"}
					placeholderTextColor={C.muted}
					returnKeyType="done"
					maxLength={60}
					style={{ flex: 1, minWidth: 0, color: C.text, fontFamily: F.regular, fontSize: 15, paddingVertical: 8, outlineStyle: "none" } as object}
				/>
				<Tap
					accessibilityRole="button"
					accessibilityLabel="create list"
					accessibilityState={{ disabled: !ready }}
					onPress={submit}
					disabled={!ready}
					className="rounded-full items-center justify-center"
					hitSlop={6}
					style={{ backgroundColor: ready ? C.accent : C.panel2, width: 34, height: 34 }}
				>
					{busy ? <ActivityIndicator size="small" color={C.dark} /> : <Feather name="plus" size={18} color={ready ? C.dark : C.muted} />}
				</Tap>
			</View>
			{!!error && <Text accessibilityRole="alert" style={[t("regular", 13, C.error), { paddingHorizontal: 12 }]}>{error}</Text>}
		</View>
	);
}
