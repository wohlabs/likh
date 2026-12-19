// Lists live in the library now: open it filtered to this list.
import { Redirect, useLocalSearchParams } from "expo-router";

export default function CustomListRedirect()
{
	const { listId } = useLocalSearchParams<{ listId: string }>();
	return <Redirect href={{ pathname: "/app", params: { list: listId } }} />;
}
