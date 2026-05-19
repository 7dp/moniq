import { registerRootComponent } from "expo";
// register theme from unistyles before mounting any view
import "@/core/theme/theme";
import App from "./App";

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
