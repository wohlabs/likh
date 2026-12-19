// Your notes as a stock chart: one candle per chapter. Its height is how many notes cover that chapter;
// green when that's more than the chapter before, red when fewer. The yellow line traces the count,
// and the bars underneath (the "volume") are notes that start at that chapter.
// The chart always sits on a dark "terminal" card, in both themes, so its colors read the same everywhere.
import { t } from "@/components/brand";
import { AnalyticsMedia, NoteSpan } from "@/types/IAnalytics";
import { getMangaTitle } from "@/types/IManga";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Image, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { ChapterPoint, chapterSeries, seriesSummary } from "./stats";

export const TERM = {
	bg: "#101113",
	panel: "#17181B",
	grid: "rgba(255,255,255,0.07)",
	axis: "#8A877F",
	text: "#F4F1EA",
	soft: "#C9C5BC",
	up: "#4ADE80",
	down: "#F87171",
	flat: "#6B6861",
	line: "#F8E04E",
};

const PLOT_H = 190;
const VOL_H = 52;
const AXIS_W = 34;
const PAD_TOP = 14;

const NICE = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
const niceStep = (min: number) => NICE.find((n) => n >= min) ?? 1000;

type Picked = { mangaId: number; notes: number; media?: AnalyticsMedia };

export default function NotesTimeline({ manga, notes }: { manga: Picked[]; notes: NoteSpan[] })
{
	const [mangaId, setMangaId] = useState<number | null>(manga[0]?.mangaId ?? null);
	useEffect(() =>
	{
		if (mangaId == null || !manga.some((m) => m.mangaId === mangaId)) setMangaId(manga[0]?.mangaId ?? null);
	}, [manga, mangaId]);

	const picked = manga.find((m) => m.mangaId === mangaId);
	const points = useMemo(
		() => (picked ? chapterSeries(notes.filter((n) => n.mangaId === picked.mangaId), picked.media?.chapters) : []),
		[notes, picked],
	);

	return (
		<View className="rounded-3xl" style={{ backgroundColor: TERM.bg, borderWidth: 1, borderColor: "#26272B", padding: 20, gap: 16 }}>
			<View className="flex-row items-center justify-between flex-wrap" style={{ gap: 10 }}>
				<View style={{ gap: 2 }}>
					<Text accessibilityRole="header" style={t("bold", 17, TERM.text, { letterSpacing: -0.3 })}>notes by chapter</Text>
					<Text style={t("regular", 13, TERM.axis)}>how many of your notes cover each chapter.</Text>
				</View>
			</View>

			{manga.length === 0
				? (
					<View className="items-center justify-center rounded-2xl" style={{ paddingVertical: 36, borderWidth: 1, borderStyle: "dashed", borderColor: "#34353A", gap: 6 }}>
						<Text style={t("semibold", 15, TERM.text)}>no notes yet.</Text>
						<Text style={t("regular", 13, TERM.axis)}>write a note on any manga and its chart shows up here.</Text>
					</View>
				)
				: (
					<>
						<MangaPicker manga={manga} value={mangaId} onChange={setMangaId} />
						{picked && <Chart key={picked.mangaId} picked={picked} points={points} />}
					</>
				)}
		</View>
	);
}

function MangaPicker({ manga, value, onChange }: { manga: Picked[]; value: number | null; onChange: (id: number) => void })
{
	return (
		<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel="pick a manga">
			{manga.map((m) =>
			{
				const on = m.mangaId === value;
				const title = m.media ? getMangaTitle(m.media as never) : `#${m.mangaId}`;
				return (
					<Pressable
						key={m.mangaId}
						accessibilityRole="radio"
						accessibilityState={{ checked: on }}
						accessibilityLabel={`${title}, ${m.notes} notes`}
						onPress={() => onChange(m.mangaId)}
						className="flex-row items-center rounded-full"
						style={{ gap: 8, paddingLeft: 4, paddingRight: 12, paddingVertical: 4, backgroundColor: on ? TERM.line : TERM.panel, borderWidth: 1, borderColor: on ? TERM.line : "#2A2B30" }}
					>
						<View className="overflow-hidden rounded-full" style={{ width: 26, height: 26, backgroundColor: "#2A2B30" }}>
							{m.media?.coverImage?.medium && <Image source={{ uri: m.media.coverImage.medium }} style={{ width: 26, height: 26 }} resizeMode="cover" />}
						</View>
						<Text numberOfLines={1} style={[t("semibold", 13, on ? "#141414" : TERM.soft), { maxWidth: 160 }]}>{title}</Text>
						<Text style={t("bold", 12, on ? "#141414" : TERM.axis)}>{m.notes}</Text>
					</Pressable>
				);
			})}
		</ScrollView>
	);
}

