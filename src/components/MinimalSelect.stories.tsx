import React, { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { MinimalSelect } from "./MinimalSelect";

const meta: Meta<typeof MinimalSelect> = {
  title: "Controls/MinimalSelect",
  component: MinimalSelect,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof MinimalSelect>;

export const BuilderFilter: Story = {
  render: () => {
    const [val, setVal] = useState("all");
    return (
      <div className="flex min-h-[260px] items-start justify-start p-4">
        <MinimalSelect
          ariaLabel="Filter by builder"
          align="left"
          value={val}
          onChange={setVal}
          options={[
            { value: "all", label: "All builders", meta: "20" },
            {
              value: "thdxr",
              label: "Dax Raad",
              meta: "14",
              avatar: "/assets/avatars/thdxr.jpg",
            },
            {
              value: "lukeparkerdev",
              label: "Luke Parker",
              meta: "9",
              avatar: "/assets/avatars/LukeParkerDev.jpg",
            },
            {
              value: "kitlangton",
              label: "Kit Langton",
              meta: "7",
              avatar: "/assets/avatars/kitlangton.jpg",
            },
          ]}
        />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: "Filter by builder" });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const option = await canvas.findByRole("option", { name: /Dax Raad/i });
    await userEvent.click(option);
    await expect(trigger).toHaveTextContent("Dax Raad");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  },
};
