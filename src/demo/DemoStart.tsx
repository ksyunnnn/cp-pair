// デモの入口（/demo）。ホストの流れと参加者の流れの、どちらから見るかを選ぶ（#64 の 2026-12-02 決定）。
// 選んで「ホストで始める」などを押すと、デモのデータを消してから、その流れの最初の画面へ移る。
import { useState } from "react";
import { setDeviceKey } from "../device.ts";
import { navigate } from "../router.ts";
import { localStore } from "../store/index.ts";
import { BrandHeader, Button, ChoiceCard, FloatingBar, ScreenHeading, ScreenMain, Section } from "../ui/components.tsx";
import { CpSymbol } from "../ui/symbols.tsx";
import { DemoFlowMap } from "./DemoFlowMap.tsx";
import { DEMO_ROOM_ID, startDemo, type DemoFlow } from "./demo.ts";

const FLOWS: { flow: DemoFlow; category: string; label: string }[] = [
  { flow: "host", category: "ホスト", label: "ルームを作り、ペアを発表する" },
  { flow: "participant", category: "参加者", label: "QR から参加し、結果を受け取る" },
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
          title="遊び方を、デモで試す"
          lead="ホストか参加者のどちらかになって、実際の画面を押して進めます。もう一方は、デモが動かします。データは残りません。"
        />
        {/* 選ぶ前に、2 台の端末がどうやりとりするかを見せる。選択肢の「ホスト／参加者」は図の列の名前と同じで、選ぶとその列が強まる */}
        <Section title="全体の流れ">
          <DemoFlowMap selected={flow} />
        </Section>
        <Section title="役を選ぶ">
          <div className="cp-stack">
            {FLOWS.map((f) => (
              <ChoiceCard key={f.flow} category={f.category} label={f.label} selected={flow === f.flow} onClick={() => setFlow(f.flow)} />
            ))}
          </div>
        </Section>
      </ScreenMain>
      <FloatingBar note={flow ? "途中でやめるときは、上の帯の「デモをやめる」を押します" : "ホストか参加者かを選びます"}>
        <Button onClick={start} disabled={!flow}>
          {flow === "host" ? "ホストで始める" : flow === "participant" ? "参加者で始める" : "デモを始める"}
        </Button>
      </FloatingBar>
    </div>
  );
}
