import api from "@/services/AxiosInstance";
import { IMangaNotes } from "@/types/INotes";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { markRecentStale } from "@/components/library/useRecent";

export const deleteMangaNote = async (mangaId: string, entryId: string) : Promise<IMangaNotes> => 
{
	let notes: IMangaNotes = await AsyncStorage.getItem('manga_' + mangaId.toString())
		.then((value) => value ? JSON.parse(value) : [])
	try 
	{
		await api.delete(`/notes/${entryId}`);
		markRecentStale();
		notes = notes.filter((note) => note.id !== entryId)
		await AsyncStorage.setItem('manga_' + mangaId.toString(), JSON.stringify(notes));
		return notes;
	}
	catch (e) 
	{
		console.error("delete note error", e)
		return notes;
	}
};
