// /app/users/login and /app/users/register share one screen, so switching
// between them animates in place instead of loading a new page.
import AuthForm from "@/components/auth/AuthForm";
import StaticLayouts, { SPLIT_AT_640 } from "@/components/StaticLayouts";
import { signupsClosed } from "@/components/landing/signups";
import { Redirect, useLocalSearchParams } from "expo-router";

/** web: the pages to draw into the HTML */
export const generateStaticParams = () => (signupsClosed() ? ["login"] : ["login", "register"]).map((mode) => ({ mode }));

export default function AuthPage()
{
	const { mode } = useLocalSearchParams<{ mode: string }>();
	if (mode !== "login" && mode !== "register") return <Redirect href="/app/users/login" />;
	// sign-ups closed: no one can make an account here; send them to the waitlist, cursor in the email field
	if (mode === "register" && signupsClosed()) return <Redirect href="/?join=1" />;
	return <StaticLayouts layouts={SPLIT_AT_640} who="out"><AuthForm /></StaticLayouts>;
}
