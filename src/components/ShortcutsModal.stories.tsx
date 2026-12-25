import type { Meta, StoryObj } from "@storybook/react-vite";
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
    onClose: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof ShortcutsModal>;

export const OpenOverlay: Story = {};
