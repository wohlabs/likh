// likh 2.0 "You": who you are on the left, your settings on the right (stacked on phones).
// Every setting saves the moment you change it, to your account: no save button.
// Stats open from here (they aren't a tab). Log out is always last.
import { openAnilistLogin, useAnilistStatus } from "@/components/AnilistRelink";
import { C, PALETTES, Scheme, t } from "@/components/brand";
import { useLibrary } from "@/components/library/useLibrary";
import { isAnilistLinked } from "@/components/nav/AccountPanel";
import { Avatar, FLOATING_BAR_SPACE, useTopSpace, WIDE_MIN_WIDTH } from "@/components/nav/AppNav";
import EditProfileSheet from "@/components/you/EditProfileSheet";
import { AuthContext } from "@/context/AuthContext";
import { ServerContext } from "@/context/ServerContext";
import { GLASS_SUPPORTED } from "@/components/glassSupport";
import { ThemeMode, useTheme } from "@/context/ThemeContext";
import api from "@/services/AxiosInstance";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useContext, useEffect, useState } from "react";
import { Image, Pressable, ScrollView, Switch, Text, useWindowDimensions, View } from "react-native";
import Toast from "react-native-toast-message";

export default function YouPage()
{
	const { width } = useWindowDimensions();
	const wide = width >= WIDE_MIN_WIDTH;
	const twoCol = width >= 900;
	const topSpace = useTopSpace(); // room for the floating glass top bar

	return (
		<ScrollView style={{ flex: 1, backgroundColor: C.ink }} contentContainerStyle={{ padding: wide ? 36 : 16, paddingTop: (wide ? 40 : 20) + topSpace, paddingBottom: wide ? 56 : FLOATING_BAR_SPACE, alignItems: "center" }}>
			<View style={{ width: "100%", maxWidth: 1000, gap: wide ? 26 : 18 }}>
				<Text accessibilityRole="header" style={t("xbold", wide ? 44 : 34, C.text, { letterSpacing: wide ? -1.8 : -1.2 })}>
					you<Text style={{ color: C.accent }}>.</Text>
				</Text>
				<View style={{ flexDirection: twoCol ? "row" : "column", alignItems: twoCol ? "stretch" : "flex-start", gap: 18 }}>
					<Profile wide={twoCol} />
					<Settings />
				</View>
				{/* on phones, log out is the last thing on the page */}
				{!twoCol && <LogOut />}
			</View>
		</ScrollView>
	);
}

// ---------- who you are ----------

function Profile({ wide }: { wide: boolean })
{
	const router = useRouter();
	const { username, avatar } = useContext(AuthContext);
	const { libraryIds, customLists, loading } = useLibrary();
	const [editing, setEditing] = useState(false);
	const counts = loading ? " " : `${libraryIds.length} manga · ${customLists.length} ${customLists.length === 1 ? "list" : "lists"}`;

	return (
		<View
			className="rounded-3xl"
			style={{ width: wide ? 300 : "100%", backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, padding: wide ? 26 : 18, gap: wide ? 22 : 16 }}
		>
			{/* picture and name together open edit profile */}
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={`edit profile, ${username ?? "you"}`}
				onPress={() => setEditing(true)}
				className="hover:opacity-90 active:opacity-80"
				style={{ flexDirection: wide ? "column" : "row", alignItems: wide ? "flex-start" : "center", gap: wide ? 16 : 14 }}
			>
				<View>
					<Avatar name={username} imageId={avatar} size={wide ? 84 : 58} />
					<View className="absolute items-center justify-center rounded-full" style={{ right: -2, bottom: -2, width: wide ? 28 : 22, height: wide ? 28 : 22, backgroundColor: C.text, borderWidth: 2, borderColor: C.panel }}>
						<Feather name="edit-2" size={wide ? 12 : 10} color={C.onText} />
					</View>
				</View>
				<View style={{ flex: wide ? undefined : 1, gap: 3, minWidth: 0 }}>
					<Text numberOfLines={1} style={t("xbold", wide ? 30 : 24, C.text, { letterSpacing: -0.8 })}>{username ?? "you"}</Text>
					<Text style={t("medium", 14, C.muted)}>{counts}</Text>
				</View>
			</Pressable>

			<CardButton icon="bar-chart-2" label="your stats" onPress={() => router.push("/app/analytics")} arrow />

			{/* on desktop, log out closes the profile column */}
			{wide && <View style={{ flex: 1, justifyContent: "flex-end" }}><LogOut /></View>}

			<EditProfileSheet visible={editing} onClose={() => setEditing(false)} />
		</View>
	);
}

