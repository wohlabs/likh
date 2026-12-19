// Turning GET /analytics into numbers and charts. Pure functions: no React, easy to test.
import { AnalyticsData, AnalyticsMedia, NoteSpan } from "@/types/IAnalytics";
import { IUserMediaStatus } from "@/types/IManga";

export type Tile = { label: string; value: string; hint?: string };
export type Bar = { key: string; titles: number; chapters: number; mean: number };
export type Overview = {
	source: "anilist" | "likh";
	tiles: Tile[];
	scores: Bar[]; // score → how many titles (and chapters) you gave it
	lengths: Bar[]; // how long the manga you read are
	statuses: { status: IUserMediaStatus | "NONE"; count: number }[];
	genres: { genre: string; count: number; mean: number }[];
	hasChapters: boolean; // AniList knows chapters read; likh alone doesn't
};

const num = (n: number) => n.toLocaleString("en-US");
const fixed = (n: number) => (Number.isFinite(n) && n !== 0 ? n.toFixed(2).replace(/\.?0+$/, "") : "–");

export function meanAndDeviation(values: number[]): { mean: number; sd: number }
{
	if (values.length === 0) return { mean: 0, sd: 0 };
	const mean = values.reduce((a, b) => a + b, 0) / values.length;
	const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length);
	return { mean, sd };
}

/** Chapter-length buckets, short to long. `chapters` is null for manga still coming out. */
export const LENGTH_BUCKETS: { key: string; test: (c: number) => boolean }[] = [
	{ key: "1–9", test: (c) => c < 10 },
	{ key: "10–49", test: (c) => c < 50 },
	{ key: "50–99", test: (c) => c < 100 },
	{ key: "100–199", test: (c) => c < 200 },
	{ key: "200+", test: () => true },
];
export const ONGOING = "ongoing";

export function lengthBucket(chapters: number | null | undefined): string
{
	if (!chapters) return ONGOING;
	return LENGTH_BUCKETS.find((b) => b.test(chapters))!.key;
}

const firstNumber = (key: string) => Number(/\d+/.exec(key)?.[0] ?? Infinity);

/** Every chapter any note touches, per manga: a note on ch. 3–5 covers 3, 4 and 5. */
export function chaptersNoted(notes: NoteSpan[]): number
{
	const seen = new Set<string>();
	for (const n of notes)
		for (let c = n.start; c <= Math.max(n.start, n.end) && c - n.start < 2000; c++) seen.add(`${n.mangaId}:${c}`);
	return seen.size;
}

export type NoteSummary = { notes: number; chapters: number; manga: number; tags: number; images: number; topTags: { tag: string; count: number }[] };

export function noteSummary(notes: NoteSpan[]): NoteSummary
{
	const tagCounts = new Map<string, number>();
	notes.forEach((n) => n.tags.forEach((tag) => tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)));
	return {
		notes: notes.length,
		chapters: chaptersNoted(notes),
		manga: new Set(notes.map((n) => n.mangaId)).size,
		tags: tagCounts.size,
		images: notes.reduce((a, n) => a + n.images, 0),
		topTags: Array.from(tagCounts, ([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)).slice(0, 8),
	};
}

/** Your stats as AniList keeps them (when linked), or worked out from your likh library. */
export function overview(data: AnalyticsData): Overview
{
	const a = data.anilist;
	if (a && "stats" in a && a.stats && a.stats.count > 0) return fromAnilist(a.stats, a.chaptersPlanned);
	return fromLikh(data);
}

