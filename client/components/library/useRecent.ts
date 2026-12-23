// "recent" (#79): your library ordered by your latest note, with the chapter you got to.
// Shown as the "recent" chip and shelf in the library, and in search before you type.
// Built from GET /analytics (note dates and chapters), so no extra endpoint. One copy is shared by every
// screen; it's fetched again when it's over a minute old, after a note is saved or deleted, or for another user.
import { AuthContext } from "@/context/AuthContext";
import { getAnalytics } from "@/services/analytics.service";
import { useCallback, useContext, useEffect, useState } from "react";

export type RecentInfo = {
	chapter: number; // highest chapter noted. if chapter == -1, there's no notes with chapter attached, aka "whole series"
	at: string; // createdAt of the latest note; In ISO format
};

const FRESH_MS = 60_000;
let cache: { user: string; at: number; info: Record<number, RecentInfo> } | null = null;
let loading: string | null = null; // the user a fetch is running for
const listeners = new Set<() => void>();
const NONE: Record<number, RecentInfo> = {};

/** A note was saved or deleted: the next screen that asks fetches again. */
export function markRecentStale()
{
	if (cache) cache.at = 0;
}

async function refresh(user: string)
{
	if (loading === user) return;
	loading = user;
	const res = await getAnalytics();
	loading = null;
	if (!res.success || !res.data) return;
	const info: Record<number, RecentInfo> = {};
	for (const note of res.data.notes)
	{
		const cur = info[note.mangaId];
		const chapter = Math.max(note.start ?? -1, note.end ?? -1); // -1: a note with no chapter
		if (!cur) info[note.mangaId] = { chapter: chapter, at: note.createdAt };
		else
		{
			if (note.createdAt > cur.at) cur.at = note.createdAt;
			if (chapter > cur.chapter) cur.chapter = chapter;
		}
	}
	cache = { user, at: Date.now(), info };
	listeners.forEach((l) => l());
}

export function useRecent(libraryIds: number[])
{
	const { username } = useContext(AuthContext);
	const [, rerender] = useState(0);
	useEffect(() =>
	{
		const l = () => rerender((n) => n + 1);
		listeners.add(l);
		return () => { listeners.delete(l); };
	}, []);

	const reload = useCallback(() =>
	{
		if (!username) return;
		if (!cache || cache.user !== username || Date.now() - cache.at > FRESH_MS) refresh(username);
	}, [username]);
	useEffect(reload, [reload]);

	const info = cache && cache.user === username ? cache.info : NONE;
	const ids = libraryIds.filter((id) => info[id]).sort((a, b) => (info[b].at > info[a].at ? 1 : info[b].at < info[a].at ? -1 : 0));
	return { ids, info, reload };
}

export function ago(iso: string)
{
	const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
	if (days <= 0) return "today";
	if (days === 1) return "yesterday";
	if (days < 7) return `${days}d ago`;
	if (days < 30) return `${Math.floor(days / 7)}w ago`;
	if (days < 365) return `${Math.floor(days / 30)}mo ago`;
	return `${Math.floor(days / 365)}y ago`;
}

/** "ch. 41 · 2d ago", or just "2d ago" when its notes have no chapter */
export const recentCaption = (info?: RecentInfo) => (!info ? "" : info.chapter >= 0 ? `ch. ${info.chapter} · ${ago(info.at)}` : ago(info.at));
