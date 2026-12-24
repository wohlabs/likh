// "recent" (#79): your library ordered by your latest note, with the chapter you got to.
// Shown as the "recent" chip and shelf in the library, and in search before you type.
// Built from GET /analytics (note dates and chapters), so no extra endpoint. One copy is shared by every
// screen; it's fetched again when it's over a minute old, after a note is saved or deleted, or for another user.
import { AuthContext } from "@/context/AuthContext";
import { getAnalytics } from "@/services/analytics.service";
import { queryClient } from "@/services/queryClient";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useContext } from "react";

export type RecentInfo = {
	chapter: number; // highest chapter noted. if chapter == -1, there's no notes with chapter attached, aka "whole series"
	at: string; // createdAt of the latest note; In ISO format
};

const KEY = "recent";
const NONE: Record<number, RecentInfo> = {};
const time = (iso: string) => new Date(iso).getTime();

/** A note was saved or deleted: the next screen that asks fetches again. */
export const markRecentStale = () => queryClient.invalidateQueries({ queryKey: [KEY] });

async function fetchRecent()
{
	const res = await getAnalytics();
	if (!res.success) throw new Error(res.error);
	const info: Record<number, RecentInfo> = {};
	for (const note of res.data.notes)
	{
		const curr = info[note.mangaId];
		const chapter = Math.max(note.start ?? -1, note.end ?? -1); // -1: a note with no chapter
		if (!curr)
		{
			info[note.mangaId] = { chapter: chapter, at: note.createdAt };
		}
		else
		{
			if (time(note.createdAt) > time(curr.at)) curr.at = note.createdAt;
			if (chapter > curr.chapter) curr.chapter = chapter;
		}
	}
	return info;
}

export function useRecent(libraryIds: number[])
{
	const { username } = useContext(AuthContext);
	const { data: info = NONE } = useQuery({
		queryKey: [KEY, username],
		queryFn: fetchRecent,
		enabled: !!username,
		staleTime: 60_000,
	});

	// fetch again only if it's gone stale: for screens that catch up when focused or opened
	const reload = useCallback(() =>
	{
		queryClient.refetchQueries({ queryKey: [KEY, username], stale: true });
	}, [username]);

	// library manga that have a note, newest note first
	const ids = libraryIds.filter((id) => info[id])
						  .sort((a, b) => time(info[b].at) - time(info[a].at));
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
