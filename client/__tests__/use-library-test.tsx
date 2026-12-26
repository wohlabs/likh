import { LibraryProvider, useLibrary } from "@/components/library/useLibrary";
import { AuthContext } from "@/context/AuthContext";
import { ServerContext } from "@/context/ServerContext";
import { getMyListMangaIds } from "@/services/manga.service";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import React from "react";

jest.mock("@react-native-async-storage/async-storage", () => jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"));
jest.mock("@/services/custom_lists", () => ({ getCustomLists: jest.fn(async () => ({ success: true, data: [] })) }));
jest.mock("@/services/lists.service", () => ({}));
jest.mock("@/services/manga.service", () => ({
	getMyListMangaIds: jest.fn(),
	getLibraryMangaThumbnails: jest.fn(async (ids: number[]) => ({ success: true, data: ids.map((id) => ({ id })) })),
}));
const ids = getMyListMangaIds as jest.Mock;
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
