// In-memory fake of the likh server for mock mode. State resets on page reload.
import { ICustomList } from "@/types/ICustomList";
import { IUserMediaEntry } from "@/types/IManga";
import {
	FALLBACK_MANGA,
	LIBRARY_IDS,
	MOCK_SUMMARY,
	MOCK_TOKEN,
	MOCK_USERNAME,
	panelSvg,
	placeholderCover,
	seedLists,
	seedMediaEntries,
	seedNotes,
} from "./fixtures";

const ANILIST_URL = "https://graphql.anilist.co";

const MOCK_EXPIRED_ANILIST = "mock-expired-anilist-token"; // log in as "expired" to get this one
const MOCK_ANILIST = "mock-anilist-token"; // log in as "anilist" to see stats from a linked AniList

const db = {
	library: [...LIBRARY_IDS],
	notes: seedNotes(),
	lists: seedLists() as ICustomList[],
	media: seedMediaEntries() as Record<number, IUserMediaEntry>,
	settings: { allowsAdultContent: false } as Record<string, unknown>,
	nextId: 100,
	waitlist: [] as Record<string, unknown>[],
};

export type MockResponse = { status: number; data?: unknown; headers?: Record<string, string> };

// copy the data like a real network would, so the app never holds the mock's own arrays
// (it did: a new list was pushed into the array the app had in state, then added again = shown twice)
const ok = (data?: unknown): MockResponse => ({ status: 200, data: data === undefined ? undefined : JSON.parse(JSON.stringify(data)) });
const notFound = (): MockResponse => ({ status: 404, data: { error: "Not found (mock)" } });
const newId = () => `mock${db.nextId++}`;

// ---------- AniList (real public API, with offline fallback) ----------

const anilist = async (query: string, variables: Record<string, unknown> = {}) =>
{
	const res = await fetchImpl(ANILIST_URL, {
		method: "POST",
		headers: { "Content-Type": "application/json", Accept: "application/json" },
		body: JSON.stringify({ query, variables }),
	});
	if (!res.ok) throw new Error(`AniList ${res.status}`);
	return res.json();
};

const fallbackMedia = (ids: number[]) =>
	ids
		.filter((id) => FALLBACK_MANGA[id])
		.map((id) => ({
			id,
			title: { english: FALLBACK_MANGA[id].title, userPreferred: FALLBACK_MANGA[id].title },
			coverImage: { large: placeholderCover(FALLBACK_MANGA[id].title), medium: placeholderCover(FALLBACK_MANGA[id].title) },
		}));

const anilistProxy = async (body: { query: string; variables?: Record<string, unknown> }) =>
{
	try
	{
		return ok(await anilist(body.query, body.variables));
	}
	catch
	{
		const ids = (body.variables?.ids as number[] | undefined) ?? Object.keys(FALLBACK_MANGA).map(Number);
		return ok({ data: { Page: { pageInfo: { hasNextPage: false }, media: fallbackMedia(ids) } } });
	}
};

const MEDIA_QUERY = `query ($id: Int) { Media(id: $id, type: MANGA) {
	id title { userPreferred english } coverImage { large medium } description genres chapters volumes status } }`;

const mangaDetails = async (id: number) =>
{
	try
	{
		const m = (await anilist(MEDIA_QUERY, { id })).data.Media;
		return ok({ ...m, id: String(m.id), mangaId: m.id });
	}
	catch
	{
		const f = FALLBACK_MANGA[id];
		if (!f) return notFound();
		return ok({
			id: String(id),
			mangaId: id,
			title: { english: f.title, userPreferred: f.title },
			coverImage: { large: placeholderCover(f.title) },
			description: "Offline placeholder description. Connect to the internet to load real AniList data.",
			genres: f.genres,
			chapters: f.chapters,
			status: f.status,
		});
	}
};

const SEARCH_QUERY = `query ($search: String, $page: Int, $perPage: Int) { Page(page: $page, perPage: $perPage) {
	pageInfo { hasNextPage total } media(search: $search, type: MANGA, isAdult: false) { id title { userPreferred english } coverImage { large } } } }`;

