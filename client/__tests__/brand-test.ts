jest.mock("@expo/vector-icons", () => ({ Feather: () => null }));

import { C, currentScheme, PALETTES, setPalette, t } from "@/components/brand";

describe("palette", () =>
{
	afterEach(() => setPalette("dark"));

	test("C reads the active theme", () =>
	{
		setPalette("dark");
		expect(C.ink).toBe(PALETTES.dark.ink);
		setPalette("light");
		expect(C.ink).toBe(PALETTES.light.ink);
		expect(currentScheme()).toBe("light");
	});

	test("both themes define the same colours", () =>
	{
		expect(Object.keys(PALETTES.light).sort()).toEqual(Object.keys(PALETTES.dark).sort());
	});

	test("text on fills stays readable: on-text flips, text on yellow doesn't", () =>
	{
		expect(PALETTES.dark.onText).not.toBe(PALETTES.light.onText);
		expect(PALETTES.dark.dark).toBe(PALETTES.light.dark);
	});
});

describe("t()", () =>
{
	test("brand text is lowercase unless overridden", () =>
	{
		expect(t("regular", 14, "#000").textTransform).toBe("lowercase");
		expect(t("regular", 14, "#000", { textTransform: "none" }).textTransform).toBe("none");
	});
});
