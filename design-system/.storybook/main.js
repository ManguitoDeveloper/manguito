export default {
  framework: "@storybook/html-vite",
  stories: ["../src/**/*.stories.js"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  staticDirs: [{ from: "../../brandbook/assets/mascot", to: "/mascot" }, { from: "../../brandbook/assets/crew", to: "/crew" }, { from: "../../landing/assets", to: "/work" }, { from: "../../landing/logos", to: "/logos" }, { from: "../../brand/logo/svg", to: "/logo" }],
  storySorts: [{ order: ["Base", "Buttons", "Moving around", "Showing things", "Talking", "Asking", "Answers", "Together"] }],
  features: { sidebarOnboardingChecklist: false },
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
};
