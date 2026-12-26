// The page size the landing page lays itself out for: the window, or a set width when the build draws
// the page into the HTML (app/index.tsx), where there is no window yet.
import { createContext, useContext } from "react";
import { useWindowDimensions } from "react-native";

export const PageWidth = createContext<number | null>(null);

export function usePageWidth(): number
{
	const { width } = useWindowDimensions();
	return useContext(PageWidth) ?? width;
}
