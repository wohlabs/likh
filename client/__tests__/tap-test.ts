import { tapArea } from "@/components/Tap";

describe("tapArea", () =>
{
	test("a number grows every side", () => expect(tapArea(14)).toEqual({ top: -14, right: -14, bottom: -14, left: -14 }));
	test("sides that aren't given don't grow", () => expect(tapArea({ top: 8, bottom: 8 })).toEqual({ top: -8, right: 0, bottom: -8, left: 0 }));
});
