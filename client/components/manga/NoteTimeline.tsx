// Your notes on one line, on the manga page. The left side shows what they're sorted by: the day or the chapter.
// Tapping a note opens it; edit sits beside it (not inside: nested pressables don't fire on web).
import Tap from "@/components/Tap";
import { C, currentScheme, t } from "@/components/brand";
import { INoteEntry } from "@/types/INotes";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Image, Pressable, Text, View } from "react-native";
import Marked from "./Marked";
import { gapAfter, markOf, sameMark, SortBy } from "./timeline";
import { chapterLabel, editedDate, noteDate, shortDate, useNoteImages } from "./util";

const MARK_Y = 28; // middle of a circle, from the top of its note
const MAX_IMAGES = 3; // the rest are counted on the last one
const sizes = (wide: boolean) => ({ gap: wide ? 14 : 8, left: wide ? 52 : 38 });

export default function NoteTimeline({ notes, by, wide, query, showGaps, onOpen, onEdit }: {
	notes: INoteEntry[]; by: SortBy; wide: boolean; query?: string;
	showGaps: boolean; // off while filtering: the notes in between are only hidden
	onOpen: (n: INoteEntry) => void; onEdit: (n: INoteEntry) => void;
})
{
	return (
		<View>
			{notes.map((n, i) =>
			{
				const gap = showGaps ? gapAfter(notes, i, by) : null;
				return (
					<React.Fragment key={n.id}>
						<TimelineNote note={n} by={by} wide={wide} query={query}
							marked={i === 0 || !sameMark(notes[i - 1], n, by)} first={i === 0} last={i === notes.length - 1}
							onOpen={() => onOpen(n)} onEdit={n.fromAnilist ? undefined : () => onEdit(n)} />
						{gap && <Gap label={gap} wide={wide} />}
					</React.Fragment>
				);
			})}
		</View>
	);
}

function TimelineNote({ note, by, wide, query, marked, first, last, onOpen, onEdit }: {
	note: INoteEntry; by: SortBy; wide: boolean; query?: string; marked: boolean; first: boolean; last: boolean; onOpen: () => void; onEdit?: () => void;
})
{
	const { gap, left } = sizes(wide);
	const mark = markOf(note, by);
	const edited = editedDate(note);
	// what the left side doesn't already say
	const about = [by === "chapter" ? noteDate(note) : edited && `edited ${edited}`, note.fromAnilist && "from anilist"].filter(Boolean).join(" · ");
	const ring = currentScheme() === "light" ? C.text : C.accent; // yellow alone is too faint on the light page
	// long chapter numbers ("1100", "to 1104") have to fit too
	const bigSize = mark.big.length > 3 ? (wide ? 21 : 16) : wide ? 26 : 21;
	const smallSize = wide || mark.small.length < 6 ? 14 : mark.small.length === 6 ? 12 : 10;

	return (
		<View className="flex-row" style={{ gap }}>
			<View style={{ width: left, alignItems: "flex-end", paddingTop: 16 }}>
				{marked && (
					<>
						<Text numberOfLines={1} style={t("xbold", bigSize, C.text, { letterSpacing: -0.7, lineHeight: wide ? 26 : 22 })}>{mark.big}</Text>
						{!!mark.small && <Text numberOfLines={1} style={t("medium", smallSize, C.muted)}>{mark.small}</Text>}
						{!!mark.year && <Text numberOfLines={1} style={t("medium", 12, C.muted)}>{mark.year}</Text>}
					</>
				)}
			</View>
			<View style={{ width: 24 }}>
				{!(first && last) && <View style={[{ position: "absolute", left: 11, top: first ? MARK_Y : 0, width: 2, backgroundColor: C.lineStrong }, last ? { height: MARK_Y } : { bottom: 0 }]} />}
				{marked
					? (
						<View style={{ position: "absolute", left: 1, top: MARK_Y - 11, width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: ring, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}>
							<View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.accent }} />
						</View>
					)
					: <View style={{ position: "absolute", left: 8, top: MARK_Y - 4, width: 8, height: 8, borderRadius: 4, backgroundColor: ring }} />}
			</View>
			<View style={{ flex: 1, minWidth: 0, paddingTop: 17, paddingBottom: 20 }}>
				<Pressable accessibilityRole="button" accessibilityLabel={`${chapterLabel(note)} note, ${shortDate(note.createdAt)}`} onPress={onOpen} className="hover:opacity-80 active:opacity-80" style={{ gap: 9 }}>
					<View className="flex-row items-center flex-wrap" style={{ columnGap: 9, rowGap: 4, minHeight: 23, paddingRight: onEdit ? 40 : 0 }}>
						{by === "newest" && (
							<Text style={[t("bold", 13, C.dark), { backgroundColor: C.accent, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, overflow: "hidden" }]}>{chapterLabel(note)}</Text>
						)}
						{!!about && <Text style={t("regular", 14, C.muted)}>{about}</Text>}
						{note.tags?.length > 0 && <Text style={t("medium", 14, C.muted)}>{note.tags.map((x) => `#${x}`).join(" ")}</Text>}
					</View>
					{note.text
						? <Text numberOfLines={5} style={t("regular", wide ? 20 : 18, C.text, { lineHeight: wide ? 29 : 26, textTransform: "none" })}><Marked text={note.text} query={query} /></Text>
						: note.images.length === 0 && <Text style={t("regular", 15, C.muted)}>empty note</Text>}
					{note.images.length > 0 && <NoteImages ids={note.images} />}
				</Pressable>
				{onEdit && (
					<Tap accessibilityRole="button" accessibilityLabel={`edit ${chapterLabel(note)} note`} onPress={onEdit} hitSlop={6}
						className="absolute rounded-full items-center justify-center hover:bg-[var(--c-panel2)]" style={{ top: 11, right: 0, width: 34, height: 34 }}>
						<Feather name="edit-2" size={15} color={C.muted} />
					</Tap>
				)}
			</View>
		</View>
	);
}

function NoteImages({ ids }: { ids: string[] })
{
	const images = useNoteImages(ids, MAX_IMAGES);
	const extra = ids.length - images.length;
	return (
		<View className="flex-row" style={{ gap: 8, maxWidth: images.length === 1 ? 340 : 560 }}>
			{images.map((src, i) => (
				<View key={ids[i]} style={{ flex: 1, aspectRatio: 1.5, borderRadius: 14, overflow: "hidden", backgroundColor: C.panel2 }}>
					{!!src && <Image source={{ uri: src }} resizeMode="cover" style={{ width: "100%", height: "100%" }} />}
					{extra > 0 && i === images.length - 1 && (
						<View className="absolute items-center justify-center rounded-full" style={{ right: 6, bottom: 6, backgroundColor: "rgba(20,20,20,0.8)", paddingHorizontal: 8, paddingVertical: 2 }}>
							<Text style={t("bold", 12, "#fff")}>+{extra}</Text>
						</View>
					)}
				</View>
			))}
		</View>
	);
}

/** a dashed bit of line, with how long nothing was written */
function Gap({ label, wide }: { label: string; wide: boolean })
{
	const { gap, left } = sizes(wide);
	return (
		<View className="flex-row" style={{ gap }}>
			<View style={{ width: left }} />
			<View style={{ width: 24, justifyContent: "space-evenly" }}>
				{[0, 1, 2, 3].map((k) => <View key={k} style={{ marginLeft: 11, width: 2, height: 5, backgroundColor: C.lineStrong }} />)}
			</View>
			<Text style={t("regular", 14, C.muted, { flex: 1, paddingTop: 4, paddingBottom: 20 })}>{label}</Text>
		</View>
	);
}
