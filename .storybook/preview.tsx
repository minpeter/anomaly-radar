import React from "react";
import type { Preview } from "@storybook/react-vite";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import "../src/styles.css";

const preview: Preview = {
  parameters: {
    layout: "padded",
    backgrounds: {
      default: "obsidian",
      values: [
        { name: "obsidian", value: "#000000" },
        { name: "panel", value: "#070709" },
      ],
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
  decorators: [
    (Story) => (
      <NuqsTestingAdapter hasMemory>
        <div className="bg-black text-white p-4">
          <Story />
        </div>
      </NuqsTestingAdapter>
    ),
  ],
};

export default preview;
