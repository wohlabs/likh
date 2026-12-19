// "+ note" sheet on the manga page. The form itself is NoteForm (shared with the editor).
import Sheet from "@/components/Sheet";
import { useRef } from "react";
import NoteForm, { NoteFormHandle } from "./NoteForm";

export default function NoteComposer({ visible, mangaId, mangaTitle, suggestedChapter, knownTags, onClose, onSaved }: {
	visible: boolean;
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
				<NoteForm ref={form} mangaId={mangaId} mangaTitle={mangaTitle} suggestedChapter={suggestedChapter} knownTags={knownTags} onCancel={onClose} onSaved={onSaved} />
			)}
		</Sheet>
	);
}
