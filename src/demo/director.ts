// デモが代わりに進める操作。見ている人の端末でない側の操作（ほかの人の参加・選択、ホストの宣言）を、間をおいて 1 つずつ行う。
// 次に行う操作は、ルームの状態から決める。操作するとルームが変わり、次の操作が決まる。再読み込みしても続きから進む。
// 待っている間は、いまデモが何を進めているか（doing）を帯に出す。見ている人が、画面が勝手に変わる理由を分かるように。
import { useEffect, useMemo } from "react";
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
  - JOIN: 参加者が 1 人入るまで。帯の「QR を読み、入力しています」を読める長さ
  - NEXT: 続く操作（選ぶ）どうしの間。参加状況の行が 1 つずつ変わるのが見える長さ
  - DECLARE: 全員が選び終えてから、ホストが宣言するまで。待つ画面で「全員が選び終えた」を読む間
*/
const FIRST_MS = 3000;
const JOIN_MS = 2500;
const NEXT_MS = 1400;
const DECLARE_MS = 2500;

type Action = { delay: number; run: () => Promise<unknown>; /** 待っている間、帯に出す「いまデモが進めていること」 */ doing: string };

/** その人の理念。決めてある理念がほかの人に取られていたら、空いている理念から選ぶ */
function companyFor(room: Room, person: DemoPerson): number {
  const taken = new Set(room.participants.map((p) => p.selectedCompanyId).filter((id): id is number => id !== null));
  if (!taken.has(person.companyId)) return person.companyId;
  return dataset.getRandomPool(1, 1, taken)[0].id;
}

/**
 * 決めてある人たちを、1 人ずつ参加させ、全員が入ったら、1 人ずつ選ばせる。
 * 見ている人（myId）は除いて探す。見ている人がデモの人と同じ名前で参加しても、その人の分を代わりに選ばないため
 */
function joinThenSelect(room: Room, people: DemoPerson[], firstDelay: number, myId: string | null = null): Action | null {
  const joined = (person: DemoPerson) =>
    room.participants.find((p) => p.id !== myId && p.name === person.name && p.joinType === person.joinType);
  const missing = people.find((person) => !joined(person));
  if (missing) {
    const delay = people.some(joined) ? JOIN_MS : firstDelay;
    const doing = missing.joinType === "manual" ? `ホストが${missing.name}を手動で登録しています` : `${missing.name}が QR を読み、入力しています`;
    return { delay, doing, run: () => roomStore.addParticipant(room.id, { name: missing.name, gender: missing.gender, joinType: missing.joinType }) };
  }
  for (const person of people) {
    const p = joined(person);
    if (p && p.selectedCompanyId === null) {
      const doing = person.joinType === "manual" ? `${person.name}がホストの端末で選んでいます` : `${person.name}が理念を選んでいます`;
      return { delay: NEXT_MS, doing, run: () => roomStore.selectCompany(room.id, p.id, companyFor(room, person)) };
    }
  }
  return null;
}

function nextAction(flow: DemoFlow, route: Route, room: Room | null, myId: string | null): Action | null {
  if (!room || room.status !== "open") return null;

  if (flow === "host") {
    // ホストの流れ：自分のスマホで参加する人の参加と選択を進める。スマホを持たない人（リク）は、ホストが手動で登録し、ホストの端末で選ぶので進めない
    if (route.name !== "host" && route.name !== "hostPick") return null;
    return joinThenSelect(room, DEMO_PEOPLE.filter((p) => p.joinType === "device"), FIRST_MS);
  }

  // 参加者の流れ：自分が参加した後に、ほかの人の参加と選択を進め、全員が選び終えたらホストの宣言を進める
  if (route.name !== "participant") return null;
  if (!room.participants.some((p) => p.id === myId)) return null;
  const others = DEMO_PEOPLE.filter((p) => p.name !== DEMO_PEOPLE[0].name);
  const step = joinThenSelect(room, others, JOIN_MS, myId);
  if (step) return step;
  if (room.participants.every((p) => p.selectedCompanyId !== null)) {
    return {
      delay: DECLARE_MS,
      doing: "ホストが登録完了を宣言します",
      run: () => roomStore.declare(room.id, MatchingEngine.runMatching(room.participants, dataset, { preset: getPreset(room.presetId) })),
    };
  }
  return null;
}

/** デモが代わりに進める操作を、間をおいて行う。返すのは、いま進めていること（無ければ null） */
export function useDemoDirector(flow: DemoFlow, route: Route, room: Room | null): string | null {
  // 見ている人の参加の記録は、ルームが変わった後に保存される。記録も入力に含め、保存されたら次の操作を決め直す
  const myId = room ? getMyParticipantId(room.id) : null;
  const action = useMemo(() => nextAction(flow, route, room, myId), [flow, route, room, myId]);
  useEffect(() => {
    if (!action) return;
    const timer = window.setTimeout(() => {
      action.run().catch((error) => console.error("デモの操作を進められませんでした", error));
    }, action.delay);
    return () => window.clearTimeout(timer);
  }, [action]);
  return action?.doing ?? null;
}
