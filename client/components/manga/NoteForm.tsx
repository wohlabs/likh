// The note form, in the note sheet on the manga page (new notes and edits).
// Reads top to bottom like a page: where you are ("ch. 41 – end" or the whole series), the note itself
// (no box around it, it has the page), then a scrolling row of images and one of tags, then add media / save. Images: pick, drop or paste on web.
// Closing never asks: words, chapters, tags and images are all kept as a draft on this device.
// Text in new images is read on-device (tesseract) so notes can be searched by it.
import { Button, C, F, t } from "@/components/brand";
import { markRecentStale } from "@/components/library/useRecent";
import { Dropdown } from "@/components/Dropdown";
import { CloseButton } from "@/components/Sheet";
import { sanitizeFilename } from "@/components/util";
import { AuthContext } from "@/context/AuthContext";
import { API_URL } from "@/services/AxiosInstance";
import { INoteEntry } from "@/types/INotes";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import Toast from "react-native-toast-message";
import { createWorker, PSM } from "tesseract.js";
import { useNoteImages } from "./util";

// an image in the form: one already saved (id) or one added now (uri + fileName)
type FormImage = { key: string; uri: string; savedId?: string; fileName?: string };

export type NoteFormHandle = { requestClose: () => void };

// the image half of a draft: new images (as something that survives a reload) and saved ones taken out
type DraftMedia = { added: { fileName: string; uri: string; ocr?: string }[]; deleted: string[]; base?: string };
const mediaSig = (added: { fileName?: string }[], deleted: string[]) => `${added.map((a) => a.fileName).join("|")}#${deleted.join("|")}`;
// a blob: url (dropped or pasted on the web) is gone after a reload, so keep the bytes as a data: url
const keepable = async (uri: string) =>
{
	if (!uri.startsWith("blob:")) return uri;
	const blob = await (await fetch(uri)).blob();
	return await new Promise<string>((resolve, reject) =>
	{
		const r = new FileReader();
		r.onload = () => resolve(r.result as string);
		r.onerror = () => reject(r.error);
		r.readAsDataURL(blob);
	});
};

const input = () => ({ color: C.text, fontFamily: F.regular, fontSize: 16, outlineStyle: "none" }) as object;

type NoteFormProps = {
	mangaId: string;
	mangaTitle: string; // not shown any more (the sheet opens over that manga), kept so callers need no change
	note?: INoteEntry; // edit this note; otherwise make a new one
	suggestedChapter?: number;
	knownTags: string[];
	onCancel: () => void;
	onSaved: () => void;
};

