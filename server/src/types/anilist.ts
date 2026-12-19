import { IUserMediaStatus } from '../models/user_media_status.model';

// What MEDIA_QUERY in routes/analytics.ts asks AniList for, per manga.
export interface AnilistMedia
{
	id: number;
	title: { userPreferred: string | null; english: string | null };
	coverImage: { medium: string | null } | null;
	chapters: number | null;
	volumes: number | null;
	format: string | null;
	genres: string[] | null;
	countryOfOrigin: string | null;
	startDate: { year: number | null } | null;
}

export interface AnilistPage<T>
{
	pageInfo: { hasNextPage: boolean };
	media: T[];
}

// Every AniList statistic is bucketed the same way: a key (score, length, status...) plus these numbers.
interface StatBucket
{
	count: number;
	chaptersRead: number;
	meanScore: number;
}

export interface AnilistMangaStatistics
{
	count: number;
	meanScore: number;
	standardDeviation: number;
	chaptersRead: number;
	volumesRead: number;
	scores: (StatBucket & { score: number })[];
	lengths: (StatBucket & { length: string | null })[];
	statuses: (StatBucket & { status: IUserMediaStatus })[];
	formats: (StatBucket & { format: string })[];
	countries: (StatBucket & { country: string })[];
	genres: (StatBucket & { genre: string })[];
}

export interface AnilistViewer
{
	id: number;
	name: string;
	mediaListOptions?: { scoreFormat: string | null };
	statistics?: { manga: AnilistMangaStatistics | null };
}

export interface AnilistPlanningCollection
{
	lists: { entries: { media: { chapters: number | null } | null }[] | null }[] | null;
}
