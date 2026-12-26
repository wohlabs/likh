import { chapterCells, chapterSeries, chaptersNoted, meanAndDeviation, noteSummary, overview } from "@/components/analytics/stats";
import { AnalyticsData, NoteSpan } from "@/types/IAnalytics";

const span = (mangaId: number, start: number, end = start, tags: string[] = []): NoteSpan => ({ mangaId, start, end, createdAt: "2026-01-01", tags, images: 0 });

describe("chapterSeries", () =>
{
	it("counts every chapter a note covers, and where notes start", () =>
	{
		const points = chapterSeries([span(1, 2, 4), span(1, 3), span(1, 3, 5)]);
		const at = (c: number) => points.find((p) => p.chapter === c)!;
		expect(points[0].chapter).toBe(1);
		expect(at(1).count).toBe(0);
		expect(at(2)).toMatchObject({ count: 1 });
		expect(at(3)).toMatchObject({ count: 3 });
		expect(at(4)).toMatchObject({ count: 2 });
		expect(at(5)).toMatchObject({ count: 1 });
		expect(points[points.length - 1].chapter).toBe(8); // a little past the last note
	});

	it("stops at the manga's last chapter", () =>
	{
		expect(chapterSeries([span(1, 9, 10)], 10).length).toBe(10);
	});

	it("is empty without notes", () => expect(chapterSeries([])).toEqual([]));

	it("leaves out notes on the whole series, and starts at ch. 0 if you wrote about it", () =>
	{
		expect(chapterSeries([span(1, -1)])).toEqual([]);
		expect(chapterSeries([span(1, -1), span(1, 2)])[0]).toEqual({ chapter: 1, count: 0 });
		expect(chapterSeries([span(1, 0), span(1, 2)])[0]).toEqual({ chapter: 0, count: 1 });
	});
});

describe("note numbers", () =>
{
	it("counts chapters once per manga, even when notes overlap", () =>
	{
		expect(chaptersNoted([span(1, 1, 3), span(1, 2, 4), span(2, 1)])).toBe(5);
		expect(chaptersNoted([span(1, -1), span(1, 1)])).toBe(1); // the whole series isn't a chapter
	});

	it("ranks tags", () =>
	{
		const s = noteSummary([span(1, 1, 1, ["a", "b"]), span(1, 2, 2, ["a"])]);
		expect(s.topTags).toEqual([{ tag: "a", count: 2 }, { tag: "b", count: 1 }]);
		expect(s.manga).toBe(1);
	});
});

describe("overview", () =>
{
	const base: AnalyticsData = {
		library: [
			{ mangaId: 1, status: "COMPLETED", score: 8 },
			{ mangaId: 2, status: "PLANNING", score: 0 },
			{ mangaId: 3, status: null, score: null },
			{ mangaId: 4, status: "CURRENT", score: 10 },
		],
		notes: [],
		media: [
			{ id: 1, title: {}, chapters: 120, genres: ["Drama"] },
			{ id: 2, title: {}, chapters: 40, genres: ["Drama", "Action"] },
			{ id: 4, title: {}, chapters: null, genres: ["Action"] },
		],
		anilist: null,
	};

	it("works from the likh library when AniList isn't linked", () =>
	{
		const o = overview(base);
		expect(o.source).toBe("likh");
		const tile = (l: string) => o.tiles.find((x) => x.label === l)?.value;
		expect(tile("total manga")).toBe("4");
		expect(tile("chapters planned")).toBe("40");
		expect(tile("mean score")).toBe("9");
		expect(tile("standard deviation")).toBe("1");
		expect(o.statuses.find((s) => s.status === "NONE")?.count).toBe(1);
		expect(o.genres[0]).toMatchObject({ count: 2 });
	});

	it("uses AniList's own numbers when linked", () =>
	{
		const o = overview({
			...base,
			anilist: {
				name: "ria", scoreFormat: "POINT_10", chaptersPlanned: 12,
				stats: {
					count: 2, meanScore: 75.5, standardDeviation: 4.25, chaptersRead: 1234, volumesRead: 9,
					scores: [{ score: 9, count: 1, chaptersRead: 10, meanScore: 90 }, { score: 6, count: 1, chaptersRead: 5, meanScore: 60 }],
					lengths: [{ length: "100-199", count: 1, chaptersRead: 1, meanScore: 1 }, { length: "1-9", count: 1, chaptersRead: 1, meanScore: 1 }],
					statuses: [], formats: [], countries: [], genres: [],
				},
			},
		});
		expect(o.source).toBe("anilist");
		expect(o.tiles.map((x) => x.value)).toEqual(["2", "1,234", "9", "12", "75.5", "4.25"]);
	});
});

it("does the maths", () =>
{
	expect(meanAndDeviation([2, 4])).toEqual({ mean: 3, sd: 1 });
});

describe("chapter map", () =>
{
	const pts = (n: number) => Array.from({ length: n }, (_, i) => ({ chapter: i + 1, count: i % 3 }));

	it("one cell per chapter when it fits", () =>
	{
		expect(chapterCells(pts(10), 240)).toHaveLength(10);
	});

	it("groups long series and keeps the busiest count", () =>
	{
		const cells = chapterCells(pts(1000), 240);
		expect(cells.length).toBeLessThanOrEqual(240);
		expect(cells[0]).toEqual({ from: 1, to: 5, count: 2 });
	});
});