function NoteFormImpl({ mangaId, note, suggestedChapter, knownTags, onCancel, onSaved }: NoteFormProps, ref: React.Ref<NoteFormHandle>)
{
	const { token, username } = useContext(AuthContext);
	const editing = !!note;
	// notes keep a draft on this device, so closing never loses what you wrote:
	// one per account and manga for a new note, one per note when editing
	const draftKey = `likh_note_draft_${username ?? "me"}_${mangaId}${note ? `_${note.id}` : ""}`;
	const initial = useMemo(() => ({
		text: note?.text ?? "",
		// a new note starts at the chapter you're probably on, as a real value (a blank start saves as "whole series")
		start: note ? (note.startChapter >= 0 ? String(note.startChapter) : "") : suggestedChapter ? String(suggestedChapter) : "",
		end: note?.endChapter ? String(note.endChapter) : "",
		whole: !!note && note.startChapter < 0,
		tags: note?.tags ?? [],
	}), [note, suggestedChapter]);

	const [text, setText] = useState(initial.text);
	const [start, setStart] = useState(initial.start);
	const [end, setEnd] = useState(initial.end);
	const [wholeSeries, setWholeSeries] = useState(initial.whole);
	const [tags, setTags] = useState<string[]>(initial.tags);
	const [tagDraft, setTagDraft] = useState("");
	const [tagFieldW, setTagFieldW] = useState(48);
	const savedImages = useNoteImages(note?.images ?? []);
	const [images, setImages] = useState<FormImage[]>(() => (note?.images ?? []).map((id) => ({ key: id, uri: "", savedId: id })));
	const [deleted, setDeleted] = useState<string[]>([]);
	const [ocr, setOcr] = useState<Record<string, string>>({});
	const [reading, setReading] = useState(0); // images still being read
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [dragging, setDragging] = useState(false);
	const [draftLoaded, setDraftLoaded] = useState(false);
	const [hasDraft, setHasDraft] = useState(false);
	const media = useRef<{ key: string; ok: boolean }>({ key: "", ok: true }); // the image part of the draft, saved on its own
	const { width } = useWindowDimensions();
	const canDrop = Platform.OS === "web" && width >= 640;
	const narrow = width < 560;

	// fill in saved images as they load
	useEffect(() =>
	{
		setImages((prev) => prev.map((img) =>
		{
			if (!img.savedId) return img;
			const i = note?.images.indexOf(img.savedId) ?? -1;
			return savedImages[i] ? { ...img, uri: savedImages[i] } : img;
		}));
	}, [savedImages, note]);

	const added = images.filter((i) => !i.savedId);
	const dirty = text !== initial.text || start !== initial.start || end !== initial.end || wholeSeries !== initial.whole
		|| tags.join() !== initial.tags.join() || added.length > 0 || deleted.length > 0;
	const canSave = (text.trim().length > 0 || images.length > 0) && !saving && reading === 0 && (!editing || dirty);

	// --- drafts (new notes only) ---
	// for an edit, remember which version of the note the draft started from
	const draft = useMemo(() => ({ text, start, end, wholeSeries, tags, base: note?.modifiedAt }), [text, start, end, wholeSeries, tags, note?.modifiedAt]);
	const fieldsChanged = text !== initial.text || start !== initial.start || end !== initial.end || wholeSeries !== initial.whole || tags.join() !== initial.tags.join();
	const imagesChanged = added.length > 0 || deleted.length > 0;
	// worth keeping: a new note with something in it, or an edit that changed something
	const worthKeeping = editing ? fieldsChanged || imagesChanged : !!text.trim() || tags.length > 0 || added.length > 0;
	const mediaKey = `${draftKey}_media`;

	// bring back the draft for this manga, if there is one
	useEffect(() =>
	{
		AsyncStorage.getItem(draftKey).then((raw) =>
		{
			if (!raw) return;
			try
			{
				const d = JSON.parse(raw) as typeof draft;
				// the note was changed since (another device, or saved): the draft is out of date
				if (editing && d.base !== note?.modifiedAt) { AsyncStorage.removeItem(draftKey); return; }
				setText(d.text ?? "");
				if (d.start !== undefined) setStart(d.start);
				setEnd(d.end ?? "");
				setWholeSeries(!!d.wholeSeries);
				setTags(d.tags ?? []);
				setHasDraft(true);
			}
			catch { /* a broken draft: ignore it */ }
		})
			// then the images it had: new ones (with the text read from them) and saved ones taken out
			.then(() => AsyncStorage.getItem(mediaKey))
			.then((raw) =>
			{
				if (!raw) return;
				try
				{
					const m = JSON.parse(raw) as DraftMedia;
					if (editing && m.base !== note?.modifiedAt) { AsyncStorage.removeItem(mediaKey); return; }
					setDeleted(m.deleted ?? []);
					setImages((prev) => [
						...prev.filter((img) => !img.savedId || !m.deleted?.includes(img.savedId)),
						...(m.added ?? []).map((a) => ({ key: a.fileName, uri: a.uri, fileName: a.fileName })),
					]);
					setOcr((prev) => ({ ...prev, ...Object.fromEntries((m.added ?? []).filter((a) => a.ocr !== undefined).map((a) => [a.fileName, a.ocr!])) }));
					media.current.key = mediaSig(m.added ?? [], m.deleted ?? []);
					setHasDraft(true);
				}
				catch { /* ignore */ }
			})
			.finally(() => setDraftLoaded(true));
	}, [draftKey]); // eslint-disable-line react-hooks/exhaustive-deps -- once per note

	// save it as you type (a moment after you stop); an emptied note drops the draft
	useEffect(() =>
	{
		if (!draftLoaded || saving) return;
		if (!worthKeeping)
		{
			setHasDraft(false);
			AsyncStorage.multiRemove([draftKey, mediaKey]);
			media.current.key = "";
			return;
		}
		const id = setTimeout(() => { AsyncStorage.setItem(draftKey, JSON.stringify(draft)); setHasDraft(true); }, 500);
		return () => clearTimeout(id);
	}, [draftKey, mediaKey, draftLoaded, draft, worthKeeping, saving]);

	// the images in the draft: written only when they change (they're big), never on every keystroke
	const saveMedia = useCallback(async () =>
	{
		const sig = mediaSig(added, deleted);
		if (sig === media.current.key) return media.current.ok;
		media.current.key = sig;
		if (!added.length && !deleted.length) { await AsyncStorage.removeItem(mediaKey); return (media.current.ok = true); }
		try
		{
			const list = await Promise.all(added.map(async (img) => ({ fileName: img.fileName!, uri: await keepable(img.uri), ocr: ocr[img.fileName!] })));
			await AsyncStorage.setItem(mediaKey, JSON.stringify({ added: list, deleted, base: note?.modifiedAt } satisfies DraftMedia));
			media.current.ok = true;
		}
		catch (e)
		{
			// too big for this device's storage: the words are still kept
			console.warn("could not keep the images in the draft", e);
			AsyncStorage.removeItem(mediaKey);
			media.current.ok = false;
		}
		return media.current.ok;
	}, [added, deleted, ocr, mediaKey, note?.modifiedAt]);

	useEffect(() =>
	{
		if (!draftLoaded || saving || reading > 0) return;
		const id = setTimeout(() => { saveMedia(); }, 300);
		return () => clearTimeout(id);
	}, [draftLoaded, saving, reading, saveMedia]);

	const discardDraft = () =>
	{
		AsyncStorage.multiRemove([draftKey, mediaKey]);
		media.current.key = "";
		setImages((note?.images ?? []).map((id, i) => ({ key: id, uri: savedImages[i] ?? "", savedId: id })));
		setDeleted([]);
		// back to how it started: empty for a new note, the saved note for an edit
		setText(initial.text); setStart(initial.start); setEnd(initial.end); setWholeSeries(initial.whole); setTags(initial.tags);
		setHasDraft(false);
	};

	// closing never asks: everything (words, chapters, tags, images) is kept as a draft on this device
	const requestClose = useCallback(() =>
	{
		if (saving) return;
		if (!worthKeeping) return onCancel();
		AsyncStorage.setItem(draftKey, JSON.stringify(draft));
		onCancel();
		saveMedia().then((ok) => Toast.show({ type: "info", text1: "draft saved", text2: ok ? undefined : "the new images were too big to keep" }));
	}, [saving, onCancel, draftKey, worthKeeping, draft, saveMedia]);
	useImperativeHandle(ref, () => ({ requestClose }), [requestClose]);

	const addImages = useCallback((picked: { uri: string; fileName: string }[]) =>
	{
		if (!picked.length) return;
		setImages((prev) =>
		{
			const have = new Set(prev.map((p) => p.key));
			return [...prev, ...picked.filter((a) => !have.has(a.fileName)).map((a) => ({ key: a.fileName, uri: a.uri, fileName: a.fileName }))];
		});
		setReading((n) => n + picked.length);
		picked.forEach(async (img) =>
		{
			try
			{
				const worker = await createWorker("eng");
				await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
				const result = await worker.recognize(img.uri);
				await worker.terminate();
				setOcr((prev) => ({ ...prev, [img.fileName]: result.data.text.replace(/\n+/g, "\n").trim() }));
			}
			catch (e)
			{
				console.warn("could not read text in image", e);
			}
			finally
			{
				setReading((n) => n - 1);
			}
		});
	}, []);

	const removeImage = (img: FormImage) =>
	{
		setImages((prev) => prev.filter((i) => i !== img));
		if (img.savedId) setDeleted((d) => [...d, img.savedId!]);
	};

	const pick = async () =>
	{
		const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1, allowsMultipleSelection: true });
		if (result.canceled) return;
		addImages(result.assets.map((a, i) => ({ uri: a.uri, fileName: `${Date.now()}_${i}_${sanitizeFilename(a.fileName || "image.png")}` })));
	};

	// web: drop image files anywhere, or paste one
	useEffect(() =>
	{
		if (Platform.OS !== "web") return;
		const fromFiles = (files: ArrayLike<globalThis.File | null>) =>
			Array.from(files)
				.filter((f): f is globalThis.File => !!f && f.type?.startsWith("image/"))
				.map((f, i) => ({ uri: URL.createObjectURL(f), fileName: `${Date.now()}_${i}_${sanitizeFilename(f.name || "pasted.png")}` }));
		const onOver = (e: DragEvent) => { if (e.dataTransfer?.types.includes("Files")) { e.preventDefault(); setDragging(true); } };
		const onLeave = (e: DragEvent) => { if (!e.relatedTarget) setDragging(false); };
		const onDrop = (e: DragEvent) => { e.preventDefault(); setDragging(false); addImages(fromFiles(e.dataTransfer?.files ?? [])); };
		const onPaste = (e: ClipboardEvent) =>
		{
			const files = fromFiles(Array.from(e.clipboardData?.items ?? []).filter((it) => it.kind === "file").map((it) => it.getAsFile()));
			if (files.length) { e.preventDefault(); addImages(files); }
		};
		window.addEventListener("dragover", onOver);
		window.addEventListener("dragleave", onLeave);
		window.addEventListener("drop", onDrop);
		window.addEventListener("paste", onPaste);
		return () =>
		{
			window.removeEventListener("dragover", onOver);
			window.removeEventListener("dragleave", onLeave);
			window.removeEventListener("drop", onDrop);
			window.removeEventListener("paste", onPaste);
		};
	}, [addImages]);

	const addTag = (raw: string) =>
	{
		const tag = raw.trim().replace(/^#/, "").toLowerCase();
		if (tag && !tags.includes(tag)) setTags([...tags, tag]);
		setTagDraft("");
	};

	const save = async () =>
	{
		if (!canSave) return;
		const s = Number(start), e = Number(end);
		if (!wholeSeries && start && end && e < s) return setError("the end chapter comes before the start.");
		setSaving(true);
		setError("");
		try
		{
			const form = new FormData();
			form.append("mangaId", mangaId);
			form.append("startChapter", wholeSeries || !start ? "-1" : String(s));
			if (!wholeSeries && end) form.append("endChapter", String(e));
			tags.forEach((tag) => form.append("tags[]", tag));
			if (text.trim()) form.append("text", text);
			for (const img of added)
			{
				if (Platform.OS === "web") form.append("images", await (await fetch(img.uri)).blob(), img.fileName);
				else form.append("images", new File(img.uri) as unknown as Blob, img.fileName);
			}
			form.append("ocrTexts", JSON.stringify(ocr));
			if (editing) form.append("deletedImageIds", JSON.stringify(deleted));
			const res = await fetch(editing ? `${API_URL}/notes/${note!.id}` : `${API_URL}/notes`, {
				method: editing ? "PATCH" : "POST", body: form, headers: { authorization: `Bearer ${token}` },
			});
			if (!res.ok) throw new Error(`status ${res.status}`);
			await AsyncStorage.multiRemove([draftKey, mediaKey]);
			markRecentStale(); // "recent" in the library and search picks this note up
			onSaved();
		}
		catch (err)
		{
			console.error("could not save note", err);
			setError("couldn't save the note. check your connection and try again.");
			setSaving(false);
		}
	};

	const tagSuggestions = knownTags.filter((k) => !tags.includes(k) && (!tagDraft || k.startsWith(tagDraft.toLowerCase()))).slice(0, 6);
	const padX = 18;

	return (
		<View style={{ flex: 1 }}>
			<View className="flex-row items-center gap-3" style={{ paddingHorizontal: padX, paddingTop: 18, paddingBottom: 4 }}>
				{/* reads as one line: "new note for [ch. 41 ▾]" */}
				<View className="flex-row flex-wrap items-center" style={{ flex: 1, columnGap: 10, rowGap: 6 }}>
					<Text accessibilityRole="header" style={t("xbold", 22, C.text, { letterSpacing: -0.5 })}>{editing ? "edit note for" : "new note for"}</Text>
					<ChapterChip start={start} end={end} wholeSeries={wholeSeries} setStart={setStart} setEnd={setEnd} setWholeSeries={setWholeSeries} />
				</View>
				<CloseButton onPress={requestClose} />
			</View>

			<ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: padX, paddingTop: 10, paddingBottom: 12, gap: 12 }}>
				{/* the note itself: no box, it's the page */}
				<TextInput
					accessibilityLabel="note"
					multiline
					value={text}
					onChangeText={setText}
					autoFocus
					placeholder="what stood out? a line, a theory, a feeling…"
					placeholderTextColor={C.muted}
					style={[input(), { flexGrow: 1, minHeight: 200, fontSize: 19, lineHeight: 29, textAlignVertical: "top", paddingVertical: 6 }]}
				/>
			</ScrollView>

			{/* images: one scrolling row, like the tags, so the words keep the page */}
			{(images.length > 0 || dragging) && (
				<ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}
					contentContainerStyle={{ paddingHorizontal: padX, paddingBottom: 10, gap: 8, alignItems: "center" }}>
					{images.map((img, i) => (
						<View key={img.key} accessibilityLabel={`image ${i + 1}`} style={{ width: 64, height: 64, borderRadius: 12, overflow: "hidden", backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line }}>
							{img.uri ? <Image source={{ uri: img.uri }} resizeMode="cover" style={{ width: "100%", height: "100%" }} /> : <View className="flex-1 items-center justify-center"><ActivityIndicator size="small" color={C.muted} /></View>}
							{!img.savedId && img.fileName && ocr[img.fileName] === undefined && reading > 0 && (
								<View className="absolute inset-0 items-center justify-center" style={{ backgroundColor: "rgba(20,20,20,0.45)" }}><ActivityIndicator size="small" color={C.text} /></View>
							)}
							<Pressable accessibilityRole="button" accessibilityLabel="remove image" onPress={() => removeImage(img)} hitSlop={12}
								className="hit-12 absolute items-center justify-center rounded-full" style={{ top: 3, right: 3, width: 20, height: 20, backgroundColor: "rgba(20,20,20,0.85)" }}>
								<Feather name="x" size={11} color="#fff" />
							</Pressable>
						</View>
					))}
					{dragging
						? (
							<View className="items-center justify-center" style={{ width: 64, height: 64, borderRadius: 12, borderWidth: 2, borderStyle: "dashed", borderColor: C.accentInk }}>
								<Feather name="download" size={16} color={C.accentInk} />
							</View>
						)
						: (
							<Pressable accessibilityRole="button" accessibilityLabel="add more media" onPress={pick}
								className="items-center justify-center hover:bg-[var(--c-panel2)]" style={{ width: 64, height: 64, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: C.lineStrong }}>
								<Feather name="plus" size={18} color={C.muted} />
							</Pressable>
						)}
				</ScrollView>
			)}

			{/* tags: one scrolling row, your tags first, then the field, then suggestions */}
			<ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }}
				contentContainerStyle={{ paddingHorizontal: padX, paddingBottom: 12, gap: 6, alignItems: "center" }}>
				{tags.map((tag) => (
					<Pressable key={tag} accessibilityRole="button" accessibilityLabel={`remove tag ${tag}`} onPress={() => setTags(tags.filter((x) => x !== tag))}
						className="flex-row items-center gap-1 rounded-full" style={{ height: 32, backgroundColor: C.text, paddingLeft: 11, paddingRight: 8 }}>
						<Text style={t("semibold", 13, C.onText)}>#{tag}</Text>
						<Feather name="x" size={12} color={C.onText} />
					</Pressable>
				))}
				<View className="flex-row items-center rounded-full" style={{ height: 32, backgroundColor: C.panel2, paddingLeft: 11, paddingRight: 11 }}>
					<Text style={t("semibold", 13, C.muted)}>#</Text>
					{/* invisible copy of the text, measured so the field is exactly as wide as what's in it */}
					<Text aria-hidden onLayout={(e) => setTagFieldW(Math.ceil(e.nativeEvent.layout.width))} style={[input(), { fontSize: 13, position: "absolute", opacity: 0, left: -9999 }]}>{tagDraft || "add tag"}</Text>
					<TextInput
						accessibilityLabel="add a tag"
						value={tagDraft}
						onChangeText={(v) => (v.endsWith(",") || v.endsWith(" ") ? addTag(v.slice(0, -1)) : setTagDraft(v))}
						onSubmitEditing={() => addTag(tagDraft)}
						submitBehavior="submit"
						placeholder="add tag" // reads "# add tag" with the # before it
						placeholderTextColor={C.muted}
						autoCapitalize="none"
						style={[input(), { fontSize: 13, width: tagFieldW + 6, paddingVertical: 4, paddingLeft: 4, paddingRight: 2 }]}
					/>
				</View>
				{tagSuggestions.map((k) => (
					<Pressable key={k} accessibilityRole="button" accessibilityLabel={`add tag ${k}`} onPress={() => addTag(k)}
						className="rounded-full justify-center hover:bg-[var(--c-panel2)]" style={{ height: 32, paddingHorizontal: 11, borderWidth: 1, borderColor: C.line }}>
						<Text style={t("medium", 13, C.muted)}>#{k}</Text>
					</Pressable>
				))}
			</ScrollView>

			<View className="gap-2" style={{ paddingHorizontal: padX, paddingTop: 12, borderTopWidth: 1, borderColor: C.line }}>
				{!!error && <Text accessibilityRole="alert" style={t("regular", 14, C.error)}>{error}</Text>}
				<View className="flex-row items-center gap-2.5">
					{/* once there are images, the + at the end of their row adds more */}
					{images.length === 0 && (
						<Pressable accessibilityRole="button" accessibilityLabel="add media" onPress={pick} hitSlop={4}
							className="flex-row items-center gap-2 rounded-full hover:bg-[var(--c-panel2)]" style={{ height: 44, paddingHorizontal: 16, borderWidth: 1, borderColor: C.lineStrong }}>
							<Feather name="image" size={17} color={C.soft} />
							<Text style={t("semibold", 14, C.soft)}>add media</Text>
						</Pressable>
					)}
					<Text numberOfLines={1} style={t("regular", 13, C.muted, { flex: 1 })}>
						{reading > 0 ? "reading text in images…" : canDrop ? (images.length ? "drop / paste more images" : "or drop / paste") : ""}
					</Text>
					{/* what you wrote is kept; one line on wide screens, stacked on phones where the footer is tight */}
					{hasDraft && (
						<View accessibilityLiveRegion="polite" style={{ flexDirection: narrow ? "column" : "row", alignItems: narrow ? "flex-end" : "center", gap: narrow ? 1 : 6 }}>
							<View className="flex-row items-center" style={{ gap: 4 }}>
								<Feather name="save" size={12} color={C.muted} />
								<Text style={t("regular", 12, C.muted)}>draft saved</Text>
							</View>
							{!narrow && <Text style={t("regular", 12, C.muted)}>·</Text>}
							<Pressable accessibilityRole="button" accessibilityLabel="discard draft" onPress={discardDraft} hitSlop={14} className="hit-14 hover:opacity-80">
								<Text style={t("semibold", 12, C.soft, { textDecorationLine: "underline" })}>discard</Text>
							</Pressable>
						</View>
					)}
					{/* grey until there's something to save, instead of a faded yellow */}
					<Button label="save" icon="check" bg={canSave || saving ? C.accent : C.panel2} fg={canSave || saving ? C.dark : C.muted} loading={saving} disabled={!canSave} onPress={save} />
				</View>
			</View>
		</View>
	);
}

