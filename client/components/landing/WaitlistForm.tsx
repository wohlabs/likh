// Join the waitlist: just an email, one field and a button side by side (stacked on narrow screens).
// No other questions, so nobody gives up halfway.
import { C, t, tilt } from "@/components/brand";
import { joinWaitlist } from "@/services/waitlist.service";
import { Feather } from "@expo/vector-icons";
import React, { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, TextInput, View } from "react-native";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type WaitlistFormHandle = { focus: () => void };

const WaitlistForm = forwardRef<WaitlistFormHandle, { stacked: boolean; source: string; center?: boolean }>(function WaitlistFormImpl({ stacked, source, center = true }, ref)
{
	const input = useRef<TextInput>(null);
	useImperativeHandle(ref, () => ({ focus: () => input.current?.focus() }), []);
	const [email, setEmail] = useState("");
	const [website, setWebsite] = useState(""); // honeypot: hidden from people, bots fill it
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [done, setDone] = useState(false);
	const [focus, setFocus] = useState(false);

	const submit = async () =>
	{
		if (busy) return;
		if (!EMAIL.test(email.trim())) return setError("that email doesn’t look right.");
		setError(null);
		setBusy(true);
		const res = await joinWaitlist({ email: email.trim(), source, website });
		setBusy(false);
		if (res.success) setDone(true);
		else setError(res.error.toLowerCase());
	};

	if (done)
	{
		return (
			<View accessibilityLiveRegion="polite" className={`flex-row items-center ${center ? "self-center" : ""}`} style={{ gap: 12, paddingVertical: 6 }}>
				<View className="items-center justify-center rounded-full" style={[{ width: 38, height: 38, backgroundColor: C.accent }, tilt(-6)]}>
					<Feather name="check" size={19} color={C.dark} />
				</View>
				<View style={{ flexShrink: 1 }}>
					<Text style={t("bold", 18, C.text)}>you’re on the list.</Text>
					<Text style={t("regular", 14, C.muted)}>we’ll email {email.trim()} when your spot opens.</Text>
				</View>
			</View>
		);
	}

	return (
		<View style={{ width: "100%", maxWidth: 520, alignSelf: center ? "center" : "flex-start", gap: 10 }}>
			<View style={{ flexDirection: stacked ? "column" : "row", gap: 10 }}>
				<TextInput
					ref={input}
					accessibilityLabel="your email"
					value={email}
					onChangeText={(v) => { setEmail(v); setError(null); }}
					onSubmitEditing={submit}
					onFocus={() => setFocus(true)}
					onBlur={() => setFocus(false)}
					placeholder="your email"
					placeholderTextColor={C.muted}
					keyboardType="email-address"
					autoComplete="email"
					autoCapitalize="none"
					autoCorrect={false}
					returnKeyType="go"
					style={[
						t("medium", 16, C.text),
						{ flex: stacked ? undefined : 1, backgroundColor: C.panel2, borderRadius: 999, borderWidth: 1.5, borderColor: error ? C.error : focus ? C.accentInk : "transparent", paddingHorizontal: 22, paddingVertical: 15 },
						Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
					]}
				/>
				<Pressable
					accessibilityRole="button"
					onPress={submit}
					disabled={busy}
					className="flex-row items-center justify-center rounded-full hover:opacity-90 active:opacity-75"
					style={{ gap: 8, backgroundColor: C.text, paddingHorizontal: 24, paddingVertical: 15, opacity: busy ? 0.7 : 1 }}
				>
					{busy && <ActivityIndicator color={C.onText} size="small" />}
					<Text style={t("semibold", 16, C.onText)}>{busy ? "joining…" : "Join the waitlist"}</Text>
				</Pressable>
			</View>

			{/* honeypot: off-screen and skipped by keyboards and screen readers */}
			<View aria-hidden style={{ position: "absolute", left: -10000, width: 1, height: 1, overflow: "hidden" }} importantForAccessibility="no-hide-descendants">
				<TextInput value={website} onChangeText={setWebsite} tabIndex={-1} />
			</View>

			{error && (
				<View accessibilityLiveRegion="polite" className={`flex-row items-center ${center ? "self-center" : ""}`} style={{ gap: 6 }}>
					<Feather name="alert-circle" size={14} color={C.error} />
					<Text style={t("medium", 14, C.error)}>{error}</Text>
				</View>
			)}
		</View>
	);
});

export default WaitlistForm;
