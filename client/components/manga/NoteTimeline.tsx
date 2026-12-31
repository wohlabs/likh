// Your notes on one line, on the manga page. The left side shows what they're sorted by: the day or the chapter.
import { C, t } from "@/components/brand";
import { INoteEntry } from "@/types/INotes";
import React from "react";
import { Text, View } from "react-native";
import NoteCard, { sizes } from "./NoteCard";
import { gapAfter, sameMark, SortBy } from "./timeline";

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
						<NoteCard note={n} by={by} wide={wide} query={query}
							marked={i === 0 || !sameMark(notes[i - 1], n, by)} first={i === 0} last={i === notes.length - 1}
							onOpen={() => onOpen(n)} onEdit={n.fromAnilist ? undefined : () => onEdit(n)} />
						{gap && <Gap label={gap} wide={wide} />}
					</React.Fragment>
				);
			})}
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
