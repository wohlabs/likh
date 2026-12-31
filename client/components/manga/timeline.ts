// What the notes timeline says beside and between notes. Pure functions: no React, easy to test.
import { INoteEntry } from "@/types/INotes";

export type SortBy = "newest" | "chapter";
type Note = Pick<INoteEntry, "startChapter" | "endChapter" | "createdAt">;

const QUIET_DAYS = 7; // a break at least this long is pointed out
const QUIET_CHAPTERS = 10;

const endOf = (n: Note) => Math.max(n.startChapter, n.endChapter ?? n.startChapter);
const isWholeSeries = (n: Note) => n.startChapter == null || n.startChapter < 0;

/** the calendar day a note was written on, in local time (NaN if the date is broken) */
const dayOf = (n: Note) => new Date(n.createdAt).setHours(0, 0, 0, 0);

export type Mark = { big: string; small: string; year?: string };

/** The left side of a note: the day it was written, or the chapter it's about. */
export function markOf(note: Note, by: SortBy): Mark
{
	if (by === "chapter")
	{
		if (isWholeSeries(note)) return { big: "all", small: "series" };
		const end = endOf(note);
		return { big: String(note.startChapter), small: end > note.startChapter ? `to ${end}` : "ch." };
	}
	const d = new Date(note.createdAt);
	if (isNaN(d.getTime())) return { big: "–", small: "" };
	return {
		big: String(d.getDate()),
		small: d.toLocaleDateString(undefined, { month: "short" }),
		year: d.getFullYear() === new Date().getFullYear() ? undefined : String(d.getFullYear()),
	};
}

/** Notes from the same day (or on exactly the same chapters) share one mark. */
export function sameMark(a: Note, b: Note, by: SortBy)
{
	if (by === "newest") return dayOf(a) === dayOf(b);
	return isWholeSeries(a) ? isWholeSeries(b) : a.startChapter === b.startChapter && endOf(a) === endOf(b);
}

/**
 * The quiet stretch between note `i` and the next one, in words, or null if it's short.
 * `notes` are in the order shown, either way round. Needs all the notes: with some filtered out it would be wrong.
 */
export function gapAfter(notes: Note[], i: number, by: SortBy): string | null
{
	const a = notes[i], b = notes[i + 1];
	if (!b) return null;
	if (by === "newest")
	{
		const days = Math.round(Math.abs(dayOf(a) - dayOf(b)) / 86_400_000) - 1;
		return days >= QUIET_DAYS ? `${days} days without a note` : null;
	}
	if (isWholeSeries(a) || isWholeSeries(b)) return null;
	const up = b.startChapter >= a.startChapter;
	// an earlier note can reach past the one right before the gap (ch. 1–50, then ch. 3)
	const covered = Math.max(...(up ? notes.slice(0, i + 1) : notes.slice(i + 1)).map(endOf));
	const next = up ? b.startChapter : a.startChapter;
	return next - covered - 1 >= QUIET_CHAPTERS ? `no notes for ch. ${covered + 1}–${next - 1}` : null;
}
