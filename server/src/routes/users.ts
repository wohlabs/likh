import bcrypt from 'bcrypt';
import express, { Request, Response, Router } from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import multer from 'multer';
import { getGFSBucket } from '../config/db';
import AuthenticateMiddleware, { JWT_SECRET } from '../middleware/Authentication';
import { CustomList } from '../models/custom_list.model';
import { IUser, User } from '../models/user.model';
import { IUserMediaEntry, USER_MEDIA_ENTRY_MUTATION, UserMediaEntry } from '../models/user_media_status.model';
import { anilistAuthenticatedRequest, AnilistInvalidTokenError, getErrorMessage, usableAnilistToken } from '../Utility';
import { getMangaIdsWithNotes } from './anilist';

const router: Router = Router();

router.use(express.json())

// user register
router.post(`/`, async (req: Request, res: Response) =>
{
	// while likh is invite-only, nobody can make an account from the app: they join the waitlist instead
	if (process.env.SIGNUPS_CLOSED === "true")
	{
		return res.status(403).json({ error: 'Sign-ups are closed for now. Join the waitlist on likh’s home page.', signupsClosed: true });
	}
	const { username, password } = req.body;
	const validPasswordRule = /^(?=.*?[A-Z])(?=(.*[a-z]){1,})(?=(.*[\d]){1,})(?=(.*[\W]){1,})(?!.*\s).{8,}$/;
	if (!validPasswordRule.test(password))
	{
		return res.status(400).json({ error: 'Your password needs to:\n- have at least 8 characters.\n- contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.' });
	}
	const hashedPassword = await bcrypt.hash(password, 10);

	try
	{
		const newUser = new User({
			username: username.toLowerCase(),
			password: hashedPassword
		});
		await newUser.save();

		const newFavList = await CustomList.create({
			userId: newUser._id,
			name: 'Favorites',
			description: '',
			isFavorite: true,
			mangaIds: []
		})
		await newFavList.save();

		res.status(201).json({ message: 'User registered successfully' });
	} catch
	{
		res.status(400).json({ error: 'User already exists' });
	}
})

// Login route
router.post('/login', async (req: Request, res: Response) =>
{
	const { username, password } = req.body;
	const normUsername = username.toLowerCase()
	const user = await User.findOne({ username: normUsername });
	if (!user) return res.status(400).json({ error: 'User not found' });

	const isPasswordValid = await bcrypt.compare(password, user.password);
	if (!isPasswordValid) return res.status(400).json({ error: 'Incorrect password' });

	const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '1y' });
	res.json({
		token,
		username: normUsername,
		avatar: user.avatar?.toString() ?? null,
		...(user.anilist_token && { anilist_token: user.anilist_token})
	});
});

// is the linked AniList account still usable? AniList tokens expire after a year, and AniList now
// refuses expired ones, so the app asks here and prompts the user to link again.
// -> { linked: false } | { linked: true, valid: true | false | null }  (null = AniList didn't answer; don't prompt)
router.get('/me/anilist/status', AuthenticateMiddleware, async (req: Request, res: Response) =>
{
	try
	{
		const user = await User.findById(req.user?.id);
		const token = usableAnilistToken(user?.anilist_token);
		if (!token) return res.json({ linked: false });
		try
		{
			// skip the cache: the answer has to reflect the token as it is now
			await anilistAuthenticatedRequest(`query { Viewer { id } }`, {}, token, 60, true);
			return res.json({ linked: true, valid: true });
		}
		catch (err)
		{
			if (err instanceof AnilistInvalidTokenError) return res.json({ linked: true, valid: false });
			console.error("Could not check AniList link:", getErrorMessage(err));
			return res.json({ linked: true, valid: null });
		}
	}
	catch (err)
	{
		return res.status(500).json({ error: getErrorMessage(err) });
	}
})

// link Anilist token
router.post('/me/anilist/link', AuthenticateMiddleware, async (req: Request, res: Response) =>
{
	const userId = req.user?.id
	const { anilist_token } = req.body
	try
	{
		console.log(`Linking Anilist token for user ${userId}`)
		const user: IUser | null = await User.findById(userId).exec();
		if (user)
		{
			user.anilist_token = anilist_token
			await user.save()
			res.sendStatus(200)
		}
		else
		{
			res.sendStatus(404) // TODO: send proper error for already linked
		}
	}
	catch
	{
		res.sendStatus(404)
	}
})

