"use client";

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
  const title = place === "garden" ? "月光花园" : "潮汐滩";
  const tip =
    place === "garden"
      ? "摸摸空地，会开一朵只属于你的花。"
      : "摸摸潮水，留下闪亮的小印记。";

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
        else onTideTouch();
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
          {Array.from({ length: tideMarks }).map((_, i) => (
            <span
              key={`m-${i}`}
              className={styles.tideMark}
              style={{ left: `${18 + i * 6}%`, bottom: `${14 + (i % 3) * 4}%` }}
              data-tide-mark="true"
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
        <p className={styles.tip}>{tip}</p>
      </header>

      <p className={styles.line} aria-live="polite">
        {line}
      </p>

      <button type="button" className={styles.homeBtn} data-home="true" onClick={onHome}>
        回小岛
      </button>
    </section>
  );
}
