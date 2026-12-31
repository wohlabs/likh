// The pieces of the stats page (plain Views, no chart library needed).
import { C, hoverableBg, t } from "@/components/brand";
import { shortDate, statusLabel } from "@/components/manga/util";
import { AnalyticsMedia } from "@/types/IAnalytics";
import { getMangaTitle } from "@/types/IManga";
import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { ChapterCell } from "./stats";

export function Card({ title, sub, right, children, grow }: { title: React.ReactNode; sub?: string; right?: React.ReactNode; children: React.ReactNode; grow?: boolean })
{
	return (
		<View className="rounded-3xl" style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, padding: 20, gap: 16, flexGrow: grow ? 1 : 0, flexBasis: grow ? 0 : "auto", minWidth: 0 }}>
			<View className="flex-row items-start justify-between flex-wrap" style={{ gap: 10 }}>
				<View style={{ gap: 2, flexShrink: 1 }}>
					<Text accessibilityRole="header" style={t("bold", 17, C.text, { letterSpacing: -0.3 })}>{title}</Text>
					{!!sub && <Text style={t("regular", 13, C.muted)}>{sub}</Text>}
				</View>
				{right}
			</View>
			{children}
		</View>
	);
}

export type Noted = { mangaId: number; notes: number; last: string; media?: AnalyticsMedia };
export const notedTitle = (m: Noted) : string => (m.media ? getMangaTitle(m.media as never) : `#${m.mangaId}`);

