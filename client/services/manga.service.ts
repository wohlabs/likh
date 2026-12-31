import api from "@/services/AxiosInstance";
import { IMangaDetails } from "@/types/IManga";
import { IMangaNotes, INoteEntry } from "@/types/INotes";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ServiceResult } from "./IServiceResult";

const LIBRARY_MANGA_QUERY = `
	query ($ids: [Int], $page: Int){
		Page(page: $page, perPage: 50) {
			pageInfo {
				hasNextPage
			}
			media(id_in: $ids, type: MANGA) {
				id
				title {
					userPreferred
					english
				}
				coverImage {
					large
					medium
				}
			}
		}
	}
`

export type MangaProps = {
	id: string;
	title: {
		userPreferred: string;
		english: string;
	}
	coverImage: {
		large: string;
		medium: string
	}
};


export const getMangaData = async (mangaId: string, access_token?: string) : Promise<IMangaNotes> => 
{
	try 
	{
		const response = await api.get(`/notes?mangaId=${mangaId}`);

		const notes: IMangaNotes = response.data.map((item: any): INoteEntry => ({
			...item,
			id: item._id
		}))
		await AsyncStorage.setItem('manga_' + mangaId.toString(), JSON.stringify(notes));
		return notes || JSON.parse("[]");
	}
	catch (err: any) 
	{
		console.error(err.response?.data || err.message);
		// error reading value
		return [];
	}
};

export const getNoteSummary = async (mangaId: string) : Promise<{ summary: string, key_points_by_chapter: Array<{chapter_group: string, point: string}>}> => 
{
	try 
	{
		const response = await api.post(`/notes/summary?mangaId=${mangaId}`, undefined, {
			timeout: 30000
		});
		return response.data;
	}
	catch (err: any) 
	{
		console.error(err.response?.data || err.message);
		// error reading value
		return {summary: "Failed to get summary.", key_points_by_chapter: []};
	}
};

export const addMangaToLibrary = async (mangaId: string) : Promise<boolean> => 
{
	try 
	{
		await api.post('/users/me/manga', {
			mangaId: parseInt(mangaId)
		});
	}
	catch
	{
		// saving error
		return false
	}
	return true
};

export const getMangaDetails = async (mangaId: string, anilist_token?: string) : Promise<IMangaDetails | undefined> =>
{
	try 
	{
		const respone = await api.get(`/manga/${mangaId}`, {
			params: {
				anilist_token
			}
		})
		return respone.data as IMangaDetails;
	}
	catch
	{
		return undefined;
	}
}

export const getMyListMangaIds = async () : Promise<ServiceResult<string[]>> =>
{
	try 
	{
		const response = await api.get(`/users/me/manga`)
		return {
			success: true,
			data: response.data
		}
	}
	catch (error: any)
	{
		return {
			success: false,
			error: error.response?.data?.error || "Could not fetch mangaIds"
		};
	}
}

/**
 * Titles and covers, 50 at a time. A big library takes many requests, and AniList turns some away when there
 * are too many in a minute, so this keeps what it got: `nextPage` is where to carry on, or null when it has them all.
 */
export const getLibraryMangaThumbnails = async (mangaIds: number[], fromPage = 1) : Promise<{ data: MangaProps[]; nextPage: number | null }> =>
{
	const data: MangaProps[] = [];
	if (mangaIds.length === 0) return { data, nextPage: null };

	for (let page = fromPage; ; page++)
	{
		try
		{
			const result = await api.post('/anilist', { query: LIBRARY_MANGA_QUERY, variables: { ids: mangaIds, page } });
			const { media, pageInfo } = result.data.data.Page;
			data.push(...media);
			if (!pageInfo.hasNextPage) return { data, nextPage: null };
		}
		catch
		{
			return { data, nextPage: page };
		}
	}
}
