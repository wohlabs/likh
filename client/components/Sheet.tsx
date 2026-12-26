// Brand sheet: slides up from the bottom on phones, a centered card on wide screens.
// The dimmed backdrop only fades: the Modal itself fades, and on phones just the card slides up.
// (Sliding the whole Modal dragged the dark backdrop up the screen with it.)
import Tap from "@/components/Tap";
import { C, t } from "@/components/brand";
import { Feather } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const SHEET_WIDE_MIN = 640;

export default function Sheet({ visible, onClose, title: titleNow, leading: leadingNow, width = 440, tall, children: childrenNow, footer: footerNow }: {
	visible: boolean;
	onClose: () => void;
	title?: string;
	leading?: React.ReactNode; // e.g. a small cover before the title
	width?: number; // card width on wide screens
	tall?: boolean; // take most of the screen height
	children: React.ReactNode;
	footer?: React.ReactNode; // pinned under the scrolling content
})
{
	// while it fades out, keep showing what it showed when open: callers clear their state on close,
	// which would otherwise flash the sheet's empty or "new" version (or a blank card) for a moment
	const kept = useRef({ title: titleNow, leading: leadingNow, children: childrenNow, footer: footerNow });
	if (visible) kept.current = { title: titleNow, leading: leadingNow, children: childrenNow, footer: footerNow };
	const { title, leading, children, footer } = kept.current;

	const { width: screen, height } = useWindowDimensions();
	const insets = useSafeAreaInsets();
	const wide = screen >= SHEET_WIDE_MIN;
	// phones: the card rises from the bottom each time it opens (the backdrop just fades with the Modal).
	// Plain RN Animated: it runs reliably inside a web Modal.
	const rise = useRef(new Animated.Value(1)).current; // 0 = below the screen, 1 = in place
	useEffect(() =>
	{
		if (!visible || wide) return;
		let cancelled = false;
		rise.setValue(0);
		AccessibilityInfo.isReduceMotionEnabled().then((reduce) =>
		{
			if (cancelled) return;
			if (reduce) rise.setValue(1);
			else Animated.timing(rise, { toValue: 1, duration: 280, easing: Easing.bezier(0.2, 0.8, 0.2, 1), useNativeDriver: true }).start();
		});
		return () => { cancelled = true; };
	}, [visible, wide, rise]);
	const slide = wide ? undefined : { transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }] };

	return (
		<Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
			{/* iOS draws the keyboard over the sheet, so make room for it: the save button stays in reach */}
			<KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: wide ? "center" : "flex-end", alignItems: wide ? "center" : undefined }}>
				<Pressable accessibilityLabel="close" onPress={onClose} className="absolute inset-0" style={{ backgroundColor: "rgba(0,0,0,0.6)" }} />
				<Animated.View
					accessibilityViewIsModal
					style={[slide, {
						backgroundColor: C.panel, borderColor: C.line, borderWidth: 1,
						width: wide ? Math.min(width, screen - 48) : "100%",
						maxHeight: wide ? height - 64 : "92%",
						height: tall ? (wide ? Math.min(760, height - 64) : "92%") : undefined,
						borderRadius: 28, borderBottomLeftRadius: wide ? 28 : 0, borderBottomRightRadius: wide ? 28 : 0,
						paddingBottom: wide ? 8 : Math.max(insets.bottom, 12),
						overflow: "hidden",
					}]}
				>
					{!wide && <View className="self-center rounded-full" style={{ width: 40, height: 4, backgroundColor: C.lineStrong, marginTop: 10 }} />}
					{(title !== undefined || leading) && (
						<View className="flex-row items-center gap-3" style={{ padding: 18, paddingBottom: 12 }}>
							{leading}
							<Text numberOfLines={2} style={[t("xbold", 20, C.text, { letterSpacing: -0.4 }), { flex: 1 }]}>{title}</Text>
							<CloseButton onPress={onClose} />
						</View>
					)}
					<View style={{ flexShrink: 1, flexGrow: tall ? 1 : 0 }}>{children}</View>
					{footer}
				</Animated.View>
			</KeyboardAvoidingView>
		</Modal>
	);
}

export function CloseButton({ onPress, label = "close" }: { onPress: () => void; label?: string })
{
	return (
		<Tap accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} className="rounded-full items-center justify-center hover:opacity-80" style={{ width: 34, height: 34, backgroundColor: C.panel2 }}>
			<Feather name="x" size={17} color={C.text} />
		</Tap>
	);
}
