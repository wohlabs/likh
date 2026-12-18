// likh 2.0 library. Version A is the default; /dev/compare shows B (shelves) next to it.
import { getUiVariant } from "@/components/dev/uiVariant";
import LibraryA from "@/components/library/LibraryA";
import LibraryB from "@/components/library/LibraryB";
import React, { useState } from "react";

export default function Library()
{
	const [variant] = useState(getUiVariant);
	return variant === "b" ? <LibraryB /> : <LibraryA />;
}