export async function getMangaInLibrary(userId: string) : Promise<Array<number>>
{
	const mangaIdsWithNotes = await getMangaIdsWithNotes(userId);
	const libMangaIds: Set<number> = new Set()
	const entries = await UserMediaEntry.find({ userId }).select('mangaId');
	for (const entry of entries)
	{
		libMangaIds.add(entry.mangaId)
	}
	for (const mangaId of mangaIdsWithNotes)
	{
		libMangaIds.add(Number(mangaId))
	}
	return Array.from(libMangaIds)
}

// get manga from user's collection
router.get(`/me/manga`, AuthenticateMiddleware, async (req: Request, res: Response) =>
{
	// console.log(userId)
	const userId = req.user?.id
	if (!userId)
	{
		return res.status(400).json("Invalid query")
	}
	try
	{
		res.json(await getMangaInLibrary(userId))
	}
	catch
	{
		res.sendStatus(404)
	}
})

export async function addMangaToLibrary(userId: string, mangaId: number) : Promise<IUserMediaEntry>
{
	const user = await User.findById(userId);
	if (!user) // unlikely. throw excception because user doesn't exist to have a manga
	{
		throw Error("User not found")
	}

	let anilistEntry = null;
	const anilistToken = usableAnilistToken(user.anilist_token);
	if (anilistToken)
	{
		// AniList is extra: if it refuses (e.g. an expired token), still add the manga in likh
		try
		{
			const anilistResult = await anilistAuthenticatedRequest(USER_MEDIA_ENTRY_MUTATION, { mediaId: mangaId }, anilistToken, 3600);
			anilistEntry = anilistResult?.data?.SaveMediaListEntry ?? null;
		}
		catch (err)
		{
			console.error("Could not add manga on AniList:", getErrorMessage(err));
		}
	}

	const entry = await UserMediaEntry.findOne({ userId, mangaId });
	if (entry) // unexpected to happen. at most it will update itself to match anilist
	{
		if (anilistEntry)
		{
			entry.status = anilistEntry.status;
			entry.score = anilistEntry.score;
			entry.save();
		}
		return entry;
	}
	else
	{
		const newEntry = new UserMediaEntry({
			userId,
			mangaId
		});
		if (anilistEntry)
		{
			newEntry.status = anilistEntry.status;
			newEntry.score = anilistEntry.score;
		}
		newEntry.save();
		return newEntry;
	}
}

// add a manga to collection
router.post(`/me/manga`, AuthenticateMiddleware, async (req: Request, res: Response) =>
{
	const userId = req.user?.id
	const { mangaId } : any = req.body;
	try
	{
		if (userId && mangaId)
		{
			// await, so a failure lands in the catch below instead of crashing the server
			return res.status(200).json(await addMangaToLibrary(userId, mangaId))
		}
		else
		{
			return res.status(400).json("Invalid request")
		}
	}
	catch (err: any)
	{
		return res.status(500).json({ error: err?.message || `Failed to update entry` });
	}
})

// get manga from user's collection
router.get(`/me/settings`, AuthenticateMiddleware, async (req: Request, res: Response) =>
{
	// console.log(userId)
	const userId = req.user?.id
	if (!userId)
	{
		return res.status(400).json("User")
	}
	try
	{
		const user = await User.findById(userId);
		if (!user)
		{
			throw Error("User not found")
		}
		return res.status(200).json({allowsAdultContent: user?.allowsAdultContent, theme: user?.theme ?? null, glass: user?.glass ?? null})
	}
	catch
	{
		return res.sendStatus(400)
	}
})

// get manga from user's collection
router.put(`/me/settings`, AuthenticateMiddleware, async (req: Request, res: Response) =>
{
	const userId = req.user?.id
	if (!userId)
	{
		return res.status(400).json("User not found")
	}
	try
	{
		const user = await User.findById(userId);
		if (!user)
		{
			throw Error("User not found")
		}
		// change only what was sent, so saving the theme doesn't reset the adult-content setting (and back)
		const { allowsAdultContent, theme, glass } = req.body ?? {}
		if (typeof allowsAdultContent === "boolean") user.allowsAdultContent = allowsAdultContent
		if (typeof glass === "boolean") user.glass = glass
		if (theme === "dark" || theme === "light" || theme === "system") user.theme = theme
		await user.save()
		return res.status(200).json({allowsAdultContent: user.allowsAdultContent, theme: user.theme ?? null, glass: user.glass ?? null})
	}
	catch
	{
		return res.sendStatus(400)
	}
})

