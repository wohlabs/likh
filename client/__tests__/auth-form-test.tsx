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
jest.mock("@/services/users.service", () => ({ loginUser: jest.fn(), registerUser: jest.fn() }));

const open = (mode: string) =>
{
	mockMode = mode;
	const auth = { token: null, login: jest.fn(async () => {}) } as unknown as React.ContextType<typeof AuthContext>;
	return render(<AuthContext.Provider value={auth}><AuthForm /></AuthContext.Provider>);
};
const username = () => screen.getByLabelText("username").props.value;

test("the username is still there after leaving, on log in and sign up, until you log in", async () =>
{
	open("login");
	expect(username()).toBe("");
	fireEvent.changeText(screen.getByLabelText("username"), "ria");
	screen.unmount();

	open("register");
	expect(username()).toBe("ria");
	fireEvent.changeText(screen.getByLabelText("username"), "ria2");
	screen.unmount();

	open("login");
	expect(username()).toBe("ria2");
	fireEvent.press(screen.getByText("continue"));
	fireEvent.changeText(screen.getByLabelText("password"), "Secret-1!");
	screen.unmount();

	open("login"); // back at the first step: the username stays, the password doesn't
	expect(username()).toBe("ria2");
	fireEvent.press(screen.getByText("continue"));
	expect(screen.getByLabelText("password").props.value).toBe("");
	fireEvent.changeText(screen.getByLabelText("password"), "Secret-1!");
	(loginUser as jest.Mock).mockResolvedValue({ success: true, data: "token" });
	await act(async () => { fireEvent(screen.getByLabelText("password"), "submitEditing"); });
	expect(loginUser).toHaveBeenCalledWith("ria2", "Secret-1!");
	screen.unmount();

	open("login");
	expect(username()).toBe("");
});
