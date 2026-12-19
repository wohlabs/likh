// The note sheet on the manga page, for a new note or editing one. The form itself is NoteForm.
import Sheet from "@/components/Sheet";
import { useRef } from "react";
import { INoteEntry } from "@/types/INotes";
import NoteForm, { NoteFormHandle } from "./NoteForm";

export default function NoteComposer({ visible, note, mangaId, mangaTitle, suggestedChapter, knownTags, onClose, onSaved }: {
	visible: boolean;
	note?: INoteEntry; // edit this note; otherwise a new one
	mangaId: string;
	mangaTitle: string;
	suggestedChapter?: number; // where the reader probably is (last noted chapter)
	knownTags: string[];
	onClose: () => void;
	onSaved: () => void;
})
{
	const form = useRef<NoteFormHandle>(null);
	return (
		<Sheet visible={visible} onClose={() => form.current?.requestClose()} width={620} tall>
			{visible && (
				<NoteForm key={note?.id ?? "new"} ref={form} note={note} mangaId={mangaId} mangaTitle={mangaTitle} suggestedChapter={suggestedChapter} knownTags={knownTags} onCancel={onClose} onSaved={onSaved} />
			)}
		</Sheet>
	);
}
