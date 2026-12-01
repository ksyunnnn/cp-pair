// デモ（#64）の状態。実際の画面を実際の経路のまま動かし、開発パネルと同じく端末の名前（device.ts の deviceKey）を
// 切り替えて、1 台のブラウザで複数の端末を再現する。
//
// - デモのルームは ID を DEMO_ROOM_ID に固めて、この端末の中（localStorage 版のストア）だけに作る。Firestore には送らない
// - データは保持しない。始めるときと終えるときに、デモのルームと、デモの端末の記録を消す
// - デモを見ている間かどうかと、どちらの流れを見ているかは、このタブの sessionStorage に置く（端末を切り替える読み直しでも残る）
import { forgetRoom, setDeviceKey } from "../device.ts";

/** デモのルームの ID。実際のルームの ID は 5 文字（roomId.ts）なので、4 文字の ID とは重ならない */
export const DEMO_ROOM_ID = "DEMO";

const DEMO_KEY = "cp-pair-demo";
const ROOM_KEY = "cp-pair:room:" + DEMO_ROOM_ID;

export type DemoFlow = "host" | "participant";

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