/** The manga you've written about most, as a short list with the count on the right. Picking one shows its chapter map. */
export function MangaRanking({ manga, value, onChange }: { manga: Noted[]; value: number | null; onChange: (id: number) => void })
{
	return (
		<View accessibilityRole="radiogroup" accessibilityLabel="pick a manga to see its chapters" style={{ gap: 2 }}>
			{manga.map((m) =>
			{
				const on = m.mangaId === value;
				const title = notedTitle(m);
				return (
					<Pressable
						key={m.mangaId}
						accessibilityRole="radio"
						accessibilityState={{ checked: on }}
						accessibilityLabel={`${title}, ${m.notes} notes`}
						onPress={() => onChange(m.mangaId)}
						className={`flex-row items-center rounded-2xl ${on ? "" : "hover:bg-[var(--c-panel2)]"}`}
						style={{ gap: 12, paddingVertical: 7, paddingLeft: 7, paddingRight: 14, backgroundColor: on ? C.panel2 : "transparent", ...(on ? {} : hoverableBg("panel")) }}
					>
						<View className="overflow-hidden rounded-md" style={{ width: 30, height: 42, backgroundColor: C.panel2, borderWidth: on ? 2 : 0, borderColor: C.accent }}>
							{m.media?.coverImage?.medium && <Image source={{ uri: m.media.coverImage.medium }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />}
						</View>
						<View style={{ flex: 1, minWidth: 0, gap: 1 }}>
							<Text numberOfLines={1} style={t(on ? "bold" : "semibold", 15, C.text)}>{title}</Text>
							<Text numberOfLines={1} style={t("regular", 12, C.muted)}>last note {shortDate(m.last)}</Text>
						</View>
						<View className="items-end">
							<Text style={t("xbold", 20, on ? C.text : C.soft, { letterSpacing: -0.6, lineHeight: 22 })}>{m.notes}</Text>
							<Text style={t("medium", 11, C.muted)}>note{m.notes === 1 ? "" : "s"}</Text>
						</View>
					</Pressable>
				);
			})}
		</View>
	);
}

const GAP = 4;

/** The biggest square that fits `n` squares into `w` × `h`, stretched a little so rows end flush. */
export function fitSquares(n: number, w: number, h: number, max = 30): { size: number; cols: number }
{
	if (!n || w <= 0 || h <= 0) return { size: 0, cols: 1 };
	for (let s = max; s >= 4; s -= 0.5)
	{
		const cols = Math.max(1, Math.floor((w + GAP) / (s + GAP)));
		const rows = Math.ceil(n / cols);
		if (rows * (s + GAP) - GAP <= h) return { size: Math.min((w - GAP * (cols - 1)) / cols, (h + GAP) / rows - GAP, max), cols };
	}
	return { size: 4, cols: Math.max(1, Math.floor((w + GAP) / (4 + GAP))) };
}

/**
 * Every chapter as a square, stronger yellow for more notes. The readout sits at the top and the legend at
 * the bottom; the squares resize to fit the space between, so the card keeps its height whichever manga you pick.
 * Notes on the whole series get a square of their own, first and outlined.
 * `fill`: take the height the card is given (cards side by side); otherwise use a fixed `height`.
 */
export function ChapterMap({ cells: chapters, wholeSeries = 0, fill, height = 170 }: { cells: ChapterCell[]; wholeSeries?: number; fill?: boolean; height?: number })
{
	const [box, setBox] = useState({ w: 0, h: 0 });
	const cells = useMemo(() => (wholeSeries ? [{ from: -1, to: -1, count: wholeSeries }, ...chapters] : chapters), [chapters, wholeSeries]);
	const max = Math.max(1, ...cells.map((c) => c.count));
	const peak = cells.reduce<ChapterCell | null>((best, c) => (!best || c.count > best.count ? c : best), null);
	const [active, setActive] = useState<ChapterCell | null>(null);
	const shown = active ?? peak;
	const label = (c: ChapterCell) => (c.from < 0 ? "whole series" : c.from === c.to ? `ch. ${c.from}` : `ch. ${c.from}–${c.to}`);
	const covered = chapters.filter((c) => c.count > 0).length;
	const grouped = chapters.length > 0 && chapters[0].to > chapters[0].from;
	const strength = (count: number) => (count === 0 ? 1 : 0.3 + 0.7 * (count / max));
	const { size } = fitSquares(cells.length, box.w, box.h);

	return (
		<View style={{ gap: 14, flexGrow: fill ? 1 : 0 }}>
			<View className="flex-row items-baseline" style={{ columnGap: 8, height: 28 }}>
				{shown && (
					<>
						<Text numberOfLines={1} style={t("xbold", 22, C.text, { letterSpacing: -0.6 })}>{label(shown)}</Text>
						<Text numberOfLines={1} style={[t("semibold", 14, C.soft), { flexShrink: 1 }]}>
							{shown.count > 0 ? `${shown.count} note${shown.count === 1 ? "" : "s"}${active ? "" : ", your most"}` : "no notes"}
						</Text>
					</>
				)}
			</View>
			{/* leaving the whole grid (not one square) resets the readout, so moving across the gaps doesn't flicker */}
			<Pressable
				accessibilityLabel={`chapters with notes: ${covered} of ${chapters.length}${peak ? `; most at ${label(peak)}` : ""}`}
				focusable={false}
				onHoverOut={() => setActive(null)}
				onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
				style={fill ? { flexGrow: 1, flexBasis: 0, minHeight: 110, overflow: "hidden" } : { height, overflow: "hidden" }}
			>
				<View className="flex-row flex-wrap" style={{ gap: GAP, alignContent: "flex-start" }}>
					{size > 0 && cells.map((c) => (
						<Pressable
							key={c.from}
							accessibilityLabel={`${label(c)}: ${c.count} notes`}
							onHoverIn={() => setActive(c)}
							onPress={() => setActive(c)}
							style={{
								width: size, height: size, borderRadius: Math.min(6, size / 4), backgroundColor: c.count ? C.accent : C.panel2, opacity: strength(c.count),
								borderWidth: active === c || c.from < 0 ? 2 : 0, borderColor: C.text,
							}}
						/>
					))}
				</View>
			</Pressable>
			{/* side by side the footer is one row; stacked on a phone it's always two lines, so its height never changes */}
			<View style={{ flexDirection: fill ? "row" : "column", alignItems: fill ? "center" : "flex-start", justifyContent: "space-between", gap: fill ? 8 : 6 }}>
				<Text numberOfLines={1} style={[t("regular", 13, C.muted), { flexShrink: 1 }]}>
					{chapters.length === 0 ? "no notes on a chapter yet" : <><Text style={t("bold", 13, C.text)}>{covered} of {chapters.length}</Text> {grouped ? "chapter groups" : "chapters"} have notes</>}
				</Text>
				<View className="flex-row items-center" style={{ gap: 4 }}>
					<Text style={t("regular", 12, C.muted)}>fewer</Text>
					{[0, 0.25, 0.5, 0.75, 1].map((f) => <View key={f} style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: f === 0 ? C.panel2 : C.accent, opacity: f === 0 ? 1 : 0.3 + 0.7 * f }} />)}
					<Text style={t("regular", 12, C.muted)}>more</Text>
				</View>
			</View>
		</View>
	);
}

