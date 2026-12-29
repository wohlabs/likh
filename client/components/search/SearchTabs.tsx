// The search tabs on phones: separate buttons that move like the tab bar at the bottom: one pill glides to the picked tab
// while its name opens and the last one's closes. Only the picked tab is spelled out, with its number of results.
import { C, t } from "@/components/brand";
import { EASE, TAB_GLIDE_MS } from "@/components/nav/AppNav";
import { Category } from "@/components/nav/Search";
import { Feather } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";

export type SearchTab = { value: Category; label: string; icon: keyof typeof Feather.glyphMap };

const ICON_W = 42; // a closed tab
const GAP = 8;
const H = 38;
const END = 13; // room after the name

/** A number that eases to its new value; the first value is set without moving. */
function useGlide(value: number)
{
	const reduce = useReducedMotion();
	const shared = useSharedValue(value);
	const first = useRef(true);
	useEffect(() =>
	{
		const still = first.current || reduce;
		first.current = false;
		shared.value = still ? value : withTiming(value, { duration: TAB_GLIDE_MS, easing: EASE });
	}, [value, reduce, shared]);
	return shared;
}

export default function SearchTabs({ tabs, value, count, onChange }: { tabs: SearchTab[]; value: Category; /** results for the picked tab, once known */ count?: number; onChange: (c: Category) => void })
{
	// how wide each name (and number) is when open, measured as it's drawn
	const [open, setOpen] = useState<Partial<Record<Category, number>>>({});
	const index = tabs.findIndex((x) => x.value === value);
	const x = useGlide(index * (ICON_W + GAP));
	const w = useGlide(ICON_W + (open[value] ?? 0));
	const pill = useAnimatedStyle(() => ({ width: w.value, transform: [{ translateX: x.value }] }));

	return (
		<View accessibilityRole="tablist" className="flex-row" style={{ gap: GAP }}>
			{/* the buttons' outlines sit under the pill and their icons and names over it, so it can glide between them */}
			<View pointerEvents="none" className="absolute flex-row" style={{ top: 0, left: 0, gap: GAP }}>
				{tabs.map((tab) => <Outline key={tab.value} open={tab.value === value ? open[tab.value] ?? 0 : 0} />)}
			</View>
			<Animated.View pointerEvents="none" style={[{ position: "absolute", top: 0, left: 0, height: H, borderRadius: 999, backgroundColor: C.text }, pill]} />
			{tabs.map((tab) => (
				<Tab key={tab.value} tab={tab} on={tab.value === value} count={tab.value === value ? count : undefined} open={open[tab.value] ?? 0}
					onMeasure={(width) => setOpen((o) => (o[tab.value] === width ? o : { ...o, [tab.value]: width }))} onPress={() => onChange(tab.value)} />
			))}
		</View>
	);
}

function Outline({ open }: { open: number })
{
	const w = useGlide(ICON_W + open);
	const style = useAnimatedStyle(() => ({ width: w.value }));
	return <Animated.View style={[{ height: H, borderRadius: 999, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line }, style]} />;
}

function Tab({ tab, on, count, open, onMeasure, onPress }: { tab: SearchTab; on: boolean; count?: number; open: number; onMeasure: (width: number) => void; onPress: () => void })
{
	const w = useGlide(on ? open : 0);
	const lit = useGlide(on ? 1 : 0);
	const nameBox = useAnimatedStyle(() => ({ width: w.value, opacity: lit.value }));
	const dim = useAnimatedStyle(() => ({ opacity: 1 - lit.value }));
	const bright = useAnimatedStyle(() => ({ opacity: lit.value }));
	return (
		<Pressable accessibilityRole="tab" aria-selected={on} accessibilityLabel={on && count !== undefined ? `${tab.label} results, ${count}` : `${tab.label} results`}
			onPress={onPress} hitSlop={{ top: 4, bottom: 4 }} className="flex-row items-center active:opacity-75" style={{ height: H }}>
			<View className="items-center justify-center" style={{ width: ICON_W, height: H }}>
				<Animated.View style={dim}><Feather name={tab.icon} size={15} color={C.soft} /></Animated.View>
				<Animated.View style={[{ position: "absolute" }, bright]}><Feather name={tab.icon} size={15} color={C.onText} /></Animated.View>
			</View>
			<Animated.View style={[{ height: H, overflow: "hidden" }, nameBox]}>
				{/* laid out in more room than it needs, so it's never squeezed while the tab opens */}
				<View style={{ position: "absolute", left: 0, top: 0, width: 240, height: H, flexDirection: "row" }}>
					<View className="flex-row items-center" style={{ gap: 7, paddingRight: END }} onLayout={(e) => onMeasure(Math.ceil(e.nativeEvent.layout.width))}>
						<Text style={t("semibold", 14, C.onText)}>{tab.label}</Text>
						{count !== undefined && <Text style={t("medium", 13, C.countOnText)}>{count}</Text>}
					</View>
				</View>
			</Animated.View>
		</Pressable>
	);
}
