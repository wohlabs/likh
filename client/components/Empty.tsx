// The centred "nothing to show" block: an icon, a line, a hint and maybe a button.
// Used for empty pages and for things that couldn't load.
import { C, t } from "@/components/brand";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";

export default function Empty({ icon, title, body, action, alert, space = 64 }: {
	icon: keyof typeof Feather.glyphMap; title: string; body: string; action?: React.ReactNode;
	/** something went wrong: screen readers say it right away */ alert?: boolean;
	/** room above and below */ space?: number;
})
{
	return (
		<View accessibilityRole={alert ? "alert" : undefined} className="items-center gap-3" style={{ paddingVertical: space, paddingHorizontal: 16 }}>
			<View className="items-center justify-center rounded-full" style={{ width: 56, height: 56, backgroundColor: C.panel2 }}>
				<Feather name={icon} size={22} color={C.accentInk} />
			</View>
			<Text style={t("xbold", 24, C.text, { textAlign: "center", letterSpacing: -0.5 })}>{title}</Text>
			<Text style={t("regular", 15, C.muted, { textAlign: "center", maxWidth: 340, lineHeight: 22 })}>{body}</Text>
			{action && <View style={{ marginTop: 6 }}>{action}</View>}
		</View>
	);
}
