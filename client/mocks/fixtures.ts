// Seed data for mock mode (EXPO_PUBLIC_MOCK=1). Dev only — never shipped to users.
// Manga ids are real AniList ids so covers/titles load from the public AniList API.
import { ICustomList } from "@/types/ICustomList";
import { IUserMediaEntry } from "@/types/IManga";
import { INoteEntry } from "@/types/INotes";

export const MOCK_USERNAME = "ria";

// Unsigned JWT ({"sub":"mock-user","exp":4102444800}) — only decoded client-side, never verified.
export const MOCK_TOKEN =
	"eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiJtb2NrLXVzZXIiLCJleHAiOjQxMDI0NDQ4MDB9.mock";

export const LIBRARY_IDS = [118586, 30642, 105778, 30002, 30656, 30001, 30025, 30013];

// Used when AniList is unreachable (offline).
export const FALLBACK_MANGA: Record<number, { title: string; chapters?: number; status: string; genres: string[] }> = {
	118586: { title: "Frieren: Beyond Journey's End", status: "RELEASING", genres: ["Adventure", "Drama", "Fantasy"] },
	30642: { title: "Vinland Saga", chapters: 224, status: "FINISHED", genres: ["Action", "Adventure", "Drama"] },
	105778: { title: "Chainsaw Man", chapters: 232, status: "FINISHED", genres: ["Action", "Horror"] },
	30002: { title: "Berserk", status: "RELEASING", genres: ["Action", "Drama", "Fantasy"] },
	30656: { title: "Vagabond", status: "HIATUS", genres: ["Action", "Drama"] },
	30001: { title: "Monster", chapters: 162, status: "FINISHED", genres: ["Mystery", "Thriller"] },
	30025: { title: "Fullmetal Alchemist", chapters: 116, status: "FINISHED", genres: ["Action", "Fantasy"] },
	30013: { title: "One Piece", status: "RELEASING", genres: ["Action", "Adventure", "Comedy"] },
};

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

type MockNote = INoteEntry & { _id: string; mangaId: number };

const note = (
	id: string,
	mangaId: number,
	startChapter: number,
	endChapter: number | undefined,
	text: string,
	tags: string[],
	age: number,
	images: string[] = [],
	editedAge = age, // days since the last edit; less than age = edited later
): MockNote => ({
	_id: id,
	id,
	mangaId,
	startChapter,
	endChapter,
	text,
	tags,
	images,
	ocrText: images.map(() => ""),
	fromAnilist: false,
	createdAt: daysAgo(age),
	modifiedAt: daysAgo(editedAge),
});

export const seedNotes = (): MockNote[] => [
	note("n1", 118586, 1, 3, "Frieren measuring time in decades while everyone around her measures it in years. The whole series is going to be about regret arriving late.", ["theme", "favorite"], 21),
	note("n2", 118586, 12, undefined, "Himmel's statue scene. 'Even if I'm gone, I want people to remember us.' Quietly devastating.", ["quote"], 14, ["img1", "img2"], 3), // edited later
	note("n3", 118586, 25, 27, "Fern and Stark arguing is the comic relief but it's also the clearest picture of how Frieren learns to care.", ["character"], 6),
	note("n4", 118586, 40, 41, "Exam arc begins. Love how magic is treated as a craft people study, not a superpower.", ["worldbuilding"], 2),
	note("n5", 30642, 1, 8, "Prologue arc feels like a revenge story. Thorfinn is all anger and no direction.", ["arc"], 40, [], 5),
	note("n6", 30642, 54, 56, "'I have no enemies.' The whole series pivots on this line.", ["quote", "favorite"], 33, ["img2"], 5),
	note("n7", 30642, 100, undefined, "Farmland saga is slow but it's the heart of the book.", ["arc"], 12),
	note("n8", 105778, 1, 2, "Denji's dreams are so small — bread with jam. Sets the tone perfectly.", ["character"], 50),
	note("n9", 105778, 52, undefined, "Makima reveal. Re-reading her earlier scenes now.", ["twist"], 45),
	note("n10", 30002, 83, 95, "Eclipse. Had to stop reading for a day.", ["arc"], 90),
	note("n11", 30656, 200, 205, "Musashi at the farm — learning the sword by learning the soil.", ["theme"], 8),
	note("n12", 30001, 1, 5, "Tenma choosing the boy over the mayor. Every consequence follows from this.", ["theme"], 60),
	// a busier run on Vinland Saga, so the stats chart has some shape
	note("n13", 30642, 3, 5, "Askeladd is the most interesting person in every room he's in.", ["character"], 39),
	note("n14", 30642, 4, 12, "The war chapters: brutal, and the art makes you feel the cold.", ["art", "arc"], 38),
	note("n15", 30642, 10, 14, "Thors' backstory. 'A true warrior needs no sword.'", ["quote"], 37),
	note("n16", 30642, 13, undefined, "Rewatching this page — the duel staging is perfect.", ["art"], 36),
	note("n17", 30642, 30, 35, "London bridge battle. Thorkell is pure chaos and I love it.", ["character"], 30, [], 27),
	note("n18", 30642, 33, 34, "Canute's turn begins.", ["twist"], 29),
	note("n19", 30642, 54, undefined, "Askeladd's last move. Didn't see it coming.", ["twist", "favorite"], 27),
	note("n20", 30642, 55, 60, "Aftermath. Thorfinn has nothing left to fight for.", ["arc"], 26),
	note("n21", 30642, 100, 104, "Einar and Thorfinn working the field together.", ["character"], 11),
	note("n23", 30642, -1, undefined, "A revenge story that slowly turns into a story about peace.", ["theme"], 9),
	note("n22", 30642, 101, undefined, "'Let's build a land with no war and no slavery.'", ["quote", "theme"], 10),
];

