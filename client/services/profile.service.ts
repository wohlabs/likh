// Your name and picture.
import { Profile } from "@/context/AuthContext";
import api from "@/services/AxiosInstance";
import { Platform } from "react-native";
import { ServiceResult } from "./IServiceResult";

const fail = (error: any, fallback: string): ServiceResult<never> => ({ success: false, error: error?.response?.data?.error || fallback });

export const renameUser = async (username: string): Promise<ServiceResult<Profile>> =>
{
	try
	{
		return { success: true, data: (await api.patch("/users/me", { username })).data };
	}
	catch (error)
	{
		return fail(error, "Couldn't change your username. Try again?");
	}
};

/** Make a picture small and square before it's sent (web; phones crop in the picker). */
async function shrinkOnWeb(uri: string, size = 512): Promise<Blob>
{
	const img = new window.Image();
	img.src = uri;
	await img.decode();
	const side = Math.min(img.naturalWidth, img.naturalHeight);
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = Math.min(size, side);
	canvas.getContext("2d")!.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
	return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("could not read picture"))), "image/jpeg", 0.88));
}

export const uploadAvatar = async (uri: string, mimeType = "image/jpeg"): Promise<ServiceResult<Profile>> =>
{
	try
	{
		const form = new FormData();
		if (Platform.OS === "web") form.append("avatar", await shrinkOnWeb(uri), "avatar.jpg");
		else form.append("avatar", { uri, name: "avatar.jpg", type: mimeType } as unknown as Blob);
		return { success: true, data: (await api.post("/users/me/avatar", form, { headers: { "Content-Type": "multipart/form-data" } })).data };
	}
	catch (error)
	{
		return fail(error, "Couldn't upload that picture. Try again?");
	}
};

export const removeAvatar = async (): Promise<ServiceResult<Profile>> =>
{
	try
	{
		return { success: true, data: (await api.delete("/users/me/avatar")).data };
	}
	catch (error)
	{
		return fail(error, "Couldn't remove your picture. Try again?");
	}
};
