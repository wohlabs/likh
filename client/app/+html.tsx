// Web-only: the HTML shell around every page (static rendering).
// https://docs.expo.dev/router/reference/static-rendering/#root-html
import { PALETTES } from "@/components/brand";
import { LIFT_STATIC_PAGE } from "@/components/StaticPage.web";
import { ScrollViewStyleReset } from "expo-router/html";
import { type PropsWithChildren } from "react";

// Runs before anything is drawn. The HTML holds the landing page as a new visitor sees it, in dark. If that
// isn't you (logged in, or on the light theme), mark it to be dropped and use your page colour.
const BEFORE_FIRST_PAINT = `try {
	var mode = localStorage.getItem("likh_theme");
	var light = mode === "light" || (mode === "system" && matchMedia("(prefers-color-scheme: light)").matches);
	if (light) document.documentElement.style.setProperty("--c-ink", "${PALETTES.light.ink}");
	if (light || localStorage.getItem("token")) document.documentElement.classList.add("not-this-page");
} catch (e) {}`;

export default function Root({ children }: PropsWithChildren)
{
	return (
		<html lang="en">
			<head>
				<meta charSet="utf-8" />
				<meta httpEquiv="X-UA-Compatible" content="IE=edge" />
				<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
				{/* likh ships its own dark theme; stop dark-mode extensions (e.g. Dark Reader) from recolouring it. */}
				<meta name="darkreader-lock" />
				<ScrollViewStyleReset />
				<script dangerouslySetInnerHTML={{ __html: BEFORE_FIRST_PAINT }} />
			</head>
			<body>
				{children}
				<script dangerouslySetInnerHTML={{ __html: LIFT_STATIC_PAGE }} />
			</body>
		</html>
	);
}
