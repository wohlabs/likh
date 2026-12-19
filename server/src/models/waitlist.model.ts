import { Document, Schema, model } from 'mongoose';

// People who asked to be let in while sign-ups are closed.
export interface IWaitlistEntry extends Document
{
	email: string; // lowercased, unique
	name?: string;
	reads?: string; // how much they read: "a little" | "weekly" | "daily"
	tracker?: string; // what they use today: "anilist" | "mal" | "notes app" | "nothing" | ...
	wants?: string; // free text: what they'd want from likh
	source?: string; // which landing version they came from
	createdAt: Date;
}

const WaitlistSchema = new Schema<IWaitlistEntry>({
	email: { type: String, required: true, unique: true },
	name: { type: String, required: false },
	reads: { type: String, required: false },
	tracker: { type: String, required: false },
	wants: { type: String, required: false },
	source: { type: String, required: false },
	createdAt: { type: Date, required: true, default: Date.now },
});

export const WaitlistEntry = model<IWaitlistEntry>('WaitlistEntry', WaitlistSchema);