const NoteForm = forwardRef<NoteFormHandle, NoteFormProps>(NoteFormImpl);
export default NoteForm;

/** "ch. 41 ▾" (or "ch. 41–43", "whole series"). Opens a small menu: from / to, or the whole series. */
function ChapterChip({ start, end, wholeSeries, setStart, setEnd, setWholeSeries }: {
	start: string; end: string; wholeSeries: boolean;
	setStart: (v: string) => void; setEnd: (v: string) => void; setWholeSeries: (v: boolean) => void;
})
{
	const [open, setOpen] = useState(false);
	const ref = useRef<View>(null);
	const label = wholeSeries || !start ? "whole series" : end && end !== start ? `ch. ${start}–${end}` : `ch. ${start}`;

	return (
		<View ref={ref} collapsable={false} style={{ alignSelf: "flex-start" }}>
			<Pressable accessibilityRole="button" accessibilityLabel={`this note is about ${label}. change`} accessibilityState={{ expanded: open }} onPress={() => setOpen(true)}
				className="flex-row items-center gap-1.5 rounded-full hover:opacity-90 active:opacity-80" style={{ height: 34, paddingLeft: 13, paddingRight: 10, gap: 6, backgroundColor: C.panel2 }}>
				<Feather name={wholeSeries || !start ? "layers" : "bookmark"} size={14} color={C.accentInk} />
				<Text style={t("semibold", 14, C.text)}>{label}</Text>
				<Feather name={open ? "chevron-up" : "chevron-down"} size={15} color={C.muted} />
			</Pressable>

			<Dropdown anchor={ref} visible={open} onClose={() => setOpen(false)} width={260} label="what this note is about">
				<View style={{ padding: 6 }}>
					<Pressable accessibilityRole="radio" accessibilityState={{ checked: wholeSeries }} accessibilityLabel="whole series" onPress={() => { setWholeSeries(true); setOpen(false); }}
						className="flex-row items-center rounded-2xl hover:bg-[var(--c-panel2)]" style={{ paddingHorizontal: 12, paddingVertical: 12, backgroundColor: wholeSeries ? C.panel2 : "transparent" }}>
						<Text style={[t("semibold", 15, wholeSeries ? C.text : C.soft), { flex: 1 }]}>whole series</Text>
						{wholeSeries && <Feather name="check" size={17} color={C.accentInk} />}
					</Pressable>
					<Pressable accessibilityRole="radio" accessibilityState={{ checked: !wholeSeries }} accessibilityLabel="chapters" onPress={() => setWholeSeries(false)}
						className="rounded-2xl" style={{ paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12, gap: 10, backgroundColor: !wholeSeries ? C.panel2 : "transparent" }}>
						<View className="flex-row items-center">
							<Text style={[t("semibold", 15, !wholeSeries ? C.text : C.soft), { flex: 1 }]}>chapters</Text>
							{!wholeSeries && <Feather name="check" size={17} color={C.accentInk} />}
						</View>
						{!wholeSeries && (
							<View className="flex-row items-center" style={{ gap: 8 }}>
								<ChapterInput label="from chapter" value={start} onChange={setStart} placeholder="from" onDone={() => setOpen(false)} />
								<Text style={t("medium", 14, C.muted)}>–</Text>
								<ChapterInput label="to chapter, optional" value={end} onChange={setEnd} placeholder="to" onDone={() => setOpen(false)} />
							</View>
						)}
					</Pressable>
				</View>
			</Dropdown>
		</View>
	);
}

/** A boxed chapter number inside the chapter menu. */
function ChapterInput({ label, value, onChange, placeholder, onDone }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; onDone: () => void })
{
	return (
		<TextInput
			accessibilityLabel={label}
			value={value}
			onChangeText={(v) => onChange(v.replace(/[^0-9.]/g, ""))}
			onSubmitEditing={onDone}
			placeholder={placeholder}
			placeholderTextColor={C.muted}
			keyboardType="decimal-pad"
			returnKeyType="done"
			selectTextOnFocus
			style={[input(), { flex: 1, minWidth: 0, height: 40, fontSize: 15, textAlign: "center", backgroundColor: C.ink, borderWidth: 1, borderColor: C.line, borderRadius: 12 }]}
		/>
	);
}
