import { C, t } from "@/components/brand";
import { ActivityIndicator, Text, View } from "react-native";

export function LoadingScreen({ text }: { text?: string })
{
	return (
		<View style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: 14, backgroundColor: C.ink }}>
			<ActivityIndicator size="large" color={C.accentInk} />
			{!!text && <Text style={t("medium", 15, C.muted)}>{text}</Text>}
		</View>
	);
}
