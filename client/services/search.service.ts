import api from "@/services/AxiosInstance";
import { ServiceResult } from "./IServiceResult";

export interface SearchResultItem {
	id: number;
	title: {
		userPreferred: string;
		english: string;
	};
	coverImage: {
		large: string;
		medium?: string;
	};
	isAdult?: boolean;
	inLibrary?: boolean;
}

export interface NoteResultItem {
	id: string;
	mangaId: number;
	text: string;
	startChapter: number;
	endChapter?: number;
	createdAt: string;
}

export interface ListResultItem {
	id: string;
	name: string;
	mangaIds: number[];
	isFavorite: boolean;
}

export interface SearchResult {
	manga: SearchResultItem[];
	notes: NoteResultItem[];
	lists: ListResultItem[];
}

export interface PaginatedSearchResult {
	items: SearchResultItem[] | NoteResultItem[] | ListResultItem[];
	total: number;
	page: number;
	pageSize: number;
	hasMore: boolean;
}

export const performAdvancedSearch = async (query: string): Promise<ServiceResult<SearchResult>> => 
{
	try 
	{
		const response = await api.get(`/search?query=${encodeURIComponent(query)}`);
		return {
			success: true,
			data: response.data
		};
	}
	catch (err: any) 
	{
		console.error('Advanced search error:', err);
		return {
			success: false,
			error: err.message || 'Failed to perform search'
		};
	}
};

// Straight from AniList through our server: GET /search/manga leaves 18+ manga out and can't say which ones they are,
// and the search page shows them covered up instead.
const MANGA_SEARCH_QUERY = `
	query ($search: String, $page: Int, $perPage: Int) {
		Page(page: $page, perPage: $perPage) {
			pageInfo { total hasNextPage }
			media(search: $search, type: MANGA) {
				id
				title { userPreferred english }
				coverImage { large medium }
				isAdult
			}
		}
	}
`;

const searchManga = async (search: string, page: number, pageSize: number): Promise<PaginatedSearchResult> =>
{
	const response = await api.post('/anilist', { query: MANGA_SEARCH_QUERY, variables: { search, page, perPage: pageSize } });
	const { pageInfo, media } = response.data.data.Page;
	return { items: media, total: pageInfo.total ?? media.length, page, pageSize, hasMore: !!pageInfo.hasNextPage };
};

export const searchCategory = async (
	query: string,
	category: 'manga' | 'notes' | 'lists',
	page: number = 1,
	pageSize: number = 20
): Promise<ServiceResult<PaginatedSearchResult>> => 
{
	try 
	{
		if (category === 'manga') return { success: true, data: await searchManga(query, page, pageSize) };
		const response = await api.get(
			`/search/${category}?query=${encodeURIComponent(query)}&page=${page}&pageSize=${pageSize}`
		);
		return {
			success: true,
			data: response.data
		};
	}
	catch (err: any) 
	{
		console.error(`Category search error for ${category}:`, err);
		return {
			success: false,
			error: err.message || `Failed to search ${category}`
		};
	}
};
