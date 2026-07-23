import { IslandSkeleton } from "@/components/IslandSkeleton";
import styles from "./page.module.css";

export default function HomePage() {
  return (
    <main className={styles.stage}>
      <IslandSkeleton />
    </main>
  );
}
