// デモの手順。いまの画面とルームから「いまどちらの端末か」「次にすること」「次に押すもの」を決める。
// 手順は画面の状態から決め、別に覚えない。再読み込みや「戻る」をしても、画面と案内がずれないため。
// 流れの全体は #64 の「デモの全体像（2026-12-01 承認）」による。
import { getMyParticipantId } from "../device.ts";
import type { Route } from "../router.ts";
import type { Room } from "../store/index.ts";
import type { DemoFlow } from "./demo.ts";

export interface DemoStep {
  /** 手順の名前（#64 の H1・P1 など）。変わったときだけ案内を書き換える */
  id: string;
  /** いまどちらの端末か */
  device: string;
  /** 次にすること。「次に押す：」などの頭も含める */
  next: string;
  /** 次に押すもの。無い手順（待つだけの手順）では輪を出さない */
  target?: () => Element | null;
}

const HOST = "ホストの端末";
const GUEST = "参加者の端末（ソラ）";

/** 文字が label のボタン */
function button(label: string): () => Element | null {
  return () => [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === label) ?? null;
}

/** 見出しに text を含む選択肢のカード */
function choice(text: string): () => Element | null {
  return () => [...document.querySelectorAll(".cp-choice")].find((c) => c.textContent?.includes(text)) ?? null;
}

const pending = (id: string, device: string): DemoStep => ({ id, device, next: "（この先は作成中です）" });

function hostStep(route: Route): DemoStep {
  switch (route.name) {
    case "home":
      return { id: "H1", device: HOST, next: "次に押す：「ルームを作る」", target: button("ルームを作る") };
    case "hostStart": {
      const picked = document.querySelector('.cp-choice[aria-pressed="true"]');
      if (!picked?.textContent?.includes("無人島")) {
        return { id: "H2-pick", device: HOST, next: "次に選ぶ：お題「無人島」", target: choice("無人島") };
      }
      return { id: "H2", device: HOST, next: "次に押す：「このお題でルームを作る」", target: button("このお題でルームを作る") };
    }
    default:
      return pending("H3", HOST);
  }
}

function participantStep(route: Route, room: Room | null): DemoStep {
  if (route.name === "participant" && room && !getMyParticipantId(room.id)) {
    return { id: "P1", device: GUEST, next: "次にすること：「ソラ」と性別を入れて「参加する」", target: button("参加する") };
  }
  return pending("P2", GUEST);
}

export function currentStep(flow: DemoFlow, route: Route, room: Room | null): DemoStep {
  return flow === "host" ? hostStep(route) : participantStep(route, room);
}
