// Your stats, at the bottom of the You page. Built around what you'd want to know about a reading journal:
// your notes beside your library, then the manga you write about most beside where in it you wrote
// (from AniList when it's linked, otherwise from your likh library).
import { openAnilistLogin } from "@/components/AnilistRelink";
import { Card, ChapterMap, MangaRanking, notedTitle, OpenLink, StatusBar, StatusLegend, WeightedWords } from "@/components/analytics/charts";
import { chapterCells, chapterSeries, isWholeSeries, notedManga, NoteSummary, noteSummary, overview, Tile } from "@/components/analytics/stats";
import { Button, C, currentScheme, t } from "@/components/brand";
import { WIDE_MIN_WIDTH } from "@/components/nav/AppNav";
import { ServerContext } from "@/context/ServerContext";
import { getAnalytics } from "@/services/analytics.service";
import { AnalyticsData } from "@/types/IAnalytics";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Text, useWindowDimensions, View } from "react-native";

export default function StatsSection()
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

	return (
		<View style={{ gap: 16 }}>
			<Text accessibilityRole="header" style={[t("xbold", wide ? 30 : 26, C.text, { letterSpacing: -0.9 }), { marginTop: wide ? 18 : 10 }]}>
				your stats<Text style={{ color: C.accent }}>.</Text>
			</Text>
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
	);
}

function Loaded({ data, wide, twoCol }: { data: AnalyticsData; wide: boolean; twoCol: boolean })
{
	const o = useMemo(() => overview(data), [data]);
	const notes = useMemo(() => noteSummary(data.notes), [data]);
	const noted = useMemo(() => notedManga(data), [data]);
	const [mangaId, setMangaId] = useState<number | null>(null);
	const picked = noted.find((m) => m.mangaId === mangaId) ?? noted[0];
	const [cells, wholeSeries] = useMemo(() =>
	{
		const its = data.notes.filter((n) => n.mangaId === picked?.mangaId);
		return [chapterCells(chapterSeries(its, picked?.media?.chapters), wide ? 300 : 180), its.filter(isWholeSeries).length];
	}, [data, picked, wide]);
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

			{/* your notes beside your library, then the manga you write about beside where in it */}
			<View style={row}>
				{data.notes.length > 0 && <NotesSummary notes={notes} wide={wide} grow={twoCol} />}
				<LibrarySummary tiles={o.tiles} statuses={o.statuses} genres={o.genres} wide={wide} grow={twoCol} />
			</View>

			{picked && (
				<View style={row}>
					<Card grow={twoCol} title="most written about" sub="pick one to see where in it you wrote">
						<MangaRanking manga={noted.slice(0, 5)} value={picked.mangaId} onChange={setMangaId} />
					</Card>
					<Card
						grow={twoCol}
						title={<>where in <Text style={currentScheme() === "light"
							? { color: C.dark, backgroundColor: C.accent, paddingHorizontal: 5, borderRadius: 5 } // yellow text is too faint on white: use the highlighter
							: { color: C.accent }}>{notedTitle(picked)}</Text></>}
						sub={`a square per chapter${wholeSeries ? ", outlined for the whole series" : ", yellower for more notes"}`}
						right={<OpenLink label="open notes" onPress={() => router.push(`/app/manga/${picked.mangaId}`)} />}
					>
						<ChapterMap key={picked.mangaId} cells={cells} wholeSeries={wholeSeries} fill={twoCol} height={170} />
					</Card>
				</View>
			)}
		</View>
	);
}

// the two cards at the top are a pair: a label, one big sentence, then the words you use most at the bottom
function Summary({ label, grow, wide, children, listTitle, list }: { label: string; grow: boolean; wide: boolean; children: React.ReactNode; listTitle: string; list: React.ReactNode })
{
	return (
		<View className="rounded-3xl" style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, padding: wide ? 24 : 20, gap: 22, justifyContent: "space-between", flexGrow: grow ? 1 : 0, flexBasis: grow ? 0 : "auto", minWidth: 0 }}>
			<View style={{ gap: 8 }}>
				<Text accessibilityRole="header" style={t("semibold", 13, C.muted, { letterSpacing: 0.4 })}>{label}</Text>
				{children}
			</View>
			<View style={{ gap: 10 }}>
				<Text style={t("semibold", 13, C.muted)}>{listTitle}</Text>
				{list}
			</View>
		</View>
	);
}

const nb = "\u00a0"; // keeps each number on the line with its word
const plural = (n: number, word: string) => `${word}${n === 1 ? "" : "s"}`;

