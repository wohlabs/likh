// Web: a plain full-size view (what GestureHandlerRootView renders on web anyway). See GestureRoot.tsx.
import { ReactNode } from "react";
import { View } from "react-native";

export default function GestureRoot({ children }: { children: ReactNode })
{
	return <View style={{ flex: 1 }}>{children}</View>;
}
