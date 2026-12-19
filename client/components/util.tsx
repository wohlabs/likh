import api from "@/services/AxiosInstance";

/** Safe file name for uploads: ASCII only, no spaces. */
export const sanitizeFilename = (name: string) =>
	name
		.normalize("NFD") // split letters from their accents
		.replace(/[̀-ͯ]/g, "") // drop the accents
		.replace(/[^\x00-\x7F]/g, "_") // other non-ASCII → _
		.replace(/\s+/g, "_");

export const blobToBase64 = (blob: Blob): Promise<string | ArrayBuffer | null> =>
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

// ---------- 1.0 helpers, still used by the old screens; removed once the last of them is replaced ----------

export const hexToRgba = (hex: string, alpha = 1) => 
{
	const cleanHex = hex.replace('#', '');
	const bigint = parseInt(cleanHex, 16);

	const r = (bigint >> 16) & 255;
	const g = (bigint >> 8) & 255;
	const b = bigint & 255;

	return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const formatData = (data: any[], numColumns: number) => 
{
	// source: https://www.youtube.com/watch?v=8wv0kjsirso
	const copyData = [...data];
	const numberOfFullRows = Math.floor(copyData.length / numColumns);
	let numberOfElementsLastRow = copyData.length - numberOfFullRows * numColumns;
	while (numberOfElementsLastRow !== numColumns && numberOfElementsLastRow !== 0) 
	{
		copyData.push({});
		numberOfElementsLastRow++;
	}
	return copyData;
};

export const getImageBase64 = async (imageId: string) : Promise<string> => 
{
	try
	{
		const blob = (await api.get(`/images/${imageId}`, {
			responseType: 'blob',
		}))?.data
		const imageBase64 = await blobToBase64(blob)
		if (imageBase64 instanceof ArrayBuffer) return ""
		if (imageBase64 === null) return ""
		else return imageBase64
	}
	catch
	{
		return ""
	}
}
