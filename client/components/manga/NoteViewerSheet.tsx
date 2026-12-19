// Full note: text, images, tags. Step through notes with the arrows; edit or delete from here.
import { Button, C, t } from "@/components/brand";
import Sheet, { CloseButton } from "@/components/Sheet";
import { INoteEntry } from "@/types/INotes";
import { Feather } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Image, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { chapterLabel, shortDate, useNoteImages } from "./util";

export default function NoteViewerSheet({ notes, index, onIndex, onClose, onEdit, onDelete }: {
	notes: INoteEntry[];
	index: number | null;
	onIndex: (i: number) => void;
	onClose: () => void;
	onEdit: (note: INoteEntry) => void;
	onDelete: (note: INoteEntry) => Promise<void>;
})
{
	const note = index !== null ? notes[index] : undefined;
	const images = useNoteImages(note?.images ?? []);
	const [shown, setShown] = useState(0);
	const [confirming, setConfirming] = useState(false);
	const [deleting, setDeleting] = useState(false);

	useEffect(() => { setShown(0); setConfirming(false); }, [note?.id]);

	const hasPrev = index !== null && index > 0;
	const hasNext = index !== null && index < notes.length - 1;

	useEffect(() =>
	{
		if (Platform.OS !== "web" || index === null) return;
		const onKey = (e: KeyboardEvent) =>
		{
			if ((e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "TEXTAREA") return;
			if (e.key === "ArrowLeft" && hasPrev) onIndex(index - 1);
			if (e.key === "ArrowRight" && hasNext) onIndex(index + 1);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [index, hasPrev, hasNext, onIndex]);

	const remove = async () =>
	{
		if (!note) return;
		setDeleting(true);
		await onDelete(note);
		setDeleting(false);
	};

	return (
		<Sheet visible={!!note} onClose={onClose} width={620}>
			{note && (
				<>
					<View className="flex-row items-center gap-2" style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 10 }}>
						<Text style={[t("bold", 14, C.dark), { backgroundColor: C.accent, paddingHorizontal: 11, paddingVertical: 4, borderRadius: 999, overflow: "hidden" }]}>{chapterLabel(note)}</Text>
						<Text numberOfLines={1} style={[t("regular", 13, C.muted), { flex: 1 }]}>
							{shortDate(note.modifiedAt || note.createdAt)}{note.fromAnilist ? " · from anilist" : ""}
						</Text>
						<StepButton icon="chevron-left" label="previous note" disabled={!hasPrev} onPress={() => onIndex(index! - 1)} />
						<StepButton icon="chevron-right" label="next note" disabled={!hasNext} onPress={() => onIndex(index! + 1)} />
						<CloseButton onPress={onClose} />
					</View>

					<ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 12, gap: 14 }}>
						{images.length > 0 && (
							<View className="gap-2">
								<View style={{ height: 320, borderRadius: 18, overflow: "hidden", backgroundColor: C.ink, borderWidth: 1, borderColor: C.line }}>
									{!!images[shown] && <Image source={{ uri: images[shown] }} resizeMode="contain" style={{ width: "100%", height: "100%" }} accessibilityLabel={`image ${shown + 1} of ${images.length}`} />}
								</View>
								{images.length > 1 && (
									<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
										{images.map((img, i) => (
											<Pressable key={i} accessibilityRole="button" accessibilityLabel={`show image ${i + 1}`} onPress={() => setShown(i)}
												style={{ width: 60, height: 60, borderRadius: 12, overflow: "hidden", borderWidth: 2, borderColor: i === shown ? C.accentInk : "transparent", backgroundColor: C.panel2 }}>
												{!!img && <Image source={{ uri: img }} resizeMode="cover" style={{ width: "100%", height: "100%" }} />}
											</Pressable>
										))}
									</ScrollView>
								)}
							</View>
						)}
						{note.text
							? <Text selectable style={t("regular", 17, C.text, { lineHeight: 27, textTransform: "none" })}>{note.text}</Text>
							: <Text style={t("regular", 15, C.muted)}>no text in this note.</Text>}
						{note.tags?.length > 0 && (
							<View className="flex-row flex-wrap gap-1.5">
								{note.tags.map((tag) => (
									<Text key={tag} style={[t("medium", 13, C.soft), { borderWidth: 1, borderColor: C.lineStrong, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 }]}>#{tag}</Text>
								))}
							</View>
						)}
					</ScrollView>

					<View className="flex-row items-center gap-2.5" style={{ paddingHorizontal: 18, paddingTop: 10, borderTopWidth: 1, borderColor: C.line }}>
						{note.fromAnilist
							? <Text style={t("regular", 14, C.muted, { flex: 1 })}>this note came from anilist. edit it there.</Text>
							: confirming
								? (
									<>
										<Text style={t("medium", 15, C.text, { flex: 1 })}>delete this note?</Text>
										<Button label="keep it" bg={C.panel2} fg={C.text} onPress={() => setConfirming(false)} />
										<Button label="delete" bg={C.error} fg={C.onError} icon="trash-2" loading={deleting} onPress={remove} />
									</>
								)
								: (
									<>
										<Button label="edit note" icon="edit-2" onPress={() => onEdit(note)} />
										<View style={{ flex: 1 }} />
										<Pressable accessibilityRole="button" accessibilityLabel="delete note" onPress={() => setConfirming(true)} className="flex-row items-center gap-1.5 rounded-full hover:bg-[var(--c-panel2)]" style={{ paddingHorizontal: 14, paddingVertical: 10 }}>
											<Feather name="trash-2" size={15} color={C.error} />
											<Text style={t("semibold", 15, C.error)}>delete</Text>
										</Pressable>
									</>
								)}
					</View>
				</>
			)}
		</Sheet>
	);
}

function StepButton({ icon, label, disabled, onPress }: { icon: "chevron-left" | "chevron-right"; label: string; disabled: boolean; onPress: () => void })
{
	return (
		<Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={6}
			className="rounded-full items-center justify-center hover:opacity-80" style={{ width: 34, height: 34, backgroundColor: C.panel2, opacity: disabled ? 0.35 : 1 }}>
			<Feather name={icon} size={18} color={C.text} />
		</Pressable>
	);
}
