// What shows while the app gets ready (theme, fonts, saved login). iOS and Android have the splash
// screen for that, so there's nothing to draw. See StaticPage.web.tsx.
import { ReactNode } from "react";

export default function StaticPage(_props: { children: ReactNode }): ReactNode
{
	return null;
}

export function removeStaticPage() {}
