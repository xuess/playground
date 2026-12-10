import { MoonIsland } from "@/components/MoonIsland";
import styles from "./page.module.css";

export default function HomePage() {
  return (
    <main className={styles.stage}>
      <MoonIsland />
    </main>
  );
}
