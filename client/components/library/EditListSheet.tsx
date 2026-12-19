// Make a list, or rename one, change its description, or delete it. Reads like the list itself:
// the name is the heading you type into, the description under it, no boxes.
import { Button, C, F, t } from "@/components/brand";
import Sheet, { CloseButton } from "@/components/Sheet";
import { Feather } from "@expo/vector-icons";
import { ICustomList } from "@/types/ICustomList";
import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

const plain = () => ({ color: C.text, fontFamily: F.regular, fontSize: 16, outlineStyle: "none", paddingHorizontal: 0 }) as object;

export default function EditListSheet({ list, creating = false, onClose, onSave, onDelete }: {
	list: ICustomList | null;
	creating?: boolean; // a new list: starts empty, no delete
	onClose: () => void;
	onSave: (data: { name: string; description: string }) => Promise<boolean>;
	onDelete: () => Promise<boolean>;
})
{
	const [name, setName] = useState("");
	const [description, setDescription] = useState("");
	const [busy, setBusy] = useState<"save" | "delete" | null>(null);
	const [confirming, setConfirming] = useState(false);
	const [error, setError] = useState("");

	useEffect(() =>
	{
		setName(list?.name ?? "");
		setDescription(list?.description ?? "");
		setConfirming(false);
		setError("");
	}, [list, creating]);

	const changed = creating || (!!list && (name.trim() !== list.name || description.trim() !== (list.description ?? "")));
	const canSave = changed && !!name.trim() && !busy;

	const save = async () =>
	{
		if (!name.trim()) return setError("a list needs a name.");
		setBusy("save");
		const ok = await onSave({ name: name.trim(), description: description.trim() });
		setBusy(null);
		if (ok) onClose();
		else setError(creating ? "couldn't make that list. try again?" : "couldn't save the list. try again?");
	};

	const remove = async () =>
	{
		setBusy("delete");
		const ok = await onDelete();
		setBusy(null);
		if (ok) onClose();
		else setError("couldn't delete the list. try again?");
	};

	const count = list?.manga?.length ?? 0;

	return (
		<Sheet visible={!!list || creating} onClose={onClose} width={480}>
			{/* a quiet label up top, then the list itself: its name is the heading, the description under it */}
			<View className="flex-row items-center gap-3" style={{ paddingHorizontal: 18, paddingTop: 16 }}>
				<View className="flex-row items-center" style={{ flex: 1, gap: 6 }}>
					<Feather name={creating ? "plus" : "edit-2"} size={13} color={C.muted} />
					<Text accessibilityRole="header" style={t("semibold", 13, C.muted)}>{creating ? "new list" : `edit details · ${count} manga`}</Text>
				</View>
				<CloseButton onPress={onClose} />
			</View>

			<View style={{ paddingHorizontal: 18, paddingTop: 4, paddingBottom: 16, gap: 4 }}>
				<TextInput
					accessibilityLabel="list name"
					value={name}
					onChangeText={(v) => { setName(v); setError(""); }}
					autoFocus={creating}
					onSubmitEditing={() => canSave && save()}
					returnKeyType="done"
					maxLength={60}
					placeholder={creating ? "name your list" : "list name"}
					placeholderTextColor={C.muted}
					style={[plain(), { fontFamily: F.xbold, fontSize: 26, letterSpacing: -0.6, paddingVertical: 4 }]}
				/>
				<TextInput
					accessibilityLabel="list description"
					value={description}
					onChangeText={setDescription}
					multiline
					maxLength={300}
					placeholder="add a description…"
					placeholderTextColor={C.muted}
					style={[plain(), { fontSize: 16, lineHeight: 24, color: C.soft, minHeight: 72, textAlignVertical: "top", paddingVertical: 4 }]}
				/>
				{!!error && <Text accessibilityRole="alert" style={t("regular", 14, C.error)}>{error}</Text>}
			</View>

			{/* delete on the left, save on the right, as in the note viewer */}
			<View className="flex-row items-center gap-2.5" style={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 4, borderTopWidth: 1, borderColor: C.line }}>
				{confirming
					? (
						<>
							<View style={{ flex: 1 }}>
								<Text style={t("medium", 15, C.text)}>delete this list?</Text>
								<Text style={t("regular", 13, C.muted)}>the manga stay in your library.</Text>
							</View>
							<Button label="keep it" bg={C.panel2} fg={C.text} onPress={() => setConfirming(false)} />
							<Button label="delete" icon="trash-2" bg={C.error} fg={C.onError} loading={busy === "delete"} onPress={remove} />
						</>
					)
					: (
						<>
							{!creating && (
								<Pressable accessibilityRole="button" accessibilityLabel="delete list" onPress={() => setConfirming(true)} hitSlop={4}
									className="items-center justify-center rounded-full hover:bg-[var(--c-panel2)]" style={{ width: 44, height: 44, borderWidth: 1, borderColor: C.lineStrong }}>
									<Feather name="trash-2" size={17} color={C.error} />
								</Pressable>
							)}
							<View style={{ flex: 1 }} />
							{/* grey until something changed, instead of a faded yellow */}
							<Button label={creating ? "create list" : "save"} icon={creating ? "plus" : "check"} bg={canSave || busy === "save" ? C.accent : C.panel2} fg={canSave || busy === "save" ? C.dark : C.muted}
								loading={busy === "save"} disabled={!canSave} onPress={save} />
						</>
					)}
			</View>
		</Sheet>
	);
}
