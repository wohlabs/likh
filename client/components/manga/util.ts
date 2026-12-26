import { getImageBase64WithOcr } from "@/components/util";
import { IUserMediaStatus } from "@/types/IManga";
import { INoteEntry } from "@/types/INotes";
import { useEffect, useState } from "react";

export const STATUSES: { value: IUserMediaStatus; label: string; icon: string }[] = [
	{ value: "CURRENT", label: "reading", icon: "book-open" },
	{ value: "PLANNING", label: "planning", icon: "bookmark" },
	{ value: "COMPLETED", label: "completed", icon: "check-circle" },
	{ value: "REPEATING", label: "rereading", icon: "rotate-cw" },
	{ value: "PAUSED", label: "paused", icon: "pause-circle" },
	{ value: "DROPPED", label: "dropped", icon: "x-circle" },
];

export const statusLabel = (s?: string) => STATUSES.find((x) => x.value === s)?.label;

/** AniList publication status → words. */
export const publicationLabel = (s?: string) =>
	({ RELEASING: "ongoing", FINISHED: "finished", NOT_YET_RELEASED: "not out yet", CANCELLED: "cancelled", HIATUS: "on hiatus" } as Record<string, string>)[s ?? ""];

/** "ch. 12", "ch. 12–14" or "whole series" (startChapter -1). */
export const chapterLabel = (note: Pick<INoteEntry, "startChapter" | "endChapter">) =>
{
	if (note.startChapter == null || note.startChapter < 0) return "whole series";
	if (note.endChapter && note.endChapter !== note.startChapter) return `ch. ${note.startChapter}–${note.endChapter}`;
	return `ch. ${note.startChapter}`;
};

export const shortDate = (iso: string) =>
{
	const d = new Date(iso);
	if (isNaN(d.getTime())) return "";
	const days = Math.floor((Date.now() - d.getTime()) / 86_400_000);
	if (days < 1) return "today";
	if (days === 1) return "yesterday";
	if (days < 7) return `${days} days ago`;
	return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
};

/** When a note was last changed, or null if that was the day it was written (a quick typo fix doesn't count). */
const editedDate = (note: { createdAt: string; modifiedAt?: string }) =>
{
	if (!note.modifiedAt) return null;
	const created = new Date(note.createdAt);
	const modified = new Date(note.modifiedAt);
	const editedLater = !isNaN(modified.getTime()) && modified > created && modified.toDateString() !== created.toDateString();
	return editedLater ? shortDate(note.modifiedAt) : null;
};

/**
 * The date line on a note card. Leads with when it was written (what "newest / oldest" sort by), then
 * "· edited dec 24" if it was changed on a later day. Sorted by "edited", the edit date leads instead,
 * so the date you see always matches the order: "edited dec 24 · written nov 30".
 */
export const noteDate = (note: { createdAt: string; modifiedAt?: string }, byEdited = false) =>
{
	const written = shortDate(note.createdAt);
	const edited = editedDate(note);
	if (!edited) return written;
	if (!written) return `edited ${edited}`;
	return byEdited ? `edited ${edited} · written ${written}` : `${written} · edited ${edited}`;
};

/** The date line in the note viewer: the same however the list is sorted. "edited dec 24 · created nov 30" */
export const noteViewerDate = (note: { createdAt: string; modifiedAt?: string }) =>
{
	const created = shortDate(note.createdAt);
	const edited = editedDate(note);
	return [edited && `edited ${edited}`, created && `created ${created}`].filter(Boolean).join(" · ");
};

const ENTITIES: Record<string, string> = {
	nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'",
	ldquo: "\u201C", rdquo: "\u201D", lsquo: "\u2018", rsquo: "\u2019", hellip: "\u2026",
	mdash: "\u2014", ndash: "\u2013", middot: "\u00B7", bull: "\u2022", deg: "\u00B0", times: "\u00D7",
};

/** "&rsquo;", "&#39;" or "&#x2019;" → the character. Unknown names are left as they were. */
function decodeEntity(whole: string, code: string)
{
	if (code[0] === "#")
	{
		const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
		return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : whole;
	}
	return ENTITIES[code.toLowerCase()] ?? whole;
}

export function htmlToPlainText(html: string)
{
	return html
		.replace(/\r\n/g, "\n")
		.replace(/<br\s*\/?>/gi, "\n")
		.replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n")
		.replace(/<[^>]+>/g, "")
		.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, decodeEntity)
		.replace(/\n\s*\n+/g, "\n\n")
		.replace(/[ \t]+\n/g, "\n")
		.trim();
}

// Note images are served by id; load them once per session.
const imageCache = new Map<string, Promise<string>>();
const loadImage = (id: string) =>
{
	if (!imageCache.has(id)) imageCache.set(id, getImageBase64WithOcr(id).then((r) => r.image).catch(() => ""));
	return imageCache.get(id)!;
};

/** Image data for a note's image ids ("" until loaded). Pass `limit` to load only the first few. */
export function useNoteImages(ids: string[], limit = Infinity)
{
	const wanted = ids.slice(0, limit);
	const key = wanted.join("|");
	const [images, setImages] = useState<string[]>(() => wanted.map(() => ""));
	useEffect(() =>
	{
		let live = true;
		const list = key ? key.split("|") : [];
		setImages(list.map(() => ""));
		list.forEach((id, i) => loadImage(id).then((img) => live && setImages((prev) => { const next = [...prev]; next[i] = img; return next; })));
		return () => { live = false; };
	}, [key]);
	return images;
}
