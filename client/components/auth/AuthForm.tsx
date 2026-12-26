// Log in and sign up: one card, one step at a time.
//   step 1: username → continue
//   step 2: password (username locked, with "change") → log in / create account
// Log in ↔ sign up switches in place (same screen, URL updated), keeping what was typed.
// Motion: steps slide in from the side, the card resizes smoothly, the heading
// fades between modes, errors shake the card, password rules tick off as they're met
// and fold into "password looks good" once all are.
import Tap from "@/components/Tap";
import { Button, C, F, Highlight, t } from "@/components/brand";
import { AuthContext } from "@/context/AuthContext";
import { loginUser, registerUser } from "@/services/users.service";
import { Feather } from "@expo/vector-icons";
import HomeMark from "@/components/auth/HomeMark";
import { signupsClosed } from "@/components/landing/signups";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useContext, useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, Text, TextInput, TextStyle, useWindowDimensions, View } from "react-native";
import Animated, {
	FadeIn, FadeInDown, FadeInLeft, FadeInRight, FadeOut, interpolateColor, LinearTransition, ReduceMotion,
	useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming,
} from "react-native-reanimated";

type Mode = "login" | "signup";
type Step = "username" | "password";

const ENTER_MS = 260;
const layout = LinearTransition.duration(240).reduceMotion(ReduceMotion.System);
const forward = FadeInRight.duration(ENTER_MS).reduceMotion(ReduceMotion.System);
const back = FadeInLeft.duration(ENTER_MS).reduceMotion(ReduceMotion.System);
const fade = FadeIn.duration(220).reduceMotion(ReduceMotion.System);

const COPY = {
	login: {
		title: "log in", lead: "welcome", mark: "back.",
		sub: { username: "pick up where you left off.", password: "enter your password to open your journal." },
		submit: "log in", busy: "logging in…", swapAsk: "new to likh?", swapTo: "sign up",
	},
	signup: {
		title: "sign up", lead: "start your", mark: "journal.",
		sub: { username: "pick a username. no email needed.", password: "now a password to keep your journal safe." },
		submit: "create account", busy: "creating account…", swapAsk: "have an account?", swapTo: "log in",
	},
};

// Same rules the server enforces.
const PASSWORD_RULES: { label: string; test: (p: string) => boolean }[] = [
	{ label: "8+ characters", test: (p) => p.length >= 8 },
	{ label: "uppercase letter", test: (p) => /[A-Z]/.test(p) },
	{ label: "lowercase letter", test: (p) => /[a-z]/.test(p) },
	{ label: "number", test: (p) => /\d/.test(p) },
	{ label: "symbol (like ! or @)", test: (p) => /\W/.test(p) },
	{ label: "no spaces", test: (p) => p.length > 0 && !/\s/.test(p) },
];

// Outfit has no italics. Browsers slant it anyway; iOS doesn't, so there it's a similar font that comes with it.
const ITALIC: TextStyle = { fontStyle: "italic", ...(Platform.OS === "ios" && { fontFamily: "AvenirNext-MediumItalic" }) };

// An error, plus an optional name after it (in italics) and a one-tap fix ("sign up instead").
type Problem = { text: string; name?: string; fix?: { label: string; run: () => void } };

