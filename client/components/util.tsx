import api from "@/services/AxiosInstance";

/** Safe file name for uploads: ASCII only, no spaces. */
export const sanitizeFilename = (name: string) =>
	name
		.normalize("NFD") // split letters from their accents
		.replace(/[̀-ͯ]/g, "") // drop the accents
		.replace(/[^\x00-\x7F]/g, "_") // other non-ASCII → _
		.replace(/\s+/g, "_");

const blobToBase64 = (blob: Blob): Promise<string | ArrayBuffer | null> =>
	new Promise((resolve, reject) =>
	{
		const reader = new FileReader();
		reader.onloadend = () => resolve(reader.result);
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});

/** A note image as a data URL, plus the text read from it (sent in the X-OCR-Text header). */
export const getImageBase64WithOcr = async (imageId: string): Promise<{ image: string; ocrText: string }> =>
{
	try
	{
		const res = await api.get(`/images/${imageId}`, { responseType: "blob" });
		const headers: any = res?.headers;
		const encodedOcr: string | undefined = headers?.get?.("X-OCR-Text");
		const ocrText = encodedOcr ? decodeURIComponent(encodedOcr) : "";
		const image = await blobToBase64(res?.data);
		return { image: typeof image === "string" ? image : "", ocrText };
	}
	catch
	{
		return { image: "", ocrText: "" };
	}
};
