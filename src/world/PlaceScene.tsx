"use client";

import styles from "./PlaceScene.module.css";

type Props = {
  place: "garden" | "tide";
  onHome: () => void;
  onCallYaya: () => void;
  line: string;
};

export function PlaceScene({ place, onHome, onCallYaya, line }: Props) {
  const title = place === "garden" ? "月光花园" : "潮汐滩";
  const tip =
    place === "garden" ? "花香轻轻的。想回家就点下面。" : "潮水一来一回。想回家就点下面。";

  return (
    <section
      className={`${styles.scene} ${place === "garden" ? styles.garden : styles.tide}`}
      aria-label={title}
      data-place={place}
    >
      <div className={styles.wash} aria-hidden />
      {place === "garden" ? (
        <div className={styles.flowers} aria-hidden>
          <span className={styles.bloom} />
          <span className={`${styles.bloom} ${styles.bloomB}`} />
          <span className={`${styles.bloom} ${styles.bloomC}`} />
        </div>
      ) : (
        <div className={styles.waves} aria-hidden>
          <span className={styles.wave} />
          <span className={`${styles.wave} ${styles.waveB}`} />
        </div>
      )}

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
