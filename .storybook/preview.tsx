import React from "react";
import type { Preview } from "@storybook/react-vite";
import { themes } from "storybook/theming";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import "../src/styles.css";

const preview: Preview = {
  initialGlobals: {
    backgrounds: { value: "obsidian" },
  },
  parameters: {
    layout: "padded",
    docs: {
      theme: themes.dark,
    },
    backgrounds: {
      options: {
        obsidian: { name: "Obsidian", value: "#000000" },
        panel: { name: "Panel", value: "#070709" },
      },
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
  decorators: [
    (Story) => {
      if (typeof document !== "undefined") {
        document.documentElement.style.backgroundColor = "#000000";
        document.documentElement.style.colorScheme = "dark";
        document.body.style.backgroundColor = "#000000";
        document.body.style.color = "#fafafa";
      }
      return (
        <NuqsTestingAdapter hasMemory>
          <div className="bg-black text-white p-4">
            <Story />
          </div>
        </NuqsTestingAdapter>
      );
    },
  ],
};

export default preview;
