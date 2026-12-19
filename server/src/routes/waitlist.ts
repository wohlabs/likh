// POST /waitlist — join the waitlist. Public, so it validates everything, ignores bots (a hidden
// "website" field people never fill), limits how often one address can post, and never says
// whether an email was already on the list.
import express, { Request, Response, Router } from 'express';
import { WaitlistEntry } from '../models/waitlist.model';
import { getErrorMessage } from '../Utility';

const router: Router = Router();
router.use(express.json({ limit: '10kb' }));

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const READS = ["a little", "weekly", "daily"];
const TRACKERS = ["anilist", "myanimelist", "notes app", "spreadsheet", "nothing", "other"];

// at most 5 posts per address per 10 minutes (kept in memory: resets on restart, enough for a form)
const WINDOW = 10 * 60 * 1000;
const LIMIT = 5;
const hits = new Map<string, number[]>();
function tooMany(ip: string): boolean
{
	const now = Date.now();
	const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
	recent.push(now);
	hits.set(ip, recent);
	if (hits.size > 5000) hits.clear(); // never let the map grow without bound
	return recent.length > LIMIT;
}

function clean(value: unknown, max: number): string | undefined
{
	if (typeof value !== 'string') return undefined;
	const v = value.trim().slice(0, max);
	return v.length ? v : undefined;
}

router.post('/', async (req: Request, res: Response) =>
{
	if (tooMany(req.ip ?? 'unknown')) return res.status(429).json({ error: 'Too many tries. Please wait a few minutes.' });

	const body = req.body ?? {};
	if (clean(body.website, 200)) return res.status(201).json({ ok: true }); // a bot filled the hidden field: pretend it worked

	const email = clean(body.email, 254)?.toLowerCase();
	if (!email || !EMAIL.test(email)) return res.status(400).json({ error: 'That email doesn’t look right.' });

	const reads = clean(body.reads, 20);
	const tracker = clean(body.tracker, 20);
	const entry = {
		email,
		name: clean(body.name, 80),
		reads: reads && READS.includes(reads) ? reads : undefined,
		tracker: tracker && TRACKERS.includes(tracker) ? tracker : undefined,
		wants: clean(body.wants, 500),
		source: clean(body.source, 40),
	};

	try
	{
		// joining twice just updates your answers; either way the reply is the same
		await WaitlistEntry.updateOne({ email }, { $set: entry, $setOnInsert: { createdAt: new Date() } }, { upsert: true });
		return res.status(201).json({ ok: true });
	}
	catch (err)
	{
		console.error("Could not save waitlist entry:", getErrorMessage(err));
		return res.status(500).json({ error: 'Something went wrong. Please try again.' });
	}
});

export default router;
