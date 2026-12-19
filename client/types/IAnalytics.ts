import { IUserMediaStatus } from "@/types/IManga";

// What GET /analytics returns.

export type AnalyticsMedia = {
	id: number;
	title: { userPreferred?: string; english?: string };
	coverImage?: { medium?: string };
	chapters?: number | null;
	volumes?: number | null;
	format?: string | null;
	genres?: string[];
	countryOfOrigin?: string | null;
	startDate?: { year?: number | null };
};

/** A note without its words: just where it sits. */
export type NoteSpan = { mangaId: number; start: number; end: number; createdAt: string; tags: string[]; images: number };

type Stat = { count: number; chaptersRead: number; meanScore: number };

export type AnilistMangaStats = {
	count: number;
	meanScore: number;
	standardDeviation: number;
	chaptersRead: number;
	volumesRead: number;
	scores: (Stat & { score: number })[];
	lengths: (Stat & { length: string | null })[];
	statuses: (Stat & { status: IUserMediaStatus })[];
	formats: (Stat & { format: string })[];
	countries: (Stat & { country: string })[];
	genres: (Stat & { genre: string })[];
};

export type AnilistAnalytics =
	| { expired: true }
	| { unavailable: true }
	| { name: string; scoreFormat: string | null; stats: AnilistMangaStats | null; chaptersPlanned: number | null };

export type AnalyticsData = {
	library: { mangaId: number; status: IUserMediaStatus | null; score: number | null }[];
	notes: NoteSpan[];
	media: AnalyticsMedia[];
	anilist: AnilistAnalytics | null;
};
