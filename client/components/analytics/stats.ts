// Turning GET /analytics into numbers and charts. Pure functions: no React, easy to test.
import { AnalyticsData, AnalyticsMedia, NoteSpan } from "@/types/IAnalytics";
import { IUserMediaStatus } from "@/types/IManga";

export type Tile = { label: string; value: string; hint?: string };
export type Overview = {
	source: "anilist" | "likh";
	tiles: Tile[];
	statuses: { status: IUserMediaStatus | "NONE"; count: number }[];
	genres: { genre: string; count: number; mean: number }[];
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

/** A note on the whole series is saved with chapter -1. */
export const isWholeSeries = (n: NoteSpan): boolean => n.start == null || n.start < 0;

/** Every chapter any note touches, per manga: a note on ch. 3–5 covers 3, 4 and 5; one on the whole series covers none. */
export function chaptersNoted(notes: NoteSpan[]): number
{
	const seen = new Set<string>();
	for (const n of notes.filter((x) => !isWholeSeries(x)))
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
		tiles: [
			{ label: "total manga", value: num(s.count) },
			{ label: "chapters read", value: num(s.chaptersRead) },
			{ label: "volumes read", value: num(s.volumesRead) },
			{ label: "chapters planned", value: planned == null ? "–" : num(planned) },
			{ label: "mean score", value: fixed(s.meanScore) },
			{ label: "standard deviation", value: fixed(s.standardDeviation) },
		],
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
		tiles: [
			{ label: "total manga", value: num(lib.length) },
			{ label: "completed", value: num(completed) },
			{ label: "reading now", value: num(lib.filter((e) => e.status === "CURRENT").length) },
			{ label: "chapters planned", value: num(planned) },
			{ label: "mean score", value: fixed(mean) },
			{ label: "standard deviation", value: fixed(sd) },
		],
		statuses: Array.from(statusCounts, ([status, count]) => ({ status, count })).sort((p, q) => q.count - p.count),
		genres: Array.from(genreCounts, ([genre, v]) => ({ genre, count: v.count, mean: meanAndDeviation(v.scores).mean }))
			.sort((p, q) => q.count - p.count || p.genre.localeCompare(q.genre))
			.slice(0, 12),
	};
}

// ---------- notes by chapter ----------

export type ChapterPoint = { chapter: number; count: number }; // count: notes covering this chapter

/**
 * One point per chapter: how many of your notes cover it. A note on ch. 3–5 counts for 3, 4 and 5.
 * Runs from ch. 1 (or a ch. 0 you wrote about) to a little past your last note (or the manga's last chapter, if that comes first).
 */
export function chapterSeries(all: NoteSpan[], totalChapters?: number | null): ChapterPoint[]
{
	const notes = all.filter((n) => !isWholeSeries(n));
	if (notes.length === 0) return [];
	const last = Math.max(...notes.map((n) => Math.max(n.start, n.end)));
	const until = Math.min(last + 3, totalChapters && totalChapters >= last ? totalChapters : last + 3, 5000);
	const first = notes.some((n) => n.start < 1) ? 0 : 1;
	const counts = new Array(until + 2).fill(0);
	for (const n of notes)
	{
		const from = Math.max(first, Math.floor(n.start));
		const to = Math.min(until, Math.floor(Math.max(n.start, n.end)));
		for (let c = from; c <= to; c++) counts[c]++;
	}
	const points: ChapterPoint[] = [];
	for (let c = first; c <= until; c++) points.push({ chapter: c, count: counts[c] });
	return points;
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
