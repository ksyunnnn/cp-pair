// デモ（#64）の状態。実際の画面を実際の経路のまま動かす。見ている人は、ホストか参加者のどちらか一方の端末だけを操作し、
// もう一方の操作はデモが代わりに進める（director.ts）。参加者の流れでは、端末の名前（device.ts の deviceKey）を
// 参加者のものに替える（開発パネルと同じ仕組み）。
//
// - デモのルームは ID を DEMO_ROOM_ID に固めて、この端末の中（localStorage 版のストア）だけに作る。Firestore には送らない
// - データは保持しない。始めるときと終えるときに、デモのルームと、デモの端末の記録を消す
// - デモを見ている間かどうかと、どちらの流れを見ているかは、このタブの sessionStorage に置く（端末を切り替える読み直しでも残る）
import { forgetRoom, setDeviceKey } from "../device.ts";
import type { Gender, JoinType } from "../game/types.ts";

/** デモのルームの ID。実際のルームの ID は 5 文字（roomId.ts）なので、4 文字の ID とは重ならない */
export const DEMO_ROOM_ID = "DEMO";

const DEMO_KEY = "cp-pair-demo";
const ROOM_KEY = "cp-pair:room:" + DEMO_ROOM_ID;

export type DemoFlow = "host" | "participant";

export interface DemoPerson {
  name: string;
  gender: Gender;
  joinType: JoinType;
  /** デモが代わりに選ぶ理念 */
  companyId: number;
}

/**
 * デモの参加者。開発パネル（src/dev/DevPanel.tsx）のテストの 4 人と同じ（#64 の 2026-12-01 決定）。
 * リクはスマホを持たない人で、ホストが手動で登録し、ホストの端末で選ぶ。
 * 参加者の流れでは、見ている人が 1 人目（ソラ）の代わりに参加する
 */
export const DEMO_PEOPLE: DemoPerson[] = [
  { name: "ソラ", gender: "M", joinType: "device", companyId: 2 },
  { name: "リク", gender: "M", joinType: "manual", companyId: 83 },
  { name: "アオイ", gender: "F", joinType: "device", companyId: 9 },
  { name: "メイ", gender: "F", joinType: "device", companyId: 17 },
];

export interface DemoState {
  flow: DemoFlow;
}

export function isDemoRoom(roomId: string): boolean {
  return roomId === DEMO_ROOM_ID;
}

export function demoState(): DemoState | null {
  try {
    const raw = sessionStorage.getItem(DEMO_KEY);
    return raw ? (JSON.parse(raw) as DemoState) : null;
  } catch {
    return null;
  }
}

/** デモのデータを消す。ルームと、そのルームに関わったこの端末の記録 */
function clearDemoData() {
  localStorage.removeItem(ROOM_KEY);
  forgetRoom(DEMO_ROOM_ID);
}

export function startDemo(flow: DemoFlow) {
  clearDemoData();
  setDeviceKey("default");
  sessionStorage.setItem(DEMO_KEY, JSON.stringify({ flow } satisfies DemoState));
}

export function endDemo() {
  clearDemoData();
  setDeviceKey("default");
  sessionStorage.removeItem(DEMO_KEY);
}
