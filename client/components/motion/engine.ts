// The web version's moving parts (see index.tsx): animations as plain functions of time, and shared values
// that run them. No React and no DOM in here, so it can be tested on its own.

/** Where an animation is after `ms`. `done` says how far past its end that is (undefined = still going). */
export type Animation = { at: (ms: number, from: number) => { value: number; done?: number } };
type Easing = (x: number) => number;

const inOutQuad: Easing = (x) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2);
const start = (a: Animation | number): Animation => (typeof a === "number" ? withTiming(a, { duration: 0 }) : a);

export function withTiming(to: number, { duration = 300, easing = inOutQuad }: { duration?: number; easing?: Easing } = {}): Animation
{
	return { at: (ms, from) => (ms >= duration ? { value: to, done: ms - duration } : { value: from + (to - from) * easing(ms / duration) }) };
}

/** A spring that overshoots a little and settles. */
export function withSpring(to: number, { damping = 10, stiffness = 100 }: { damping?: number; stiffness?: number } = {}): Animation
{
	const decay = damping / 2;
	const speed = Math.sqrt(Math.max(stiffness - decay * decay, 0.01));
	const length = (Math.log(1000) / decay) * 1000; // by then it's within 0.1% of the target
	return {
		at: (ms, from) =>
		{
			if (ms >= length) return { value: to, done: ms - length };
			const s = ms / 1000;
			return { value: to + (from - to) * Math.exp(-decay * s) * (Math.cos(speed * s) + (decay / speed) * Math.sin(speed * s)) };
		},
	};
}

export function withDelay(delay: number, animation: Animation | number): Animation
{
	return { at: (ms, from) => (ms < delay ? { value: from } : start(animation).at(ms - delay, from)) };
}

export function withSequence(...steps: (Animation | number)[]): Animation
{
	return {
		at: (ms, from) =>
		{
			let value = from;
			let left = ms;
			for (const step of steps)
			{
				const now = start(step).at(left, value);
				if (now.done === undefined) return now;
				value = now.value;
				left = now.done;
			}
			return { value, done: left };
		},
	};
}

/** times: -1 = forever. reverse: every other round plays backwards. */
export function withRepeat(animation: Animation, times = 2, reverse = false): Animation
{
	let length: number | undefined; // of one round, known once the first has finished
	return {
		at: (ms, from) =>
		{
			if (length === undefined)
			{
				const now = animation.at(ms, from);
				if (now.done === undefined) return now;
				length = ms - now.done;
			}
			if (length <= 0) return { value: animation.at(0, from).value, done: ms };
			const round = Math.floor(ms / length);
			if (times >= 0 && round >= times) return { value: reverse && times % 2 === 0 ? from : animation.at(length, from).value, done: ms - times * length };
			const into = ms - round * length;
			return { value: animation.at(reverse && round % 2 === 1 ? length - into : into, from).value };
		},
	};
}

let reading: Set<SharedValue> | null = null;

/** A number you can read, set, or set to an animation. Whatever read it is told when it changes. */
export class SharedValue
{
	private now: number;
	private frame = 0;
	readonly listeners = new Set<() => void>();
	constructor(value: number) { this.now = value; }

	get value(): number
	{
		reading?.add(this);
		return this.now;
	}

	set value(next: number | Animation)
	{
		this.stop();
		if (typeof next === "number")
		{
			this.set(next);
			return;
		}
		const from = this.now;
		let began: number | undefined;
		const tick = (time: number) =>
		{
			began ??= time;
			const { value, done } = next.at(time - began, from);
			this.frame = done === undefined ? requestAnimationFrame(tick) : 0;
			this.set(value);
		};
		this.frame = requestAnimationFrame(tick);
	}

	stop()
	{
		if (this.frame) cancelAnimationFrame(this.frame);
		this.frame = 0;
	}

	private set(value: number)
	{
		if (value === this.now) return;
		this.now = value;
		this.listeners.forEach((listener) => listener());
	}
}

/** Runs `read` and says which shared values it used. */
export function track<T>(read: () => T): { result: T; used: Set<SharedValue> }
{
	const before = reading;
	const used = (reading = new Set<SharedValue>());
	try { return { result: read(), used }; }
	finally { reading = before; }
}

const channels = (color: string): number[] =>
{
	const hex = /^#([0-9a-f]{6})$/i.exec(color);
	if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)).concat(1);
	const [r, g, b, a = 1] = (color.match(/[\d.]+/g) ?? [0, 0, 0, 0]).map(Number);
	return [r, g, b, a];
};

/** The colour between two (#rrggbb or rgba) colours: x runs over `input`. */
export function interpolateColor(x: number, input: [number, number], [from, to]: [string, string]): string
{
	const p = Math.min(1, Math.max(0, (x - input[0]) / (input[1] - input[0])));
	// at either end it's that colour as it is, which can also be a CSS variable
	if (p === 0) return from;
	if (p === 1) return to;
	const [a, b] = [channels(from), channels(to)];
	// weighted by opacity, so fading from transparent black doesn't look muddy
	const alpha = a[3] + (b[3] - a[3]) * p;
	const mix = (i: number) => (alpha ? Math.round((a[i] * a[3] * (1 - p) + b[i] * b[3] * p) / alpha) : 0);
	return `rgba(${mix(0)},${mix(1)},${mix(2)},${alpha})`;
}
