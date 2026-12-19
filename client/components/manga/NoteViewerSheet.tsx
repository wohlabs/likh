// Full note, read like the page you wrote: the chapter as the heading, the words, then images and tags.
// Step through notes with the pager (or ← → on the web); edit or delete from the footer.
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
					{/* the chapter pill, same colours as on the note cards, with the date beside it */}
					<View className="flex-row items-center gap-3" style={{ paddingHorizontal: 18, paddingTop: 18, paddingBottom: 6 }}>
						<View className="flex-row items-center flex-wrap" style={{ flex: 1, columnGap: 10, rowGap: 6 }}>
							<Text
								accessibilityRole="header"
								style={[t("xbold", 18, C.dark, { letterSpacing: -0.3 }), { backgroundColor: C.accent, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 999, overflow: "hidden" }]}
							>
								{chapterLabel(note)}
							</Text>
							<Text numberOfLines={1} style={t("regular", 14, C.muted)}>
								{shortDate(note.modifiedAt || note.createdAt)}{note.fromAnilist ? " · from anilist" : ""}
							</Text>
						</View>
						<CloseButton onPress={onClose} />
					</View>

					<ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 8, paddingBottom: 16, gap: 16 }}>
						{/* the words first, as big as when you wrote them */}
						{note.text
							? <Text selectable style={t("regular", 19, C.text, { lineHeight: 29, textTransform: "none" })}>{note.text}</Text>
							: <Text style={t("regular", 15, C.muted)}>no text in this note.</Text>}

						{images.length > 0 && (
							<View className="gap-2">
								{/* no black bars: the image sits on the sheet itself */}
								<View style={{ height: 300, borderRadius: 18, overflow: "hidden" }}>
									{!!images[shown] && <Image source={{ uri: images[shown] }} resizeMode="contain" style={{ width: "100%", height: "100%" }} accessibilityLabel={`image ${shown + 1} of ${images.length}`} />}
								</View>
								{images.length > 1 && (
									<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
										{images.map((img, i) => (
											<Pressable key={i} accessibilityRole="button" accessibilityLabel={`show image ${i + 1}`} onPress={() => setShown(i)}
												style={{ width: 56, height: 56, borderRadius: 12, overflow: "hidden", borderWidth: 2, borderColor: i === shown ? C.accentInk : "transparent", backgroundColor: C.panel2 }}>
												{!!img && <Image source={{ uri: img }} resizeMode="cover" style={{ width: "100%", height: "100%" }} />}
											</Pressable>
										))}
									</ScrollView>
								)}
							</View>
						)}

						{note.tags?.length > 0 && (
							<View className="flex-row flex-wrap gap-1.5">
								{note.tags.map((tag) => (
									<Text key={tag} style={[t("semibold", 13, C.soft), { backgroundColor: C.panel2, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, overflow: "hidden" }]}>#{tag}</Text>
								))}
							</View>
						)}
					</ScrollView>

					{/* pager on the left, actions on the right */}
					<View className="flex-row items-center gap-2" style={{ paddingHorizontal: 18, paddingTop: 12, borderTopWidth: 1, borderColor: C.line }}>
						{confirming
							? (
								<>
									<Text style={t("medium", 15, C.text, { flex: 1 })}>delete this note?</Text>
									<Button label="keep it" bg={C.panel2} fg={C.text} onPress={() => setConfirming(false)} />
									<Button label="delete" bg={C.error} fg={C.onError} icon="trash-2" loading={deleting} onPress={remove} />
								</>
							)
							: (
								<>
									<View className="flex-row items-center" style={{ gap: 4 }}>
										<StepButton icon="chevron-left" label="previous note" disabled={!hasPrev} onPress={() => onIndex(index! - 1)} />
										<Text accessibilityLabel={`note ${index! + 1} of ${notes.length}`} style={t("medium", 13, C.muted, { minWidth: 48, textAlign: "center" })}>{index! + 1} of {notes.length}</Text>
										<StepButton icon="chevron-right" label="next note" disabled={!hasNext} onPress={() => onIndex(index! + 1)} />
									</View>
									<View style={{ flex: 1 }} />
									{note.fromAnilist
										? <Text style={t("regular", 13, C.muted)}>edit it on anilist</Text>
										: (
											<>
												<Pressable accessibilityRole="button" accessibilityLabel="delete note" onPress={() => setConfirming(true)} hitSlop={4}
													className="items-center justify-center rounded-full hover:bg-[var(--c-panel2)]" style={{ width: 44, height: 44, borderWidth: 1, borderColor: C.lineStrong }}>
													<Feather name="trash-2" size={17} color={C.error} />
												</Pressable>
												<Button label="edit" icon="edit-2" onPress={() => onEdit(note)} />
											</>
										)}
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
			className="rounded-full items-center justify-center hover:opacity-80" style={{ width: 36, height: 36, backgroundColor: C.panel2, opacity: disabled ? 0.35 : 1 }}>
			<Feather name={icon} size={18} color={C.text} />
		</Pressable>
	);
}
