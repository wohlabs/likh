// The root view gesture-handler needs on iOS and Android. The web build uses GestureRoot.web.tsx
// instead, so gesture-handler (about 200 KB) stays out of the web bundle: nothing on web uses it.
export { GestureHandlerRootView as default } from "react-native-gesture-handler";
