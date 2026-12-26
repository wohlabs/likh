// POST /waitlist — join the waitlist. Public, so it validates everything, ignores bots (a hidden
// "website" field people never fill), limits how often one address can post, and never says
// whether an email was already on the list.
import express, { Request, Response, Router } from 'express';
import rateLimit from 'express-rate-limit';
import { WaitlistEntry } from '../models/waitlist.model';
import { waitlistSchema } from '../schemas/waitlist';
import { getErrorMessage } from '../Utility';

const router: Router = Router();
router.use(express.json({ limit: '10kb' }));

// at most 5 posts per address per 10 minutes (kept in memory: resets on restart, enough for a form)
const limiter = rateLimit({
	windowMs: 10 * 60 * 1000,
	limit: 5,
	standardHeaders: true,
	legacyHeaders: false,
	message: { error: 'Too many tries. Please wait a few minutes.' },
});

router.post('/', limiter, async (req: Request, res: Response) =>
{
	if (req.body?.website) return res.status(201).json({ ok: true }); // a bot filled the hidden field: pretend it worked

	const form = waitlistSchema.safeParse(req.body ?? {});
	if (!form.success)
	{
		const badEmail = form.error.issues.some((issue) => issue.path[0] === 'email');
		return res.status(400).json({ error: badEmail ? 'That email doesn’t look right.' : 'Something in the form doesn’t look right.' });
	}
	const entry = form.data;

	try
	{
		// joining twice just updates your answers; either way the reply is the same
		await WaitlistEntry.updateOne({ email: entry.email }, { $set: entry, $setOnInsert: { createdAt: new Date() } }, { upsert: true });
		return res.status(201).json({ ok: true });
	}
	catch (err)
	{
		console.error("Could not save waitlist entry:", getErrorMessage(err));
		return res.status(500).json({ error: 'Something went wrong. Please try again.' });
	}
});

export default router;
