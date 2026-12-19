// The note form, shared by the "+ note" sheet and the full-screen editor:
// chapter range, text, tags and images (pick, drop or paste on web).
// Text in new images is read on-device (tesseract) so notes can be searched by it.
import { Button, C, F, t } from "@/components/brand";
import { CloseButton } from "@/components/Sheet";
import { sanitizeFilename } from "@/components/util";
import { AuthContext } from "@/context/AuthContext";
import { API_URL } from "@/services/AxiosInstance";
import { INoteEntry } from "@/types/INotes";
import { Feather } from "@expo/vector-icons";
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useMemo, useState } from "react";
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { createWorker, PSM } from "tesseract.js";
import { useNoteImages } from "./util";

// an image in the form: one already saved (id) or one added now (uri + fileName)
type FormImage = { key: string; uri: string; savedId?: string; fileName?: string };

export type NoteFormHandle = { requestClose: () => void };

const input = () => ({ color: C.text, fontFamily: F.regular, fontSize: 16, outlineStyle: "none" }) as object;

type NoteFormProps = {
	mangaId: string;
	mangaTitle: string;
	note?: INoteEntry; // edit this note; otherwise make a new one
	suggestedChapter?: number;
	knownTags: string[];
	onCancel: () => void;
	onSaved: () => void;
	page?: boolean; // full-screen editor rather than a sheet
};

