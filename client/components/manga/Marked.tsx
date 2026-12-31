import { C } from "@/components/brand";
import { Text } from "react-native";

/** Highlights the search words in a note. */
export default function Marked({ text = "", query }: { text?: string; query?: string })
{
	const words = (query ?? "").trim().split(/\s+/).filter((w) => w.length >= 2).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
	if (!words.length) return <>{text}</>;
	const parts = text.split(new RegExp(`(${words.join("|")})`, "gi"));
	return (
		<>
			{parts.map((p, i) => i % 2 === 1
				? <Text key={i} style={{ backgroundColor: C.accent, color: C.dark, borderRadius: 3 }}>{p}</Text>
				: p)}
		</>
	);
}
