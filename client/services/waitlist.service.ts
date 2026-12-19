import api from "@/services/AxiosInstance";
import { ServiceResult } from "./IServiceResult";

export type WaitlistForm = { email: string; name?: string; reads?: string; tracker?: string; wants?: string; source?: string; website?: string };

export const joinWaitlist = async (form: WaitlistForm): Promise<ServiceResult<null>> =>
{
	try
	{
		await api.post("/waitlist", form);
		return { success: true, data: null };
	}
	catch (error: any)
	{
		return { success: false, error: error.response?.data?.error || "Something went wrong. Please try again." };
	}
};
