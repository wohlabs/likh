// Notes are edited in a sheet on the manga page now. This route only keeps old links working:
// it sends you to the manga page, which opens the note in the edit sheet.
import { Redirect, useLocalSearchParams } from "expo-router";

export default function EditNoteRedirect()
{
	const { mangaId, noteId } = useLocalSearchParams<{ mangaId: string; noteId: string }>();
	return <Redirect href={{ pathname: "/app/manga/[mangaId]", params: { mangaId, edit: noteId } }} />;
}
