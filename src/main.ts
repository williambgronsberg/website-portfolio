import { createApp } from "vue";
import App from "./App.vue";
import { i18n } from "./i18n";
import { router } from "./router";
import "aos/dist/aos.css";
import "./home.css";
import "./style.css";
import "./polish.css";
import "./footer.css";
import "./mobile.css";
import { installTapHaptics } from "./haptics";

createApp(App).use(i18n).use(router).mount("#app");
installTapHaptics();
