// A Pressable whose hitSlop works everywhere. iOS and Android support hitSlop themselves, but
// react-native-web ignores it, so on the web an invisible view that sticks out by the same amount
// catches the extra taps. It doesn't change the layout or the look.
// Use it for any control smaller than 44px: <Tap hitSlop={14}>, or <Tap hitSlop={{ top: 8, bottom: 8 }}>
// for ones that sit side by side.
import { ReactNode } from "react";
import { Platform, Pressable, PressableProps, View } from "react-native";

type Slop = NonNullable<PressableProps["hitSlop"]>;

/** hitSlop as the position of the web's tap area: 14 -> -14 on every side */
export function tapArea(hitSlop: Slop)
{
	const side = (name: "top" | "right" | "bottom" | "left") => 0 - (typeof hitSlop === "number" ? hitSlop : hitSlop[name] ?? 0);
	return { top: side("top"), right: side("right"), bottom: side("bottom"), left: side("left") };
}

export default function Tap({ hitSlop, children, ...props }: Omit<PressableProps, "children" | "hitSlop"> & { hitSlop: Slop; children?: ReactNode })
{
	return (
		<Pressable hitSlop={hitSlop} {...props}>
			{Platform.OS === "web" && <View style={[{ position: "absolute" }, tapArea(hitSlop)]} />}
			{children}
		</Pressable>
	);
}
