import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { ShortcutsModal } from "./ShortcutsModal";

const meta: Meta<typeof ShortcutsModal> = {
  title: "Overlays/ShortcutsModal",
  component: ShortcutsModal,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    open: true,
    isTopMost: true,
    onClose: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof ShortcutsModal>;

export const OpenOverlay: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const dialog = canvas.getByRole("dialog", { name: "Keyboard shortcuts" });
    await expect(dialog).toBeVisible();
    await expect(canvas.getByText("Shortcuts & Facets")).toBeVisible();
    const closeButton = canvas.getByRole("button", { name: "Close shortcuts" });
    await userEvent.click(closeButton);
    await expect(args.onClose).toHaveBeenCalledTimes(1);
  },
};
