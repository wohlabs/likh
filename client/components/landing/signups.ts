// Whether people can make their own accounts. Closed = the landing page collects a waitlist and the
// sign-up screen sends people there. The server enforces it too (SIGNUPS_CLOSED=true), so this is just the UI.
// Closed unless told otherwise: the waitlist is the home page while likh is invite-only.
//   EXPO_PUBLIC_SIGNUPS_CLOSED=0  → open: the landing page shows sign up instead
//   dev only: open "/?v=waitlist" or "/?v=signup" to preview either version (dev/compare does this)

let devOverride: boolean | null = null;

export function setSignupsPreview(variant: string | undefined)
{
	if (!__DEV__) return;
	if (variant === "waitlist") devOverride = true;
	else if (variant === "signup") devOverride = false;
}

export function signupsClosed(): boolean
{
	return devOverride ?? process.env.EXPO_PUBLIC_SIGNUPS_CLOSED !== "0";
}
