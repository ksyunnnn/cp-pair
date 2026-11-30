import type { Meta, StoryObj } from "@storybook/react-vite";
import { RoomLoading } from "./HostRoom.tsx";

// ルームの URL を開いて、ルームが届くまでの画面（#37）
const meta = {
  title: "画面/ルームの読み込み中",
  component: RoomLoading,
  args: { roomId: "RPT6H" },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof RoomLoading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
