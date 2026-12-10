import type { Metadata } from "next";
import Link from "next/link";
import styles from "./privacy.module.css";

export const metadata: Metadata = {
  title: "隐私说明 · 月芽",
  description: "Lunara 月芽儿童产品的隐私与安全说明（给家长）",
};

export default function PrivacyPage() {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>隐私与安全说明</h1>
      <p className={styles.lead}>给家长看的。孩子主路径不会打开这一页。</p>
      <ul className={styles.list}>
        <li>儿童数据默认只存在本机浏览器（昵称、年龄档、花园痕迹、旋律作品等）。</li>
        <li>不上云、不开陌生人社交、不投放广告、不诱导付费。</li>
        <li>产品内不放置会把孩子带走的外部链接陷阱。</li>
        <li>家长入口需手势 + 数字密码，避免孩子误入设置。</li>
        <li>你可随时在浏览器中清除本站数据，即清除本地记忆。</li>
      </ul>
      <p className={styles.note}>若你把本应用装在专用平板上，建议关闭其它浏览器广告与陌生 App 通知。</p>
      <Link className={styles.back} href="/?at=alive" data-back="true">
        回小岛
      </Link>
    </main>
  );
}
