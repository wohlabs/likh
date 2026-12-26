// Web: a page that shows before the app's JavaScript has loaded.
//   1. The build draws `children` into the HTML.
//   2. As the HTML loads, LIFT_STATIC_PAGE (in app/+html.tsx) moves that content out of the app's root into
//      a cover on top of it. React drops whatever it finds in its root while the page's code loads, which
//      would show as a blank flash.
//   3. removeStaticPage() takes the cover away once the live page is drawn underneath.
// You can scroll the cover, but nothing in it works yet, so what's inside is inert: no clicks, no typing
// that would be lost.
import { ReactNode } from "react";

const COVER_ID = "static-cover";
const fill = { display: "flex", flexDirection: "column", flex: 1 } as const;

export default function StaticPage({ children }: { children: ReactNode })
{
	if (typeof window === "undefined") return <div id="static-page" style={fill}>{children}</div>;
	// the content was moved out, so leave this as it is in the HTML instead of comparing the two
	return <div id="static-page" style={fill} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />;
}

// The HTML holds what a new visitor sees, in dark. For anyone else (logged in, or on the light theme) it's
// dropped, and they get their own page colour until the app is ready, as before.
export const LIFT_STATIC_PAGE = `(function () {
	var page = document.getElementById("static-page");
	if (!page) return;
	var cover = document.createElement("div");
	cover.id = "${COVER_ID}";
	while (page.firstChild) cover.appendChild(page.firstChild);
	cover.querySelectorAll('[class*="static-"] > * > *').forEach(function (content) { content.inert = true; }); // layout > scroll view > content
	if (!document.documentElement.classList.contains("not-this-page")) document.body.appendChild(cover);
})();`;

/** The live page is on screen: take the cover away, keeping the place if someone already scrolled. */
export function removeStaticPage()
{
	const cover = document.getElementById(COVER_ID);
	if (!cover) return;
	const scrolled = [...cover.querySelectorAll("div")].find((el) => el.scrollTop > 0);
	if (scrolled)
	{
		const live = [...document.querySelectorAll<HTMLElement>("#root div")].find((el) => el.scrollHeight > el.clientHeight && getComputedStyle(el).overflowY === "auto");
		if (live) live.scrollTop = scrolled.scrollTop;
	}
	cover.remove();
}
