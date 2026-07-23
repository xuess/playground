"use client";

import { useState } from "react";
import { loadMuted, loadQuietHours, setMuted, setQuietHours } from "@/world/ambient";
import { buildParentStories } from "@/parent/stories";
import { getAgeProfile, saveAgeBand, type AgeBand } from "@/age/engine";
import { getChildName, setChildName } from "@/lib/childName";
import styles from "./ParentGate.module.css";

type Props = {
  open: boolean;
  onClose: () => void;
  onSaved: (band: AgeBand) => void;
  onClearTraces?: () => void;
};

const AGES: AgeBand[] = ["2", "3", "4", "5", "6"];

export function ParentGate({ open, onClose, onSaved, onClearTraces }: Props) {
  const [step, setStep] = useState<"gate" | "panel">("gate");
  const [digits, setDigits] = useState("");
  const [band, setBand] = useState<AgeBand>("2");
  const [name, setName] = useState(getChildName());
  const [minutes, setMinutes] = useState(20);
  const [quiet, setQuiet] = useState(false);
  const [muteAll, setMuteAll] = useState(false);
  const [bMonth, setBMonth] = useState(0);
  const [bDay, setBDay] = useState(0);
  const [err, setErr] = useState("");

  if (!open) return null;

  const press = (d: string) => {
    const next = (digits + d).slice(0, 4);
    setDigits(next);
    setErr("");
    if (next.length === 4) {
      if (next === "1234") {
        setStep("panel");
        setDigits("");
        setMuteAll(loadMuted());
        setQuiet(loadQuietHours());
        try {
          const raw = window.localStorage.getItem("lunara.parent.v1");
          if (raw) {
            const parsed = JSON.parse(raw) as {
              minutes?: number;
              quiet?: boolean;
              birthday?: { month?: number; day?: number };
            };
            if (typeof parsed.minutes === "number") setMinutes(parsed.minutes);
            if (typeof parsed.quiet === "boolean") setQuiet(parsed.quiet);
            if (parsed.birthday?.month) setBMonth(parsed.birthday.month);
            if (parsed.birthday?.day) setBDay(parsed.birthday.day);
          }
        } catch {
          /* ignore */
        }
      } else {
        setErr("不对哦，再试试（默认 1234）");
        setDigits("");
      }
    }
  };

  const save = () => {
    saveAgeBand(band);
    setChildName(name);
    const birthday =
      bMonth >= 1 && bMonth <= 12 && bDay >= 1 && bDay <= 31
        ? { month: bMonth, day: bDay }
        : undefined;
    window.localStorage.setItem(
      "lunara.parent.v1",
      JSON.stringify({ minutes, quiet, birthday, updatedAt: Date.now() }),
    );
    setMuted(muteAll);
    setQuietHours(quiet);
    onSaved(band);
    onClose();
    setStep("gate");
  };

  return (
    <div className={styles.overlay} data-parent="true" role="dialog" aria-label="家长守护">
      {step === "gate" ? (
        <div className={styles.card}>
          <h2 className={styles.title}>家长入口</h2>
          <p className={styles.desc}>请输入四位数字（默认 1234）。孩子主路径看不到这里。</p>
          <div className={styles.dots} aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={digits.length > i ? styles.dotOn : styles.dot} />
            ))}
          </div>
          {err ? <p className={styles.err}>{err}</p> : null}
          <div className={styles.pad}>
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k) =>
              k === "" ? (
                <span key="sp" />
              ) : (
                <button
                  key={k}
                  type="button"
                  className={styles.key}
                  data-key={k}
                  onClick={() => {
                    if (k === "⌫") setDigits((d) => d.slice(0, -1));
                    else press(k);
                  }}
                >
                  {k}
                </button>
              ),
            )}
          </div>
          <button type="button" className={styles.link} onClick={onClose}>
            返回小岛
          </button>
        </div>
      ) : (
        <div className={styles.card} data-parent-panel="true">
          <h2 className={styles.title}>守护设置</h2>
          <div className={styles.stories} data-parent-stories>
            {buildParentStories().map((s) => (
              <p key={s} className={styles.story}>
                {s}
              </p>
            ))}
          </div>
          <label className={styles.label}>
            孩子昵称
            <input
              className={styles.input}
              value={name}
              maxLength={8}
              data-parent-name
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <p className={styles.label}>年龄大概是</p>
          <div className={styles.ages}>
            {AGES.map((a) => (
              <button
                key={a}
                type="button"
                data-age-option={a}
                className={band === a ? styles.ageOn : styles.age}
                onClick={() => setBand(a)}
              >
                {a} 岁
              </button>
            ))}
          </div>
          <label className={styles.label}>
            生日（月 / 日，可选）
            <span className={styles.birthdayRow}>
              <input
                className={styles.input}
                type="number"
                min={0}
                max={12}
                value={bMonth || ""}
                placeholder="月"
                data-parent-bmonth
                onChange={(e) => setBMonth(Number(e.target.value) || 0)}
              />
              <input
                className={styles.input}
                type="number"
                min={0}
                max={31}
                value={bDay || ""}
                placeholder="日"
                data-parent-bday
                onChange={(e) => setBDay(Number(e.target.value) || 0)}
              />
            </span>
          </label>
          <label className={styles.label}>
            温柔提醒时长（分钟）
            <input
              className={styles.input}
              type="number"
              min={5}
              max={60}
              value={minutes}
              data-parent-minutes
              onChange={(e) => setMinutes(Number(e.target.value) || 20)}
            />
          </label>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={muteAll}
              data-parent-mute
              onChange={(e) => setMuteAll(e.target.checked)}
            />
            静音：关闭氛围音与交互音
          </label>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={quiet}
              data-parent-quiet
              onChange={(e) => setQuiet(e.target.checked)}
            />
            安静时段：压低环境音与交互音（夜间更柔）
          </label>
          <p className={styles.hint}>当前档位语气：{getAgeProfile(band).yayaTone}</p>
          <a className={styles.link} href="/privacy" data-privacy-link>
            阅读隐私与安全说明
          </a>
          <button
            type="button"
            className={styles.link}
            data-parent-clear-traces
            onClick={() => {
              if (!window.confirm("清空花园的花与潮汐印记？纪念星和画还在。")) return;
              onClearTraces?.();
            }}
          >
            温柔清空花园与潮汐痕迹
          </button>
          <button
            type="button"
            className={styles.link}
            data-parent-ritual
            onClick={() => {
              try {
                window.localStorage.removeItem("lunara.visited.v1");
              } catch {
                /* ignore */
              }
              window.location.href = "/?ritual=1";
            }}
          >
            再看一次入岛仪式
          </button>
          <button
            type="button"
            className={styles.save}
            data-parent-save
            onClick={() => {
              setMuted(muteAll);
              save();
            }}
          >
            保存
          </button>
          <button type="button" className={styles.link} onClick={onClose}>
            取消
          </button>
        </div>
      )}
    </div>
  );
}
