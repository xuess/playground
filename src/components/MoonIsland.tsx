import styles from "./MoonIsland.module.css";

/**
 * R2 品牌第一屏：单一世界构图，月芽为英雄级信号。
 * 入岛仪式留给 R3。
 */
export function MoonIsland() {
  return (
    <section className={styles.island} aria-label="月芽岛">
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

      <p className={styles.hint}>摸摸亮亮的小芽——它在等你。</p>
    </section>
  );
}
