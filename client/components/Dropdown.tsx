// Dropdown: a small menu that opens right under (or above) the button that opened it, on every screen size.
// Lives in a see-through Modal so it floats over everything, isn't clipped by scroll views, and a tap
// anywhere outside (or Escape on the web) closes it.
import { C } from "@/components/brand";
import { Glass } from "@/components/Glass";
import React, { RefObject, useEffect, useState } from "react";
import { Modal, Pressable, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

const GAP = 8; // between the button and the menu
const EDGE = 12; // keep this far from the screen edges

type Anchor = { x: number; y: number; w: number; h: number };

export function Dropdown({ anchor, visible, onClose, width = 240, maxHeight: cap = 440, align = "start", label, children }: {
	/** the button the menu hangs from */
	anchor: RefObject<View | null>;
	visible: boolean;
	onClose: () => void;
	width?: number;
	/** never taller than this, even with room to spare; the content scrolls inside */
	maxHeight?: number;
	/** line the menu up with the button's left edge ("start") or right edge ("end") */
	align?: "start" | "end";
	label: string;
	children: React.ReactNode;
})
{
	const { width: screenW, height: screenH } = useWindowDimensions();
	const [at, setAt] = useState<Anchor | null>(null);

	useEffect(() =>
	{
		if (!visible) { setAt(null); return; }
		anchor.current?.measureInWindow((x, y, w, h) => setAt({ x, y, w, h }));
	}, [visible, anchor, screenW, screenH]);

	if (!visible) return null;

	const w = Math.min(width, screenW - EDGE * 2);
	let left = at ? (align === "end" ? at.x + at.w - w : at.x) : 0;
	left = Math.max(EDGE, Math.min(left, screenW - w - EDGE));
	// open upward when there isn't room below
	const below = at ? screenH - (at.y + at.h) - GAP - EDGE : 0;
	const above = at ? at.y - GAP - EDGE : 0;
	const up = at ? below < 260 && above > below : false;
	const maxHeight = Math.min(cap, Math.max(160, up ? above : below));

	return (
		<Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
			<Pressable accessibilityLabel="close menu" onPress={onClose} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, cursor: "auto" } as object} />
			{at && (
				<Animated.View
					entering={FadeIn.duration(140)}
					style={{ position: "absolute", left, width: w, maxHeight, ...(up ? { bottom: screenH - at.y + GAP } : { top: at.y + at.h + GAP }) }}
				>
					<Glass
						accessibilityRole="menu"
						accessibilityLabel={label}
						strength="panel"
						solid={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, boxShadow: "0px 18px 40px rgba(0,0,0,0.45)" } as object}
						style={{ borderRadius: 20, overflow: "hidden", maxHeight }}
					>
						{children}
					</Glass>
				</Animated.View>
			)}
		</Modal>
	);
}
