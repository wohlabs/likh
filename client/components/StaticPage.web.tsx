// Web: a page that shows before the app's JavaScript has loaded.
//   1. The build draws `children` into the HTML.
//   2. As the HTML loads, LIFT_STATIC_PAGE (in app/+html.tsx) moves that content out of the app's root into
//      a cover on top of it. React drops whatever it finds in its root while the page's code loads, which
//      would show as a blank flash.
//   3. removeStaticPage() takes the cover away once the live page is drawn underneath, and hands over what
//      you did meanwhile: where you scrolled, what you typed, and the last thing you tapped.
import { ReactNode } from "react";

export const COVER_ID = "static-cover";
const CONTROLS = 'a, button, input, textarea, [role="button"], [role="link"], [tabindex="0"]';
const fill = { display: "flex", flexDirection: "column", flex: 1 } as const;

type Cover = HTMLElement & { tapped?: HTMLElement | null };

export default function StaticPage({ children }: { children: ReactNode })
{
	if (typeof window === "undefined") return <div id="static-page" style={fill}>{children}</div>;
	// the content was moved out, so leave this as it is in the HTML instead of comparing the two
	return <div id="static-page" style={fill} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />;
}

// Nothing in the cover works by itself. A tapped button dims, so you can see it was noticed, and is pressed
// for real once the live page is there. Only the last tap counts, and going back to a field cancels it.
export const LIFT_STATIC_PAGE = `(function () {
	var page = document.getElementById("static-page");
	if (!page) return;
	// logged out on a page that needs an account (components/AppSkeleton.tsx): go to log in right away, before
	// anything is drawn, instead of once the app has loaded and noticed
	if (page.querySelector(".needs-login") && !document.documentElement.classList.contains("logged-in")) return location.replace("/app/users/login");
	var cover = document.createElement("div");
	cover.id = "${COVER_ID}";
	while (page.firstChild) cover.appendChild(page.firstChild);
	document.body.appendChild(cover);

	function tap(control) {
		if (cover.tapped) cover.tapped.style.opacity = "";
		cover.tapped = control;
		if (control && !isField(control)) control.style.opacity = "0.6";
	}
	function isField(el) { return el.tagName === "INPUT" || el.tagName === "TEXTAREA"; }
	cover.addEventListener("click", function (e) {
		var control = e.target.closest('${CONTROLS}');
		if (!control) return;
		e.preventDefault();
		tap(isField(control) ? null : control);
	});
	cover.addEventListener("keydown", function (e) {
		if (e.key !== "Enter" || e.isComposing || !e.target.matches('${CONTROLS}')) return;
		e.preventDefault();
		tap(e.target);
		if (isField(e.target)) e.target.blur(); // sent: what you type next isn't for this field
	});
})();`;

const isField = (el: Element): el is HTMLInputElement | HTMLTextAreaElement => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
const describe = (el: Element) => [el.tagName, el.getAttribute("role"), el.getAttribute("aria-label"), el.getAttribute("placeholder"), el.textContent?.replace(/[\uE000-\uF8FF]/g, "")].join("|"); // without icons;
const controlsIn = (root: Element) => [...root.querySelectorAll<HTMLElement>(CONTROLS)].filter((el) => el.offsetParent);

/** The same control on the live page: same kind, name and text, and in the same place among any that match. */
function liveMatch(control: HTMLElement, cover: Element, root: Element)
{
	const same = (el: Element) => describe(el) === describe(control);
	return controlsIn(root).filter(same)[controlsIn(cover).filter(same).indexOf(control)];
}

function typeInto(field: HTMLInputElement | HTMLTextAreaElement, text: string)
{
	// React keeps track of a field's value, so set it the way the browser would, then say it changed
	Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value")!.set!.call(field, text);
	field.dispatchEvent(new Event("input", { bubbles: true }));
}

/** The live page is on screen: take the cover away and carry on from what was done on it. */
export function removeStaticPage()
{
	const cover = document.getElementById(COVER_ID) as Cover | null;
	const root = document.getElementById("root");
	if (!cover || !root) return;

	const scrolled = [...cover.querySelectorAll("div")].find((el) => el.scrollTop > 0);
	if (scrolled)
	{
		const live = [...root.querySelectorAll<HTMLElement>("div")].find((el) => el.scrollHeight > el.clientHeight && getComputedStyle(el).overflowY === "auto");
		if (live) live.scrollTop = scrolled.scrollTop;
	}

	for (const field of controlsIn(cover))
	{
		if (!isField(field)) continue;
		const live = liveMatch(field, cover, root);
		if (!live || !isField(live)) continue;
		if (field.value) typeInto(live, field.value);
		if (document.activeElement !== field) continue;
		const [from, to] = [field.selectionStart, field.selectionEnd]; // null for an email field
		live.focus({ preventScroll: true });
		if (from !== null) live.setSelectionRange(from, to);
	}

	const tapped = cover.tapped && liveMatch(cover.tapped, cover, root);
	cover.remove();
	if (!tapped) return;
	// after React has taken in the typed text
	setTimeout(() =>
	{
		if (isField(tapped)) tapped.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
		else tapped.click();
	}, 50);
}
