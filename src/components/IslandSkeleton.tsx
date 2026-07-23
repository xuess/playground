import styles from "./IslandSkeleton.module.css";

/**
 * R1 空岛骨架：单一世界构图，非仪表盘。
 * 完整品牌与入岛仪式留给 R2 / R3。
 */
export function IslandSkeleton() {
  return (
    <section className={styles.island} aria-label="月芽岛">
      <div className={styles.sky} aria-hidden />
      <div className={styles.mist} aria-hidden />
      <div className={styles.land} aria-hidden />
      <div className={styles.moon} aria-hidden />
      <div className={styles.sprout} aria-hidden title="芽芽占位">
        <span className={styles.sproutGlow} />
      </div>

      <header className={styles.brand}>
        <p className={styles.mark}>Lunara</p>
        <h1 className={styles.title}>月芽</h1>
        <p className={styles.line}>一座会呼吸的岛，正在醒来。</p>
      </header>

      <p className={styles.hint}>轻轻摸摸草地吧——秘密还在发芽。</p>
    </section>
  );
}
