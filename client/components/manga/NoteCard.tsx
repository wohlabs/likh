// One note in the manga page timeline. Tapping opens the note; edit sits beside the card
// (not inside it: nested pressables don't fire on web).
import Tap from "@/components/Tap";
import { C, hoverableBg, t } from "@/components/brand";
import { INoteEntry } from "@/types/INotes";
import { Feather } from "@expo/vector-icons";
import { Image, Pressable, Text, View } from "react-native";
import { chapterLabel, noteDate, useNoteImages } from "./util";

export default function NoteCard({ note, onOpen, onEdit, query, byEdited }: { note: INoteEntry; onOpen: () => void; onEdit?: () => void; query?: string; byEdited?: boolean })
{
	const [cover] = useNoteImages(note.images, 1);
	const extra = note.images.length - 1;

	return (
		<View className="group" style={{ position: "relative" }}>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={`${chapterLabel(note)} note`}
				onPress={onOpen}
				className="flex-row gap-3.5 rounded-3xl bg-[var(--c-panel)] hover:bg-[var(--c-panel2)] active:opacity-80"
				style={{ ...hoverableBg("panel"), borderWidth: 1, borderColor: C.line, padding: 16, paddingRight: onEdit ? 52 : 16 }}
			>
				<View style={{ flex: 1, minWidth: 0 }} className="gap-2">
					<View className="flex-row items-center gap-2 flex-wrap">
						<Text style={[t("bold", 13, C.dark), { backgroundColor: C.accent, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, overflow: "hidden" }]}>
							{chapterLabel(note)}
						</Text>
						<Text style={t("regular", 13, C.muted)}>
							{noteDate(note, byEdited)}
							{note.fromAnilist ? " · from anilist" : ""}
						</Text>
					</View>
					{note.text
						? <Text numberOfLines={5} style={t("regular", 16, C.text, { lineHeight: 24, textTransform: "none" })}><Marked text={note.text} query={query} /></Text>
						: <Text style={t("regular", 15, C.muted)}>{note.images.length ? "just images" : "empty note"}</Text>}
					{note.tags?.length > 0 && (
						<View className="flex-row flex-wrap gap-1.5">
							{note.tags.map((tag) => (
								<Text key={tag} style={[t("medium", 12, C.soft), { borderWidth: 1, borderColor: C.lineStrong, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 }]}>#{tag}</Text>
							))}
						</View>
					)}
				</View>
				{note.images.length > 0 && (
					<View style={{ width: 76, height: 76, borderRadius: 14, overflow: "hidden", backgroundColor: C.panel2 }}>
						{!!cover && <Image source={{ uri: cover }} resizeMode="cover" style={{ width: "100%", height: "100%" }} />}
						{extra > 0 && (
							<View className="absolute items-center justify-center rounded-full" style={{ right: 5, bottom: 5, backgroundColor: "rgba(20,20,20,0.8)", paddingHorizontal: 7, paddingVertical: 2 }}>
								<Text style={t("bold", 11, "#fff")}>+{extra}</Text>
							</View>
						)}
					</View>
				)}
			</Pressable>
			{onEdit && (
				<Tap
					accessibilityRole="button"
					accessibilityLabel={`edit ${chapterLabel(note)} note`}
					onPress={onEdit}
					hitSlop={6}
					className="absolute rounded-full items-center justify-center bg-[var(--c-panel2)] hover:bg-[var(--c-lineStrong)]"
					style={{ top: 12, right: 12, width: 34, height: 34, ...hoverableBg("panel2") }}
				>
					<Feather name="edit-2" size={15} color={C.soft} />
				</Tap>
			)}
		</View>
	);
}

/** Highlights the search words in a note. */
export function Marked({ text = "", query }: { text?: string; query?: string })
{
	const words = (query ?? "").trim().split(/\s+/).filter((w) => w.length >= 2).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
	if (!words.length) return <>{text}</>;
	const parts = text.split(new RegExp(`(${words.join("|")})`, "gi"));
	return (
		<>
			{parts.map((p, i) => i % 2 === 1
				? <Text key={i} style={{ backgroundColor: C.accent, color: C.dark, borderRadius: 3 }}>{p}</Text>
				: p)}
		</>
	);
}
