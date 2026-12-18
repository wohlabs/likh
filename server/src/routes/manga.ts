import express, { Request, Response } from "express";
import { anilistAuthenticatedRequest, AnilistInvalidTokenError, usableAnilistToken } from "../Utility";
import { Manga, MANGA_QUERY } from "../models/manga.model";

const router = express.Router();
router.use(express.json())

const TTL = 7*24*60*60*1000; // 7 days in milliseconds

// manga details are public, so a bad AniList token should never block them:
// if AniList rejects the token, ask again without it
async function fetchMangaFromAnilist(id: number, anilist_token?: string)
{
	try
	{
		return await anilistAuthenticatedRequest(MANGA_QUERY, { id }, anilist_token, 3600);
	}
	catch (err)
	{
		if (err instanceof AnilistInvalidTokenError && anilist_token)
		{
			return await anilistAuthenticatedRequest(MANGA_QUERY, { id }, undefined, 3600);
		}
		throw err;
	}
}

// forward request to Anilist API
router.get("/:id", async (req: Request, res: Response) => {
	const id: string = req.params?.id;
	const anilist_token = usableAnilistToken(req.query.anilist_token)
	let storedManga = null;
	try {
		storedManga = await Manga.findOne({ mangaId: parseInt(id) });
		if (!storedManga)
		{
			console.log("Manga not found in DB, fetching from Anilist");
			const refreshedManga = await fetchMangaFromAnilist(parseInt(id), anilist_token);
			const { id: mangaId, ...returnData } = refreshedManga.data.Media;
			const toBeRefreshedManga = new Manga({
				...returnData,
				mangaId,
				updatedAt: new Date()
			})
			toBeRefreshedManga.save();
			return res.status(200).json(toBeRefreshedManga);
		}
		else if (storedManga.updatedAt  < new Date(Date.now() - TTL) )
		{
			const refreshedManga = await fetchMangaFromAnilist(parseInt(id), anilist_token);
			storedManga.title = refreshedManga.data.Media.title;
			storedManga.coverImage = refreshedManga.data.Media.coverImage;
			storedManga.description = refreshedManga.data.Media.description;
			storedManga.genres = refreshedManga.data.Media.genres;
			storedManga.chapters = refreshedManga.data.Media.chapters;
			storedManga.volumes = refreshedManga.data.Media.volumes;
			storedManga.status = refreshedManga.data.Media.status;
			storedManga.updatedAt = new Date();
			storedManga.save();
			return res.status(200).json(storedManga);
		}
		else
		{
			return res.status(200).json(storedManga);
		}
	} catch (err: any) {
		// AniList is down or failing: an older saved copy beats an error
		if (storedManga) return res.status(200).json(storedManga);
		console.error(`Could not load manga ${id}:`, err?.message);
		return res.status(500).json({ error: err.message || "Failed to fetch manga" });
	}
});

export default router;