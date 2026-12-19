// GET /analytics — everything the stats page needs in one read-only call:
// your library (status + score), a light summary of every note (chapters, not text), what AniList knows
// about each manga (chapters, genres, format…), and — when AniList is linked — your AniList statistics.
import express, { Request, Response, Router } from 'express';
import AuthenticateMiddleware from '../middleware/Authentication';
import { Note } from '../models/note.model';
import { User } from '../models/user.model';
import { UserMediaEntry } from '../models/user_media_status.model';
import { anilistAuthenticatedRequest, AnilistInvalidTokenError, anilistRequest, getErrorMessage, usableAnilistToken } from '../Utility';
import { AnalyticsResponse, AnilistStatsResult, LibraryRow, NoteRow } from '../types/analytics';
import { AnilistMedia, AnilistPage, AnilistPlanningCollection, AnilistViewer } from '../types/anilist';
import { getMangaInLibrary } from './users';

const router: Router = Router();

const MEDIA_QUERY = `
	query ($ids: [Int], $page: Int) {
		Page(page: $page, perPage: 50) {
			pageInfo { hasNextPage }
			media(id_in: $ids, type: MANGA) {
				id
				title { userPreferred english }
				coverImage { medium }
				chapters
				volumes
				format
				genres
				countryOfOrigin
				startDate { year }
			}
		}
	}
`;

const VIEWER_STATS_QUERY = `
	query {
		Viewer {
			id
			name
			mediaListOptions { scoreFormat }
			statistics {
				manga {
					count
					meanScore
					standardDeviation
					chaptersRead
					volumesRead
					scores(sort: MEAN_SCORE_DESC) { score count chaptersRead meanScore }
					lengths(sort: KEY_ASC) { length count chaptersRead meanScore }
					statuses { status count chaptersRead meanScore }
					formats { format count chaptersRead meanScore }
					countries { country count chaptersRead meanScore }
					genres(limit: 12, sort: COUNT_DESC) { genre count chaptersRead meanScore }
				}
			}
		}
	}
`;

// chapters you plan to read = the chapter counts of everything on your planning list
const PLANNING_QUERY = `
	query ($userId: Int) {
		MediaListCollection(userId: $userId, type: MANGA, status: PLANNING) {
			lists { entries { media { chapters } } }
		}
	}
`;

async function mediaFor(ids: number[]): Promise<AnilistMedia[]>
{
	const media: AnilistMedia[] = [];
	if (ids.length === 0) return media;
	for (let page = 1; page < 40; page++)
	{
		const result = await anilistRequest(MEDIA_QUERY, { ids, page }, 24 * 3600);
		const data: AnilistPage<AnilistMedia> | undefined = result?.data?.Page;
		media.push(...(data?.media ?? []));
		if (!data?.pageInfo?.hasNextPage) break;
	}
	return media;
}

async function anilistStats(token: string | undefined): Promise<AnilistStatsResult>
{
	if (!token) return null;
	try
	{
		const viewer: AnilistViewer | undefined = (await anilistAuthenticatedRequest(VIEWER_STATS_QUERY, {}, token, 3600))?.data?.Viewer;
		if (!viewer) return null;
		let numberOfChaptersPlanned: number | null = null;
		try
		{
			const planning = await anilistAuthenticatedRequest(PLANNING_QUERY, { userId: viewer.id }, token, 3600);
			const collection: AnilistPlanningCollection | undefined = planning?.data?.MediaListCollection;
			numberOfChaptersPlanned = (collection?.lists ?? [])
				.flatMap((list) => list.entries ?? [])
				.reduce((sum, entry) => sum + (entry.media?.chapters ?? 0), 0);
		}
		catch (err)
		{
			console.error("Could not read the AniList planning list:", getErrorMessage(err));
		}
		return {
			name: viewer.name,
			scoreFormat: viewer.mediaListOptions?.scoreFormat ?? null,
			stats: viewer.statistics?.manga ?? null,
			chaptersPlanned: numberOfChaptersPlanned,
		};
	}
	catch (err)
	{
		if (err instanceof AnilistInvalidTokenError) return { expired: true };
		console.error("Could not read AniList statistics:", getErrorMessage(err));
		return { unavailable: true };
	}
}

router.get('/', AuthenticateMiddleware, async (req: Request, res: Response) =>
{
	const userId = req.user?.id;
	if (!userId) return res.sendStatus(401);
	try
	{
		const user = await User.findById(userId);
		if (!user) return res.sendStatus(404);
		const token = usableAnilistToken(user.anilist_token);

		const [libraryIds, entries, notes, anilist] = await Promise.all([
			getMangaInLibrary(userId),
			UserMediaEntry.find({ userId }).select('mangaId status score').lean(),
			Note.find({ userId }).select('mangaId startChapter endChapter createdAt tags images').lean(),
			anilistStats(token),
		]);

		const byManga = new Map(entries.map((entry) => [entry.mangaId, entry]));
		const library: LibraryRow[] = libraryIds.map((mangaId) => ({
			mangaId,
			status: byManga.get(mangaId)?.status ?? null,
			score: byManga.get(mangaId)?.score ?? null,
		}));
		const noteRows: NoteRow[] = notes.map((n) => ({
			mangaId: n.mangaId,
			start: n.startChapter,
			end: n.endChapter ?? n.startChapter,
			createdAt: n.createdAt,
			tags: n.tags ?? [],
			images: n.images?.length ?? 0,
		}));

		const ids = Array.from(new Set([...libraryIds, ...noteRows.map((n) => n.mangaId)].map(Number)));
		let media: AnilistMedia[] = [];
		try
		{
			media = await mediaFor(ids);
		}
		catch (err)
		{
			console.error("Could not read manga details for analytics:", getErrorMessage(err));
		}

		const body: AnalyticsResponse = { library, notes: noteRows, media, anilist };
		return res.json(body);
	}
	catch (err)
	{
		return res.status(500).json({ error: getErrorMessage(err) });
	}
});

export default router;
