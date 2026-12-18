// /app/users/login and /app/users/register share one screen, so switching
// between them animates in place instead of loading a new page.
import AuthForm from "@/components/auth/AuthForm";
import { Redirect, useLocalSearchParams } from "expo-router";

export default function AuthPage()
{
	const { mode } = useLocalSearchParams<{ mode: string }>();
	if (mode !== "login" && mode !== "register") return <Redirect href="/app/users/login" />;
	return <AuthForm />;
}
