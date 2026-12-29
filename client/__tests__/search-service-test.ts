import api from "@/services/AxiosInstance";
import { searchCategory } from "@/services/search.service";

jest.mock("@react-native-async-storage/async-storage", () => jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"));

test("manga search asks for everything and says which are 18+, so the app can hide them", async () =>
{
	const media = [{ id: 1, isAdult: true }, { id: 2, isAdult: false }];
	const post = jest.spyOn(api, "post").mockResolvedValue({ data: { data: { Page: { pageInfo: { total: 30, hasNextPage: true }, media } } } });
	const res = await searchCategory("teacher", "manga", 2, 24);
	const [path, body] = post.mock.calls[0] as [string, { query: string; variables: object }];
	expect(path).toBe("/anilist");
	expect(body.variables).toEqual({ search: "teacher", page: 2, perPage: 24 });
	expect(body.query).toMatch(/isAdult/);
	expect(body.query).not.toMatch(/isAdult:/); // not filtered
	expect(res).toMatchObject({ success: true, data: { items: media, total: 30, hasMore: true } });
});
