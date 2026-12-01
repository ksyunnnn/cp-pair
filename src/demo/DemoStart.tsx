// デモの入口（/demo）。ホストの流れと参加者の流れの、どちらから見るかを選ぶ（#64 の 2026-12-02 決定）。
// 選んで「この流れで始める」を押すと、デモのデータを消してから、その流れの最初の画面へ移る。
import { useState } from "react";
import { setDeviceKey } from "../device.ts";
import { navigate } from "../router.ts";
import { localStore } from "../store/index.ts";
import { BrandHeader, Button, ChoiceCard, FloatingBar, ScreenHeading, ScreenMain } from "../ui/components.tsx";
import { CpSymbol } from "../ui/symbols.tsx";
import { DEMO_ROOM_ID, startDemo, type DemoFlow } from "./demo.ts";

const FLOWS: { flow: DemoFlow; category: string; label: string }[] = [
  { flow: "host", category: "ホストの流れ", label: "ルームを作り、参加者を集めて、ペアを発表するまで" },
  { flow: "participant", category: "参加者の流れ", label: "QR コードから参加し、理念を選んで、結果を受け取るまで" },
];

/** デモのお題。#64 の「デモの全体像」で「無人島」に決めてある */
const DEMO_PRESET_ID = "desert_island";

export function DemoStart() {
  const [flow, setFlow] = useState<DemoFlow | null>(null);

  const start = () => {
    if (!flow) return;
    startDemo(flow);
    if (flow === "host") {
      navigate("/");
      return;
    }
    // 参加者の流れは、ホストがルームを作った後、QR コードを読んで開いたところから始める
    const now = Date.now();
    localStore.putRoom({ id: DEMO_ROOM_ID, presetId: DEMO_PRESET_ID, status: "open", participants: [], result: null, createdAt: now, updatedAt: now });
    setDeviceKey("demo-guest");
    navigate(`/r/${DEMO_ROOM_ID}`);
  };

  return (
    <div className="cp-page">
      <BrandHeader />
      <ScreenMain className="cp-content has-floating">
        <ScreenHeading
          eyebrow="DEMO"
          icon={<CpSymbol name="Pair" size={17} />}
          title="遊び方をデモで確かめる"
          lead="実際の画面を、自分で押して進めます。ほかの人の操作は、デモが代わりに進めます。データは残りません。"
        />
        <div className="cp-stack">
          {FLOWS.map((f) => (
            <ChoiceCard key={f.flow} category={f.category} label={f.label} selected={flow === f.flow} onClick={() => setFlow(f.flow)} />
          ))}
        </div>
      </ScreenMain>
      <FloatingBar note={flow ? "途中でやめるときは、上の帯の「デモをやめる」を押します" : "どちらから見るかを選びます"}>
        <Button onClick={start} disabled={!flow}>
          この流れで始める
        </Button>
      </FloatingBar>
    </div>
  );
}
