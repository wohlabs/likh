// Web-only: the HTML shell around every page (static rendering).
// https://docs.expo.dev/router/reference/static-rendering/#root-html
import { ScrollViewStyleReset } from "expo-router/html";
import { type PropsWithChildren } from "react";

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
			</head>
			<body>{children}</body>
		</html>
	);
}
