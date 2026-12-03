// デモの案内。画面の上の紙の帯に「いま誰の番か」と「次にすること」を出し、次に押すものを朱の輪で囲む。
// 画面のコードには手を入れず、外から重ねる。輪は画面の部品の上に重ねた別の要素で、部品の見た目（ガラスの縁など）を変えない。
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { navigate, type Route } from "../router.ts";
import { useRoom } from "../store/index.ts";
import { DEMO_ROOM_ID, endDemo, type DemoFlow } from "./demo.ts";
import { DemoBand } from "./DemoBand.tsx";
import { useDemoDirector } from "./director.ts";
import { currentStep, type DemoStep } from "./steps.ts";

type Rect = { left: number; top: number; width: number; height: number; radius: string };

const sameRect = (a: Rect | null, b: Rect | null) =>
  a === b || (!!a && !!b && a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height && a.radius === b.radius);

export function DemoGuide({ flow, route }: { flow: DemoFlow; route: Route }) {
  const { room } = useRoom(DEMO_ROOM_ID);
  const [step, setStep] = useState<DemoStep>(() => currentStep(flow, route, room));
  const [rect, setRect] = useState<Rect | null>(null);
  const band = useRef<HTMLDivElement>(null);
  const latest = useRef({ flow, route, room });
  const doing = useDemoDirector(flow, route, room);

  // トーストを帯の下に出すため、帯の高さを渡す（demo.css の .is-demo .cp-toasts）
  useEffect(() => {
    const el = band.current;
    if (!el) return;
    const root = document.documentElement;
    root.classList.add("is-demo");
    const observer = new ResizeObserver(() => root.style.setProperty("--demo-band-h", `${el.offsetHeight}px`));
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.classList.remove("is-demo");
      root.style.removeProperty("--demo-band-h");
    };
  }, []);
  useLayoutEffect(() => {
    latest.current = { flow, route, room };
  });

  // 画面は入るときに動き、選ぶと中身が変わる。毎フレーム、手順と輪の位置を測り直し、変わったときだけ描き直す
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const { flow, route, room } = latest.current;
      const next = currentStep(flow, route, room);
      setStep((prev) => (prev.id === next.id ? prev : next));
      const el = next.target?.();
      const box = el?.getBoundingClientRect();
      // 輪の角は、囲むものの角に合わせる（ボタンは丸、カードは角丸）
      const nextRect =
        el && box && box.width > 0
          ? { left: box.left, top: box.top, width: box.width, height: box.height, radius: getComputedStyle(el).borderRadius }
          : null;
      setRect((prev) => (sameRect(prev, nextRect) ? prev : nextRect));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const quit = () => {
    endDemo();
    navigate("/demo");
  };

  return (
    <>
      {/* 待つだけの手順で、デモが何かを進めているときは、その様子を出す */}
      <DemoBand ref={band} device={step.device} next={step.next} doing={step.wait ? doing : null} end={step.end} onQuit={quit} />
      {rect && (
        <div
          className="cp-demo-ring"
          aria-hidden="true"
          style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height, borderRadius: rect.radius }}
        />
      )}
    </>
  );
}