// statuses get fixed, distinct shades so the strip reads without the legend
const STATUS_SHADES: Record<string, () => string> = {
	CURRENT: () => C.accent,
	COMPLETED: () => C.text,
	PLANNING: () => C.muted,
	PAUSED: () => C.lineStrong,
	DROPPED: () => C.error,
	REPEATING: () => C.soft,
	NONE: () => C.panel2,
};

const statusName = (s: string) => (s === "NONE" ? "not set" : statusLabel(s) ?? s.toLowerCase());

/** How your manga split by status, as one bar. */
export function StatusBar({ statuses }: { statuses: { status: string; count: number }[] })
{
	if (statuses.reduce((a, s) => a + s.count, 0) === 0) return null;
	return (
		<View
			accessibilityLabel={statuses.map((s) => `${statusName(s.status)} ${s.count}`).join(", ")}
			className="flex-row overflow-hidden rounded-full"
			style={{ height: 12, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line }}
		>
			{statuses.map((s) => <View key={s.status} style={{ flex: s.count, backgroundColor: STATUS_SHADES[s.status]?.() ?? C.soft }} />)}
		</View>
	);
}

/** The key for `StatusBar`: a dot, the status and its count. */
export function StatusLegend({ statuses }: { statuses: { status: string; count: number }[] })
{
	return (
		<View className="flex-row flex-wrap" style={{ columnGap: 16, rowGap: 6 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
			{statuses.map((s) => (
				<View key={s.status} className="flex-row items-center" style={{ gap: 6 }}>
					<View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: STATUS_SHADES[s.status]?.() ?? C.soft, borderWidth: 1, borderColor: C.lineStrong }} />
					<Text style={t("medium", 14, C.soft)}>{statusName(s.status)}</Text>
					<Text style={t("bold", 14, C.text)}>{s.count}</Text>
				</View>
			))}
		</View>
	);
}

/**
 * A ranked list as words, bigger and darker the more you use them, with the count beside each
 * ("#arc 5  #character 5  #quote 4 …"). Reads like the sentences above it, and nothing looks tappable.
 */
export function WeightedWords({ items, unit }: { items: { label: string; count: number }[]; unit: string })
{
	if (items.length === 0) return null;
	const max = Math.max(...items.map((x) => x.count));
	const min = Math.min(...items.map((x) => x.count));
	return (
		<View className="flex-row flex-wrap items-baseline" style={{ columnGap: 16, rowGap: 2 }}>
			{items.map((x) =>
			{
				const w = max === min ? 1 : (x.count - min) / (max - min); // 0 for the least used, 1 for the most
				const size = Math.round(15 + 11 * w);
				return (
					<Text key={x.label} accessibilityLabel={`${x.label}: ${x.count} ${unit}`} style={{ lineHeight: 34 }}>
						<Text style={t(w > 0.5 ? "xbold" : "bold", size, w > 0.5 ? C.text : C.soft, { textTransform: "none", letterSpacing: -size * 0.02 })}>{x.label}</Text>
						<Text style={t("semibold", 13, C.muted)}>{"\u00a0"}{x.count}</Text>
					</Text>
				);
			})}
		</View>
	);
}

export function OpenLink({ label, onPress }: { label: string; onPress: () => void })
{
	return (
		<Pressable accessibilityRole="link" onPress={onPress} className="flex-row items-center self-start rounded-full hover:opacity-80" style={{ gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: C.lineStrong }}>
			<Text style={t("semibold", 13, C.soft)}>{label}</Text>
			<Feather name="arrow-right" size={14} color={C.soft} />
		</Pressable>
	);
}
