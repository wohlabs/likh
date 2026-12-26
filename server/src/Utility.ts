import crypto from "crypto";
import fetch from "node-fetch";
import { ApiCache, IApiCache } from "./models/cache.model";

const ANILIST_URL = "https://graphql.anilist.co";

// AniList now answers 400 "Invalid token" when a request carries a bad, expired
// or revoked token, even for public data that needs no token at all.
export class AnilistInvalidTokenError extends Error {
	constructor() {
		super("AniList token is invalid or expired");
		this.name = "AnilistInvalidTokenError";
	}
}

// the client can send "undefined" or "null" as text when no account is linked
export function usableAnilistToken(token?: unknown): string | undefined {
	if (typeof token !== "string") return undefined;
	const t = token.trim();
	if (!t || t === "undefined" || t === "null") return undefined;
	return t;
}

// turns a failed AniList response into an error that says what went wrong
async function anilistError(res: { status: number; statusText: string; text(): Promise<string> }): Promise<Error> {
	let message = res.statusText;
	try {
		const body = JSON.parse(await res.text());
		const first = body?.errors?.[0]?.message;
		if (first) message = first;
	} catch {
		// keep statusText
	}
	if (message === "Invalid token") return new AnilistInvalidTokenError();
	return new Error(`AniList request failed (${res.status}): ${message}`);
}

export function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Unknown error";
}

// splits a list into groups of at most `size`
export function chunk<T>(items: T[], size: number): T[][] {
	const groups: T[][] = [];
	for (let i = 0; i < items.length; i += size) groups.push(items.slice(i, i + size));
	return groups;
}

// Generates a unique key for caching based on query + variables
function makeCacheKey(query: string, variables: Record<string, any>, authorization?: string): string {
  const raw = JSON.stringify({ query, variables, authorization });
  return crypto.createHash("sha1").update(raw).digest("hex");
}

export async function getCache(query: string, variables: Record<string, any>, authorization?: string) : Promise<IApiCache | null>
{
	const key = makeCacheKey(query, variables, authorization);

	// Check MongoDB cache first
	const cached = await ApiCache.findOne({
		key,
		expiresAt: { $gt: new Date() }
	});

	return cached;
}

export async function anilistRequest(
  query: string,
  variables: Record<string, any> = {},
  ttl: number = 600 // default TTL 10 minutes
): Promise<any>
{
	const key = makeCacheKey(query, variables);

	// Check MongoDB cache first
	const cached = await getCache(query, variables);
	if (cached) {
		return cached.data;
	}

	// Fetch from AniList
	const res = await fetch(ANILIST_URL, {
		method: "POST",
		headers: {
		"Content-Type": "application/json",
		Accept: "application/json"
		},
		body: JSON.stringify({ query, variables })
	});

	if (!res.ok) throw await anilistError(res);

	const data = await res.json();

	// Create or update current cache with the same key
	await ApiCache.updateOne(
		{ key },
		{
			$set: {
				data,
				expiresAt: new Date(Date.now() + ttl * 1000),
			},
		},
		{ upsert: true }
	);

	return data;
}

export async function anilistAuthenticatedRequest(
  query: string,
  variables: Record<string, any> = {},
  access_token?: string,
  ttl: number = 600, // default TTL 10 minutes
  skipCache = false
): Promise<any>
{
	access_token = usableAnilistToken(access_token);
	const key = makeCacheKey(query, variables, access_token);
	if (!skipCache)
	{
		// Check MongoDB cache first
		const cached = await getCache(query, variables, access_token);
		if (cached) {
			return cached.data;
		}
	}

	const headers: HeadersInit = {
		"Content-Type": "application/json",
		Accept: "application/json",
	}
	if (access_token) // neccessary for some authenticated request
	{
		headers['Authorization'] = 'Bearer ' + access_token
	}
	// Fetch from AniList
	const res = await fetch(ANILIST_URL, {
		method: "POST",
		headers: headers,
		body: JSON.stringify({ query, variables })
	});

	if (!res.ok) throw await anilistError(res);

	const data = await res.json();

	// Create or update current cache with the same key
	await ApiCache.updateOne(
		{ key },
		{
			$set: {
				data,
				expiresAt: new Date(Date.now() + ttl * 1000),
			},
		},
		{ upsert: true }
	);

	return data;
}

export async function deleteAnilistCache(
  query: string,
  variables: Record<string, any> = {},
  access_token?: string,
)
{
	const key = makeCacheKey(query, variables, access_token);
	await ApiCache.deleteOne({key});
}