// The You page as it was before the redesign. Kept only so dev/compare can show it next to the new one; delete once a version is picked.
import { Button, C, t } from "@/components/brand";
import AccountPanel from "@/components/nav/AccountPanel";
import { FLOATING_BAR_SPACE, WIDE_MIN_WIDTH } from "@/components/nav/AppNav";
import { ServerContext } from "@/context/ServerContext";
import api from "@/services/AxiosInstance";
import React, { useContext, useEffect, useState } from "react";
import { ScrollView, Switch, Text, useWindowDimensions, View } from "react-native";

export default function YouPageCurrent()
{
	const { isAvailable } = useContext(ServerContext);
	const { width } = useWindowDimensions();
	const wide = width >= WIDE_MIN_WIDTH;
	const [allowsAdultContent, setAllowsAdultContent] = useState(false);
	const [loaded, setLoaded] = useState(false);
	const [hasChanges, setHasChanges] = useState(false);
	const [saving, setSaving] = useState(false);
	const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

	useEffect(() =>
	{
		if (!isAvailable) return;
		api.get("/users/me/settings")
			.then((response) =>
			{
				setAllowsAdultContent(!!response.data.allowsAdultContent);
				setLoaded(true);
			})
			.catch((error) => console.error("Error fetching settings:", error));
	}, [isAvailable]);

	const save = async () =>
	{
		setSaving(true);
		setStatus(null);
		try
		{
			await api.put("/users/me/settings", { allowsAdultContent });
			setHasChanges(false);
			setStatus({ ok: true, text: "saved." });
		}
		catch
		{
			setStatus({ ok: false, text: "couldn't save. try again?" });
		}
		finally
		{
			setSaving(false);
		}
	};

	return (
		<ScrollView style={{ flex: 1, backgroundColor: C.ink }} contentContainerStyle={{ padding: wide ? 36 : 16, paddingTop: wide ? 40 : 20, paddingBottom: wide ? 48 : FLOATING_BAR_SPACE }}>
			<View style={{ width: "100%", maxWidth: 640, gap: 22 }}>
				<Text accessibilityRole="header" style={t("xbold", wide ? 44 : 34, C.text, { letterSpacing: wide ? -1.8 : -1.2 })}>
					you<Text style={{ color: C.accent }}>.</Text>
				</Text>

				<AccountPanel />

				<View style={{ gap: 10 }}>
					<Text style={[t("semibold", 13, C.muted, { letterSpacing: 0.6 }), { paddingHorizontal: 6 }]}>reading</Text>
					<View className="rounded-3xl" style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, padding: 22, gap: 18 }}>
						<View className="flex-row items-center gap-4">
							<View style={{ flex: 1, gap: 2 }}>
								<Text style={t("semibold", 16, C.text)}>show adult content</Text>
								<Text style={t("regular", 13, C.muted)}>include 18+ manga in search results.</Text>
							</View>
							<Switch
								accessibilityLabel="show adult content"
								value={allowsAdultContent}
								disabled={!loaded}
								onValueChange={(on) =>
								{
									setAllowsAdultContent(on);
									setHasChanges(true);
									setStatus(null);
								}}
								trackColor={{ false: C.lineStrong, true: C.accent }}
								thumbColor={C.text}
								{...{ activeThumbColor: C.dark }}
							/>
						</View>
						<View className="flex-row items-center justify-end gap-3">
							{status && <Text accessibilityRole="alert" style={t("medium", 14, status.ok ? C.soft : C.error)}>{status.text}</Text>}
							<Button label="save" onPress={save} loading={saving} disabled={!hasChanges} bg={C.accent} />
						</View>
					</View>
				</View>
			</View>
		</ScrollView>
	);
}
