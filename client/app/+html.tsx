// Web-only: the HTML shell around every page (static rendering).
// https://docs.expo.dev/router/reference/static-rendering/#root-html
import { PALETTES, Scheme } from "@/components/brand";
import { LIFT_STATIC_PAGE } from "@/components/StaticPage.web";
import { ScrollViewStyleReset } from "expo-router/html";
import { type PropsWithChildren } from "react";

const variables = (scheme: Scheme) => Object.entries(PALETTES[scheme]).map(([key, value]) => `--c-${key}:${value};`).join("") + `color-scheme:${scheme};`;

// The palette as CSS variables, for the page in the HTML and for hover classes like hover:bg-[var(--c-panel2)].
// Once the app runs, setPalette() (components/brand.tsx) sets them.
const COLORS = `:root{${variables("dark")}}:root.light{${variables("light")}}`;

// Runs before anything is drawn: picks the theme, and whether to show the page as a logged-in visitor sees it.
const BEFORE_FIRST_PAINT = `try {
	var mode = localStorage.getItem("likh_theme");
	var light = mode === "light" || (mode === "system" && matchMedia("(prefers-color-scheme: light)").matches);
	if (light) document.documentElement.classList.add("light");
	if (localStorage.getItem("token")) document.documentElement.classList.add("logged-in");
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
				<style dangerouslySetInnerHTML={{ __html: COLORS }} />
				<script dangerouslySetInnerHTML={{ __html: BEFORE_FIRST_PAINT }} />
			</head>
			<body>
				{children}
				<script dangerouslySetInnerHTML={{ __html: LIFT_STATIC_PAGE }} />
			</body>
		</html>
	);
}