function fromAnilist(s: NonNullable<Extract<AnalyticsData["anilist"], { stats: unknown }>["stats"]>, planned: number | null): Overview
{
	return {
		source: "anilist",
		hasChapters: true,
		tiles: [
			{ label: "total manga", value: num(s.count) },
			{ label: "chapters read", value: num(s.chaptersRead) },
			{ label: "volumes read", value: num(s.volumesRead) },
			{ label: "chapters planned", value: planned == null ? "–" : num(planned) },
			{ label: "mean score", value: fixed(s.meanScore) },
			{ label: "standard deviation", value: fixed(s.standardDeviation) },
		],
		scores: s.scores
			.filter((x) => x.score > 0)
			.map((x) => ({ key: String(x.score), titles: x.count, chapters: x.chaptersRead, mean: x.meanScore }))
			.sort((p, q) => Number(p.key) - Number(q.key)),
		lengths: s.lengths
			.map((x) => ({ key: x.length ?? ONGOING, titles: x.count, chapters: x.chaptersRead, mean: x.meanScore }))
			.sort((p, q) => firstNumber(p.key) - firstNumber(q.key)),
		statuses: s.statuses.map((x) => ({ status: x.status, count: x.count })).sort((p, q) => q.count - p.count),
		genres: s.genres.map((g) => ({ genre: g.genre, count: g.count, mean: g.meanScore })),
	};
}

function fromLikh(data: AnalyticsData): Overview
{
	const media = new Map<number, AnalyticsMedia>(data.media.map((m) => [Number(m.id), m]));
	const lib = data.library;
	const scored = lib.filter((e) => (e.score ?? 0) > 0);
	const { mean, sd } = meanAndDeviation(scored.map((e) => e.score!));
	const planned = lib
		.filter((e) => e.status === "PLANNING")
		.reduce((sum, e) => sum + (media.get(e.mangaId)?.chapters ?? 0), 0);

	// scores: one bar per score you've given
	const byScore = new Map<number, number>();
	scored.forEach((e) => byScore.set(e.score!, (byScore.get(e.score!) ?? 0) + 1));

	// lengths: bucket every manga in the library by its chapter count
	const keys = [...LENGTH_BUCKETS.map((b) => b.key), ONGOING];
	const lengths = keys.map((key) =>
	{
		const inBucket = lib.filter((e) => lengthBucket(media.get(e.mangaId)?.chapters) === key);
		const s = inBucket.filter((e) => (e.score ?? 0) > 0).map((e) => e.score!);
		return { key, titles: inBucket.length, chapters: 0, mean: meanAndDeviation(s).mean };
	}).filter((b) => b.titles > 0);

	const statusCounts = new Map<IUserMediaStatus | "NONE", number>();
	lib.forEach((e) => statusCounts.set(e.status ?? "NONE", (statusCounts.get(e.status ?? "NONE") ?? 0) + 1));

	const genreCounts = new Map<string, { count: number; scores: number[] }>();
	lib.forEach((e) =>
		(media.get(e.mangaId)?.genres ?? []).forEach((g) =>
		{
			const cur = genreCounts.get(g) ?? { count: 0, scores: [] };
			cur.count++;
			if ((e.score ?? 0) > 0) cur.scores.push(e.score!);
			genreCounts.set(g, cur);
		}));

	const completed = lib.filter((e) => e.status === "COMPLETED").length;
	return {
		source: "likh",
		hasChapters: false,
		tiles: [
			{ label: "total manga", value: num(lib.length) },
			{ label: "completed", value: num(completed) },
			{ label: "reading now", value: num(lib.filter((e) => e.status === "CURRENT").length) },
			{ label: "chapters planned", value: num(planned) },
			{ label: "mean score", value: fixed(mean) },
			{ label: "standard deviation", value: fixed(sd) },
		],
		scores: Array.from(byScore, ([score, titles]) => ({ key: String(score), titles, chapters: 0, mean: score })).sort((p, q) => Number(p.key) - Number(q.key)),
		lengths,
		statuses: Array.from(statusCounts, ([status, count]) => ({ status, count })).sort((p, q) => q.count - p.count),
		genres: Array.from(genreCounts, ([genre, v]) => ({ genre, count: v.count, mean: meanAndDeviation(v.scores).mean }))
			.sort((p, q) => q.count - p.count || p.genre.localeCompare(q.genre))
			.slice(0, 12),
	};
}

