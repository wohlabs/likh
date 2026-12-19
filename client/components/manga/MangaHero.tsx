// Top of the manga page: cover, title, facts and the reading actions.
import { Button, C, t } from "@/components/brand";
import Sheet from "@/components/Sheet";
import { getMangaTitle, IMangaDetails } from "@/types/IManga";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { publicationLabel, STATUSES, statusLabel } from "./util";

export type HeroProps = {
	manga: IMangaDetails;
	wide: boolean;
	inLibrary: boolean;
	adding: boolean;
	status?: string;
	favorite: boolean;
	listCount: number; // custom lists this manga is in
	onAdd: () => void;
	onStatus: (status: string) => Promise<boolean>;
	onFavorite: () => void;
	onLists: () => void;
};

export default function MangaHero(p: HeroProps)
{
	const { manga, wide } = p;
	const title = getMangaTitle(manga);
	const facts = [
		manga.chapters ? `${manga.chapters} chapters` : undefined,
		publicationLabel(manga.status),
	].filter(Boolean).join(" · ");
	const coverW = wide ? 300 : 116;

	return (
		<View style={{ flexDirection: wide ? "column" : "row", gap: wide ? 20 : 16, alignItems: "flex-start" }}>
			<View style={{ width: coverW, aspectRatio: 0.7, borderRadius: wide ? 22 : 16, overflow: "hidden", backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line }}>
				{!!manga.coverImage?.large && <Image source={{ uri: manga.coverImage.large }} resizeMode="cover" style={{ width: "100%", height: "100%" }} accessibilityLabel={`${title} cover`} />}
			</View>

			<View style={{ flex: wide ? undefined : 1, minWidth: 0, alignSelf: "stretch" }} className="gap-2">
				<Text accessibilityRole="header" style={t("xbold", wide ? 30 : 24, C.text, { letterSpacing: -0.8, lineHeight: wide ? 33 : 27 })}>{title}</Text>
				{!!facts && <Text style={t("medium", 14, C.muted)}>{facts}</Text>}
				{!!manga.genres?.length && (
					<View className="flex-row flex-wrap gap-1.5" style={{ marginTop: 2 }}>
						{manga.genres.slice(0, wide ? 8 : 4).map((g) => (
							<Text key={g} style={[t("medium", 12, C.soft), { backgroundColor: C.panel2, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, overflow: "hidden" }]}>{g}</Text>
						))}
					</View>
				)}
				{wide && <Actions {...p} />}
			</View>
		</View>
	);
}

/** Status, favorite and lists, or "add to library". Rendered under the hero on phones. */
export function Actions(p: HeroProps)
{
	const [picking, setPicking] = useState(false);
	const [busy, setBusy] = useState<string | null>(null);

	if (!p.inLibrary && !p.status)
	{
		return (
			<View style={{ marginTop: 10 }}>
				<Button label="add to library" icon="plus" bg={C.accent} fg={C.dark} loading={p.adding} onPress={p.onAdd} full={!p.wide} />
			</View>
		);
	}

	const choose = async (value: string) =>
	{
		setBusy(value);
		const ok = await p.onStatus(value);
		setBusy(null);
		if (ok) setPicking(false);
	};

	const current = STATUSES.find((s) => s.value === p.status);

	return (
		<View className="flex-row items-center gap-2" style={{ marginTop: 10 }}>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={`reading status: ${statusLabel(p.status) ?? "not set"}. change`}
				onPress={() => setPicking(true)}
				className="flex-row items-center gap-2 rounded-full hover:opacity-90 active:opacity-75"
				style={{ backgroundColor: p.status ? C.text : C.panel2, paddingLeft: 16, paddingRight: 12, height: 44, flexGrow: p.wide ? 1 : 1 }}
			>
				<Feather name={(current?.icon ?? "circle") as keyof typeof Feather.glyphMap} size={16} color={p.status ? C.onText : C.soft} />
				<Text style={[t("semibold", 15, p.status ? C.onText : C.soft), { flex: 1 }]}>{statusLabel(p.status) ?? "set status"}</Text>
				<Feather name="chevron-down" size={16} color={p.status ? C.onText : C.soft} />
			</Pressable>
			<RoundButton label={p.favorite ? "remove from favorites" : "add to favorites"} active={p.favorite} onPress={p.onFavorite}>
				<Ionicons name={p.favorite ? "heart" : "heart-outline"} size={20} color={p.favorite ? C.dark : C.text} />
			</RoundButton>
			<RoundButton label={p.listCount ? `in ${p.listCount} list${p.listCount === 1 ? "" : "s"}. change` : "add to a list"} active={p.listCount > 0} onPress={p.onLists}>
				<Feather name="bookmark" size={18} color={p.listCount ? C.dark : C.text} />
			</RoundButton>

			<Sheet visible={picking} onClose={() => setPicking(false)} title="reading status" width={380}>
				<View style={{ paddingHorizontal: 8, paddingBottom: 10 }}>
					{STATUSES.map((s) =>
					{
						const on = s.value === p.status;
						return (
							<Pressable key={s.value} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={s.label} onPress={() => choose(s.value)}
								className="flex-row items-center gap-3.5 rounded-2xl hover:bg-[var(--c-panel2)] active:opacity-80" style={{ paddingHorizontal: 14, paddingVertical: 13 }}>
								<Feather name={s.icon as keyof typeof Feather.glyphMap} size={18} color={on ? C.accentInk : C.soft} />
								<Text style={[t(on ? "semibold" : "medium", 16, on ? C.text : C.soft), { flex: 1 }]}>{s.label}</Text>
								{busy === s.value
									? <Text style={t("regular", 13, C.muted)}>saving…</Text>
									: on && <Feather name="check" size={18} color={C.accentInk} />}
							</Pressable>
						);
					})}
				</View>
			</Sheet>
		</View>
	);
}

function RoundButton({ label, active, onPress, children }: { label: string; active: boolean; onPress: () => void; children: React.ReactNode })
{
	return (
		<Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
			className="rounded-full items-center justify-center hover:opacity-90 active:opacity-75"
			style={{ width: 44, height: 44, backgroundColor: active ? C.accent : C.panel2 }}>
			{children}
		</Pressable>
	);
}
