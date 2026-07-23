"use client";

import { useRef, useState } from "react";
import { playMelodyNote } from "@/world/ambient";
import styles from "./SongNight.module.css";

type Props = {
  onHome: () => void;
  onNote?: () => void;
  onSaveMelody?: (notes: number[]) => void;
  line: string;
};

const ORBS = [
  { i: 0, label: "叮" },
  { i: 1, label: "咚" },
  { i: 2, label: "当" },
  { i: 3, label: "铃" },
  { i: 4, label: "嗡" },
];

export function SongNight({ onHome, onNote, onSaveMelody, line }: Props) {
  const seq = useRef<number[]>([]);
  const [nudge, setNudge] = useState<string | null>(null);
  const [hit, setHit] = useState<number | null>(null);

  return (
    <section className={styles.scene} aria-label="声之夜" data-place="song">
      <div className={styles.glow} aria-hidden />
      <header className={styles.brand}>
        <p className={styles.kicker}>Lunara</p>
        <h1 className={styles.title}>声之夜</h1>
        <p className={styles.tip}>摸摸会发光的小点，听听短短的旋律。</p>
      </header>

      <div className={styles.orbs} role="group" aria-label="发光音点">
        {ORBS.map((orb) => (
          <button
            key={orb.i}
            type="button"
            className={hit === orb.i ? `${styles.orb} ${styles.orbHit}` : styles.orb}
            style={{ ["--i" as string]: orb.i }}
            data-note={orb.i}
            data-orb-hit={hit === orb.i ? "1" : "0"}
            aria-label={`音点${orb.label}`}
            onClick={() => {
              playMelodyNote(orb.i);
              seq.current = [...seq.current, orb.i].slice(-12);
              setNudge(null);
              setHit(orb.i);
              window.setTimeout(() => setHit((h) => (h === orb.i ? null : h)), 320);
              onNote?.();
            }}
          />
        ))}
      </div>

      <p className={styles.line} aria-live="polite" data-song-line>
        {nudge ?? line}
      </p>

      <button
        type="button"
        className={styles.homeBtn}
        data-home="true"
        onClick={() => {
          if (seq.current.length < 2) {
            setNudge("再摸摸一两个光点，就可以带回小岛啦。");
            return;
          }
          onSaveMelody?.(seq.current);
          onHome();
        }}
      >
        带回小岛
      </button>
    </section>
  );
}