// the big sentences shrink when the cards share a row on a narrower window, so they stay on one or two tidy lines
function useSentenceStyles(wide: boolean)
{
	const { width } = useWindowDimensions();
	const roomy = wide && (width < 980 || width >= 1200);
	const size = roomy ? 40 : wide ? 32 : 30;
	return {
		big: t("xbold", size, C.text, { letterSpacing: -size * 0.035 }),
		word: t("semibold", roomy ? 22 : 18, C.soft, { letterSpacing: -0.3 }),
		line: { lineHeight: size * 1.2 },
	};
}

// "22 notes on 68 chapters across 6 manga", then the tags you use most
function NotesSummary({ notes, wide, grow }: { notes: NoteSummary; wide: boolean; grow: boolean })
{
	const { big, word, line } = useSentenceStyles(wide);
	return (
		<Summary label="your notes" grow={grow} wide={wide} listTitle="what you write about"
			list={notes.topTags.length ? <WeightedWords items={notes.topTags.slice(0, 8).map((x) => ({ label: `#${x.tag}`, count: x.count }))} unit="notes" /> : <Text style={t("regular", 14, C.muted)}>tag your notes to see what you write about.</Text>}>
			<Text style={line}>
				<Text style={big}>{notes.notes.toLocaleString("en-US")}</Text>
				<Text style={word}>{nb}{plural(notes.notes, "note")} on </Text>
				<Text style={big}>{notes.chapters.toLocaleString("en-US")}</Text>
				<Text style={word}>{nb}{plural(notes.chapters, "chapter")} across </Text>
				<Text style={big}>{notes.manga}</Text>
				<Text style={word}>{nb}manga</Text>
			</Text>
		</Summary>
	);
}

// your average score (and chapters/volumes read from AniList), how your manga split by status, then genres
function LibrarySummary({ tiles, statuses, genres, wide, grow }: { tiles: Tile[]; statuses: { status: string; count: number }[]; genres: { genre: string; count: number }[]; wide: boolean; grow: boolean })
{
	const { big, word, line } = useSentenceStyles(wide);
	const value = (label: string) => tiles.find((x) => x.label === label)?.value;
	const has = (v?: string) => !!v && v !== "0" && v !== "–";
	const total = value("total manga") ?? "0";
	const read = [["chapters read", "chapters"], ["volumes read", "volumes"]].filter(([l]) => has(value(l)));
	const mean = value("mean score");
	return (
		<Summary label="your library" grow={grow} wide={wide} listTitle="genres you read most"
			list={genres.length ? <WeightedWords items={genres.slice(0, 8).map((g) => ({ label: g.genre.toLowerCase(), count: g.count }))} unit="manga" /> : <Text style={t("regular", 14, C.muted)}>add a manga to see its genres.</Text>}>
			{/* your average score (or the manga count, with no scores yet) beside the status bar and its key */}
			<View className="flex-row flex-wrap items-center" style={{ columnGap: 24, rowGap: 10 }}>
				<Text style={line}>
					{has(mean) ? <><Text style={big}>{mean}</Text><Text style={word}>{nb}avg score</Text></> : <><Text style={big}>{total}</Text><Text style={word}>{nb}manga</Text></>}
					{read.map(([l, w], i) => (
						<React.Fragment key={l}>
							<Text style={word}>{i ? " and " : ", "}</Text>
							<Text style={big}>{value(l)}</Text>
							<Text style={word}>{nb}{w}</Text>
						</React.Fragment>
					))}
					{read.length > 0 && <Text style={word}> read</Text>}
				</Text>
				<View style={{ flexGrow: 1, flexBasis: 220, minWidth: 0, gap: 10 }}>
					<StatusBar statuses={statuses} />
					<StatusLegend statuses={statuses} />
				</View>
			</View>
		</Summary>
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
				<Text style={t("regular", 13, C.muted)}>link anilist above for chapters and volumes read.</Text>
			)}
		</View>
	);
}

function StatsSkeleton({ twoCol }: { twoCol: boolean })
{
	const block = (h: number, key: string, grow = false) => <View key={key} className="rounded-3xl" style={{ height: h, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, flex: grow ? 1 : undefined }} />;
	return (
		<View accessibilityLabel="loading your stats" style={{ gap: 16 }}>
			<View style={{ flexDirection: twoCol ? "row" : "column", gap: 16 }}>{[block(300, "notes", twoCol), block(300, "library", twoCol)]}</View>
			<View style={{ flexDirection: twoCol ? "row" : "column", gap: 16 }}>{[block(420, "ranking", twoCol), block(420, "chapters", twoCol)]}</View>
		</View>
	);
}