const searchManga = async (query: string, page: number, pageSize: number) =>
{
	try
	{
		const p = (await anilist(SEARCH_QUERY, { search: query || undefined, page, perPage: pageSize })).data.Page;
		return {
			items: p.media.map((m: any) => ({ ...m, inLibrary: db.library.includes(m.id) })),
			total: p.pageInfo.total ?? p.media.length,
			hasMore: p.pageInfo.hasNextPage,
		};
	}
	catch
	{
		const items = fallbackMedia(db.library)
			.filter((m) => m.title.english.toLowerCase().includes(query.toLowerCase()))
			.map((m) => ({ ...m, inLibrary: true }));
		return { items, total: items.length, hasMore: false };
	}
};

// ---------- profile ----------

const store = () => (typeof localStorage !== "undefined" ? localStorage : null);

const profile = async (m: string, path: string, data: Record<string, any>): Promise<MockResponse> =>
{
	const ls = store();
	const current = () => ({ id: "mock-user", username: ls?.getItem("username") || MOCK_USERNAME, avatar: ls?.getItem("mock_avatar_id") || null });
	if (path === "/users/me" && m === "PATCH")
	{
		const name = String(data.username ?? "").trim().toLowerCase();
		if (!/^[a-z0-9._-]{3,24}$/.test(name)) return { status: 400, data: { error: "Usernames are 3–24 characters: letters, numbers, dots, dashes and underscores." } };
		if (name === "taken") return { status: 409, data: { error: "That username is taken." } };
		return ok({ ...current(), username: name });
	}
	if (path === "/users/me/avatar" && m === "POST")
	{
		const file = data.avatar as Blob | undefined;
		if (!file || typeof FileReader === "undefined") return { status: 400, data: { error: "Pick a JPEG, PNG, WebP or GIF picture." } };
		const dataUrl = await new Promise<string>((resolve) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.readAsDataURL(file); });
		const id = `mock-avatar-${Date.now()}`;
		ls?.setItem("mock_avatar_data", dataUrl);
		ls?.setItem("mock_avatar_id", id);
		return ok({ ...current(), avatar: id });
	}
	if (path === "/users/me/avatar" && m === "DELETE")
	{
		ls?.removeItem("mock_avatar_data");
		ls?.removeItem("mock_avatar_id");
		return ok({ ...current(), avatar: null });
	}
	return ok(current());
};

// ---------- stats ----------

const ANALYTICS_MEDIA_QUERY = `query ($ids: [Int], $page: Int) { Page(page: $page, perPage: 50) { pageInfo { hasNextPage }
	media(id_in: $ids, type: MANGA) { id title { userPreferred english } coverImage { medium } chapters volumes format genres countryOfOrigin startDate { year } } } }`;

// what a linked AniList account's statistics look like (scores on a 1–10 scale)
const MOCK_ANILIST_STATS = {
	name: "ria",
	scoreFormat: "POINT_10",
	chaptersPlanned: 1840,
	stats: {
		count: 64, meanScore: 78.4, standardDeviation: 9.6, chaptersRead: 6123, volumesRead: 412,
		scores: [[4, 1, 12], [5, 2, 60], [6, 4, 210], [7, 11, 980], [8, 19, 1820], [9, 15, 1900], [10, 6, 1141]]
			.map(([score, count, chaptersRead]) => ({ score, count, chaptersRead, meanScore: score * 10 })),
		lengths: [["1-9", 3, 21, 72], ["10-49", 14, 402, 74], ["50-99", 17, 1180, 77], ["100-199", 15, 1960, 81], ["200+", 9, 2560, 85], [null, 6, 0, 0]]
			.map(([length, count, chaptersRead, meanScore]) => ({ length, count, chaptersRead, meanScore })),
		statuses: [["COMPLETED", 31], ["CURRENT", 12], ["PLANNING", 14], ["PAUSED", 4], ["DROPPED", 3]]
			.map(([status, count]) => ({ status, count, chaptersRead: 0, meanScore: 0 })),
		formats: [{ format: "MANGA", count: 58, chaptersRead: 5900, meanScore: 78 }],
		countries: [{ country: "JP", count: 58, chaptersRead: 5900, meanScore: 78 }],
		genres: [["Action", 34, 79], ["Drama", 29, 82], ["Adventure", 21, 80], ["Fantasy", 19, 78], ["Psychological", 12, 84], ["Mystery", 10, 83], ["Romance", 9, 71], ["Comedy", 8, 70]]
			.map(([genre, count, meanScore]) => ({ genre, count, chaptersRead: 0, meanScore })),
	},
};

