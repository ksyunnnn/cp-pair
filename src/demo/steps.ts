// デモの手順。いまの画面とルームから「いま誰の番か（ホストか参加者か）」「次にすること」「次に押すもの」を決める。
// 手順は画面の状態から決め、別に覚えない。再読み込みや「戻る」をしても、画面と案内がずれないため。
// 流れの全体は #64 の「デモの全体像（2026-12-01 承認）」による。
import { getMyParticipantId } from "../device.ts";
import type { Route } from "../router.ts";
import type { Room } from "../store/index.ts";
import { DEMO_PEOPLE, type DemoFlow } from "./demo.ts";

export interface DemoStep {
  /** 手順の名前（#64 の H1・P1 など）。変わったときだけ案内を書き換える */
  id: string;
  /** いま誰の番か。ホストか参加者か（わき道では、ホストの端末で選ぶ人） */
  device: string;
  /** 次にすること。「次に押す：」などの頭も含める */
  next: string;
  /** 次に押すもの。無い手順（待つだけの手順・好きに選ぶ手順）では輪を出さない */
  target?: () => Element | null;
  /** 見ている人は待つだけの手順。デモが進めていることがあれば、帯で next の代わりに出す */
  wait?: boolean;
  /** デモの終わり。帯の「デモをやめる」を「デモを終える」にする */
  end?: boolean;
}

const HOST = "ホスト";

/** 文字が label のボタン */
function button(label: string): () => Element | null {
  return () => [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === label) ?? null;
}

/** 見出しに text を含む選択肢のカード */
function choice(text: string): () => Element | null {
  return () => [...document.querySelectorAll(".cp-choice")].find((c) => c.textContent?.includes(text)) ?? null;
}

const has = (selector: string) => document.querySelector(selector) !== null;
const picked = () => has('.cp-choice[aria-pressed="true"]');

function hostStep(route: Route, room: Room | null): DemoStep {
  if (route.name === "home") {
    return { id: "H1", device: HOST, next: "次に押す：「ルームを作る」", target: button("ルームを作る") };
  }
  if (route.name === "hostStart") {
    if (!document.querySelector('.cp-choice[aria-pressed="true"]')?.textContent?.includes("無人島")) {
      return { id: "H2-pick", device: HOST, next: "次に選ぶ：お題「無人島」", target: choice("無人島") };
    }
    return { id: "H2", device: HOST, next: "次に押す：「このお題でルームを作る」", target: button("このお題でルームを作る") };
  }
  if (!room) return { id: "H-loading", device: HOST, next: "" };

  // わき道：スマホを持たない人の分を、ホストの端末で選ぶ（#64 の A・B・C）
  if (route.name === "hostPick" && room.status === "open") {
    const person = room.participants.find((p) => p.id === route.participantId);
    const name = person?.name ?? "";
    if (has(".cp-handoff")) {
      return { id: "B", device: `${HOST}（${name}に渡す）`, next: `次に押す：「私は${name}です」`, target: button(`私は${name}です`) };
    }
    if (!picked()) return { id: "C-pick", device: `${name}（ホストの端末で選ぶ）`, next: "次に選ぶ：好きな理念をひとつ" };
    return { id: "C", device: `${name}（ホストの端末で選ぶ）`, next: "次に押す：「これにする」", target: button("これにする") };
  }

  if (room.status === "declared") {
    return { id: "H6", device: HOST, next: "全員のペアと相性度が出ました。デモはここまでです", end: true };
  }
  // 自分のスマホで参加する人（ソラ・アオイ・メイ）は、デモが QR から参加させて選ばせる。その間ホストは待つ（帯にはデモが進めていることを出す）
  const people = room.participants;
  const devicePeople = DEMO_PEOPLE.filter((p) => p.joinType === "device");
  const deviceLeft = devicePeople.some((d) => {
    const p = people.find((q) => q.name === d.name && q.joinType === "device");
    return !p || p.selectedCompanyId === null;
  });
  if (deviceLeft) {
    if (people.length === 0) return { id: "H3", device: HOST, next: "次にすること：QR コードを参加者に見せる", wait: true };
    return { id: "H4", device: HOST, next: "次にすること：参加者が選び終えるのを待つ", wait: true };
  }

  // スマホを持たない人（リク）は、ホストが手動で登録する
  const manualName = DEMO_PEOPLE.find((p) => p.joinType === "manual")?.name ?? "";
  const manualPerson = people.find((p) => p.joinType === "manual");
  if (!manualPerson) {
    const input = document.querySelector<HTMLInputElement>(".cp-input");
    if (!input) {
      return { id: "M1", device: HOST, next: `次に押す：${manualName}の「参加者を手動で追加」`, target: button("参加者を手動で追加") };
    }
    if (!input.value.trim()) return { id: "M2", device: HOST, next: `次に入れる：ニックネーム「${manualName}」`, target: () => input };
    if (!has('.cp-gender [aria-checked="true"]')) return { id: "M3", device: HOST, next: "次に選ぶ：性別", target: () => document.querySelector(".cp-gender") };
    return { id: "M4", device: HOST, next: "次に押す：「登録する」", target: button("登録する") };
  }
  if (manualPerson.selectedCompanyId === null) {
    return { id: "A", device: HOST, next: `次に押す：${manualPerson.name}の「この端末で選ぶ」`, target: button("この端末で選ぶ") };
  }
  return { id: "H5", device: HOST, next: "次に押す：「登録完了を宣言」", target: button("登録完了を宣言") };
}

function participantStep(route: Route, room: Room | null): DemoStep {
  if (route.name !== "participant" || !room) return { id: "P-loading", device: "参加者", next: "" };
  const me = room.participants.find((p) => p.id === getMyParticipantId(room.id));
  if (!me) {
    const device = "参加者";
    if (!document.querySelector<HTMLInputElement>(".cp-input")?.value.trim()) {
      return { id: "P1-name", device, next: `次に入れる：ニックネーム「${DEMO_PEOPLE[0].name}」`, target: () => document.querySelector(".cp-input") };
    }
    if (!has('.cp-gender [aria-checked="true"]')) {
      return { id: "P1-gender", device, next: "次に選ぶ：性別", target: () => document.querySelector(".cp-gender") };
    }
    return { id: "P1", device, next: "次に押す：「参加する」", target: button("参加する") };
  }
  const device = `参加者（${me.name}）`;
  if (room.status === "declared") {
    return { id: "P4", device, next: "自分の端末に結果が届きました。デモはここまでです", end: true };
  }
  if (me.selectedCompanyId === null) {
    if (!picked()) return { id: "P2-pick", device, next: "次に選ぶ：好きな理念をひとつ" };
    return { id: "P2", device, next: "次に押す：「これにする」", target: button("これにする") };
  }
  return { id: "P3", device, next: "次にすること：ホストの発表を待つ", wait: true };
}

export function currentStep(flow: DemoFlow, route: Route, room: Room | null): DemoStep {
  return flow === "host" ? hostStep(route, room) : participantStep(route, room);
}
