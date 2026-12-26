// 404 — "this page skipped a chapter."
import { Button, C, Highlight, t, Wordmark } from "@/components/brand";
import { usePageWidth } from "@/components/pageWidth";
import StaticLayouts, { SPLIT_AT_640 } from "@/components/StaticLayouts";
import { removeStaticPage } from "@/components/StaticPage";
import { AuthContext } from "@/context/AuthContext";
import { router, Stack } from "expo-router";
import React, { useContext, useEffect } from "react";
import { ScrollView, View } from "react-native";
import Animated, { FadeInDown, ReduceMotion } from "@/components/motion";

// Staggered fade-up, one step per element.
const up = (i: number) => FadeInDown.delay(80 * i).duration(380).reduceMotion(ReduceMotion.System);

export default function NotFoundPage()
{
	useEffect(removeStaticPage, []); // this live page is drawn now
	return <StaticLayouts layouts={SPLIT_AT_640} who="both"><NotFound /></StaticLayouts>;
}

function NotFound()
{
	const { token } = useContext(AuthContext);
	const mid = usePageWidth() >= 640;
	const h = mid ? 56 : 40;

	return (
		<ScrollView className="dot-grid" style={{ flex: 1, backgroundColor: C.ink }} contentContainerStyle={{ flexGrow: 1 }}>
			<Stack.Screen options={{ headerShown: false, title: "page not found · likh" }} />

			<View className={mid ? "px-10 pt-8" : "px-5 pt-6"}>
				<Wordmark size={26} onPress={() => router.dismissTo("/")} />
			</View>

			<View className="flex-1 justify-center items-center px-5 py-14">
				<View className="w-full" style={{ maxWidth: 560 }}>
					<Animated.Text entering={up(0)} style={t("xbold", mid ? 140 : 104, C.line, { letterSpacing: -6, lineHeight: mid ? 140 : 104 })}>
						404
					</Animated.Text>
					<View className="gap-1 mt-2">
						<Animated.Text entering={up(1)} accessibilityRole="header" style={t("xbold", h, C.text, { letterSpacing: -h * 0.032, lineHeight: h * 1.08 })}>
							this page skipped
						</Animated.Text>
						<Animated.View entering={up(2)}>
							<Highlight size={h}>a chapter.</Highlight>
						</Animated.View>
					</View>
					<Animated.Text entering={up(3)} style={t("regular", 17, C.soft, { marginTop: 20, lineHeight: 26 })}>
						sorry, we know it hurts. the link might be broken or the page you&apos;re looking for never existed.
					</Animated.Text>
					<Animated.View entering={up(4)} className="flex-row flex-wrap gap-3 mt-9">
						{token
							? <Button label="open your library" icon="book-open" onPress={() => router.replace("/app")} size="lg" />
							: <Button label="back to home" icon="arrow-left" onPress={() => router.replace("/")} size="lg" />}
					</Animated.View>
				</View>
			</View>
		</ScrollView>
	);
}
