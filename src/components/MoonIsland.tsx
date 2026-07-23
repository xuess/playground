"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { getChildName } from "@/lib/childName";
import styles from "./MoonIsland.module.css";

export type RitualPhase = "night" | "gather" | "sprout" | "awaken" | "alive";
export type YaYaMood = "welcome" | "idle" | "happy" | "sleepy" | "listening";

const RITUAL_COPY: Record<RitualPhase, string> = {
  night: "夜还很安静……",
  gather: "月光，正在聚过来。",
  sprout: "芽芽，来了。",
  awaken: "岛，轻轻醒了。",
  alive: "",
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

function moodLine(mood: YaYaMood, name: string): string {
  switch (mood) {
    case "welcome":
      return `${name}，你好呀。我是芽芽。`;
    case "happy":
      return `嗯！${name}叫我啦～`;
    case "listening":
      return "我在听……";
    case "sleepy":
      return "芽芽有一点点困……你还在就好。";
    case "idle":
    default:
      return "摸摸我，或者再叫我一声。";
  }
}

/**
 * R3 入岛仪式 + R4 芽芽 Presence。
 * 验收：/?at=alive 跳过仪式；点击芽芽可呼唤。
 */
export function MoonIsland() {
  const [phase, setPhase] = useState<RitualPhase>("night");
  const [booted, setBooted] = useState(false);
  const [name, setName] = useState("宝贝");
  const [mood, setMood] = useState<YaYaMood>("welcome");
  const idleTimer = useRef<number | null>(null);
  const moodTimer = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (idleTimer.current) window.clearTimeout(idleTimer.current);
    if (moodTimer.current) window.clearTimeout(moodTimer.current);
    idleTimer.current = null;
    moodTimer.current = null;
  }, []);

  const scheduleIdle = useCallback(() => {
    if (idleTimer.current) window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => {
      setMood("sleepy");
      idleTimer.current = window.setTimeout(() => setMood("idle"), 4200);
    }, 9000);
  }, []);

  const callYaya = useCallback(() => {
    if (phase !== "alive") return;
    clearTimers();
    setMood("listening");
    moodTimer.current = window.setTimeout(() => {
      setMood("happy");
      moodTimer.current = window.setTimeout(() => {
        setMood("idle");
        scheduleIdle();
      }, 2200);
    }, 480);
  }, [phase, clearTimers, scheduleIdle]);

  useLayoutEffect(() => {
    const frozen = readFrozenPhase();
    setName(getChildName());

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

  useEffect(() => {
    if (phase !== "alive") return;
    setMood("welcome");
    const t = window.setTimeout(() => {
      setMood("idle");
      scheduleIdle();
    }, 3200);
    return () => {
      window.clearTimeout(t);
      clearTimers();
    };
  }, [phase, scheduleIdle, clearTimers]);

  if (!booted) {
    return (
      <section className={styles.island} aria-label="月芽岛" aria-busy="true" data-phase="boot">
        <div className={styles.veil} aria-hidden />
      </section>
    );
  }

  const line = phase === "alive" ? moodLine(mood, name) : RITUAL_COPY[phase];
  const presenceOn = phase === "alive";

  return (
    <section
      className={`${styles.island} ${styles[`phase_${phase}`]} ${presenceOn ? styles[`mood_${mood}`] : ""}`}
      aria-label="月芽岛"
      data-phase={phase}
      data-mood={presenceOn ? mood : undefined}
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

      <button
        type="button"
        className={styles.sprout}
        title="呼唤芽芽"
        aria-label="呼唤芽芽"
        data-yaya="true"
        disabled={!presenceOn}
        onClick={callYaya}
      >
        <span className={styles.sproutCore} aria-hidden />
        <span className={styles.sproutLeaf} aria-hidden />
        <span className={styles.sproutGlow} aria-hidden />
        <span className={styles.sproutFace} aria-hidden data-face />
      </button>

      <div className={styles.grain} aria-hidden />

      <header className={styles.brand}>
        <p className={styles.mark}>Lunara</p>
        <h1 className={styles.title}>月芽</h1>
        <p className={styles.line}>只为你发光的小岛，正在轻轻醒来。</p>
      </header>

      <p className={styles.hint} aria-live="polite">
        {line}
      </p>

      {presenceOn ? (
        <button type="button" className={styles.callBtn} onClick={callYaya} data-call="true">
          叫芽芽
        </button>
      ) : null}
    </section>
  );
}
