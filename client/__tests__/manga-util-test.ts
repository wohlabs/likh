import { chapterLabel, htmlToPlainText, publicationLabel, statusLabel } from "@/components/manga/util";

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
