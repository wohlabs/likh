import api from "./AxiosInstance";
import { ServiceResult } from "./IServiceResult";

export const registerUser = async (username: string, password: string) : Promise<ServiceResult<null>> =>
{
	const validPasswordRule = /^(?=.*?[A-Z])(?=(.*[a-z]){1,})(?=(.*[\d]){1,})(?=(.*[\W]){1,})(?!.*\s).{8,}$/;
	if (!validPasswordRule.test(password))
	{
		return {
			success: false,
			error: "Your password needs to:\n- have at least 8 characters.\n- contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character."
		}
	}
	try
	{
		await api.post('/users', { username, password });
	}
	catch (error: any)
	{
		return {
			success: false,
			error: error.response?.data?.error || "Registration failed"
		};
	}

	return {
		success: true,
		data: null
	};
}

export const loginUser = async (username: string, password: string) : Promise<ServiceResult<{token: string, username: string, anilist_token?: string}>> =>
{
	try
	{
		const res = await api.post('/users/login', { username, password });
		return {
			success: true,
			data: res.data
		};
	}
	catch (err: any)
	{
		return {
			success: false,
			error: err.response?.data?.error || "Login failed"
		};
	}
}
export type AnilistStatus = { linked: false } | { linked: true; valid: boolean | null };

/** Is the linked AniList account still usable? (AniList tokens expire after a year.) */
export const getAnilistStatus = async () : Promise<ServiceResult<AnilistStatus>> =>
{
	try
	{
		const res = await api.get('/users/me/anilist/status');
		return { success: true, data: res.data };
	}
	catch (err: any)
	{
		return { success: false, error: err.response?.data?.error || "Could not check AniList" };
	}
}
