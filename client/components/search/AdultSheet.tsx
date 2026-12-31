// "are you 18+?": the only way to uncover 18+ results. Anything but yes leaves them hidden.
import { Button, C, t } from "@/components/brand";
import Sheet from "@/components/Sheet";
import React from "react";
import { Text, View } from "react-native";

export default function AdultSheet({ visible, onYes, onNo }: { visible: boolean; onYes: () => void; onNo: () => void })
{
	return (
		<Sheet visible={visible} onClose={onNo} width={380}>
			<View className="items-center" style={{ paddingHorizontal: 24, paddingTop: 28, paddingBottom: 16, gap: 10 }}>
				<Text style={[t("xbold", 20, C.dark), { backgroundColor: C.accent, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12, overflow: "hidden", transform: [{ rotate: "-3deg" }] }]}>18+</Text>
				<Text accessibilityRole="header" style={t("xbold", 26, C.text, { letterSpacing: -0.7, textAlign: "center", marginTop: 6 })}>are you 18+?</Text>
				<Text style={t("regular", 15, C.muted, { textAlign: "center", lineHeight: 22 })}>some results are for adults only. say yes to see their covers.</Text>
				<View className="flex-row" style={{ gap: 10, marginTop: 10, alignSelf: "stretch" }}>
					<View style={{ flex: 1 }}><Button full size="lg" label="no" bg={C.panel2} fg={C.text} onPress={onNo} /></View>
					<View style={{ flex: 1 }}><Button full size="lg" label="yes" bg={C.accent} onPress={onYes} /></View>
				</View>
			</View>
		</Sheet>
	);
}
