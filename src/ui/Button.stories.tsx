import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, FloatingBar } from "./components.tsx";

// 決まりは DESIGN.md の Components にある。ここには書き写さない
const meta = {
  title: "部品/操作/Button",
  component: Button,
  args: { children: "はじめる" },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { kind: "primary" } };
export const Secondary: Story = { args: { kind: "secondary" } };
export const Link: Story = { args: { kind: "link" } };
export const WithIcon: Story = { args: { kind: "primary", icon: "Pair" } };
export const Disabled: Story = { args: { kind: "primary", disabled: true } };
/* 応答を待っている間。回る印とラベルを出し、押せない。Disabled と違って薄くしない */
export const Pending: Story = { args: { kind: "primary", pending: "ルームを作っています" } };
export const PendingSecondary: Story = { args: { kind: "secondary", pending: "登録しています" } };

/* ガラスの上（FloatingBar の中）では押し方が変わる。押したまま指を動かして確かめる */
export const OnGlass: Story = {
  parameters: { layout: "fullscreen" },
  render: (args) => (
    <FloatingBar note="ガラスの上の補足">
      <Button {...args} kind="primary" />
      <Button {...args} kind="secondary" />
    </FloatingBar>
  ),
};

/* ガラスの上で応答を待っている間 */
export const PendingOnGlass: Story = {
  parameters: { layout: "fullscreen" },
  render: (args) => (
    <FloatingBar note="ルームを作ると、招待の QR コードと URL が出ます">
      <Button {...args} kind="primary" pending="ルームを作っています" />
    </FloatingBar>
  ),
};
