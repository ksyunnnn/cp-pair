import type { Meta, StoryObj } from "@storybook/react-vite";
import { DemoFlowMap } from "./DemoFlowMap.tsx";

// デモの入口の「全体の流れ」（#64）。状態を持たない図なので、iPhone の幅（390px）で見る 1 つだけ
const meta = {
  title: "デモ/DemoFlowMap",
  component: DemoFlowMap,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 390, padding: "24px var(--page-x)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DemoFlowMap>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