function Field({
	label, action, value, onChangeText, onSubmitEditing, secure, locked, autoFocus, autoComplete, returnKeyType, inputRef,
}: {
	inputRef?: React.RefObject<TextInput | null>;
	label: string; action?: { label: string; onPress: () => void }; value: string;
	onChangeText?: (v: string) => void; onSubmitEditing?: () => void; secure?: boolean; locked?: boolean;
	autoFocus?: boolean; autoComplete: "username" | "current-password" | "new-password"; returnKeyType?: "next" | "go";
})
{
	const [focused, setFocused] = useState(false);
	const [shown, setShown] = useState(false);
	const focus = useSharedValue(0);
	useEffect(() => { focus.value = withTiming(focused ? 1 : 0, { duration: 160 }); }, [focused, focus]);
	const [lineColor, focusColor] = [C.line, C.accentInk]; // read outside the worklet: C is a live object
	const ring = useAnimatedStyle(() => ({ borderColor: interpolateColor(focus.value, [0, 1], [lineColor, focusColor]) }));

	return (
		<View className="gap-2">
			<View className="flex-row items-center justify-between">
				<Text style={t("medium", 14, C.soft)}>{label}</Text>
				{action && (
					<Pressable accessibilityRole="button" onPress={action.onPress} className="hover:opacity-80">
						<Text style={t("medium", 14, C.muted, { textDecorationLine: "underline" })}>{action.label}</Text>
					</Pressable>
				)}
			</View>
			<Animated.View
				className="flex-row items-center rounded-2xl"
				style={[{ backgroundColor: locked ? C.panel2 : C.ink, borderWidth: 1.5 }, locked ? { borderColor: C.panel2 } : ring]}
			>
				<TextInput
					ref={inputRef}
					accessibilityLabel={label}
					value={value}
					onChangeText={onChangeText}
					onSubmitEditing={onSubmitEditing}
					onFocus={() => setFocused(true)}
					onBlur={() => setFocused(false)}
					editable={!locked}
					secureTextEntry={secure && !shown}
					autoFocus={autoFocus}
					autoComplete={autoComplete}
					autoCapitalize="none"
					autoCorrect={false}
					returnKeyType={returnKeyType}
					submitBehavior="blurAndSubmit"
					// Typed text keeps its case: passwords are case-sensitive.
					style={{ flex: 1, fontFamily: F.regular, fontSize: 16, color: locked ? C.soft : C.text, paddingHorizontal: 16, paddingVertical: 14, outlineStyle: "none" } as object}
				/>
				{secure && (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={shown ? "Hide password" : "Show password"}
						onPress={() => setShown((s) => !s)}
						className="px-4 py-3 hover:opacity-80"
					>
						<Feather name={shown ? "eye-off" : "eye"} size={18} color={C.muted} />
					</Pressable>
				)}
			</Animated.View>
		</View>
	);
}

// One password rule: an empty circle that fills with a yellow check (with a small pop) once met.
function RuleRow({ label, ok }: { label: string; ok: boolean })
{
	const reduce = useReducedMotion();
	const on = useSharedValue(ok ? 1 : 0);
	const scale = useSharedValue(1);
	useEffect(() =>
	{
		on.value = withTiming(ok ? 1 : 0, { duration: 180 });
		if (ok && !reduce) scale.value = withSequence(withTiming(1.25, { duration: 110 }), withSpring(1, { damping: 10, stiffness: 280 }));
	}, [ok, on, scale, reduce]);
	const [accent, offBorder] = [C.accent, C.lineStrong]; // read outside the worklet
	const dot = useAnimatedStyle(() => ({
		backgroundColor: interpolateColor(on.value, [0, 1], ["rgba(0,0,0,0)", accent]),
		borderColor: interpolateColor(on.value, [0, 1], [offBorder, accent]),
		transform: [{ scale: scale.value }],
	}));
	return (
		<View className="flex-row items-center gap-2.5" accessibilityLabel={`${label}: ${ok ? "met" : "not yet"}`}>
			<Animated.View className="items-center justify-center rounded-full" style={[{ width: 18, height: 18, borderWidth: 1.5 }, dot]}>
				{ok && <Feather name="check" size={11} color={C.dark} />}
			</Animated.View>
			<Text style={t("regular", 14, ok ? C.text : C.muted)}>{label}</Text>
		</View>
	);
}

// The password rules as a two-column checklist; folds into one line once all are met.
function PasswordRules({ password }: { password: string })
{
	const met = PASSWORD_RULES.map((r) => r.test(password));
	const done = met.every(Boolean);
	return (
		<Animated.View layout={layout} accessibilityLabel="Password rules">
			{done ? (
				<Animated.View key="done" entering={fade} className="flex-row items-center gap-2.5">
					<View className="items-center justify-center rounded-full" style={{ width: 18, height: 18, backgroundColor: C.accent }}>
						<Feather name="check" size={11} color={C.dark} />
					</View>
					<Text style={t("medium", 14, C.text)}>password looks good.</Text>
				</Animated.View>
			) : (
				<Animated.View key="list" entering={fade} className="flex-row flex-wrap" style={{ rowGap: 10 }}>
					{PASSWORD_RULES.map((r, i) => (
						<View key={r.label} style={{ width: "50%", paddingRight: 8 }}>
							<RuleRow label={r.label} ok={met[i]} />
						</View>
					))}
				</Animated.View>
			)}
		</Animated.View>
	);
}