function NoteFormImpl({ mangaId, mangaTitle, note, suggestedChapter, knownTags, onCancel, onSaved, page }: NoteFormProps, ref: React.Ref<NoteFormHandle>)
{
	const { token } = useContext(AuthContext);
	const editing = !!note;
	const initial = useMemo(() => ({
		text: note?.text ?? "",
		start: note && note.startChapter >= 0 ? String(note.startChapter) : "",
		end: note?.endChapter ? String(note.endChapter) : "",
		whole: !!note && note.startChapter < 0,
		tags: note?.tags ?? [],
	}), [note]);

	const [text, setText] = useState(initial.text);
	const [start, setStart] = useState(initial.start);
	const [end, setEnd] = useState(initial.end);
	const [wholeSeries, setWholeSeries] = useState(initial.whole);
	const [tags, setTags] = useState<string[]>(initial.tags);
	const [tagDraft, setTagDraft] = useState("");
	const savedImages = useNoteImages(note?.images ?? []);
	const [images, setImages] = useState<FormImage[]>(() => (note?.images ?? []).map((id) => ({ key: id, uri: "", savedId: id })));
	const [deleted, setDeleted] = useState<string[]>([]);
	const [ocr, setOcr] = useState<Record<string, string>>({});
	const [reading, setReading] = useState(0); // images still being read
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [dragging, setDragging] = useState(false);
	const [confirmClose, setConfirmClose] = useState(false);
	const { width } = useWindowDimensions();
	const canDrop = Platform.OS === "web" && width >= 640;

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

	const requestClose = useCallback(() =>
	{
		if (saving) return;
		if (dirty) return setConfirmClose(true);
		onCancel();
	}, [saving, dirty, onCancel]);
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
	const padX = page ? 0 : 18;

	return (
		<View style={{ flex: 1 }}>
			<View className="flex-row items-center gap-3" style={{ paddingHorizontal: padX, paddingTop: page ? 0 : 18, paddingBottom: 6 }}>
				<View style={{ flex: 1 }}>
					<Text accessibilityRole="header" style={t("xbold", page ? 30 : 22, C.text, { letterSpacing: -0.5 })}>{editing ? "edit note" : "new note"}</Text>
					<Text numberOfLines={1} style={t("regular", 14, C.muted, { textTransform: "none" })}>{mangaTitle}</Text>
				</View>
				{!page && <CloseButton onPress={requestClose} />}
			</View>

			<ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: padX, paddingTop: 8, paddingBottom: 14, gap: 14 }}>
				{/* chapter range */}
				<View className="flex-row items-center gap-2 flex-wrap">
					{wholeSeries
						? <Text style={t("medium", 15, C.soft)}>about the whole series</Text>
						: (
							<>
								<ChapterField label="from chapter" value={start} onChange={setStart} placeholder={suggestedChapter ? String(suggestedChapter) : "ch."} autoFocus={!editing} />
								<Text style={t("regular", 15, C.muted)}>to</Text>
								<ChapterField label="to chapter" value={end} onChange={setEnd} placeholder="optional" />
							</>
						)}
					<Pressable accessibilityRole="switch" accessibilityState={{ checked: wholeSeries }} accessibilityLabel="about the whole series" onPress={() => setWholeSeries(!wholeSeries)}
						className="flex-row items-center gap-1.5 rounded-full" style={{ paddingHorizontal: 12, paddingVertical: 8, marginLeft: "auto", backgroundColor: wholeSeries ? C.accent : C.panel2 }}>
						<Feather name="layers" size={14} color={wholeSeries ? C.dark : C.soft} />
						<Text style={t("semibold", 13, wholeSeries ? C.dark : C.soft)}>whole series</Text>
					</Pressable>
				</View>

				{/* text */}
				<TextInput
					accessibilityLabel="note"
					multiline
					value={text}
					onChangeText={setText}
					autoFocus={editing}
					placeholder="what stood out? a line, a theory, a feeling…"
					placeholderTextColor={C.muted}
					style={[input(), { minHeight: page ? 280 : 180, fontSize: 17, lineHeight: 26, textAlignVertical: "top", backgroundColor: page ? C.panel : C.ink, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 16 }]}
				/>

				{/* images */}
				{(images.length > 0 || dragging) && (
					<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
						{images.map((img) => (
							<View key={img.key} style={{ width: page ? 108 : 84, height: page ? 108 : 84, borderRadius: 14, overflow: "hidden", backgroundColor: C.panel2 }}>
								{img.uri ? <Image source={{ uri: img.uri }} resizeMode="cover" style={{ width: "100%", height: "100%" }} /> : <View className="flex-1 items-center justify-center"><ActivityIndicator size="small" color={C.muted} /></View>}
								{!img.savedId && img.fileName && ocr[img.fileName] === undefined && reading > 0 && (
									<View className="absolute inset-0 items-center justify-center" style={{ backgroundColor: "rgba(20,20,20,0.45)" }}><ActivityIndicator size="small" color={C.text} /></View>
								)}
								<Pressable accessibilityRole="button" accessibilityLabel="remove image" onPress={() => removeImage(img)} hitSlop={6}
									className="absolute items-center justify-center rounded-full" style={{ top: 4, right: 4, width: 24, height: 24, backgroundColor: "rgba(20,20,20,0.85)" }}>
									<Feather name="x" size={13} color={C.text} />
								</Pressable>
							</View>
						))}
						{dragging && (
							<View className="items-center justify-center" style={{ width: 84, height: 84, borderRadius: 14, borderWidth: 2, borderStyle: "dashed", borderColor: C.accentInk }}>
								<Feather name="download" size={18} color={C.accentInk} />
							</View>
						)}
					</ScrollView>
				)}

				{/* tags */}
				<View className="gap-2">
					<View className="flex-row flex-wrap items-center gap-1.5">
						{tags.map((tag) => (
							<Pressable key={tag} accessibilityRole="button" accessibilityLabel={`remove tag ${tag}`} onPress={() => setTags(tags.filter((x) => x !== tag))}
								className="flex-row items-center gap-1 rounded-full" style={{ backgroundColor: C.text, paddingLeft: 10, paddingRight: 7, paddingVertical: 4 }}>
								<Text style={t("semibold", 13, C.onText)}>#{tag}</Text>
								<Feather name="x" size={12} color={C.onText} />
							</Pressable>
						))}
						<View className="flex-row items-center gap-1 rounded-full" style={{ borderWidth: 1, borderColor: C.lineStrong, paddingHorizontal: 10, minWidth: 130 }}>
							<Text style={t("medium", 14, C.muted)}>#</Text>
							<TextInput
								accessibilityLabel="add a tag"
								value={tagDraft}
								onChangeText={(v) => (v.endsWith(",") || v.endsWith(" ") ? addTag(v.slice(0, -1)) : setTagDraft(v))}
								onSubmitEditing={() => addTag(tagDraft)}
								submitBehavior="submit"
								placeholder="add tag"
								placeholderTextColor={C.muted}
								autoCapitalize="none"
								style={[input(), { fontSize: 14, paddingVertical: 6, flex: 1, minWidth: 80 }]}
							/>
						</View>
					</View>
					{tagSuggestions.length > 0 && (
						<View className="flex-row flex-wrap gap-1.5">
							{tagSuggestions.map((k) => (
								<Pressable key={k} accessibilityRole="button" accessibilityLabel={`add tag ${k}`} onPress={() => addTag(k)} className="rounded-full hover:bg-[var(--c-panel2)]" style={{ paddingHorizontal: 9, paddingVertical: 3 }}>
									<Text style={t("medium", 13, C.muted)}>+ #{k}</Text>
								</Pressable>
							))}
						</View>
					)}
				</View>
			</ScrollView>

			<View className="gap-2" style={{ paddingHorizontal: padX, paddingTop: 12, borderTopWidth: 1, borderColor: C.line }}>
				{!!error && <Text accessibilityRole="alert" style={t("regular", 14, C.error)}>{error}</Text>}
				{confirmClose
					? (
						<View className="flex-row items-center gap-2.5">
							<Text style={t("medium", 15, C.text, { flex: 1 })}>{editing ? "throw away your changes?" : "throw this note away?"}</Text>
							<Button label="keep writing" bg={C.panel2} fg={C.text} onPress={() => setConfirmClose(false)} />
							<Button label="discard" bg={C.error} fg={C.onError} onPress={onCancel} />
						</View>
					)
					: (
						<View className="flex-row items-center gap-2.5">
							<Pressable accessibilityRole="button" accessibilityLabel="add images" onPress={pick} className="flex-row items-center gap-2 rounded-full hover:bg-[var(--c-panel2)]" style={{ paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: C.lineStrong }}>
								<Feather name="image" size={16} color={C.soft} />
								<Text style={t("semibold", 15, C.soft)}>images</Text>
							</Pressable>
							<Text numberOfLines={1} style={t("regular", 13, C.muted, { flex: 1 })}>
								{reading > 0 ? "reading text in images…" : canDrop ? "or drop / paste images" : ""}
							</Text>
							{page && <Button label="cancel" bg={C.panel2} fg={C.text} onPress={requestClose} />}
							<Button label={editing ? "save changes" : "save note"} icon="check" bg={C.accent} fg={C.dark} loading={saving} disabled={!canSave} onPress={save} />
						</View>
					)}
			</View>
		</View>
	);
}

const NoteForm = forwardRef<NoteFormHandle, NoteFormProps>(NoteFormImpl);
export default NoteForm;

function ChapterField({ label, value, onChange, placeholder, autoFocus }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean })
{
	return (
		<View className="flex-row items-center gap-1.5 rounded-full" style={{ backgroundColor: C.ink, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 }}>
			<Text style={t("semibold", 14, C.muted)}>ch.</Text>
			<TextInput
				accessibilityLabel={label}
				value={value}
				onChangeText={(v) => onChange(v.replace(/[^0-9.]/g, ""))}
				placeholder={placeholder}
				placeholderTextColor={C.muted}
				keyboardType="decimal-pad"
				autoFocus={autoFocus}
				style={[input(), { width: 72, paddingVertical: 9 }]}
			/>
		</View>
	);
}
