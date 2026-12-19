// likh 2.0 stats: your reading in numbers (from AniList when it's linked, otherwise from your likh
// library), and your notes — including the chapter-by-chapter chart.
import { openAnilistLogin } from "@/components/AnilistRelink";
import { Card, ColumnChart, Empty, Metric, RowBars, Segmented, StatusStrip, Tiles } from "@/components/analytics/charts";
import NotesTimeline from "@/components/analytics/NotesTimeline";
import { notedManga, noteSummary, overview } from "@/components/analytics/stats";
import { Button, C, t } from "@/components/brand";
import { FLOATING_BAR_SPACE, useTopSpace, WIDE_MIN_WIDTH } from "@/components/nav/AppNav";
import { ServerContext } from "@/context/ServerContext";
import { getAnalytics } from "@/services/analytics.service";
import { AnalyticsData } from "@/types/IAnalytics";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";

export default function StatsPage()
{
	const { isAvailable } = useContext(ServerContext);
	const { width } = useWindowDimensions();
	const wide = width >= WIDE_MIN_WIDTH;
	const twoCol = width >= 980;
	const [data, setData] = useState<AnalyticsData | null>(null);
	const [error, setError] = useState<string | null>(null);

	const load = useCallback(async () =>
	{
		setError(null);
		const res = await getAnalytics();
		if (res.success) setData(res.data);
		else setError(res.error);
	}, []);

	useEffect(() =>
	{
		if (isAvailable) load();
	}, [isAvailable, load]);

	const topSpace = useTopSpace(); // room for the floating glass top bar
	return (
		<ScrollView style={{ flex: 1, backgroundColor: C.ink }} contentContainerStyle={{ padding: wide ? 36 : 16, paddingTop: (wide ? 40 : 20) + topSpace, paddingBottom: wide ? 56 : FLOATING_BAR_SPACE, alignItems: "center" }}>
			<View style={{ width: "100%", maxWidth: 1120, gap: 22 }}>
				<View style={{ gap: 6 }}>
					{/* stats open from the You page */}
					<Pressable
						accessibilityRole="link"
						onPress={() => (router.canGoBack() ? router.back() : router.replace("/app/settings"))}
						hitSlop={10}
						className="hit-10 flex-row items-center self-start rounded-full hover:opacity-75"
						style={{ gap: 4, paddingVertical: 4 }}
					>
						<Feather name="arrow-left" size={16} color={C.muted} />
						<Text style={t("semibold", 14, C.muted)}>you</Text>
					</Pressable>
					<Text accessibilityRole="header" style={t("xbold", wide ? 44 : 34, C.text, { letterSpacing: wide ? -1.8 : -1.2 })}>
						stats<Text style={{ color: C.accent }}>.</Text>
					</Text>
				</View>

				{error
					? (
						<View className="items-center rounded-3xl" style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, padding: 28, gap: 12 }}>
							<Text style={t("semibold", 16, C.text)}>couldn&apos;t load your stats.</Text>
							<Text style={t("regular", 14, C.muted)}>{error}</Text>
							<Button label="try again" onPress={load} />
						</View>
					)
					: !data ? <StatsSkeleton twoCol={twoCol} /> : <Loaded data={data} wide={wide} twoCol={twoCol} />}
			</View>
		</ScrollView>
	);
}

