// Privacy policy.
// DRAFT written from what the code does as of Dec 2026. Before this goes live:
//   1. fill in CONTACT_EMAIL and SERVER_HOST below,
//   2. have the owners read it end to end (and a lawyer, if likh starts charging),
//   3. update it whenever the app starts collecting something new.
import { C, t } from "@/components/brand";
import { usePageWidth } from "@/components/pageWidth";
import StaticLayouts, { SPLIT_AT_640 } from "@/components/StaticLayouts";
import { removeStaticPage } from "@/components/StaticPage";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

const LAST_UPDATED = "December 17, 2026";
const CONTACT_EMAIL = ""; // TODO: add a contact email before publishing
const SERVER_HOST = ""; // TODO: name the company hosting the likh server and database

type Section = { title: string; items: string[] };

const SECTIONS: Section[] = [
	{
		title: "What we collect",
		items: [
			"Your account: a username and a password. The password is stored as a one-way hash (bcrypt), so we can't read it. We don't ask for your email or real name.",
			"Your library: the manga you add, your lists, your reading status and score for each series, and your adult-content setting.",
			"Your notes: the text, chapter numbers, tags, and when each note was created or changed.",
			"Your screenshots: images you attach to notes are stored in our database, along with any text detected in them so you can search it.",
			"AniList, if you link it: an access token that lets likh read your reading status and notes from AniList. You can link AniList or not; likh works without it.",
		],
	},
	{
		title: "If you join the waitlist",
		items: [
			"While sign-ups are closed, the home page has a waitlist form. It collects only your email, plus which version of the home page you signed up from.",
			"We use it only to email you when there's a spot for you. We won't send you anything else or share it with anyone.",
			"Want off the list? Contact us (below) and we'll delete your entry.",
		],
	},
	{
		title: "How we use it",
		items: [
			"Only to run likh: showing your library, saving and searching your notes, and writing recaps when you ask for one.",
			"We don't sell your data, show ads, or use analytics or tracking tools.",
		],
	},
	{
		title: "Services we share data with",
		items: [
			"AniList provides manga titles, covers and details. If you link your account, likh uses your token to read your AniList entries and notes.",
			"Google (Gemini API) writes AI recaps. Only when you ask for a recap, the text, tags and chapter numbers of your notes for that manga are sent to Google to generate it. Screenshots are not sent.",
			`Hosting: the web app is hosted by Expo (EAS Hosting). The likh server and database are hosted by ${SERVER_HOST || "[hosting provider]"}.`,
		],
	},
	{
		title: "On your device",
		items: [
			"likh keeps you signed in by storing a login token in your browser or device storage. It also stores your theme choice and a copy of recently viewed notes so pages load faster. Logging out removes the login token.",
		],
	},
	{
		title: "Keeping and deleting your data",
		items: [
			"We keep your data while your account exists.",
			"You can delete any note or list in the app at any time; deleting a note also deletes its screenshots.",
			"To delete your whole account and everything in it, contact us (below). There's no delete-account button yet.",
		],
	},
	{
		title: "Security",
		items: [
			"We take reasonable steps to protect your data, but likh is a small project and no system is perfectly secure. Please don't put anything in your notes you couldn't afford to have exposed.",
		],
	},
	{
		title: "Changes",
		items: ["If we change what we collect or how we use it, we'll update this page and the date at the top."],
	},
];

export default function PrivacyPage()
{
	useEffect(removeStaticPage, []); // this live page is drawn now
	return <StaticLayouts layouts={SPLIT_AT_640}><Privacy /></StaticLayouts>;
}

function Privacy()
{
	const mid = usePageWidth() >= 640;

	return (
		<ScrollView className="flex-1" style={{ backgroundColor: C.ink }}>
			<View className={`w-full max-w-3xl self-center ${mid ? "px-10 py-16" : "px-5 py-10"}`}>
				<Pressable onPress={() => router.push("/")} className="flex-row items-center gap-2 mb-10 hover:opacity-80">
					<Feather name="arrow-left" size={16} color={C.soft} />
					<Text style={t("xbold", 22, C.text, { letterSpacing: -0.8 })}>
						likh<Text style={{ color: C.accent }}>.</Text>
					</Text>
				</Pressable>

				<Text accessibilityRole="header" style={t("xbold", mid ? 52 : 38, C.text, { letterSpacing: -1.6, lineHeight: mid ? 56 : 42 })}>Privacy</Text>
				<Text style={t("regular", 14, C.muted, { marginTop: 10 })}>Last updated {LAST_UPDATED}</Text>
				<Text style={t("regular", 17, C.soft, { marginTop: 24, lineHeight: 26 })}>
					likh is a reading journal for manga. This page explains what we store when you use it, why, and who else sees it.
				</Text>

				{SECTIONS.map((section) => (
					<View key={section.title} className="mt-12">
						<Text style={t("bold", 22, C.text, { letterSpacing: -0.4, marginBottom: 14 })}>{section.title}</Text>
						<View className="gap-3">
							{section.items.map((item) => (
								<View key={item} className="flex-row gap-3">
									<View className="w-1.5 h-1.5 rounded-full mt-2.5" style={{ backgroundColor: C.accent }} />
									<Text style={t("regular", 16, C.soft, { lineHeight: 25, flex: 1 })}>{item}</Text>
								</View>
							))}
						</View>
					</View>
				))}

				<View className="mt-12 rounded-2xl p-6" style={{ borderWidth: 1, borderColor: C.line }}>
					<Text style={t("bold", 22, C.text, { letterSpacing: -0.4, marginBottom: 8 })}>Contact</Text>
					<Text style={t("regular", 16, C.soft, { lineHeight: 25 })}>
						Questions, or want your account deleted? Email {CONTACT_EMAIL || "[contact email]"}.
					</Text>
				</View>
			</View>
		</ScrollView>
	);
}
