// デモの入口（/demo）の「全体の流れ」。ホストの端末と参加者の端末を左右の列に並べ、2 台のやりとりを時間の順に描く（#64）。
// 入口の選択肢「左の列（ホスト）／右の列（参加者）」が、この図のどちらの列を自分で押すのかを指す。選ぶと、その列が強まり、もう一方は薄くなる。
// 列のあいだの矢印は、灰色の小さな文字と「→」だけにする。罫で幅いっぱいに引くと、図の情報が多く見えた（2026-12-03 に比べて決めた）。
// 読み上げでは時間の順の一覧として読み、項目ごとに「どちらの端末か」を先に読む（列の見出しは図のためだけに置く）。
import type { DemoFlow } from "./demo.ts";
import { CpSymbol, type SymbolName } from "../ui/symbols.tsx";

type Lane = "host" | "guest" | "toGuest" | "toHost" | "both";

interface FlowItem {
  lane: Lane;
  title: string;
  note?: string;
  icon?: SymbolName;
}

const FLOW: FlowItem[] = [
  { lane: "host", title: "お題を選び、ルームを作る" },
  { lane: "toGuest", title: "QR コードを見せる" },
  { lane: "guest", title: "QR から参加する", note: "ニックネームと性別を入れる", icon: "Talk" },
  { lane: "host", title: "スマホのない人の分を選ぶ", note: "その人に端末を渡して選んでもらう", icon: "Person" },
  { lane: "guest", title: "理念をひとつ選ぶ", note: "企業名は伏せてある", icon: "Secret" },
  { lane: "toHost", title: "全員が選び終える" },
  { lane: "host", title: "登録完了を宣言する", icon: "Done" },
  { lane: "toGuest", title: "結果が届く" },
  { lane: "both", title: "全員のペアと相性度が出る", icon: "Pair" },
];

const WHO: Record<Lane, string> = {
  host: "ホストの端末：",
  guest: "参加者の端末：",
  toGuest: "ホストから参加者へ：",
  toHost: "参加者からホストへ：",
  both: "両方の端末：",
};

/** 選んだ流れが、自分で押す列 */
const LANE_OF: Record<DemoFlow, Lane> = { host: "host", participant: "guest" };

export function DemoFlowMap({ selected = null }: { selected?: DemoFlow | null }) {
  const mine = selected ? LANE_OF[selected] : null;
  const state = (lane: Lane) => (mine === null || (lane !== "host" && lane !== "guest") ? "" : lane === mine ? " is-mine" : " is-other");
  return (
    <div className="cp-demo-flow">
      <div className="cp-demo-flow__lanes" aria-hidden="true">
        <span className={`cp-demo-flow__lane t-label${state("host")}`}>ホストの端末</span>
        <span className={`cp-demo-flow__lane t-label${state("guest")}`}>参加者の端末</span>
      </div>
      <ol className="cp-demo-flow__list">
        {FLOW.map((item) => {
          const arrow = item.lane === "toGuest" || item.lane === "toHost";
          const ink = item.lane === "both";
          return (
            <li key={item.title} className={`cp-demo-flow__item is-${item.lane}${state(item.lane)}`}>
              <span className="cp-demo-flow__who">{WHO[item.lane]}</span>
              {arrow ? (
                <span className="t-small c-muted">{item.lane === "toGuest" ? `${item.title} →` : `← ${item.title}`}</span>
              ) : (
                <>
                  <span className="cp-demo-flow__title t-label">
                    {item.icon && (
                      <CpSymbol
                        name={item.icon}
                        size={16}
                        color={ink ? "var(--text-inverse)" : "currentColor"}
                        eyeColor={ink ? "var(--surface-inverse)" : "var(--surface)"}
                      />
                    )}
                    {item.title}
                  </span>
                  {item.note && <span className="cp-demo-flow__note t-small">{item.note}</span>}
                </>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
