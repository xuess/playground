"use client";

import { useMemo, useState } from "react";
import styles from "./ShadowSeek.module.css";

type Props = {
  onHome: () => void;
  onFound: () => void;
};

const SPOTS = [
  { id: "left", label: "左边草丛" },
  { id: "moon", label: "月亮旁边" },
  { id: "right", label: "右边小丘" },
] as const;

export function ShadowSeek({ onHome, onFound }: Props) {
  const hideAt = useMemo(() => SPOTS[Math.floor(Math.random() * SPOTS.length)].id, []);
  const [found, setFound] = useState(false);
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState("芽芽藏起来啦。摸摸找找看。");
  const [missId, setMissId] = useState<string | null>(null);

  const probe = (id: string) => {
    if (found) return;
    setTries((t) => t + 1);
    if (id === hideAt) {
      setFound(true);
      setMissId(null);
      setHint("找到啦！芽芽笑嘻嘻。");
      onFound();
    } else {
      setMissId(id);
      window.setTimeout(() => setMissId((m) => (m === id ? null : m)), 420);
      setHint("这里没有……再摸摸别处。");
    }
  };

  return (
    <section className={styles.scene} aria-label="影子捉迷藏" data-place="seek" data-found={found ? "1" : "0"}>
      {found ? <div className={styles.celebrate} data-seek-celebrate aria-hidden /> : null}
      <header className={styles.brand}>
        <p className={styles.kicker}>Lunara</p>
        <h1 className={styles.title}>影子捉迷藏</h1>
        <p className={styles.tip}>芽芽躲在岛上某处，轻轻摸摸找出来。</p>
      </header>

      <div className={styles.field}>
        {SPOTS.map((spot) => (
          <button
            key={spot.id}
            type="button"
            className={`${styles.spot} ${styles[`spot_${spot.id}`]} ${found && hideAt === spot.id ? styles.revealed : ""} ${missId === spot.id ? styles.miss : ""}`}
            data-spot={spot.id}
            data-miss={missId === spot.id ? "1" : "0"}
            aria-label={spot.label}
            onClick={() => probe(spot.id)}
          >
            {found && hideAt === spot.id ? <span className={styles.yaya} data-yaya-found="true" /> : null}
          </button>
        ))}
      </div>

      <p className={styles.line} aria-live="polite" data-seek-line="true">
        {hint}
        {tries > 0 && !found ? `（试了${tries}次）` : ""}
      </p>

      <button type="button" className={styles.homeBtn} data-home="true" onClick={onHome}>
        回小岛
      </button>
    </section>
  );
}
