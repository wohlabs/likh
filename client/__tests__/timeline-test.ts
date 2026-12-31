import { gapAfter, markOf, sameMark } from "@/components/manga/timeline";

const note = (startChapter: number, endChapter?: number, createdAt = "2025-12-20T12:00:00") => ({ startChapter, endChapter, createdAt });
const on = (createdAt: string) => note(1, undefined, createdAt);

describe("markOf", () =>
{
	test("by chapter: a chapter, a range, or the whole series", () =>
	{
		expect(markOf(note(12), "chapter")).toEqual({ big: "12", small: "ch." });
		expect(markOf(note(12, 12), "chapter")).toEqual({ big: "12", small: "ch." });
		expect(markOf(note(54, 56), "chapter")).toEqual({ big: "54", small: "to 56" });
		expect(markOf(note(-1), "chapter")).toEqual({ big: "all", small: "series" });
	});
	test("by date: the day, with the year only when it isn't this one", () =>
	{
		const now = new Date().getFullYear();
		expect(markOf(on(`${now}-03-09T12:00:00`), "newest")).toMatchObject({ big: "9", year: undefined });
		expect(markOf(on("2023-03-09T12:00:00"), "newest")).toMatchObject({ big: "9", year: "2023" });
		expect(markOf(on("not a date"), "newest").big).toBe("–");
	});
});

test("sameMark: the same day, or exactly the same chapters", () =>
{
	expect(sameMark(on("2025-12-20T08:00:00"), on("2025-12-20T23:00:00"), "newest")).toBe(true);
	expect(sameMark(on("2025-12-20T23:00:00"), on("2025-12-21T01:00:00"), "newest")).toBe(false);
	expect(sameMark(note(54), note(54, 54), "chapter")).toBe(true);
	expect(sameMark(note(54), note(54, 56), "chapter")).toBe(false);
});

describe("gapAfter", () =>
{
	test("days without a note, newest or oldest first", () =>
	{
		const days = [on("2025-12-18T09:00:00"), on("2025-12-04T22:00:00"), on("2025-12-01T10:00:00")];
		expect(gapAfter(days, 0, "newest")).toBe("13 days without a note");
		expect(gapAfter(days, 1, "newest")).toBeNull();
		expect(gapAfter(days, 2, "newest")).toBeNull(); // nothing after the last note
		expect(gapAfter([...days].reverse(), 1, "newest")).toBe("13 days without a note");
	});
	test("chapters without a note, either way round", () =>
	{
		const chapters = [note(-1), note(55, 60), note(100)];
		expect(gapAfter(chapters, 0, "chapter")).toBeNull(); // the whole series isn't a chapter
		expect(gapAfter(chapters, 1, "chapter")).toBe("no notes for ch. 61–99");
		expect(gapAfter([...chapters].reverse(), 0, "chapter")).toBe("no notes for ch. 61–99");
	});
	test("a longer note before it can cover the gap", () =>
	{
		expect(gapAfter([note(1, 50), note(3), note(51)], 1, "chapter")).toBeNull();
	});
});