function Chart({ picked, points }: { picked: Picked; points: ChapterPoint[] })
{
	const [width, setWidth] = useState(0);
	const summary = useMemo(() => seriesSummary(points), [points]);
	const [active, setActive] = useState<number>(() => Math.max(0, points.findIndex((p) => p === summary.peak)));
	const scroller = useRef<ScrollView>(null);

	const n = points.length;
	const avail = Math.max(0, width - AXIS_W);
	const step = n ? Math.min(28, Math.max(7, avail / n)) : 10; // fill the width when it fits; scroll when it doesn't
	const contentW = Math.max(avail, n * step);
	const max = Math.max(1, ...points.map((p) => p.count));
	const maxStarted = Math.max(1, ...points.map((p) => p.started));
	const unit = (PLOT_H - PAD_TOP - 6) / max;
	const y = (v: number) => PLOT_H - 6 - v * unit;
	const cx = (i: number) => i * step + step / 2;
	const levelStep = niceStep(Math.ceil(max / 5));
	const levels: number[] = [];
	for (let v = 0; v <= max; v += levelStep) levels.push(v);
	const labelEvery = niceStep(Math.ceil(44 / step));

	// once the width is known, bring the peak into view
	useEffect(() =>
	{
		if (!width || n * step <= avail) return;
		const x = cx(active) - avail / 2;
		requestAnimationFrame(() => scroller.current?.scrollTo({ x: Math.max(0, x), animated: false }));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [width]);

	// the line: one segment between neighbouring points, with flat runs merged into one
	const segments = useMemo(() =>
	{
		const out: { x1: number; y1: number; x2: number; y2: number }[] = [];
		for (let i = 1; i < n; i++)
		{
			const seg = { x1: cx(i - 1), y1: y(points[i - 1].count), x2: cx(i), y2: y(points[i].count) };
			const last = out[out.length - 1];
			if (last && last.y1 === last.y2 && seg.y1 === seg.y2 && last.y2 === seg.y1) last.x2 = seg.x2;
			else out.push(seg);
		}
		return out;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [points, step, unit]);

	const p = points[active] ?? points[0];
	const delta = p ? p.count - p.prev : 0;
	const tone = delta > 0 ? TERM.up : delta < 0 ? TERM.down : TERM.flat;
	const title = picked.media ? getMangaTitle(picked.media as never) : `#${picked.mangaId}`;
	const coverage = summary.total ? Math.round((summary.covered / summary.total) * 100) : 0;

	return (
		<View style={{ gap: 14 }}>
			{/* ticker: the chapter you're pointing at, like a price readout */}
			<View className="flex-row flex-wrap items-end justify-between" style={{ gap: 14 }}>
				<View style={{ gap: 4, flexShrink: 1 }}>
					<Text numberOfLines={1} style={t("semibold", 13, TERM.axis, { letterSpacing: 0.4 })}>{title.toUpperCase()}</Text>
					<View className="flex-row items-baseline" style={{ gap: 10 }}>
						<Text style={t("xbold", 34, TERM.text, { letterSpacing: -1 })}>{p?.count ?? 0}</Text>
						<Text style={t("semibold", 15, TERM.soft)}>{p?.count === 1 ? "note" : "notes"} · ch. {p?.chapter ?? "–"}</Text>
						<View className="flex-row items-center rounded-md" style={{ gap: 3, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: tone + "22" }}>
							<Feather name={delta > 0 ? "arrow-up-right" : delta < 0 ? "arrow-down-right" : "minus"} size={13} color={tone} />
							<Text style={t("bold", 13, tone)}>{delta > 0 ? `+${delta}` : delta}</Text>
						</View>
					</View>
					<Text style={t("regular", 12, TERM.axis)}>
						{p?.started ? `${p.started} ${p.started === 1 ? "note starts" : "notes start"} here · ` : ""}point at a candle to read it
					</Text>
				</View>
				<View className="flex-row" style={{ gap: 18 }}>
					<Figure label="peak" value={summary.peak ? `ch. ${summary.peak.chapter}` : "–"} />
					<Figure label="covered" value={`${coverage}%`} />
					<Figure label="per chapter" value={summary.average.toFixed(2)} />
				</View>
			</View>

			<View
				accessibilityLabel={`chart of notes per chapter for ${title}: ${summary.covered} of ${summary.total} chapters have notes; most notes at chapter ${summary.peak?.chapter ?? "none"}.`}
				className="flex-row"
				onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
			>
				<ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={contentW > avail} style={{ flex: 1 }}>
					<View style={{ width: contentW, height: PLOT_H + VOL_H + 22 }}>
						{/* grid */}
						{levels.map((v) => (
							<View key={v} style={{ position: "absolute", left: 0, right: 0, top: y(v), height: 1, backgroundColor: v === 0 ? "#2E2F34" : TERM.grid }} />
						))}
						{points.map((pt, i) => i % labelEvery === 0 || pt.chapter === 1
							? <View key={`g${pt.chapter}`} style={{ position: "absolute", top: 0, height: PLOT_H, left: cx(i), width: 1, backgroundColor: TERM.grid }} />
							: null)}

						{/* soft glow under the line */}
						{points.map((pt, i) => pt.count > 0
							? <View key={`a${pt.chapter}`} style={{ position: "absolute", left: i * step, width: step, top: y(pt.count), height: PLOT_H - 6 - y(pt.count), backgroundColor: "rgba(248,224,78,0.07)" }} />
							: null)}

						{/* candles */}
						{points.map((pt, i) =>
						{
							const top = y(Math.max(pt.count, pt.prev));
							const h = Math.max(2, Math.abs(pt.count - pt.prev) * unit);
							const color = pt.count > pt.prev ? TERM.up : pt.count < pt.prev ? TERM.down : TERM.flat;
							if (pt.count === 0 && pt.prev === 0) return null;
							const bw = Math.max(3, step * 0.56);
							return (
								<React.Fragment key={`c${pt.chapter}`}>
									{/* wick: from the count down to the baseline, so tall stretches read as a wall */}
									<View style={{ position: "absolute", left: cx(i) - 0.5, width: 1, top: y(pt.count), height: PLOT_H - 6 - y(pt.count), backgroundColor: color, opacity: 0.35 }} />
									<View style={{ position: "absolute", left: cx(i) - bw / 2, width: bw, top: pt.count === pt.prev ? y(pt.count) - 1 : top, height: h, backgroundColor: color, borderRadius: 1.5 }} />
								</React.Fragment>
							);
						})}

						{/* the line */}
						{segments.map((s, i) =>
						{
							const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
							const angle = Math.atan2(s.y2 - s.y1, s.x2 - s.x1);
							return (
								<View
									key={`l${i}`}
									style={{
										position: "absolute", left: (s.x1 + s.x2) / 2 - len / 2, top: (s.y1 + s.y2) / 2 - 1, width: len, height: 2,
										backgroundColor: TERM.line, transform: [{ rotate: `${angle}rad` }],
										...(Platform.OS === "web" ? { boxShadow: "0 0 8px rgba(248,224,78,0.7)" } : {}),
									} as object}
								/>
							);
						})}

						{/* points where the count changes */}
						{points.map((pt, i) => (pt.count !== pt.prev || step >= 16) && pt.count > 0
							? <View key={`d${pt.chapter}`} style={{ position: "absolute", left: cx(i) - 3, top: y(pt.count) - 3, width: 6, height: 6, borderRadius: 3, backgroundColor: TERM.bg, borderWidth: 1.5, borderColor: TERM.line }} />
							: null)}

						{/* crosshair */}
						{p && (
							<>
								<View pointerEvents="none" style={{ position: "absolute", top: 0, height: PLOT_H + VOL_H, left: cx(active) - 0.5, width: 1, backgroundColor: "rgba(244,241,234,0.35)" }} />
								<View pointerEvents="none" style={{ position: "absolute", left: cx(active) - 5, top: y(p.count) - 5, width: 10, height: 10, borderRadius: 5, backgroundColor: TERM.line, ...(Platform.OS === "web" ? { boxShadow: "0 0 12px rgba(248,224,78,0.9)" } : {}) } as object} />
							</>
						)}

						{/* volume: notes that start at each chapter */}
						{points.map((pt, i) => pt.started > 0
							? <View key={`v${pt.chapter}`} style={{ position: "absolute", left: cx(i) - Math.max(3, step * 0.56) / 2, width: Math.max(3, step * 0.56), top: PLOT_H + VOL_H - (pt.started / maxStarted) * (VOL_H - 10), height: (pt.started / maxStarted) * (VOL_H - 10), backgroundColor: pt.count >= pt.prev ? TERM.up : TERM.down, opacity: 0.45, borderRadius: 1.5 }} />
							: null)}

						{/* chapter labels */}
						{points.map((pt, i) => i % labelEvery === 0 || pt.chapter === 1
							? <Text key={`x${pt.chapter}`} style={[t("medium", 10, TERM.axis), { position: "absolute", top: PLOT_H + VOL_H + 6, left: cx(i) - 20, width: 40, textAlign: "center" }]}>{pt.chapter}</Text>
							: null)}

						{/* hit areas: hover (web) or tap a column to read it */}
						{points.map((pt, i) => (
							<Pressable
								key={`h${pt.chapter}`}
								accessibilityLabel={`chapter ${pt.chapter}: ${pt.count} notes`}
								onHoverIn={() => setActive(i)}
								onPress={() => setActive(i)}
								style={{ position: "absolute", top: 0, height: PLOT_H + VOL_H, left: i * step, width: step }}
							/>
						))}
					</View>
				</ScrollView>

				{/* y axis on the right, like a price scale */}
				<View style={{ width: AXIS_W, height: PLOT_H }}>
					{levels.map((v) => (
						<Text key={v} style={[t("medium", 10, TERM.axis), { position: "absolute", right: 0, top: y(v) - 7, textAlign: "right" }]}>{v}</Text>
					))}
				</View>
			</View>

			<View className="flex-row flex-wrap items-center justify-between" style={{ gap: 12 }}>
				<View className="flex-row flex-wrap" style={{ columnGap: 16, rowGap: 6 }}>
					<Key color={TERM.up} text="more notes than the chapter before" />
					<Key color={TERM.down} text="fewer" />
					<Key color={TERM.up} text="bars: notes that start here" faded />
				</View>
				<Pressable
					accessibilityRole="link"
					onPress={() => router.push(`/app/manga/${picked.mangaId}`)}
					className="flex-row items-center rounded-full"
					style={{ gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: "#34353A" }}
				>
					<Text style={t("semibold", 13, TERM.soft)}>open notes</Text>
					<Feather name="arrow-right" size={14} color={TERM.soft} />
				</Pressable>
			</View>
		</View>
	);
}

function Figure({ label, value }: { label: string; value: string })
{
	return (
		<View style={{ gap: 2, alignItems: "flex-end" }}>
			<Text style={t("bold", 16, TERM.text)}>{value}</Text>
			<Text style={t("medium", 11, TERM.axis)}>{label}</Text>
		</View>
	);
}

function Key({ color, text, faded }: { color: string; text: string; faded?: boolean })
{
	return (
		<View className="flex-row items-center" style={{ gap: 6 }}>
			<View style={{ width: 8, height: 12, borderRadius: 2, backgroundColor: color, opacity: faded ? 0.45 : 1 }} />
			<Text style={t("regular", 12, TERM.axis)}>{text}</Text>
		</View>
	);
}
