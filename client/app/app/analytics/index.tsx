// /app/analytics: your stats now live at the bottom of the You page, so old links land there.
import { Redirect } from "expo-router";
import React from "react";

export default function Stats()
{
	return <Redirect href="/app/settings" />;
}
