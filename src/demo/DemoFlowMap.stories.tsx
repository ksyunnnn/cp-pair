import type { Meta, StoryObj } from "@storybook/react-vite";
import { DemoFlowMap } from "./DemoFlowMap.tsx";

// デモの入口の「全体の流れ」（#64）。iPhone の幅（390px）で、選ぶ前と、それぞれを選んだときを見る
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

/* ホストを選んだとき。ホストの列が強まり、参加者の列が薄くなる */
export const HostSelected: Story = { args: { selected: "host" } };

/* 参加者を選んだとき */
export const ParticipantSelected: Story = { args: { selected: "participant" } };