export const seedLists = (): ICustomList[] => [
	{ _id: "fav", name: "Favorites", description: "", isFavorite: true, manga: [118586, 30642, 30656].map((mangaId) => ({ mangaId, addedAt: new Date() })) },
	{ _id: "l1", name: "Re-read", description: "Worth a second pass", isFavorite: false, manga: [30642, 30001].map((mangaId) => ({ mangaId, addedAt: new Date() })) },
	{ _id: "l2", name: "Slow burns", description: "", isFavorite: false, manga: [118586, 30656].map((mangaId) => ({ mangaId, addedAt: new Date() })) },
	{ _id: "l3", name: "Lend to friends", description: "", isFavorite: false, manga: [105778].map((mangaId) => ({ mangaId, addedAt: new Date() })) },
];

export const seedMediaEntries = (): Record<number, IUserMediaEntry> => ({
	118586: { id: "m1", mangaId: 118586, status: "CURRENT", score: 9 },
	30642: { id: "m2", mangaId: 30642, status: "COMPLETED", score: 10 },
	105778: { id: "m3", mangaId: 105778, status: "COMPLETED", score: 8 },
	30656: { id: "m4", mangaId: 30656, status: "PAUSED", score: 9 },
	30013: { id: "m5", mangaId: 30013, status: "PLANNING", score: 0 },
});

export const MOCK_SUMMARY = {
	summary:
		"Your notes trace a story about time and memory: how relationships only reveal their weight after they end, and how Frieren slowly learns to value the people around her.",
	key_points_by_chapter: [
		{ chapter_group: "Ch. 1–3", point: "Frieren's sense of time is set up as the central tension." },
		{ chapter_group: "Ch. 12", point: "Himmel's legacy becomes the emotional anchor." },
		{ chapter_group: "Ch. 25–27", point: "Fern and Stark show Frieren learning to care." },
		{ chapter_group: "Ch. 40–41", point: "Magic treated as a craft in the exam arc." },
	],
};

// Placeholder "panel" image for note attachments.
export const panelSvg = (label: string) =>
	`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
	<rect width="600" height="400" fill="#e4e4e7"/>
	<rect x="20" y="20" width="270" height="170" fill="#d4d4d8"/>
	<rect x="310" y="20" width="270" height="360" fill="#d4d4d8"/>
	<rect x="20" y="210" width="270" height="170" fill="#d4d4d8"/>
	<text x="300" y="210" font-family="sans-serif" font-size="28" text-anchor="middle" fill="#71717a">${label}</text>
</svg>`;

export const placeholderCover = (title: string) =>
	"data:image/svg+xml;utf8," +
	encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="460" height="650"><rect width="460" height="650" fill="#27272a"/><text x="230" y="325" font-family="sans-serif" font-size="32" text-anchor="middle" fill="#fafafa">${title}</text></svg>`,
	);
