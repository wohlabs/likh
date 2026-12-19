// Change your picture and username. The picture saves as soon as you pick it; the name when you press save.
import { Button, C, t } from "@/components/brand";
import { Avatar } from "@/components/nav/AppNav";
import Sheet from "@/components/Sheet";
import { AuthContext } from "@/context/AuthContext";
import { removeAvatar, renameUser, uploadAvatar } from "@/services/profile.service";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import React, { useContext, useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, TextInput, View } from "react-native";
import Toast from "react-native-toast-message";

const USERNAME_RULE = /^[a-z0-9._-]{3,24}$/;

export default function EditProfileSheet({ visible, onClose }: { visible: boolean; onClose: () => void })
{
	const { username, avatar, setProfile } = useContext(AuthContext);
	const [name, setName] = useState(username ?? "");
	const [error, setError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const [photoBusy, setPhotoBusy] = useState(false);
	const [focus, setFocus] = useState(false);

	useEffect(() =>
	{
		if (visible) { setName(username ?? ""); setError(null); }
	}, [visible, username]);

	const clean = name.trim().toLowerCase();
	const changed = clean !== username;
	const valid = USERNAME_RULE.test(clean);

	const pickPhoto = async () =>
	{
		const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
		if (result.canceled) return;
		setPhotoBusy(true);
		const res = await uploadAvatar(result.assets[0].uri, result.assets[0].mimeType ?? "image/jpeg");
		setPhotoBusy(false);
		if (res.success) await setProfile(res.data);
		else Toast.show({ type: "error", text1: res.error.toLowerCase() });
	};

	const dropPhoto = async () =>
	{
		setPhotoBusy(true);
		const res = await removeAvatar();
		setPhotoBusy(false);
		if (res.success) await setProfile(res.data);
		else Toast.show({ type: "error", text1: res.error.toLowerCase() });
	};

	const save = async () =>
	{
		if (!changed) return onClose();
		if (!valid) return setError("3–24 characters: letters, numbers, dots, dashes and underscores.");
		setSaving(true);
		const res = await renameUser(clean);
		setSaving(false);
		if (!res.success) return setError(res.error.toLowerCase());
		await setProfile(res.data);
		Toast.show({ type: "success", text1: "username changed" });
		onClose();
	};

	return (
		<Sheet
			visible={visible}
			onClose={onClose}
			title="edit profile"
			footer={<View style={{ paddingHorizontal: 18, paddingTop: 14, paddingBottom: 10 }}><Button label={saving ? "saving…" : "save"} onPress={save} loading={saving} disabled={changed && !valid} full /></View>}
		>
			<View style={{ gap: 26, paddingHorizontal: 18, paddingBottom: 6 }}>
				<View className="items-center" style={{ gap: 14 }}>
					<View>
						<Avatar name={clean || username} imageId={avatar} size={104} />
						{photoBusy && (
							<View className="absolute inset-0 items-center justify-center rounded-full" style={{ backgroundColor: "rgba(0,0,0,0.45)" }}>
								<ActivityIndicator color="#fff" />
							</View>
						)}
					</View>
					<View className="flex-row" style={{ gap: 8 }}>
						<Pill icon="image" label={avatar ? "change photo" : "add a photo"} onPress={pickPhoto} disabled={photoBusy} />
						{avatar && <Pill icon="trash-2" label="remove" onPress={dropPhoto} disabled={photoBusy} danger />}
					</View>
				</View>

				<View style={{ gap: 8 }}>
					<Text style={t("semibold", 14, C.soft)}>username</Text>
					<TextInput
						accessibilityLabel="username"
						value={name}
						onChangeText={(v) => { setName(v); setError(null); }}
						onSubmitEditing={save}
						onFocus={() => setFocus(true)}
						onBlur={() => setFocus(false)}
						autoCapitalize="none"
						autoCorrect={false}
						maxLength={24}
						style={[
							t("medium", 16, C.text),
							{ backgroundColor: C.ink, borderWidth: 1.5, borderColor: error ? C.error : focus ? C.accentInk : C.line, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 13 },
							Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
						]}
					/>
					{error
						? <Text accessibilityRole="alert" style={t("medium", 13, C.error)}>{error}</Text>
						: <Text style={t("regular", 13, C.muted)}>{changed && valid ? "you'll log in with this name from now on." : "letters, numbers, . _ -"}</Text>}
				</View>
			</View>
		</Sheet>
	);
}

function Pill({ icon, label, onPress, disabled, danger }: { icon: keyof typeof Feather.glyphMap; label: string; onPress: () => void; disabled?: boolean; danger?: boolean })
{
	return (
		<Pressable
			accessibilityRole="button"
			onPress={onPress}
			disabled={disabled}
			className="flex-row items-center rounded-full hover:bg-[var(--c-panel2)] active:opacity-80"
			style={{ gap: 7, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: C.line, opacity: disabled ? 0.5 : 1 }}
		>
			<Feather name={icon} size={14} color={danger ? C.error : C.soft} />
			<Text style={t("semibold", 14, danger ? C.error : C.text)}>{label}</Text>
		</Pressable>
	);
}
