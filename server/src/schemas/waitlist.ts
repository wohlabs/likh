import { z } from 'zod';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// optional text: an empty box counts as not answered
const optionalText = (max: number) => z.string().trim().max(max).transform((v) => v || undefined).optional();

// What the waitlist form can send. Anything else in the body is dropped.
export const waitlistSchema = z.object({
	email: z.string().trim().toLowerCase().max(254).regex(EMAIL),
	name: optionalText(80),
	reads: z.enum(["a little", "weekly", "daily"]).optional(),
	tracker: z.enum(["anilist", "myanimelist", "notes app", "spreadsheet", "nothing", "other"]).optional(),
	wants: optionalText(500),
	source: optionalText(40),
});