function Loaded({ data, wide, twoCol }: { data: AnalyticsData; wide: boolean; twoCol: boolean })
{
	const o = useMemo(() => overview(data), [data]);
	const notes = useMemo(() => noteSummary(data.notes), [data]);
	const noted = useMemo(() => notedManga(data), [data]);
	const [scoreMetric, setScoreMetric] = useState<Metric>("titles");
	const [lengthMetric, setLengthMetric] = useState<Metric>("titles");
	const a = data.anilist;
	const row = { flexDirection: twoCol ? "row" : "column", gap: 16 } as const;

	if (data.library.length === 0 && data.notes.length === 0)
	{
		return (
			<View className="items-center rounded-3xl" style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, padding: 36, gap: 12 }}>
				<Feather name="bar-chart-2" size={28} color={C.muted} />
				<Text style={t("bold", 20, C.text)}>nothing to count yet.</Text>
				<Text style={t("regular", 14, C.muted, { textAlign: "center", maxWidth: 340 })}>add a manga or write a note, and your stats start here.</Text>
				<Button label="find a manga" icon="search" onPress={() => router.push("/app/search")} />
			</View>
		);
	}

	return (
		<View style={{ gap: 16 }}>
			<SourceLine source={o.source} anilist={a} />

			<Tiles tiles={o.tiles} columns={wide ? 6 : 2} />

			<View style={row}>
				<Card
					grow={twoCol}
					title="score"
					right={o.hasChapters && (
						<Segmented label="score chart shows" value={scoreMetric} onChange={setScoreMetric} options={[{ key: "titles", label: "titles" }, { key: "chapters", label: "chapters" }]} />
					)}
				>
					<ColumnChart label="score" bars={o.scores} metric={o.hasChapters ? scoreMetric : "titles"} />
				</Card>
				<Card
					grow={twoCol}
					title="length"
					right={(
						<Segmented
							label="length chart shows"
							value={lengthMetric}
							onChange={setLengthMetric}
							options={[{ key: "titles", label: "titles" }, ...(o.hasChapters ? [{ key: "chapters" as const, label: "chapters" }] : []), { key: "mean", label: "mean score" }]}
						/>
					)}
				>
					<ColumnChart label="length in chapters" bars={o.lengths} metric={lengthMetric} />
				</Card>
			</View>

			<View style={row}>
				<Card grow={twoCol} title="status">
					<StatusStrip statuses={o.statuses} />
				</Card>
				<Card grow={twoCol} title="genres">
					<RowBars
						unit={o.genres.some((g) => g.mean > 0) ? "titles · mean score" : "titles"}
						rows={o.genres.slice(0, 8).map((g) => ({ label: g.genre.toLowerCase(), count: g.count, note: g.mean > 0 ? g.mean.toFixed(1) : undefined }))}
					/>
				</Card>
			</View>

			<Text accessibilityRole="header" style={[t("xbold", 26, C.text, { letterSpacing: -0.8 }), { marginTop: 18 }]}>
				your notes<Text style={{ color: C.accent }}>.</Text>
			</Text>
			<Tiles
				columns={wide ? 5 : 2}
				tiles={[
					{ label: "notes written", value: notes.notes.toLocaleString("en-US") },
					{ label: "chapters noted", value: notes.chapters.toLocaleString("en-US") },
					{ label: "manga noted", value: String(notes.manga) },
					{ label: "tags used", value: String(notes.tags) },
					{ label: "images", value: String(notes.images) },
				]}
			/>

			<NotesTimeline manga={noted} notes={data.notes} />

			<Card title="top tags">
				{notes.topTags.length
					? <RowBars unit="notes" rows={notes.topTags.map((x) => ({ label: `#${x.tag}`, count: x.count }))} />
					: <Empty text="tag your notes to see them here." />}
			</Card>
		</View>
	);
}

function SourceLine({ source, anilist }: { source: "anilist" | "likh"; anilist: AnalyticsData["anilist"] })
{
	const expired = !!anilist && "expired" in anilist;
	if (expired)
	{
		return (
			<View className="flex-row flex-wrap items-center rounded-2xl" style={{ gap: 12, padding: 14, paddingLeft: 18, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line }}>
				<Feather name="alert-circle" size={18} color={C.error} />
				<Text style={[t("medium", 14, C.soft), { flex: 1, minWidth: 200 }]}>your anilist link expired, so these numbers come from likh only.</Text>
				<Button label="relink anilist" size="md" onPress={openAnilistLogin} />
			</View>
		);
	}
	return (
		<View className="flex-row items-center" style={{ gap: 8 }}>
			<View className="rounded-full" style={{ paddingHorizontal: 10, paddingVertical: 4, backgroundColor: C.panel2 }}>
				<Text style={t("semibold", 12, C.soft)}>
					{source === "anilist" && anilist && "name" in anilist ? `from anilist · @${anilist.name}` : "from your likh library"}
				</Text>
			</View>
			{source === "likh" && !anilist && (
				<Text style={t("regular", 13, C.muted)}>link anilist on the you page for chapters and volumes read.</Text>
			)}
		</View>
	);
}

function StatsSkeleton({ twoCol }: { twoCol: boolean })
{
	const block = (h: number, key: string) => <View key={key} className="rounded-3xl" style={{ height: h, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, flex: twoCol ? 1 : undefined }} />;
	return (
		<View accessibilityLabel="loading your stats" style={{ gap: 16 }}>
			<View className="flex-row flex-wrap" style={{ gap: 12 }}>
				{Array.from({ length: 6 }, (_, i) => <View key={i} className="rounded-2xl" style={{ height: 82, flexGrow: 1, flexBasis: 0, minWidth: 130, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line }} />)}
			</View>
			<View style={{ flexDirection: twoCol ? "row" : "column", gap: 16 }}>{[block(260, "a"), block(260, "b")]}</View>
			{block(380, "c")}
		</View>
	);
}