const analytics = async (): Promise<MockResponse> =>
{
	const ids = Array.from(new Set([...db.library, ...db.notes.map((n) => n.mangaId)]));
	let media: unknown[];
	try
	{
		media = (await anilist(ANALYTICS_MEDIA_QUERY, { ids, page: 1 })).data.Page.media;
	}
	catch
	{
		media = ids.filter((id) => FALLBACK_MANGA[id]).map((id) => ({
			id, title: { english: FALLBACK_MANGA[id].title }, chapters: FALLBACK_MANGA[id].chapters ?? null, genres: FALLBACK_MANGA[id].genres,
		}));
	}
	const saved = typeof localStorage !== "undefined" ? localStorage.getItem("anilist_token") : null;
	return ok({
		library: db.library.map((mangaId) => ({ mangaId, status: db.media[mangaId]?.status ?? null, score: db.media[mangaId]?.score ?? null })),
		notes: db.notes.map((n) => ({ mangaId: n.mangaId, start: n.startChapter, end: n.endChapter ?? n.startChapter, createdAt: n.createdAt, tags: n.tags, images: n.images.length })),
		media,
		anilist: saved === MOCK_EXPIRED_ANILIST ? { expired: true } : saved === MOCK_ANILIST ? MOCK_ANILIST_STATS : null,
	});
};

// ---------- likh endpoints ----------

const matches = (text: string | undefined, q: string) => (text ?? "").toLowerCase().includes(q.toLowerCase());

const searchLocal = (category: "notes" | "lists", q: string) =>
	category === "notes"
		? db.notes
			.filter((n) => matches(n.text, q) || n.tags.some((t) => matches(t, q)))
			.map((n) => ({ id: n.id, mangaId: n.mangaId, text: n.text, startChapter: n.startChapter, endChapter: n.endChapter, createdAt: n.createdAt }))
		: db.lists
			.filter((l) => matches(l.name, q))
			.map((l) => ({ id: l._id, name: l.name, mangaIds: l.manga.map((m) => m.mangaId), isFavorite: l.isFavorite }));

const formToObject = (body: unknown): Record<string, any> =>
{
	if (typeof FormData !== "undefined" && body instanceof FormData)
	{
		const out: Record<string, any> = { tags: [] as string[], imageCount: 0 };
		body.forEach((value, key) =>
		{
			if (key === "tags[]") out.tags.push(value);
			else if (key === "images") out.imageCount++;
			else out[key] = value;
		});
		return out;
	}
	if (typeof body === "string")
	{
		try { return JSON.parse(body); }
		catch { return {}; }
	}
	return (body as Record<string, any>) ?? {};
};