// Where you were, so it's still there after a trip to the landing page: the username typed so far, and whether
// you'd pressed continue (then you come back to the password). Shared by log in and sign up, kept only while
// the app is open, and forgotten once you've logged in. The password is never kept.
const START = { username: "", step: "username" as Step };
let left = START;

export default function AuthForm()
{
	const { mode: routeMode } = useLocalSearchParams<{ mode: string }>();
	const mode: Mode = routeMode === "register" ? "signup" : "login";
	const copy = COPY[mode];

	const [step, setStep] = useState<Step>(left.step);
	const [dir, setDir] = useState<"forward" | "back">("forward");
	const [username, setUsername] = useState(left.username);
	const [password, setPassword] = useState("");
	const [problem, setProblem] = useState<Problem | null>(null);
	const [busy, setBusy] = useState(false);
	const { login, token } = useContext(AuthContext);
	const { width, height } = useWindowDimensions();
	const mid = width >= 640;
	const reduce = useReducedMotion();
	const usernameRef = useRef<TextInput>(null);
	const passwordRef = useRef<TextInput>(null);

	// Move the cursor into the new step's field once it has slid in.
	useEffect(() =>
	{
		const id = setTimeout(() => (step === "password" ? passwordRef : usernameRef).current?.focus(), 60);
		return () => clearTimeout(id);
	}, [step]);

	// Logged in (now or already) → straight to the library.
	useEffect(() =>
	{
		if (token) router.replace("/app");
	}, [token]);

	const shakeX = useSharedValue(0);
	const shake = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }));
	const fail = (p: Problem) =>
	{
		setProblem(p);
		if (!reduce) shakeX.value = withSequence(...[-9, 9, -6, 6, -3, 0].map((x) => withTiming(x, { duration: 55 })));
	};

	const go = (next: Step) =>
	{
		setDir(next === "password" ? "forward" : "back");
		setProblem(null);
		setStep(next);
		left = { username, step: next };
	};

	const switchMode = (keepStep = true) =>
	{
		setProblem(null);
		setDir("forward");
		if (!keepStep) setStep("username");
		router.setParams({ mode: mode === "login" ? "register" : "login" });
	};

	const next = () =>
	{
		if (!username.trim()) return fail({ text: "enter a username." });
		go("password");
	};

	const submit = async () =>
	{
		if (busy) return;
		const name = username.trim();
		if (!password) return fail({ text: "enter a password." });
		if (mode === "signup" && !PASSWORD_RULES.every((r) => r.test(password)))
			return fail({ text: "your password doesn't meet all the rules below." });

		setProblem(null);
		setBusy(true);
		try
		{
			if (mode === "signup")
			{
				const created = await registerUser(name, password);
				if (!created.success)
				{
					return /exists/i.test(created.error)
						? fail({ text: `the username "${name}" is taken.`, fix: { label: "log in instead", run: () => switchMode() } })
						: fail({ text: created.error });
				}
			}
			const result = await loginUser(name, password);
			if (!result.success)
			{
				if (/not found/i.test(result.error))
				{
					left = { username, step: "username" }; // no account to enter a password for: come back to the username
					return fail({
						text: "there's no account called ",
						name,
						fix: signupsClosed()
							? { label: "join the waitlist", run: () => router.replace("/?join=1") }
							: { label: "sign up instead", run: () => switchMode() },
					});
				}
				if (/incorrect password/i.test(result.error)) return fail({ text: "that password doesn't match." });
				return fail({ text: result.error });
			}
			await login(result.data);
			left = START;
		}
		finally
		{
			setBusy(false);
		}
	};

	const entering = dir === "forward" ? forward : back;

	const problemView = problem && (
		<Animated.View
			key={problem.text + (problem.name ?? "")}
			entering={FadeInDown.duration(200).reduceMotion(ReduceMotion.System)}
			exiting={FadeOut.duration(120)}
			className="flex-row items-start gap-2"
			accessibilityRole="alert"
			accessibilityLiveRegion="polite"
		>
			<Feather name="alert-circle" size={16} color={C.error} style={{ marginTop: 3 }} />
			<Text style={t("medium", 15, C.error, { flex: 1, lineHeight: 22 })}>
				{problem.text}
				{problem.name && <Text style={ITALIC}>{problem.name}</Text>}
				{problem.fix && (problem.name ? " → " : " ")}
				{problem.fix && (
					<Text accessibilityRole="link" onPress={problem.fix.run} style={{ color: C.text, textDecorationLine: "underline" }}>
						{problem.fix.label}
					</Text>
				)}
			</Text>
		</Animated.View>
	);


	return (
		<ScrollView className="dot-grid" style={{ flex: 1, backgroundColor: C.ink }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
			<Stack.Screen options={{ headerShown: false, title: `${copy.title} · likh` }} />

			<View className="flex-1 items-center px-5 pb-12" style={{ paddingTop: Math.max(48, height * 0.12) }}>
				<View className="w-full items-center" style={{ maxWidth: 440 }}>
					<HomeMark size={30} onPress={() => router.dismissTo("/")} />

					<Animated.View key={`title-${mode}`} entering={fade} className="items-center gap-1" style={{ marginTop: 28 }}>
						<Text accessibilityRole="header" style={t("xbold", mid ? 48 : 40, C.text, { letterSpacing: -1.6, lineHeight: mid ? 52 : 44, textAlign: "center" })}>
							{copy.lead}
						</Text>
						<Highlight size={mid ? 48 : 40} align="center">{copy.mark}</Highlight>
					</Animated.View>
					<Animated.Text
						key={`sub-${mode}-${step}`}
						entering={fade}
						style={t("regular", 16, C.soft, { marginTop: 18, textAlign: "center", lineHeight: 23 })}
					>
						{copy.sub[step]}
					</Animated.Text>

					<Animated.View
						layout={layout}
						className="w-full rounded-3xl mt-8 overflow-hidden"
						style={[{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, padding: mid ? 32 : 22 }, shake]}
					>
						{step === "username" ? (
							<Animated.View key="username" entering={entering} className="gap-6">
								<Field
									label="username"
									value={username}
									onChangeText={(v) => { left = { username: v, step: "username" }; setUsername(v); setProblem(null); }}
									onSubmitEditing={next}
									inputRef={usernameRef}
									autoComplete="username"
									returnKeyType="next"
								/>
								{problemView}
								<Button label="continue" icon="arrow-right" onPress={next} size="lg" full />
							</Animated.View>
						) : (
							<Animated.View key="password" entering={entering} className="gap-5">
								<Field label="username" value={username} locked autoComplete="username" action={{ label: "change", onPress: () => go("username") }} />
								<Field
									label="password"
									value={password}
									onChangeText={(v) => { setPassword(v); setProblem(null); }}
									onSubmitEditing={submit}
									secure
									inputRef={passwordRef}
									autoComplete={mode === "login" ? "current-password" : "new-password"}
									returnKeyType="go"
								/>
								{mode === "signup" && <PasswordRules password={password} />}
								{problemView}
								<View className="mt-1">
									<Button label={busy ? copy.busy : copy.submit} onPress={submit} size="lg" loading={busy} full />
								</View>
							</Animated.View>
						)}

						<View className="flex-row justify-center gap-1.5 mt-6">
							<Text style={t("regular", 15, C.muted)}>{copy.swapAsk}</Text>
							<Tap accessibilityRole="link" onPress={() => (mode === "login" && signupsClosed() ? router.replace("/?join=1") : switchMode())} hitSlop={12} className="hover:opacity-80">
								<Text style={t("semibold", 15, C.accentInk)}>{mode === "login" && signupsClosed() ? "join the waitlist" : copy.swapTo}</Text>
							</Tap>
						</View>
					</Animated.View>

					<Text style={t("regular", 14, C.muted, { marginTop: 28, textAlign: "center", lineHeight: 21 })}>
						{mode === "signup" ? "by creating an account, you agree to the " : ""}
						<Text onPress={() => router.push("/privacy")} style={{ color: C.soft, textDecorationLine: "underline" }}>privacy policy</Text>
					</Text>
				</View>
			</View>
		</ScrollView>
	);
}