function CardButton({ icon, label, onPress, arrow }: { icon: keyof typeof Feather.glyphMap; label: string; onPress: () => void; arrow?: boolean })
{
	return (
		<Pressable
			accessibilityRole={arrow ? "link" : "button"}
			onPress={onPress}
			className="flex-row items-center justify-between rounded-2xl hover:bg-[var(--c-panel2)] active:opacity-80"
			style={{ gap: 10, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: C.line }}
		>
			<View className="flex-row items-center" style={{ gap: 10 }}>
				<Feather name={icon} size={17} color={C.soft} />
				<Text style={t("semibold", 15, C.text)}>{label}</Text>
			</View>
			{arrow && <Feather name="arrow-right" size={16} color={C.muted} />}
		</Pressable>
	);
}

function LogOut()
{
	const router = useRouter();
	const { logout } = useContext(AuthContext);
	return (
		<Pressable
			accessibilityRole="button"
			onPress={async () =>
			{
				await logout();
				router.replace("/app/users/login");
			}}
			className="flex-row items-center justify-center rounded-2xl hover:bg-[var(--c-panel2)] active:opacity-80"
			style={{ gap: 10, paddingHorizontal: 14, paddingVertical: 13, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel }}
		>
			<Feather name="log-out" size={17} color={C.error} />
			<Text style={t("semibold", 15, C.error)}>log out</Text>
		</Pressable>
	);
}

// ---------- settings ----------

function Settings()
{
	return (
		<View className="rounded-3xl" style={{ flex: 1, width: "100%", backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, paddingHorizontal: 22 }}>
			<AnilistRow />
			<Divider />
			<ThemeRow />
			{GLASS_SUPPORTED && <><Divider /><GlassRow /></>}
			<Divider />
			<AdultRow />
		</View>
	);
}

const Divider = () => <View style={{ height: 1, backgroundColor: C.line }} />;

function SettingRow({ title, sub, subColor, right, children }: { title: string; sub?: string; subColor?: string; right?: React.ReactNode; children?: React.ReactNode })
{
	return (
		<View style={{ paddingVertical: 20, gap: 16 }}>
			<View className="flex-row items-center" style={{ gap: 14 }}>
				<View style={{ flex: 1, gap: 2 }}>
					<Text style={t("semibold", 16, C.text)}>{title}</Text>
					{sub && <Text style={t("regular", 13, subColor ?? C.muted)}>{sub}</Text>}
				</View>
				{right}
			</View>
			{children}
		</View>
	);
}

function AnilistRow()
{
	const { anilistToken } = useContext(AuthContext);
	const { status } = useAnilistStatus();
	const linked = isAnilistLinked(anilistToken);
	const expired = linked && status === "expired";

	return (
		<View className="flex-row items-center" style={{ paddingVertical: 20, gap: 14 }}>
			{/* AniList's mark on its own navy, as it appears on AniList */}
			<View className="items-center justify-center rounded-xl" style={{ width: 42, height: 42, backgroundColor: "#152232" }}>
				<Image accessibilityLabel="AniList" source={require("@/assets/images/anilist-on-dark.png")} style={{ width: 26, height: 20 }} resizeMode="contain" />
			</View>
			<View style={{ flex: 1, gap: 2 }}>
				<Text style={t("semibold", 16, C.text)}>anilist</Text>
				<Text style={t("regular", 13, expired ? C.error : C.muted)}>
					{expired ? "link expired, not syncing" : linked ? "synced" : "not linked"}
				</Text>
			</View>
			{expired || !linked
				? (
					<Pressable
						accessibilityRole="button"
						onPress={openAnilistLogin}
						className="rounded-full hover:opacity-90 active:opacity-75"
						style={{ paddingHorizontal: 16, paddingVertical: 8, backgroundColor: expired ? C.accent : C.text }}
					>
						<Text style={t("semibold", 14, expired ? C.dark : C.onText)}>{expired ? "relink" : "link"}</Text>
					</Pressable>
				)
				: (
					<View className="flex-row items-center rounded-full" style={{ gap: 6, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: C.panel2 }}>
						<Feather name="check" size={14} color={C.accentInk} />
						<Text style={t("semibold", 13, C.soft)}>linked</Text>
					</View>
				)}
		</View>
	);
}

const MODES: { value: ThemeMode; label: string; icon: keyof typeof Feather.glyphMap }[] = [
	{ value: "dark", label: "dark", icon: "moon" },
	{ value: "light", label: "light", icon: "sun" },
	{ value: "system", label: "system", icon: "monitor" },
];

