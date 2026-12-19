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

export function htmlToPlainText(html: string)
{
	return html
		.replace(/\r\n/g, "\n")
		.replace(/<br\s*\/?>/gi, "\n")
		.replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n")
		.replace(/<[^>]+>/g, "")
		.replace(/&nbsp;/gi, " ")
		.replace(/&amp;/gi, "&")
		.replace(/&lt;/gi, "<")
		.replace(/&gt;/gi, ">")
		.replace(/&quot;/gi, '"')
		.replace(/&#39;/gi, "'")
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
