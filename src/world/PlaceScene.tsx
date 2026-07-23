"use client";

import { useState } from "react";
import type { Atmosphere } from "@/world/atmosphere";
import type { Bloom } from "@/world/memory";
import styles from "./PlaceScene.module.css";

type Props = {
  place: "garden" | "tide";
  atmosphere: Atmosphere;
  blooms: Bloom[];
  tideMarks: number;
  onHome: () => void;
  onCallYaya: () => void;
  onCycleSky: () => void;
  onPlant: (xPct: number, yPct: number) => void;
  onTideTouch: () => void;
  line: string;
};

type Splash = { id: number; x: number; y: number };

export function PlaceScene({
  place,
  atmosphere,
  blooms,
  tideMarks,
  onHome,
  onCallYaya,
  onCycleSky,
  onPlant,
  onTideTouch,
  line,
}: Props) {
  const [splashes, setSplashes] = useState<Splash[]>([]);
  const title = place === "garden" ? "月光花园" : "潮汐滩";
  const tip =
    place === "garden"
      ? blooms.length === 0
        ? "空地上摸摸，会开一朵花。"
        : "摸摸空地，会开一朵只属于你的花。"
      : tideMarks === 0
        ? "摸摸潮水，留下小亮印。"
        : "摸摸潮水，留下闪亮的小印记。";

  const spawnSplash = (x: number, y: number) => {
    const id = Date.now() + Math.random();
    setSplashes((s) => [...s.slice(-5), { id, x, y }]);
    window.setTimeout(() => {
      setSplashes((s) => s.filter((p) => p.id !== id));
    }, 900);
  };

  return (
    <section
      className={`${styles.scene} ${place === "garden" ? styles.garden : styles.tide} ${styles[`sky_${atmosphere}`]}`}
      aria-label={title}
      data-place={place}
      data-atmosphere={atmosphere}
      data-blooms={blooms.length}
      data-tide-marks={tideMarks}
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (target.closest("button")) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        if (place === "garden") onPlant(x, y);
        else {
          spawnSplash(x, Math.min(88, Math.max(55, y)));
          onTideTouch();
        }
      }}
    >
      <div className={styles.wash} aria-hidden />
      {place === "garden" ? (
        <div className={styles.flowers} aria-hidden>
          {blooms.map((b) => (
            <span
              key={b.id}
              className={styles.memoryBloom}
              style={{
                left: `${b.x}%`,
                top: `${b.y}%`,
                background: `radial-gradient(circle at 35% 35%, #fff6d0, hsl(${b.hue} 70% 60%) 55%, hsl(${b.hue} 55% 40%))`,
              }}
              data-bloom="true"
            />
          ))}
        </div>
      ) : (
        <div className={styles.waves} aria-hidden>
          <span className={styles.wave} />
          <span className={`${styles.wave} ${styles.waveB}`} />
          {Array.from({ length: Math.min(tideMarks, 12) }).map((_, i) => (
            <span
              key={`m-${i}`}
              className={styles.tideMark}
              style={{
                left: `${12 + ((i * 17) % 76)}%`,
                bottom: `${12 + (i % 4) * 5}%`,
              }}
              data-tide-mark="true"
            />
          ))}
          {splashes.map((s) => (
            <span
              key={s.id}
              className={styles.tideSplash}
              style={{ left: `${s.x}%`, top: `${s.y}%` }}
              data-tide-splash="true"
            />
          ))}
        </div>
      )}

      <button
        type="button"
        className={styles.skyOrb}
        aria-label="摸摸天空，换换天亮天黑"
        data-moon="true"
        onClick={onCycleSky}
      />

      <button
        type="button"
        className={styles.yaya}
        aria-label="呼唤芽芽"
        data-yaya="true"
        onClick={onCallYaya}
      >
        <span className={styles.yayaCore} />
        <span className={styles.yayaLeaf} />
      </button>

      <header className={styles.brand}>
        <p className={styles.kicker}>Lunara</p>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.tip} data-place-tip>
          {tip}
        </p>
      </header>

      <p className={styles.line} aria-live="polite" data-place-line>
        {line}
      </p>

      <button type="button" className={styles.homeBtn} data-home="true" onClick={onHome}>
        回小岛
      </button>
    </section>
  );
}