// ---------- the notes timeline ----------

export type ChapterPoint = {
	chapter: number;
	count: number; // notes covering this chapter
	prev: number; // notes covering the chapter before
	started: number; // notes that begin here (the "volume" bars)
};

/**
 * One point per chapter: how many of your notes cover it. A note on ch. 3–5 counts for 3, 4 and 5.
 * Runs from ch. 1 to a little past your last note (or the manga's last chapter, if that comes first).
 */
export function chapterSeries(notes: NoteSpan[], totalChapters?: number | null): ChapterPoint[]
{
	if (notes.length === 0) return [];
	const last = Math.max(...notes.map((n) => Math.max(n.start, n.end)));
	const until = Math.min(last + 3, totalChapters && totalChapters >= last ? totalChapters : last + 3, 5000);
	const counts = new Array(until + 2).fill(0);
	const starts = new Array(until + 2).fill(0);
	for (const n of notes)
	{
		const from = Math.max(1, Math.floor(n.start));
		const to = Math.min(until, Math.floor(Math.max(n.start, n.end)));
		if (from <= until) starts[from]++;
		for (let c = from; c <= to; c++) counts[c]++;
	}
	const points: ChapterPoint[] = [];
	for (let c = 1; c <= until; c++) points.push({ chapter: c, count: counts[c], prev: counts[c - 1] ?? 0, started: starts[c] });
	return points;
}

export type SeriesSummary = { peak: ChapterPoint | null; covered: number; total: number; average: number; ups: number; downs: number };

export function seriesSummary(points: ChapterPoint[]): SeriesSummary
{
	const covered = points.filter((p) => p.count > 0).length;
	const peak = points.reduce<ChapterPoint | null>((best, p) => (!best || p.count > best.count ? p : best), null);
	return {
		peak: peak && peak.count > 0 ? peak : null,
		covered,
		total: points.length,
		average: points.length ? points.reduce((a, p) => a + p.count, 0) / points.length : 0,
		ups: points.filter((p) => p.count > p.prev).length,
		downs: points.filter((p) => p.count < p.prev).length,
	};
}

/** Manga you've written about, most notes first, with when you last wrote about each. */
export function notedManga(data: AnalyticsData): { mangaId: number; notes: number; last: string; media?: AnalyticsMedia }[]
{
	const media = new Map<number, AnalyticsMedia>(data.media.map((m) => [Number(m.id), m]));
	const byManga = new Map<number, { notes: number; last: string }>();
	data.notes.forEach((n) =>
	{
		const cur = byManga.get(n.mangaId);
		if (!cur) byManga.set(n.mangaId, { notes: 1, last: n.createdAt });
		else
		{
			cur.notes++;
			if (n.createdAt > cur.last) cur.last = n.createdAt;
		}
	});
	return Array.from(byManga, ([mangaId, v]) => ({ mangaId, ...v, media: media.get(mangaId) }))
		.sort((a, b) => b.notes - a.notes || (b.last > a.last ? 1 : -1));
}

// ---------- writing over time ----------

export type ChapterCell = { from: number; to: number; count: number };

/**
 * One cell per chapter, from the chapter series. Long series are grouped so there are at most
 * `maxCells` cells (e.g. ch. 1–5 in one cell); a group shows its busiest chapter's count.
 */
export function chapterCells(points: ChapterPoint[], maxCells = 240): ChapterCell[]
{
	const size = Math.max(1, Math.ceil(points.length / maxCells));
	const cells: ChapterCell[] = [];
	for (let i = 0; i < points.length; i += size)
	{
		const group = points.slice(i, i + size);
		cells.push({ from: group[0].chapter, to: group[group.length - 1].chapter, count: Math.max(...group.map((p) => p.count)) });
	}
	return cells;
}
