// デモが代わりに進める操作。見ている人の端末でない側の操作（ほかの人の参加・選択、ホストの宣言）を、間をおいて 1 つずつ行う。
// 次に行う操作は、ルームの状態から決める。操作するとルームが変わり、次の操作が決まる。再読み込みしても続きから進む。
import { useEffect } from "react";
import { getMyParticipantId } from "../device.ts";
import { dataset } from "../game/dataset.ts";
import { MatchingEngine } from "../game/engine.ts";
import { getPreset } from "../game/presets.ts";
import type { Route } from "../router.ts";
import { roomStore, type Room } from "../store/index.ts";
import { DEMO_PEOPLE, type DemoFlow, type DemoPerson } from "./demo.ts";

/*
  間の長さ（ミリ秒）。#64 で未決の「自動で進める前の間の長さ」の仮の値。
  - FIRST: 画面に着いてから、最初の操作まで。帯と画面を読む間
  - NEXT: 続く操作どうしの間。参加状況の行が 1 つずつ入ってくるのが見える長さ
  - DECLARE: 全員が選び終えてから、ホストが宣言するまで。待つ画面で「全員が選び終えた」を読む間
*/
const FIRST_MS = 3000;
const NEXT_MS = 1400;
const DECLARE_MS = 2500;

type Action = { delay: number; run: () => Promise<unknown> };

/** その人の理念。決めてある理念がほかの人に取られていたら、空いている理念から選ぶ */
function companyFor(room: Room, person: DemoPerson): number {
  const taken = new Set(room.participants.map((p) => p.selectedCompanyId).filter((id): id is number => id !== null));
  if (!taken.has(person.companyId)) return person.companyId;
  return dataset.getRandomPool(1, 1, taken)[0].id;
}

/** 決めてある人たちを、1 人ずつ参加させ、全員が入ったら、selects に当たる人を 1 人ずつ選ばせる */
function joinThenSelect(room: Room, people: DemoPerson[], firstDelay: number, selects: (person: DemoPerson) => boolean): Action | null {
  const joined = (person: DemoPerson) => room.participants.find((p) => p.name === person.name && p.joinType === person.joinType);
  const missing = people.find((person) => !joined(person));
  if (missing) {
    const delay = people.some(joined) ? NEXT_MS : firstDelay;
    return { delay, run: () => roomStore.addParticipant(room.id, { name: missing.name, gender: missing.gender, joinType: missing.joinType }) };
  }
  for (const person of people.filter(selects)) {
    const p = joined(person);
    if (p && p.selectedCompanyId === null) {
      return { delay: NEXT_MS, run: () => roomStore.selectCompany(room.id, p.id, companyFor(room, person)) };
    }
  }
  return null;
}

function nextAction(flow: DemoFlow, route: Route, room: Room | null): Action | null {
  if (!room || room.status !== "open") return null;

  if (flow === "host") {
    // ホストの流れ：参加者の参加と選択を進める。手動で登録した人（スマホを持たない人）は、ホストが自分の端末で選ぶので進めない
    if (route.name !== "host" && route.name !== "hostPick") return null;
    return joinThenSelect(room, DEMO_PEOPLE, FIRST_MS, (person) => person.joinType === "device");
  }

  // 参加者の流れ：自分が参加した後に、ほかの人の参加と選択を進め、全員が選び終えたらホストの宣言を進める
  if (route.name !== "participant") return null;
  const me = room.participants.find((p) => p.id === getMyParticipantId(room.id));
  if (!me) return null;
  const others = DEMO_PEOPLE.filter((p) => p.name !== DEMO_PEOPLE[0].name);
  const step = joinThenSelect(room, others, NEXT_MS, () => true);
  if (step) return step;
  if (room.participants.every((p) => p.selectedCompanyId !== null)) {
    return {
      delay: DECLARE_MS,
      run: () => roomStore.declare(room.id, MatchingEngine.runMatching(room.participants, dataset, { preset: getPreset(room.presetId) })),
    };
  }
  return null;
}

export function useDemoDirector(flow: DemoFlow, route: Route, room: Room | null) {
  useEffect(() => {
    const action = nextAction(flow, route, room);
    if (!action) return;
    const timer = window.setTimeout(() => {
      action.run().catch((error) => console.error("デモの操作を進められませんでした", error));
    }, action.delay);
    return () => window.clearTimeout(timer);
  }, [flow, route, room]);
}