function ThemeRow()
{
	const { mode, scheme, setMode } = useTheme();
	return (
		<SettingRow title="theme" sub={mode === "system" ? `matches your device: ${scheme} right now` : "saved to your account"}>
			<View accessibilityRole="radiogroup" accessibilityLabel="theme" className="flex-row" style={{ gap: 10 }}>
				{MODES.map((m) =>
				{
					const on = m.value === mode;
					return (
						<Pressable
							key={m.value}
							accessibilityRole="radio"
							accessibilityState={{ checked: on }}
							accessibilityLabel={`${m.label} theme`}
							onPress={() => setMode(m.value)}
							className="rounded-2xl hover:opacity-90"
							style={{ flex: 1, padding: 6, gap: 8, borderWidth: 2, borderColor: on ? C.text : C.line }}
						>
							<View className="flex-row overflow-hidden rounded-xl" style={{ height: 70 }}>
								{m.value === "system"
									? <><Preview scheme="dark" tiles={2} /><Preview scheme="light" tiles={2} /></>
									: <Preview scheme={m.value} />}
							</View>
							<View className="flex-row items-center justify-between" style={{ paddingHorizontal: 4, paddingBottom: 2 }}>
								<View className="flex-row items-center" style={{ gap: 6 }}>
									<Feather name={m.icon} size={13} color={on ? C.text : C.muted} />
									<Text style={t("semibold", 13, on ? C.text : C.soft)}>{m.label}</Text>
								</View>
								{on && <Feather name="check-circle" size={14} color={C.text} />}
							</View>
						</Pressable>
					);
				})}
			</View>
		</SettingRow>
	);
}

/** A tiny drawing of a likh page in that theme's colours. */
function Preview({ scheme, tiles = 3 }: { scheme: Scheme; tiles?: number })
{
	const p = PALETTES[scheme];
	return (
		<View style={{ flex: 1, backgroundColor: p.ink, padding: 9, gap: 6 }}>
			<View className="flex-row items-center" style={{ gap: 4 }}>
				<View style={{ width: 18, height: 5, borderRadius: 3, backgroundColor: p.text }} />
				<View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: p.accent }} />
			</View>
			<View className="flex-row" style={{ gap: 5, flex: 1 }}>
				{Array.from({ length: tiles }, (_, i) => (
					<View key={i} style={{ flex: 1, borderRadius: 4, backgroundColor: p.panel, borderWidth: 1, borderColor: p.line }} />
				))}
			</View>
		</View>
	);
}

/** Glass on/off. Saved to the account like the theme; shown only where glass can be drawn. */
function GlassRow()
{
	const { glass, glassOn, setGlass } = useTheme();
	const held = glass && !glassOn; // on, but the device asks for less transparency
	return (
		<SettingRow
			title="glass effects"
			sub={held ? "off while your device asks for less transparency" : "see-through bars and search"}
			right={(
				<Switch
					accessibilityLabel="glass effects: see-through bars and search"
					value={glass}
					onValueChange={setGlass}
					trackColor={{ false: C.lineStrong, true: C.accent }}
					thumbColor={C.text}
					{...{ activeThumbColor: C.dark }}
				/>
			)}
		/>
	);
}

// last known value, per account: switching theme redraws the page, and without this the switch
// started off and flicked on once the server answered
let adultCache: { token: string; on: boolean } | null = null;

function AdultRow()
{
	const { isAvailable } = useContext(ServerContext);
	const { token } = useContext(AuthContext);
	const cached = adultCache && adultCache.token === token ? adultCache.on : null;
	const [on, setOnState] = useState<boolean | null>(cached);
	const setOn = (value: boolean) =>
	{
		setOnState(value);
		if (token) adultCache = { token, on: value };
	};

	useEffect(() =>
	{
		if (!isAvailable || !token) return;
		api.get("/users/me/settings").then((res) =>
		{
			const value = !!res.data.allowsAdultContent;
			setOnState(value);
			adultCache = { token, on: value };
		}).catch(() => {});
	}, [isAvailable, token]);

	const change = async (next: boolean) =>
	{
		setOn(next);
		try
		{
			await api.put("/users/me/settings", { allowsAdultContent: next });
		}
		catch
		{
			setOn(!next);
			Toast.show({ type: "error", text1: "couldn't save that. try again?" });
		}
	};

	return (
		<SettingRow
			title="show 18+ manga"
			sub="in search results"
			right={(
				<Switch
					accessibilityLabel="show 18+ manga in search results"
					value={!!on}
					disabled={on === null}
					onValueChange={change}
					trackColor={{ false: C.lineStrong, true: C.accent }}
					thumbColor={C.text}
					{...{ activeThumbColor: C.dark }}
				/>
			)}
		/>
	);
}
