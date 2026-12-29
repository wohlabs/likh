// GET /analytics (your stats), shared by the stats page and "recent". It lives in the query cache, outside the
// screens, so switching theme (which redraws every screen) shows the same numbers instead of loading them again.
import { AuthContext } from "@/context/AuthContext";
import { ServerContext } from "@/context/ServerContext";
import { getAnalytics } from "@/services/analytics.service";
import { queryClient } from "@/services/queryClient";
import { AnalyticsData } from "@/types/IAnalytics";
import { useQuery } from "@tanstack/react-query";
import { useContext } from "react";

const KEY = "analytics";

/** A note was saved or deleted: the next screen that asks fetches again. */
export const markAnalyticsStale = () => queryClient.invalidateQueries({ queryKey: [KEY] });
/** Fetch again, but only if it's gone stale. */
export const refetchStaleAnalytics = (username: string | null) => queryClient.refetchQueries({ queryKey: [KEY, username], stale: true });

async function fetchAnalytics()
{
	const res = await getAnalytics();
	if (!res.success) throw new Error(res.error);
	return res.data;
}

export function useAnalytics<T = AnalyticsData>(select?: (data: AnalyticsData) => T)
{
	const { username } = useContext(AuthContext);
	const { isAvailable } = useContext(ServerContext);
	return useQuery({
		queryKey: [KEY, username],
		queryFn: fetchAnalytics,
		select,
		enabled: !!username && isAvailable,
		staleTime: 60_000,
		retry: 1,
	});
}
