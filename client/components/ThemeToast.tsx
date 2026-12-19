// Toasts in the likh 2.0 look: a pill with an icon, in glass when glass is on. Types: success, error, info, loading, anilistRelink.
import { C, t } from "@/components/brand";
import { Glass } from "@/components/Glass";
import { Feather } from "@expo/vector-icons";
import { ActivityIndicator, Text, View } from "react-native";
import { AnilistRelinkToast, RELINK_TOAST } from "./AnilistRelink";

type Props = { text1?: string; text2?: string; variant?: "success" | "error" | "info" | "loading" };

export const toastConfig = {
	success: (props: any) => <ThemeToast {...props} variant="success" />,
	error: (props: any) => <ThemeToast {...props} variant="error" />,
	info: (props: any) => <ThemeToast {...props} variant="info" />,
	loading: (props: any) => <ThemeToast {...props} variant="loading" />,
	[RELINK_TOAST]: (props: any) => <AnilistRelinkToast {...props} />,
};

const ICON = { success: "check", error: "alert-circle", info: "info" } as const;

export function ThemeToast({ text1, text2, variant = "info" }: Props)
{
	const color = variant === "error" ? C.error : variant === "success" ? C.accent : C.soft;
	return (
		<Glass
			accessibilityRole="alert"
			strength="panel"
			solid={{ backgroundColor: C.panel2, borderWidth: 1, borderColor: C.lineStrong, boxShadow: "0px 8px 24px rgba(0,0,0,0.45)" } as object}
			style={{ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 999, paddingLeft: 14, paddingRight: 20, paddingVertical: 11, maxWidth: "92%" }}
		>
			{variant === "loading"
				? <ActivityIndicator size="small" color={C.accentInk} />
				: (
					<View className="items-center justify-center rounded-full" style={{ width: 24, height: 24, backgroundColor: variant === "success" ? C.accent : "transparent" }}>
						<Feather name={ICON[variant]} size={variant === "success" ? 14 : 18} color={variant === "success" ? C.dark : color} />
					</View>
				)}
			<View style={{ flexShrink: 1 }}>
				{!!text1 && <Text style={t("semibold", 15, C.text, { textTransform: "none" })}>{text1}</Text>}
				{!!text2 && <Text style={t("regular", 13, C.muted, { textTransform: "none" })}>{text2}</Text>}
			</View>
		</Glass>
	);
}
