import type { Meta, StoryObj } from "@storybook/react-vite";
import { DemoBand } from "./DemoBand.tsx";

// デモの帯（#64）。いま誰の番か・次にすること・抜ける操作。iPhone の幅で、1 行に収まるときと折り返すときを見る
const meta = {
  title: "デモ/DemoBand",
  component: DemoBand,
  parameters: { layout: "fullscreen" },
  args: { onQuit: () => undefined },
} satisfies Meta<typeof DemoBand>;
export default meta;
type Story = StoryObj<typeof meta>;

/* 次に押すものがある手順 */
export const Press: Story = {
  args: { device: "ホスト", next: "次に押す：「このお題でルームを作る」" },
};

/* 待つ間に、デモがほかの人の操作を進めているとき。回る印と一緒に出す */
export const Doing: Story = {
  args: { device: "ホスト", next: "次にすること：参加者が選び終えるのを待つ", doing: "アオイが QR を読み、入力しています" },
};

/* 待つだけの手順。文が長いと 2 行に折り返す */
export const Wait: Story = {
  args: { device: "ホスト", next: "次にすること：QR コードか URL を参加者に見せる" },
};

/* わき道。端末を渡している間は、誰が持っているかを添える */
export const Handoff: Story = {
  args: { device: "ホスト（リクに渡す）", next: "次に押す：「私はリクです」" },
};

/* デモの終わり。抜ける操作が「デモを終える」になる */
export const End: Story = {
  args: { device: "参加者（ソラ）", next: "自分の端末に結果が届きました。デモはここまでです", end: true },
};
