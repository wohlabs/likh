import cors from 'cors'
import * as dotenv from 'dotenv'
import express, { Request, Response } from 'express'
import mongoose, { Types } from 'mongoose'
import { connectDB, getGFSBucket } from './config/db.js'
import AuthenticateMiddleware, { JwtPayload } from './middleware/Authentication'
import AnalyticsRoutes from './routes/analytics'
import AnilistRoutes from './routes/anilist'
import CustomListRoutes from './routes/custom_lists'
import MangaRoutes from './routes/manga'
import MediaEntryRoutes from './routes/media_entry'
import NoteRoutes from './routes/notes'
import SearchRoutes from './routes/search'
import UserRoutes from './routes/users'
import WaitlistRoutes from './routes/waitlist'
import { getErrorMessage } from './Utility'
// import { addOCRToImages, addTagsToNotes } from './migrations/addTagsToNotes'

dotenv.config()

declare module 'express' {
	export interface Request {
		user?: JwtPayload;
	}
}

const PORT = process.env.PORT || 5000;
connectDB(process.env.MONGODB_URI || '');
const app = express()
// Requests pass three proxies on the way here: Cloudflare, then two inside Render. Trusting exactly those
// makes req.ip the visitor's own address, so rate limits count each visitor separately. One fewer gives
// Cloudflare's address, which changes between requests; one more lets visitors make theirs up.
app.set('trust proxy', 3)
app.use(cors())

// Run migration to add tags to existing notes
// addTagsToNotes().catch(err => console.error('Failed to run migration:', err));
// addOCRToImages().catch(err => console.error('Failed to run migration:', err));

// Mount routes
app.use('/users', UserRoutes);
app.use('/notes', NoteRoutes);
app.use('/custom-lists', CustomListRoutes);
app.use('/anilist', AnilistRoutes);
app.use('/search', SearchRoutes);
app.use('/manga', MangaRoutes);
app.use('/media-entry', MediaEntryRoutes);
app.use('/analytics', AnalyticsRoutes);
app.use('/waitlist', WaitlistRoutes);

// test route
app.get(`/`, (req: Request, res: Response) => { res.json('hello world') })

app.get('/images/:id', AuthenticateMiddleware, async (req: Request, res: Response) =>
{
	if (!Types.ObjectId.isValid(req.params.id)) return res.status(400).json('Invalid image id');
	const id = new Types.ObjectId(req.params.id);
	const userId = req.user?.id
	try
	{
		const file = await mongoose.connection.db?.collection('images.files').findOne({ _id: id });
		if (!file) return res.status(404).json('Image not found');
		if (file.metadata.userId !== userId) return res.status(401).json('Unauthorized')
		res.set('Content-Type', file.metadata.mimeType)
		res.set('Content-Disposition', `inline; filename="${file.filename}"`)
		// Inject OCR text into custom headers (Base64 encode to safely handle non-ASCII characters)
		if (file.metadata?.ocrText)
		{
			res.set('X-OCR-Text', encodeURIComponent(file.metadata.ocrText));
			res.set('Access-Control-Expose-Headers', 'X-OCR-Text');
		}
		const downloadStream = getGFSBucket()?.openDownloadStream(file._id)
		downloadStream?.pipe(res);
	}
	catch (err: unknown)
	{
		res.status(500).json(getErrorMessage(err));
	}
})

app.get('/images/:id/metadata', AuthenticateMiddleware, async (req: Request, res: Response) =>
{
	if (!Types.ObjectId.isValid(req.params.id)) return res.status(400).json('Invalid image id');
	const id = new Types.ObjectId(req.params.id);
	const userId = req.user?.id
	try
	{
		const file = await mongoose.connection.db?.collection('images.files').findOne({ _id: id });
		if (!file) return res.status(404).json('Image not found');
		if (file.metadata.userId !== userId) return res.status(401).json('Unauthorized')

		res.json({
			id: file._id,
			mimeType: file.metadata.mimeType,
			filename: file.filename,
			ocrText: file.metadata?.ocrText
		})
	}
	catch (err: unknown)
	{
		res.status(500).json(getErrorMessage(err));
	}
})

app.listen(PORT, () =>
	console.log(`
🚀 Server ready at: http://localhost:${PORT}
⭐️ See sample requests: https://github.com/prisma/prisma-examples/blob/latest/orm/express/README.md#using-the-rest-api`),
)