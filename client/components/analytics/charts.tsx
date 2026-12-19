// Small hand-built charts for the stats page (plain Views — no chart library needed).
import { C, hoverableBg, t } from "@/components/brand";
import { statusLabel } from "@/components/manga/util";
import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Bar, Tile } from "./stats";

export function Card({ title, right, children, grow }: { title: string; right?: React.ReactNode; children: React.ReactNode; grow?: boolean })
{
	return (
		<View className="rounded-3xl" style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, padding: 20, gap: 16, flexGrow: grow ? 1 : 0, flexBasis: grow ? 0 : "auto", minWidth: 0 }}>
			<View className="flex-row items-center justify-between flex-wrap" style={{ gap: 10 }}>
				<Text accessibilityRole="header" style={t("bold", 17, C.text, { letterSpacing: -0.3 })}>{title}</Text>
				{right}
			</View>
			{children}
		</View>
	);
}

export function Segmented<T extends string>({ options, value, onChange, label }: { options: { key: T; label: string }[]; value: T; onChange: (v: T) => void; label: string })
{
	return (
		<View accessibilityRole="radiogroup" accessibilityLabel={label} className="flex-row rounded-full" style={{ backgroundColor: C.panel2, padding: 3, gap: 2 }}>
			{options.map((o) =>
			{
				const on = o.key === value;
				return (
					<Pressable
						key={o.key}
						accessibilityRole="radio"
						accessibilityState={{ checked: on }}
						onPress={() => onChange(o.key)}
						className="rounded-full"
						style={{ paddingHorizontal: 12, paddingVertical: 5, backgroundColor: on ? C.text : "transparent" }}
					>
						<Text style={t("semibold", 12, on ? C.onText : C.muted)}>{o.label}</Text>
					</Pressable>
				);
			})}
		</View>
	);
}

export function Tiles({ tiles, columns }: { tiles: Tile[]; columns: number })
{
	return (
		<View className="flex-row flex-wrap" style={{ gap: 12 }}>
			{tiles.map((tile) => (
				<View
					key={tile.label}
					className="rounded-2xl"
					style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, paddingVertical: 16, paddingHorizontal: 18, gap: 4, width: `${100 / columns}%`, flexGrow: 1, flexBasis: 0, minWidth: columns > 3 ? 140 : 130 }}
				>
					<Text style={t("xbold", 26, C.text, { letterSpacing: -0.8 })} numberOfLines={1} adjustsFontSizeToFit>{tile.value}</Text>
					<Text style={t("medium", 13, C.muted)} numberOfLines={1}>{tile.label}</Text>
				</View>
			))}
		</View>
	);
}

export type Metric = "titles" | "chapters" | "mean";

/** Upright bars, one per key, with the number on top — like AniList's score and length charts. */
export function ColumnChart({ bars, metric, height = 150, label }: { bars: Bar[]; metric: Metric; height?: number; label: string })
{
	const [hover, setHover] = useState<string | null>(null);
	if (bars.length === 0) return <Empty text="nothing to show yet." />;
	const value = (b: Bar) => (metric === "titles" ? b.titles : metric === "chapters" ? b.chapters : b.mean);
	const max = Math.max(1, ...bars.map(value));
	return (
		<View accessibilityLabel={`${label}: ${bars.map((b) => `${b.key}, ${fmt(value(b))}`).join("; ")}`} className="flex-row items-end" style={{ gap: 6, height: height + 46 }}>
			{bars.map((b) =>
			{
				const v = value(b);
				const h = v > 0 ? Math.max(4, (v / max) * height) : 2;
				const on = hover === b.key;
				return (
					<Pressable key={b.key} onHoverIn={() => setHover(b.key)} onHoverOut={() => setHover(null)} className="items-center justify-end" style={{ flex: 1, minWidth: 0, height: height + 46, gap: 6 }}>
						<Text style={t("bold", 12, on ? C.text : C.soft)} numberOfLines={1}>{fmt(v)}</Text>
						<View style={{ width: "100%", maxWidth: 44, height: h, borderRadius: 8, backgroundColor: v > 0 ? C.accent : C.line, opacity: hover && !on ? 0.55 : 1 }} />
						<Text style={t("medium", 11, C.muted)} numberOfLines={1}>{b.key}</Text>
					</Pressable>
				);
			})}
		</View>
	);
}

const fmt = (v: number) => (Number.isInteger(v) ? v.toLocaleString("en-US") : v.toFixed(1));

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

export function StatusStrip({ statuses }: { statuses: { status: string; count: number }[] })
{
	const total = statuses.reduce((a, s) => a + s.count, 0);
	if (total === 0) return <Empty text="add a manga to see this." />;
	const name = (s: string) => (s === "NONE" ? "no status" : statusLabel(s) ?? s.toLowerCase());
	return (
		<View style={{ gap: 14 }}>
			<View className="flex-row overflow-hidden rounded-full" style={{ height: 14, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line }}>
				{statuses.map((s) => <View key={s.status} style={{ flex: s.count, backgroundColor: STATUS_SHADES[s.status]?.() ?? C.soft }} />)}
			</View>
			<View className="flex-row flex-wrap" style={{ columnGap: 18, rowGap: 8 }}>
				{statuses.map((s) => (
					<View key={s.status} className="flex-row items-center" style={{ gap: 7 }}>
						<View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: STATUS_SHADES[s.status]?.() ?? C.soft, borderWidth: 1, borderColor: C.lineStrong }} />
						<Text style={t("medium", 13, C.soft)}>{name(s.status)}</Text>
						<Text style={t("bold", 13, C.text)}>{s.count}</Text>
					</View>
				))}
			</View>
		</View>
	);
}

/** Sideways bars for named things (genres, tags). */
export function RowBars({ rows, unit }: { rows: { label: string; count: number; note?: string }[]; unit: string })
{
	if (rows.length === 0) return <Empty text="nothing to show yet." />;
	const max = Math.max(...rows.map((r) => r.count));
	const notes = rows.some((r) => r.note !== undefined);
	return (
		<View style={{ gap: 9 }}>
			{rows.map((r) => (
				<View key={r.label} className="flex-row items-center rounded-xl hover:bg-[var(--c-panel2)]" style={{ gap: 12, paddingVertical: 2, paddingHorizontal: 4, ...hoverableBg("panel") }}>
					<Text style={[t("medium", 14, C.soft), { width: 112 }]} numberOfLines={1}>{r.label}</Text>
					<View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: C.panel2 }}>
						<View style={{ width: `${(r.count / max) * 100}%`, height: 10, borderRadius: 5, backgroundColor: C.accent }} />
					</View>
					<Text style={[t("bold", 13, C.text), { width: 34, textAlign: "right" }]}>{r.count}</Text>
					{notes && <Text style={[t("regular", 12, C.muted), { width: 52, textAlign: "right" }]} numberOfLines={1}>{r.note ?? "–"}</Text>}
				</View>
			))}
			<Text style={t("regular", 12, C.muted)}>{unit}</Text>
		</View>
	);
}

export function Empty({ text }: { text: string })
{
	return (
		<View className="items-center justify-center rounded-2xl" style={{ paddingVertical: 28, borderWidth: 1, borderStyle: "dashed", borderColor: C.lineStrong }}>
			<Text style={t("medium", 14, C.muted)}>{text}</Text>
		</View>
	);
}
