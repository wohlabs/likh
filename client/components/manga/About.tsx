// The about card (facts, synopsis, genres) and the AI summary of your notes, as two cards.
import { C, t } from "@/components/brand";
import { getNoteSummary } from "@/services/manga.service";
import { IMangaDetails } from "@/types/IManga";
import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { htmlToPlainText, publicationLabel } from "./util";

type Summary = { summary: string; key_points_by_chapter: { chapter_group: string; point: string }[] };

/** "about · 5 chapters · finished" (or "about · ongoing"), the synopsis (folded) and the genres. */
export default function About({ manga, wide }: { manga: IMangaDetails; wide: boolean })
{
	const synopsis = htmlToPlainText(manga.description ?? "");
	const [open, setOpen] = useState(false);
	const facts = ["about", manga.chapters ? `${manga.chapters} chapters` : undefined, publicationLabel(manga.status)].filter(Boolean).join(" · ");
	const genres = manga.genres?.slice(0, wide ? 8 : 6) ?? [];

	return (
		<View style={{ backgroundColor: C.panel, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 18 }} className="gap-2.5">
			<Text style={t("semibold", 13, C.muted, { letterSpacing: 0.6 })}>{facts}</Text>
			{!!synopsis && (
				<>
					<Text numberOfLines={open ? undefined : 4} style={t("regular", 15, C.soft, { lineHeight: 23, textTransform: "none" })}>{synopsis}</Text>
					{synopsis.length > 220 && (
						<Pressable accessibilityRole="button" accessibilityLabel={open ? "show less" : "read the full synopsis"} onPress={() => setOpen(!open)} hitSlop={14} className="hit-14 self-start hover:opacity-80">
							<Text style={t("semibold", 14, C.text, { textDecorationLine: "underline" })}>{open ? "less" : "more"}</Text>
						</Pressable>
					)}
				</>
			)}
			{genres.length > 0 && (
				<View className="flex-row flex-wrap gap-1.5" style={{ marginTop: 4 }}>
					{genres.map((g) => (
						<Text key={g} style={[t("medium", 12, C.soft), { backgroundColor: C.panel2, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: "hidden" }]}>{g}</Text>
					))}
				</View>
			)}
		</View>
	);
}

/** "your notes, summed up": sits at the top of the notes. */
export function NotesSummary({ mangaId, noteCount }: { mangaId: string; noteCount: number })
{
	const [summary, setSummary] = useState<Summary | null>(null);
	const [loading, setLoading] = useState(false);
	const [failed, setFailed] = useState(false);

	const summarize = async () =>
	{
		setLoading(true);
		setFailed(false);
		const s = await getNoteSummary(mangaId);
		setLoading(false);
		if (!s.key_points_by_chapter.length && s.summary === "Failed to get summary.") return setFailed(true);
		setSummary(s);
	};

	return (
		<View style={{ backgroundColor: C.panel, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 18 }} className="gap-3">
			<View className="flex-row items-center gap-2">
				<Feather name="zap" size={15} color={C.accentInk} />
				<Text style={t("semibold", 13, C.muted, { letterSpacing: 0.6, flex: 1 })}>your notes, summed up</Text>
				{summary && !loading && (
					<Pressable accessibilityRole="button" accessibilityLabel="summarize again" onPress={summarize} hitSlop={14} className="hit-14 hover:opacity-80">
						<Feather name="refresh-cw" size={15} color={C.muted} />
					</Pressable>
				)}
			</View>

			{loading
				? (
					<View className="flex-row items-center gap-2.5">
						<ActivityIndicator size="small" color={C.accentInk} />
						<Text style={t("regular", 15, C.muted)}>reading your notes…</Text>
					</View>
				)
				: summary
					? (
						<View className="gap-3">
							<Text style={t("regular", 15, C.text, { lineHeight: 23, textTransform: "none" })}>{summary.summary}</Text>
							{summary.key_points_by_chapter.map((k, i) => (
								<View key={i} className="flex-row gap-3">
									<Text style={[t("bold", 12, C.accentInk), { width: 70, paddingTop: 2 }]}>{k.chapter_group}</Text>
									<Text style={[t("regular", 14, C.soft, { lineHeight: 21, textTransform: "none" }), { flex: 1 }]}>{k.point}</Text>
								</View>
							))}
						</View>
					)
					: noteCount === 0
						? <Text style={t("regular", 15, C.muted, { lineHeight: 22 })}>write a few notes and likh can sum them up for you.</Text>
						: (
							<View className="gap-2.5">
								{failed && <Text accessibilityRole="alert" style={t("regular", 14, C.error)}>couldn&apos;t make a summary right now. try again?</Text>}
								<Pressable accessibilityRole="button" accessibilityLabel={`summarize ${noteCount} notes`} onPress={summarize}
									className="flex-row items-center justify-center gap-2 self-start rounded-full hover:bg-[var(--c-panel2)]" style={{ borderWidth: 1, borderColor: C.lineStrong, paddingHorizontal: 16, paddingVertical: 9 }}>
									<Text style={t("semibold", 14, C.text)}>summarize {noteCount} note{noteCount === 1 ? "" : "s"}</Text>
								</Pressable>
							</View>
						)}
		</View>
	);
}
