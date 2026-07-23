"use client";

import { useLayoutEffect, useState } from "react";
import styles from "./MoonIsland.module.css";

export type RitualPhase = "night" | "gather" | "sprout" | "awaken" | "alive";

const PHASE_COPY: Record<RitualPhase, string> = {
  night: "夜还很安静……",
  gather: "月光，正在聚过来。",
  sprout: "芽芽，来了。",
  awaken: "岛，轻轻醒了。",
  alive: "摸摸亮亮的小芽——它在等你。",
};

const TIMELINE: { at: number; phase: RitualPhase }[] = [
  { at: 900, phase: "gather" },
  { at: 2400, phase: "sprout" },
  { at: 3800, phase: "awaken" },
  { at: 5200, phase: "alive" },
];

function readFrozenPhase(): RitualPhase | null {
  if (typeof window === "undefined") return null;
  const at = new URLSearchParams(window.location.search).get("at");
  if (at === "night" || at === "gather" || at === "sprout" || at === "awaken" || at === "alive") {
    return at;
  }
  return null;
}

/**
 * R3 入岛仪式：夜 → 月光聚合 → 芽芽出现 → 岛苏醒。
 * 验收可用 ?at=gather|sprout|awaken|alive 冻结阶段。
 */
export function MoonIsland() {
  const [phase, setPhase] = useState<RitualPhase>("night");
  const [booted, setBooted] = useState(false);

  useLayoutEffect(() => {
    const frozen = readFrozenPhase();
    if (frozen) {
      setPhase(frozen);
      setBooted(true);
      return;
    }

    setBooted(true);
    const timers = TIMELINE.map((step) =>
      window.setTimeout(() => setPhase(step.phase), step.at),
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  if (!booted) {
    return (
      <section className={styles.island} aria-label="月芽岛入岛仪式" aria-busy="true" data-phase="boot">
        <div className={styles.veil} aria-hidden />
      </section>
    );
  }

  return (
    <section
      className={`${styles.island} ${styles[`phase_${phase}`]}`}
      aria-label="月芽岛入岛仪式"
      data-phase={phase}
    >
      <div className={styles.veil} aria-hidden />

      <div className={styles.motes} aria-hidden>
        <span className={`${styles.mote} ${styles.mote1}`} />
        <span className={`${styles.mote} ${styles.mote2}`} />
        <span className={`${styles.mote} ${styles.mote3}`} />
        <span className={`${styles.mote} ${styles.mote4}`} />
        <span className={`${styles.mote} ${styles.mote5}`} />
        <span className={`${styles.mote} ${styles.mote6}`} />
      </div>

      <div className={styles.sky} aria-hidden>
        <span className={styles.star} />
        <span className={`${styles.star} ${styles.starB}`} />
        <span className={`${styles.star} ${styles.starC}`} />
        <span className={`${styles.star} ${styles.starD}`} />
      </div>
      <div className={styles.aurora} aria-hidden />
      <div className={styles.moon} aria-hidden />
      <div className={styles.mist} aria-hidden />
      <div className={styles.land} aria-hidden>
        <div className={styles.hillFar} />
        <div className={styles.hillNear} />
      </div>
      <div className={styles.sprout} aria-hidden title="芽芽">
        <span className={styles.sproutCore} />
        <span className={styles.sproutLeaf} />
        <span className={styles.sproutGlow} />
      </div>
      <div className={styles.grain} aria-hidden />

      <header className={styles.brand}>
        <p className={styles.mark}>Lunara</p>
        <h1 className={styles.title}>月芽</h1>
        <p className={styles.line}>只为你发光的小岛，正在轻轻醒来。</p>
      </header>

      <p className={styles.hint} aria-live="polite">
        {PHASE_COPY[phase]}
      </p>
    </section>
  );
}
