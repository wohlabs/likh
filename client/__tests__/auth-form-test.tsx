import AuthForm from "@/components/auth/AuthForm";
import { AuthContext } from "@/context/AuthContext";
import { loginUser } from "@/services/users.service";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

let mockMode = "login";
jest.mock("expo-router", () => ({
	router: { replace: jest.fn(), push: jest.fn(), dismissTo: jest.fn(), setParams: jest.fn() },
	Stack: { Screen: () => null },
	useLocalSearchParams: () => ({ mode: mockMode }),
}));
jest.mock("@expo/vector-icons", () => ({ Feather: () => null, Ionicons: () => null }));
jest.mock("@react-native-async-storage/async-storage", () => jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"));
jest.mock("react-native-reanimated", () => ({ ...jest.requireActual("react-native-reanimated/mock"), useReducedMotion: () => true }));
jest.mock("react-native-safe-area-context", () => jest.requireActual("react-native-safe-area-context/jest/mock").default);
jest.mock("@/services/users.service", () => ({ loginUser: jest.fn(), registerUser: jest.fn() }));

const open = (mode: string) =>
{
	mockMode = mode;
	const auth = { token: null, login: jest.fn(async () => {}) } as unknown as React.ContextType<typeof AuthContext>;
	return render(<AuthContext.Provider value={auth}><AuthForm /></AuthContext.Provider>);
};
const username = () => screen.getByLabelText("username").props.value;

const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);
const submit = () => act(async () => { fireEvent(screen.getByLabelText("password"), "submitEditing"); });
const onPasswordStep = () => screen.queryByLabelText("password") !== null;

test("you come back to where you were, on log in and sign up, until you log in", async () =>
{
	open("login");
	expect(username()).toBe("");
	type("username", "ria");
	screen.unmount();

	open("register"); // typed but didn't continue: back to the username
	expect(username()).toBe("ria");
	expect(onPasswordStep()).toBe(false);
	type("username", "ria2");
	fireEvent.press(screen.getByText("continue"));
	type("password", "Secret-1!");
	screen.unmount();

	open("login"); // continued: straight to the password, which isn't kept
	expect(username()).toBe("ria2");
	expect(screen.getByLabelText("password").props.value).toBe("");
	fireEvent.press(screen.getByText("change"));
	screen.unmount();

	open("login"); // went back to change the name
	expect(onPasswordStep()).toBe(false);
	fireEvent.press(screen.getByText("continue"));
	type("password", "Secret-1!");
	(loginUser as jest.Mock).mockResolvedValue({ success: true, data: "token" });
	await submit();
	expect(loginUser).toHaveBeenCalledWith("ria2", "Secret-1!");
	screen.unmount();

	open("login");
	expect(username()).toBe("");
	expect(onPasswordStep()).toBe(false);
	screen.unmount();
});

test("no such account: names it in quotes, and you come back to the username", async () =>
{
	open("login");
	type("username", "wiwi");
	fireEvent.press(screen.getByText("continue"));
	type("password", "Secret-1!");
	(loginUser as jest.Mock).mockResolvedValue({ success: false, error: "User not found" });
	await submit();
	expect(screen.getByText(/no account/)).toHaveTextContent(/^there's no account called "wiwi" → (join the waitlist|sign up instead)$/);
	screen.unmount();

	open("login");
	expect(username()).toBe("wiwi");
	expect(onPasswordStep()).toBe(false);
});
