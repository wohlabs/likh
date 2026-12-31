// Your library — what you read, your lists, and the actions on them — loaded once and shared by
// the library page and the search (LibraryProvider wraps the app in app/_layout.tsx, above the theme redraw).
import { AuthContext } from "@/context/AuthContext";
import { ServerContext } from "@/context/ServerContext";
import { addToCustomList, createCustomList, deleteCustomList, favoriteManga, getCustomLists } from "@/services/custom_lists";
import { editList as editList_ } from "@/services/lists.service";
import { getLibraryMangaThumbnails, getMyListMangaIds, MangaProps } from "@/services/manga.service";
import { ICustomList } from "@/types/ICustomList";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export type Filter = "all" | "favorites" | "recent" | string; // string = a custom list id

function useLibraryState()
{
	const { isAvailable } = useContext(ServerContext);
	const { token } = useContext(AuthContext);
	const [libraryIds, setLibraryIds] = useState<number[]>([]);
	const [lists, setLists] = useState<ICustomList[]>([]);
	const [manga, setManga] = useState<Record<number, MangaProps>>({});
	const [loading, setLoading] = useState(true);
	const [failed, setFailed] = useState(false);
	const [retrying, setRetrying] = useState(false); // loading again after a failure; the error stays up until it works

	const favList = lists.find((l) => l.isFavorite);
	const customLists = useMemo(() => lists.filter((l) => !l.isFavorite), [lists]);
	const isInList = useCallback((list: ICustomList | undefined, id: number) => !!list?.manga?.some((m) => m.mangaId === id), []);
	const isFavorite = useCallback((id: number) => isInList(favList, id), [favList, isInList]);

	const currentToken = useRef(token);
	currentToken.current = token;

	const load = useCallback(async () =>
	{
		const startedWith = currentToken.current;
		setRetrying(true);
		const [idsResult, listsResult] = await Promise.all([getMyListMangaIds(), getCustomLists()]);
		if (currentToken.current !== startedWith) return; // logged out meanwhile: this answer is for the old login
		if (!idsResult.success)
		{
			// keep whatever was loaded before
			setFailed(true);
			setRetrying(false);
			setLoading(false);
			return;
		}
		const ids = idsResult.data.map(Number);
		const allLists = listsResult.success ? listsResult.data : [];
		// lists can hold manga that aren't in the library (e.g. AniList favorites), so fetch those covers too
		const wanted = Array.from(new Set([...ids, ...allLists.flatMap((l) => l.manga.map((m) => m.mangaId))]));
		const covers = await getLibraryMangaThumbnails(wanted);
		if (currentToken.current !== startedWith) return;
		const byId: Record<number, MangaProps> = {};
		if (covers.success) covers.data.forEach((m) => (byId[Number(m.id)] = m));
		setLibraryIds(ids);
		setLists(allLists);
		setManga(byId);
		setFailed(false);
		setRetrying(false);
		setLoading(false);
	}, []);

	// load for whoever is logged in; forget it all on log out
	useEffect(() =>
	{
		if (!token)
		{
			setLibraryIds([]);
			setLists([]);
			setManga({});
			setFailed(false);
			setLoading(true);
			return;
		}
		if (isAvailable) load();
	}, [isAvailable, token, load]);

	const refreshLists = useCallback(async () =>
	{
		const res = await getCustomLists();
		if (res.success) setLists(res.data);
	}, []);

	const toggleFavorite = useCallback(async (id: number) =>
	{
		const next = !isFavorite(id);
		setLists((prev) => prev.map((l) => l.isFavorite
			? { ...l, manga: next ? [...l.manga, { mangaId: id, addedAt: new Date() }] : l.manga.filter((m) => m.mangaId !== id) }
			: l));
		await favoriteManga(id, next);
		if (!favList) refreshLists(); // the server makes the favorites list on first use
	}, [isFavorite, favList, refreshLists]);

	const toggleList = useCallback(async (list: ICustomList, id: number) =>
	{
		const next = !isInList(list, id);
		setLists((prev) => prev.map((l) => l._id === list._id
			? { ...l, manga: next ? [...l.manga, { mangaId: id, addedAt: new Date() }] : l.manga.filter((m) => m.mangaId !== id) }
			: l));
		const res = await addToCustomList(list._id, id, next);
		if (!res.success) refreshLists();
	}, [isInList, refreshLists]);

	/** Returns the new list's id, or undefined if it failed. */
	const createList = useCallback(async (name: string, id?: number, description = "") =>
	{
		const res = await createCustomList(name, description, id !== undefined ? [id] : []);
		if (!res.success) return undefined;
		setLists((prev) => (prev.some((l) => l._id === res.data._id) ? prev : [...prev, res.data]));
		return res.data._id;
	}, []);

	const editList = useCallback(async (listId: string, data: { name?: string; description?: string }) =>
	{
		const res = await editList_(listId, data);
		if (res.success) setLists((prev) => prev.map((l) => (l._id === listId ? { ...l, ...data } : l)));
		return res.success;
	}, []);

	const deleteList = useCallback(async (listId: string) =>
	{
		const res = await deleteCustomList(listId);
		if (res.success) setLists((prev) => prev.filter((l) => l._id !== listId));
		return res.success;
	}, []);

	/** Manga ids for a chip, narrowed by a title search. */
	const idsFor = useCallback((filter: Filter, query = "") =>
	{
		let ids: number[];
		if (filter === "all") ids = libraryIds;
		else if (filter === "favorites") ids = favList?.manga.map((m) => m.mangaId) ?? [];
		else ids = lists.find((l) => l._id === filter)?.manga.map((m) => m.mangaId) ?? [];
		const q = query.trim().toLowerCase();
		return ids.filter((id) =>
		{
			const m = manga[id];
			if (!m) return false;
			if (!q) return true;
			return [m.title?.userPreferred, m.title?.english].some((s) => s?.toLowerCase().includes(q));
		});
	}, [libraryIds, favList, lists, manga]);

	return {
		libraryIds, lists, customLists, favList, manga, loading, failed, retrying,
		isFavorite, isInList, load, toggleFavorite, toggleList, createList, editList, deleteList, idsFor,
	};
}

type LibraryState = ReturnType<typeof useLibraryState>;
const LibraryContext = createContext<LibraryState | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode })
{
	const value = useLibraryState();
	return React.createElement(LibraryContext.Provider, { value }, children);
}

export function useLibrary(): LibraryState
{
	const lib = useContext(LibraryContext);
	if (!lib) throw new Error("useLibrary needs <LibraryProvider> above it");
	return lib;
}
