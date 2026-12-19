import api from "@/services/AxiosInstance";
import { AnalyticsData } from "@/types/IAnalytics";
import { ServiceResult } from "./IServiceResult";

export const getAnalytics = async (): Promise<ServiceResult<AnalyticsData>> =>
{
	try
	{
		const response = await api.get("/analytics");
		return { success: true, data: response.data };
	}
	catch (error: any)
	{
		return { success: false, error: error.response?.data?.error || "Could not load your stats" };
	}
};