// ---------- profile: name and picture ----------
// Everything you own (notes, lists, reading status) points at your user id, never your username,
// so changing either is safe. Your username is only how you log in and what the app shows.

const profileOf = (user: IUser) => ({ id: user._id, username: user.username, avatar: user.avatar?.toString() ?? null });

// 3–24 characters: lowercase letters, numbers, and . _ -
const USERNAME_RULE = /^[a-z0-9._-]{3,24}$/;

router.get('/me', AuthenticateMiddleware, async (req: Request, res: Response) =>
{
	try
	{
		const user = await User.findById(req.user?.id);
		if (!user) return res.sendStatus(404);
		return res.json(profileOf(user));
	}
	catch (err)
	{
		return res.status(500).json({ error: getErrorMessage(err) });
	}
})

router.patch('/me', AuthenticateMiddleware, async (req: Request, res: Response) =>
{
	try
	{
		const user = await User.findById(req.user?.id);
		if (!user) return res.sendStatus(404);
		if (typeof req.body?.username === 'string')
		{
			const username = req.body.username.trim().toLowerCase();
			if (!USERNAME_RULE.test(username))
			{
				return res.status(400).json({ error: 'Usernames are 3–24 characters: letters, numbers, dots, dashes and underscores.' });
			}
			if (username !== user.username)
			{
				if (await User.exists({ username, _id: { $ne: user._id } })) return res.status(409).json({ error: 'That username is taken.' });
				user.username = username;
			}
		}
		await user.save();
		return res.json(profileOf(user));
	}
	catch (err: any)
	{
		if (err?.code === 11000) return res.status(409).json({ error: 'That username is taken.' }); // two people racing for the same name
		return res.status(500).json({ error: getErrorMessage(err) });
	}
})

const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const avatarUpload = multer({
	storage: multer.memoryStorage(),
	limits: { fileSize: 5 * 1024 * 1024, files: 1 },
	fileFilter: (_req, file, done) => done(null, AVATAR_TYPES.includes(file.mimetype)),
});

async function removeAvatarFile(id?: Types.ObjectId)
{
	if (!id) return;
	try { await getGFSBucket()?.delete(id); }
	catch (err) { console.error("Could not delete old profile picture:", getErrorMessage(err)); }
}

router.post('/me/avatar', AuthenticateMiddleware, (req: Request, res: Response, next) =>
{
	avatarUpload.single('avatar')(req, res, (err: unknown) =>
	{
		if (err) return res.status(400).json({ error: err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE' ? 'That picture is over 5 MB.' : 'Could not read that picture.' });
		next();
	});
}, async (req: Request, res: Response) =>
{
	try
	{
		const user = await User.findById(req.user?.id);
		if (!user) return res.sendStatus(404);
		const file = req.file;
		if (!file) return res.status(400).json({ error: 'Pick a JPEG, PNG, WebP or GIF picture.' });
		const bucket = getGFSBucket();
		if (!bucket) return res.status(500).json({ error: 'Storage is not ready.' });

		const upload = bucket.openUploadStream(`avatar_${user._id}_${Date.now()}`, {
			metadata: { userId: String(user._id), mimeType: file.mimetype, kind: 'avatar' },
		});
		await new Promise<void>((resolve, reject) =>
		{
			upload.on('finish', () => resolve());
			upload.on('error', reject);
			upload.end(file.buffer);
		});

		const old = user.avatar;
		user.avatar = upload.id as Types.ObjectId;
		await user.save();
		await removeAvatarFile(old);
		return res.json(profileOf(user));
	}
	catch (err)
	{
		return res.status(500).json({ error: getErrorMessage(err) });
	}
})

router.delete('/me/avatar', AuthenticateMiddleware, async (req: Request, res: Response) =>
{
	try
	{
		const user = await User.findById(req.user?.id);
		if (!user) return res.sendStatus(404);
		const old = user.avatar;
		user.avatar = undefined;
		await user.save();
		await removeAvatarFile(old);
		return res.json(profileOf(user));
	}
	catch (err)
	{
		return res.status(500).json({ error: getErrorMessage(err) });
	}
})

export default router;