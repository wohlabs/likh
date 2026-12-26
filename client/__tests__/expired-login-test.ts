import api, { onLoginRejected } from "@/services/AxiosInstance";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AxiosError } from "axios";

jest.mock("@react-native-async-storage/async-storage", () => jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"));

const logOut = jest.fn(async () => {});
onLoginRejected(logOut);

let meanwhile = async () => {}; // what happens while the request is on its way
const answer = (status: number, data: unknown) =>
{
	api.defaults.adapter = async (config) =>
	{
		await meanwhile();
		throw new AxiosError("refused", undefined, config, undefined, { status, data, config, headers: {}, statusText: "" });
	};
	return expect(api.get("/anything")).rejects.toThrow("refused"); // callers still get the error
};

beforeEach(async () =>
{
	logOut.mockClear();
	meanwhile = async () => {};
	await AsyncStorage.setItem("token", "old");
});

test("logs out when the server no longer accepts the saved login", async () =>
{
	await answer(401, { error: "Invalid token" });
	expect(logOut).toHaveBeenCalledTimes(1);
});

test("stays logged in for other errors", async () =>
{
	await answer(401, "User does not have valid authorization on this list.");
	await answer(401, "Unauthorized"); // someone else's picture
	await answer(500, { error: "Invalid token" });
	expect(logOut).not.toHaveBeenCalled();
});

test("a late answer to an old login doesn't end the new one", async () =>
{
	meanwhile = () => AsyncStorage.setItem("token", "new");
	await answer(401, { error: "Invalid token" });
	expect(logOut).not.toHaveBeenCalled();
});
