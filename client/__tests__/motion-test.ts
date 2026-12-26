import { interpolateColor, SharedValue, track, withDelay, withRepeat, withSequence, withSpring, withTiming } from "@/components/motion/engine";

const linear = (x: number) => x;

describe("animations", () =>
{
	test("timing goes from where it was to the target, then stops", () =>
	{
		const a = withTiming(10, { duration: 100, easing: linear });
		expect(a.at(0, 0).value).toBe(0);
		expect(a.at(50, 0)).toEqual({ value: 5 });
		expect(a.at(130, 0)).toEqual({ value: 10, done: 30 });
		expect(withTiming(1, { duration: 0 }).at(0, 0)).toEqual({ value: 1, done: 0 });
	});
	test("delay waits, sequence runs steps one after another", () =>
	{
		const step = (to: number) => withTiming(to, { duration: 100, easing: linear });
		expect(withDelay(50, step(10)).at(40, 3).value).toBe(3);
		expect(withDelay(50, step(10)).at(100, 0).value).toBe(5);
		const shake = withSequence(step(-10), step(10), step(0));
		expect([50, 100, 150, 250].map((ms) => shake.at(ms, 0).value)).toEqual([-5, -10, 0, 5]);
		expect(shake.at(300, 0)).toEqual({ value: 0, done: 0 });
	});
	test("repeat starts over, or plays backwards every other round", () =>
	{
		const step = withTiming(10, { duration: 100, easing: linear });
		const strip = withRepeat(step, -1, false);
		expect([50, 150, 1025].map((ms) => strip.at(ms, 0).value)).toEqual([5, 5, 2.5]);
		const drift = withRepeat(step, -1, true);
		expect([25, 125, 225].map((ms) => drift.at(ms, 0).value)).toEqual([2.5, 7.5, 2.5]);
		expect(withRepeat(step, 2, false).at(210, 0)).toEqual({ value: 10, done: 10 });
	});
	test("spring overshoots, then settles on the target", () =>
	{
		const pop = withSpring(1, { damping: 10, stiffness: 280 });
		const path = Array.from({ length: 200 }, (_, i) => pop.at(i * 10, 1.25).value);
		expect(path[0]).toBeCloseTo(1.25);
		expect(Math.min(...path)).toBeLessThan(1);
		expect(path[199]).toBe(1);
	});
	test("colours", () =>
	{
		expect(interpolateColor(0.5, [0, 1], ["#000000", "#ffffff"])).toBe("rgba(128,128,128,1)");
		expect(interpolateColor(2, [0, 1], ["#000000", "#F8E04E"])).toBe("#F8E04E");
		expect(interpolateColor(0, [0, 1], ["var(--c-line)", "#F8E04E"])).toBe("var(--c-line)"); // the page in the HTML
		expect(interpolateColor(0.5, [0, 1], ["rgba(0,0,0,0)", "#F8E04E"])).toBe("rgba(248,224,78,0.5)");
	});
	test("shared values tell what read them", () =>
	{
		const [a, b] = [new SharedValue(1), new SharedValue(2)];
		const { result, used } = track(() => a.value * 2);
		expect(result).toBe(2);
		expect(used.has(a)).toBe(true);
		expect(used.has(b)).toBe(false);
		const heard = jest.fn();
		a.listeners.add(heard);
		a.value = 5;
		a.value = 5;
		expect(heard).toHaveBeenCalledTimes(1);
	});
});
