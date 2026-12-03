// デモの帯の見た目。画面の上に留める紙の帯で、「いま誰の番か」「次にすること」と、デモを抜ける操作を置く。
// 待つだけの間は「次にすること」の代わりに、デモがいま進めていること（ほかの人の参加・選択）を回る印と一緒に出す。
// 何を出すかは DemoGuide.tsx が決める
import type { Ref } from "react";
import { Spinner } from "../ui/components.tsx";

export function DemoBand({
  ref,
  device,
  next,
  doing = null,
  end,
  onQuit,
}: {
  ref?: Ref<HTMLDivElement>;
  device: string;
  next: string;
  /** デモがいま代わりに進めていること。あるときは next の代わりに、回る印と一緒に出す */
  doing?: string | null;
  /** デモの終わり。抜ける操作を「デモを終える」にする */
  end?: boolean;
  onQuit: () => void;
}) {
  return (
    <div ref={ref} className="cp-demo-band" role="region" aria-label="デモの案内">
      <div className="cp-demo-band__head">
        <p className="t-small c-muted">いま：{device}</p>
        <button type="button" className="t-small cp-link cp-demo-band__quit" onClick={onQuit}>
          {end ? "デモを終える" : "デモをやめる"}
        </button>
      </div>
      {/* 手順が変わったら読み上げる */}
      <p className="t-strong cp-demo-band__next" aria-live="polite">
        {doing ? (
          <>
            <Spinner />
            {doing}
          </>
        ) : (
          next
        )}
      </p>
    </div>
  );
}