export async function handle(method: string, rawUrl: string, body?: unknown): Promise<MockResponse>
{
	const url = new URL(rawUrl, "http://mock.local");
	const path = url.pathname.replace(/\/+$/, "") || "/";
	const q = url.searchParams;
	const m = method.toUpperCase();
	const seg = path.split("/").filter(Boolean);
	const data = formToObject(body);

	// health check used by ServerContext
	if (path === "/" && m === "GET") return ok("likh mock server");

	// users
	// Any username/password logs in, except these, which return the real server's errors:
	//   username "nobody" → user not found · password "wrong" → incorrect password · sign up as "taken" → already exists
	if (path === "/users/login" && m === "POST")
	{
		const name = String(data.username ?? "").toLowerCase();
		if (name === "nobody") return { status: 400, data: { error: "User not found" } };
		if (data.password === "wrong") return { status: 400, data: { error: "Incorrect password" } };
		// log in as "expired" to see the "relink anilist" prompt
		const anilistToken = name === "expired" ? MOCK_EXPIRED_ANILIST : name === "anilist" ? MOCK_ANILIST : "";
		return ok({ token: MOCK_TOKEN, username: name || MOCK_USERNAME, anilist_token: anilistToken });
	}
	if (path === "/users" && m === "POST")
	{
		if (String(data.username ?? "").toLowerCase() === "taken") return { status: 400, data: { error: "User already exists" } };
		return { status: 201, data: { message: "User registered successfully" } };
	}
	// profile: the mock keeps your name and picture in localStorage so they survive a reload
	if (path === "/users/me" || path === "/users/me/avatar") return profile(m, path, data);
	if (path === "/users/me/settings") return m === "PUT" ? (Object.assign(db.settings, data), ok(db.settings)) : ok(db.settings);
	if (path === "/users/me/anilist/link") return ok({});
	if (path === "/users/me/anilist/status")
	{
		// the mock forgets everything on reload, so go by the token the app saved
		const saved = typeof localStorage !== "undefined" ? localStorage.getItem("anilist_token") : null;
		return ok(saved === MOCK_EXPIRED_ANILIST ? { linked: true, valid: false } : saved ? { linked: true, valid: true } : { linked: false });
	}
	if (path === "/users/me/manga")
	{
		if (m === "POST" && !db.library.includes(Number(data.mangaId))) db.library.unshift(Number(data.mangaId));
		return ok(db.library.map(String));
	}

	// stats page
	if (path === "/analytics" && m === "GET") return analytics();

	// waitlist (sign up as "taken@example.com" to see a server error)
	if (path === "/waitlist" && m === "POST")
	{
		const email = String(data.email ?? "").trim().toLowerCase();
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { status: 400, data: { error: "That email doesn’t look right." } };
		if (email === "taken@example.com") return { status: 500, data: { error: "Something went wrong. Please try again." } };
		db.waitlist.push({ ...data, email });
		return { status: 201, data: { ok: true } };
	}

	// anilist proxy + manga details
	if (path === "/anilist" && m === "POST") return anilistProxy(data as any);
	if (seg[0] === "manga" && seg[1]) return mangaDetails(Number(seg[1]));

	// notes
	if (path === "/notes/summary") return ok(MOCK_SUMMARY);
	if (path === "/notes/ocr") return ok([""]);
	if (path === "/notes" && m === "GET") return ok(db.notes.filter((n) => n.mangaId === Number(q.get("mangaId"))));
	if (path === "/notes" && m === "POST")
	{
		const id = newId();
		const images = Array.from({ length: data.imageCount ?? 0 }, () => "img1");
		const n = {
			_id: id, id, mangaId: Number(data.mangaId), text: data.text, tags: data.tags ?? [],
			startChapter: Number(data.startChapter) || 1, endChapter: data.endChapter ? Number(data.endChapter) : undefined,
			images, ocrText: images.map(() => ""), fromAnilist: false,
			createdAt: new Date().toISOString(), modifiedAt: new Date().toISOString(),
		};
		db.notes.unshift(n);
		return ok(n);
	}
	if (seg[0] === "notes" && seg[1])
	{
		const n = db.notes.find((x) => x.id === seg[1]);
		if (!n) return notFound();
		if (m === "GET") return ok(n);
		if (m === "DELETE") { db.notes = db.notes.filter((x) => x !== n); return { status: 204 }; }
		if (m === "PATCH")
		{
			if (data.text !== undefined) n.text = data.text;
			if (data.startChapter) n.startChapter = Number(data.startChapter);
			n.endChapter = data.endChapter ? Number(data.endChapter) : undefined;
			if (data.tags) n.tags = data.tags;
			const deleted: string[] = data.deletedImageIds ? JSON.parse(data.deletedImageIds) : [];
			n.images = [...n.images.filter((img) => !deleted.includes(img)), ...Array.from({ length: data.imageCount ?? 0 }, () => "img1")];
			n.ocrText = n.images.map(() => "");
			n.modifiedAt = new Date().toISOString();
			return ok(n);
		}
		return ok(n);
	}

	// images (note attachments, and your profile picture)
	if (seg[0] === "images" && seg[1]?.startsWith("mock-avatar"))
	{
		const dataUrl = store()?.getItem("mock_avatar_data");
		if (!dataUrl) return notFound();
		const blob = await (await fetchImpl(dataUrl)).blob();
		return { status: 200, data: blob, headers: { "content-type": blob.type, "x-ocr-text": "" } };
	}
	if (seg[0] === "images")
	{
		const svg = panelSvg(`panel ${seg[1]}`);
		const blob = typeof Blob !== "undefined" ? new Blob([svg], { type: "image/svg+xml" }) : svg;
		return { status: 200, data: blob, headers: { "content-type": "image/svg+xml", "x-ocr-text": "" } };
	}

	// custom lists
	if (path === "/custom-lists" && m === "GET")
	{
		const mangaId = q.get("mangaId");
		const inTheList = q.get("inTheList");
		if (mangaId && inTheList !== null)
		{
			const want = inTheList === "true";
			return ok(db.lists.filter((l) => l.manga.some((x) => x.mangaId === Number(mangaId)) === want));
		}
		return ok(db.lists);
	}
	if (path === "/custom-lists" && m === "POST")
	{
		const list: ICustomList = {
			_id: newId(), name: data.name, description: data.description ?? "", isFavorite: false,
			manga: (data.initMangaIds ?? []).map((mangaId: number) => ({ mangaId, addedAt: new Date() })),
		};
		db.lists.push(list);
		return ok(list);
	}
	if (path === "/custom-lists/favorite/manga" && m === "POST")
	{
		const fav = db.lists.find((l) => l.isFavorite)!;
		fav.manga = fav.manga.filter((x) => x.mangaId !== data.mangaId);
		if (data.isFav) fav.manga.push({ mangaId: data.mangaId, addedAt: new Date() });
		return ok();
	}
	if (seg[0] === "custom-lists" && seg[1])
	{
		const list = db.lists.find((l) => l._id === seg[1]);
		if (!list) return notFound();
		if (seg[2] === "manga" && m === "POST")
		{
			list.manga = list.manga.filter((x) => x.mangaId !== data.mangaId);
			if (data.isIncluded) list.manga.push({ mangaId: data.mangaId, addedAt: new Date() });
			return ok();
		}
		if (m === "DELETE") { db.lists = db.lists.filter((l) => l !== list); return ok(); }
		if (m === "PATCH") { Object.assign(list, data); return ok(); }
		return ok(list);
	}

	// reading status
	if (path === "/media-entry")
	{
		const mangaId = Number(q.get("mangaId"));
		if (m === "POST")
		{
			db.media[mangaId] = { id: db.media[mangaId]?.id ?? newId(), mangaId, status: data.status, score: data.score ?? 0 };
		}
		return ok(db.media[mangaId] ?? null);
	}

	// search
	if (path === "/search" && m === "GET")
	{
		const query = q.get("query") ?? "";
		return ok({ manga: (await searchManga(query, 1, 10)).items, notes: searchLocal("notes", query), lists: searchLocal("lists", query) });
	}
	if (seg[0] === "search" && seg[1])
	{
		const query = q.get("query") ?? "";
		const page = Number(q.get("page") ?? 1);
		const pageSize = Number(q.get("pageSize") ?? 20);
		if (seg[1] === "manga")
		{
			const r = await searchManga(query, page, pageSize);
			return ok({ ...r, page, pageSize });
		}
		const all = searchLocal(seg[1] as "notes" | "lists", query);
		const items = all.slice((page - 1) * pageSize, page * pageSize);
		return ok({ items, total: all.length, page, pageSize, hasMore: page * pageSize < all.length });
	}

	console.warn(`[mock] unhandled ${m} ${path}`);
	return { status: 501, data: { error: `Mock has no handler for ${m} ${path}` } };
}

// The real fetch, captured before install() wraps it.
let fetchImpl: typeof fetch = (...args) => fetch(...args);
export const setFetchImpl = (f: typeof fetch) => { fetchImpl = f; };
