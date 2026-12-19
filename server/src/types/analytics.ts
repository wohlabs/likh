import { IUserMediaStatus } from '../models/user_media_status.model';
import { AnilistMangaStatistics, AnilistMedia } from './anilist';

export interface LibraryRow
{
	mangaId: number;
	status: IUserMediaStatus | null;
	score: number | null;
}

// a light summary of a note: which chapters it covers, not what it says
export interface NoteRow
{
	mangaId: number;
	start: number;
	end: number;
	createdAt: Date;
	tags: string[];
	images: number;
}

export interface AnilistStats
{
	name: string;
	scoreFormat: string | null;
	stats: AnilistMangaStatistics | null;
	chaptersPlanned: number | null;
}

// not linked -> null; otherwise the stats, or why there are none
export type AnilistStatsResult = AnilistStats | { expired: true } | { unavailable: true } | null;

export interface AnalyticsResponse
{
	library: LibraryRow[];
	notes: NoteRow[];
	media: AnilistMedia[];
	anilist: AnilistStatsResult;
}
