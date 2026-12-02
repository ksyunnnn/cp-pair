// デモの帯の見た目。画面の上に留める紙の帯で、「いまどちらの端末か」「次にすること」と、デモを抜ける操作を置く。
// 何を出すかは DemoGuide.tsx が決める
import type { Ref } from "react";

export function DemoBand({
  ref,
  device,
  next,
  end,
  onQuit,
}: {
  ref?: Ref<HTMLDivElement>;
  device: string;
  next: string;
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
      <p className="t-strong" aria-live="polite">
        {next}
      </p>
    </div>
  );
}
