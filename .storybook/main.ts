import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  staticDirs: ["../public"],
  viteFinal: async (viteConfig) => {
    const filterPlugins = (plugins: unknown): unknown => {
      if (!Array.isArray(plugins)) return plugins;
      return plugins
        .map((p) => (Array.isArray(p) ? filterPlugins(p) : p))
        .filter((p) => {
          if (!p || typeof p !== "object" || !("name" in p)) return true;
          const name = String((p as { name?: string }).name ?? "");
          return !name.toLowerCase().includes("cloudflare");
        });
    };
    viteConfig.plugins = filterPlugins(viteConfig.plugins) as typeof viteConfig.plugins;
    return viteConfig;
  },
};

export default config;
