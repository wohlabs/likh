import { LibraryProvider, useLibrary } from "@/components/library/useLibrary";
import { AuthContext } from "@/context/AuthContext";
import { ServerContext } from "@/context/ServerContext";
import { getLibraryMangaThumbnails, getMyListMangaIds } from "@/services/manga.service";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import React from "react";

jest.mock("@react-native-async-storage/async-storage", () => jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"));
jest.mock("@/services/custom_lists", () => ({ getCustomLists: jest.fn(async () => ({ success: true, data: [] })) }));
jest.mock("@/services/lists.service", () => ({}));
jest.mock("@/services/manga.service", () => ({
	getMyListMangaIds: jest.fn(),
	getLibraryMangaThumbnails: jest.fn(async (ids: number[]) => ({ data: ids.map((id) => ({ id })), nextPage: null })),
}));
const ids = getMyListMangaIds as jest.Mock;
const covers = getLibraryMangaThumbnails as jest.Mock;
const down = { success: false, error: "down" };

const wrapper = ({ children }: { children: React.ReactNode }) => (
	<ServerContext.Provider value={{ loading: false, isAvailable: true }}>
		<AuthContext.Provider value={{ token: "t" } as React.ContextType<typeof AuthContext>}>
			<LibraryProvider>{children}</LibraryProvider>
		</AuthContext.Provider>
	</ServerContext.Provider>
);

test("the error stays up while trying again, and a failed refresh keeps the library", async () =>
{
	ids.mockResolvedValueOnce(down);
	const { result } = renderHook(() => useLibrary(), { wrapper });
	await waitFor(() => expect(result.current.failed).toBe(true));

	let answer: (r: unknown) => void = () => {};
	ids.mockReturnValueOnce(new Promise((r) => { answer = r; }));
	act(() => { result.current.load(); });
	expect(result.current).toMatchObject({ failed: true, retrying: true });
	await act(async () => answer({ success: true, data: [1, 2] }));
	expect(result.current).toMatchObject({ failed: false, retrying: false, libraryIds: [1, 2] });

	ids.mockResolvedValueOnce(down);
	await act(async () => { await result.current.load(); });
	expect(result.current).toMatchObject({ failed: true, retrying: false, libraryIds: [1, 2] });
});

describe("covers that don't all load", () =>
{
	beforeEach(() => jest.useFakeTimers());
	afterEach(() => jest.useRealTimers());
	const start = async () =>
	{
		ids.mockResolvedValueOnce({ success: true, data: [1, 2] });
		const hook = renderHook(() => useLibrary(), { wrapper });
		await act(async () => { await jest.advanceTimersByTimeAsync(0); });
		return hook;
	};
	const wait = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });

	test("keeps the ones it got and carries on from where it stopped", async () =>
	{
		covers.mockResolvedValueOnce({ data: [{ id: 1 }], nextPage: 2 });
		const { result } = await start();
		expect(result.current).toMatchObject({ loading: false, covers: "retrying", libraryIds: [1, 2] });
		expect(result.current.idsFor("all")).toEqual([1]);

		covers.mockResolvedValueOnce({ data: [{ id: 2 }], nextPage: null });
		await wait(15_000);
		expect(covers).toHaveBeenLastCalledWith([1, 2], 2);
		expect(result.current.covers).toBe("ok");
		expect(result.current.idsFor("all")).toEqual([1, 2]);
	});

	test("gives up after a few tries, and trying again works", async () =>
	{
		covers.mockResolvedValue({ data: [], nextPage: 1 });
		const { result } = await start();
		await wait(15_000);
		await wait(30_000);
		expect(result.current.covers).toBe("retrying");
		await wait(60_000);
		expect(result.current.covers).toBe("failed");

		covers.mockResolvedValue({ data: [{ id: 1 }, { id: 2 }], nextPage: null });
		ids.mockResolvedValueOnce({ success: true, data: [1, 2] });
		await act(async () => { await result.current.load(); });
		expect(result.current.covers).toBe("ok");
	});
});
