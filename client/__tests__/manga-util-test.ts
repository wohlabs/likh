import { chapterLabel, htmlToPlainText, noteDate, noteViewerDate, publicationLabel, shortDate, statusLabel } from "@/components/manga/util";

jest.mock("@/components/util", () => ({ getImageBase64WithOcr: jest.fn() }));

describe("chapterLabel", () =>
{
	test("whole series, single chapter and ranges", () =>
	{
		expect(chapterLabel({ startChapter: -1 })).toBe("whole series");
		expect(chapterLabel({ startChapter: 12 })).toBe("ch. 12");
		expect(chapterLabel({ startChapter: 12, endChapter: 12 })).toBe("ch. 12");
		expect(chapterLabel({ startChapter: 12, endChapter: 14 })).toBe("ch. 12–14");
	});
});

describe("labels", () =>
{
	test("reading and publication status", () =>
	{
		expect(statusLabel("REPEATING")).toBe("rereading");
		expect(statusLabel(undefined)).toBeUndefined();
		expect(publicationLabel("RELEASING")).toBe("ongoing");
	});

	test("anilist html becomes plain text", () =>
	{
		expect(htmlToPlainText("A<br>B &amp; <i>C</i>")).toBe("A\nB & C");
	});
});

describe("noteDate", () =>
{
	const written = "2025-11-30T10:00:00Z";
	test("written date only when never edited, or edited the same day", () =>
	{
		expect(noteDate({ createdAt: written, modifiedAt: written })).toBe(shortDate(written));
		expect(noteDate({ createdAt: written, modifiedAt: "2025-11-30T10:05:00Z" })).toBe(shortDate(written));
		expect(noteDate({ createdAt: written })).toBe(shortDate(written));
	});
	test("edited on a later day: written first, or edit first when sorted by edited", () =>
	{
		const edited = "2025-12-24T09:00:00Z";
		expect(noteDate({ createdAt: written, modifiedAt: edited })).toBe(`${shortDate(written)} · edited ${shortDate(edited)}`);
		expect(noteDate({ createdAt: written, modifiedAt: edited }, true)).toBe(`edited ${shortDate(edited)} · written ${shortDate(written)}`);
	});
});

describe("noteViewerDate", () =>
{
	const created = "2025-11-30T10:00:00Z";
	test("created date only when never edited, or edited the same day", () =>
	{
		expect(noteViewerDate({ createdAt: created })).toBe(`created ${shortDate(created)}`);
		expect(noteViewerDate({ createdAt: created, modifiedAt: "2025-11-30T10:05:00Z" })).toBe(`created ${shortDate(created)}`);
	});
	test("edited on a later day: edit date first, then created", () =>
	{
		const edited = "2025-12-24T09:00:00Z";
		expect(noteViewerDate({ createdAt: created, modifiedAt: edited })).toBe(`edited ${shortDate(edited)} · created ${shortDate(created)}`);
	});
});
