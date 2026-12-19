// Rename a list, change its description, or delete it.
import { Button, C, F, t } from "@/components/brand";
import Sheet from "@/components/Sheet";
import { ICustomList } from "@/types/ICustomList";
import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

const field = () => ({ color: C.text, fontFamily: F.regular, fontSize: 16, outlineStyle: "none", backgroundColor: C.ink, borderWidth: 1, borderColor: C.line, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 }) as object;

export default function EditListSheet({ list, onClose, onSave, onDelete }: {
	list: ICustomList | null;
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
	}, [list]);

	const changed = !!list && (name.trim() !== list.name || description.trim() !== (list.description ?? ""));

	const save = async () =>
	{
		if (!name.trim()) return setError("a list needs a name.");
		setBusy("save");
		const ok = await onSave({ name: name.trim(), description: description.trim() });
		setBusy(null);
		if (ok) onClose();
		else setError("couldn't save the list. try again?");
	};

	const remove = async () =>
	{
		setBusy("delete");
		const ok = await onDelete();
		setBusy(null);
		if (ok) onClose();
		else setError("couldn't delete the list. try again?");
	};

	return (
		<Sheet visible={!!list} onClose={onClose} title="edit list" width={460}>
			<View className="gap-3" style={{ paddingHorizontal: 18, paddingBottom: 12 }}>
				<Text style={t("semibold", 13, C.muted, { letterSpacing: 0.6 })}>name</Text>
				<TextInput accessibilityLabel="list name" value={name} onChangeText={setName} maxLength={60} placeholderTextColor={C.muted} placeholder="list name" style={field()} />
				<Text style={t("semibold", 13, C.muted, { letterSpacing: 0.6 })}>description</Text>
				<TextInput accessibilityLabel="list description" value={description} onChangeText={setDescription} multiline maxLength={300} placeholder="what's this list for?" placeholderTextColor={C.muted}
					style={[field(), { minHeight: 90, textAlignVertical: "top" }]} />
				{!!error && <Text accessibilityRole="alert" style={t("regular", 14, C.error)}>{error}</Text>}

				<View className="flex-row items-center gap-2.5" style={{ paddingTop: 6 }}>
					{confirming
						? (
							<>
								<Text style={t("medium", 15, C.text, { flex: 1 })}>delete “{list?.name}”? the manga stay in your library.</Text>
								<Button label="keep" bg={C.panel2} fg={C.text} onPress={() => setConfirming(false)} />
								<Button label="delete" bg={C.error} fg={C.onError} loading={busy === "delete"} onPress={remove} />
							</>
						)
						: (
							<>
								<Pressable accessibilityRole="button" accessibilityLabel="delete list" onPress={() => setConfirming(true)} className="rounded-full hover:bg-[var(--c-panel2)]" style={{ paddingHorizontal: 12, paddingVertical: 10 }}>
									<Text style={t("semibold", 15, C.error)}>delete list</Text>
								</Pressable>
								<View style={{ flex: 1 }} />
								<Button label="save" icon="check" bg={C.accent} fg={C.dark} loading={busy === "save"} disabled={!changed} onPress={save} />
							</>
						)}
				</View>
			</View>
		</Sheet>
	);
}
