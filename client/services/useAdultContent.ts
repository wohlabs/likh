// Whether you've said you're 18 or over (`allowsAdultContent`, saved to your account). Until then 18+ covers stay hidden.
import { AuthContext } from "@/context/AuthContext";
import { ServerContext } from "@/context/ServerContext";
import api from "@/services/AxiosInstance";
import { queryClient } from "@/services/queryClient";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useContext } from "react";
import Toast from "react-native-toast-message";

export function useAdultContent()
{
	const { username } = useContext(AuthContext);
	const { isAvailable } = useContext(ServerContext);
	const { data } = useQuery({
		queryKey: ["adult", username],
		queryFn: async () => !!(await api.get("/users/me/settings")).data.allowsAdultContent,
		enabled: !!username && isAvailable,
		staleTime: 5 * 60_000,
	});

	const setShown = useCallback(async (next: boolean) =>
	{
		const queryKey = ["adult", username];
		await queryClient.cancelQueries({ queryKey }); // an answer already on its way would undo this
		queryClient.setQueryData(queryKey, next);
		try
		{
			await api.put("/users/me/settings", { allowsAdultContent: next });
		}
		catch
		{
			queryClient.setQueryData(queryKey, !next);
			Toast.show({ type: "error", text1: "couldn't save that. try again?" });
		}
	}, [username]);

	return { shown: data === true, setShown }; // hidden while we don't know yet
}
