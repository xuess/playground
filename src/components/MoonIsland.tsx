"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { packsForAge } from "@/content/packs";
import { ParentGate } from "@/parent/ParentGate";
import { getAgeProfile, loadAgeBand, welcomeByTone, type AgeProfile } from "@/age/engine";
import { getChildName } from "@/lib/childName";
import {
  ensureAmbient,
  isMuted,
  isQuietHours,
  loadMuted,
  loadQuietHours,
  playBloomChime,
  playMelodyNote,
  playSoftWhoosh,
  setAmbientForAtmosphere,
} from "@/world/ambient";
import type { Atmosphere } from "@/world/atmosphere";
import { ATMOSPHERE_LABEL, nextAtmosphere } from "@/world/atmosphere";
import { loadVault, saveMelody, type MelodyWork } from "@/world/vault";
import {
  loadMilestones,
  unlockMilestone,
  type Milestone,
  type MilestoneId,
} from "@/world/milestones";
import {
  addGardenBloom,
  addTideMark,
  clearWorldTraces,
  loadMemory,
  saveMemory,
  type WorldMemory,
} from "@/world/memory";
import { CloudStudio } from "@/world/CloudStudio";
import { loadDoodles, saveDoodle, type Doodle } from "@/world/doodles";
import { PlaceScene } from "@/world/PlaceScene";
import { ShadowSeek } from "@/world/ShadowSeek";
import { SongNight } from "@/world/SongNight";
import type { PlaceId } from "@/world/places";
import { birthdayLine, isBirthdayToday, loadBirthday } from "@/world/birthday";
import { readSeason, seasonLine, type SeasonId } from "@/world/season";
import styles from "./MoonIsland.module.css";

export type RitualPhase = "night" | "gather" | "sprout" | "awaken" | "alive";
export type YaYaMood = "welcome" | "idle" | "happy" | "sleepy" | "listening";

const RITUAL_COPY: Record<RitualPhase, string> = {
  night: "夜还很安静……",
  gather: "月光，正在聚过来。",
  sprout: "芽芽，来了。",
  awaken: "岛，轻轻醒了。",
  alive: "",
};

const TIMELINE: { at: number; phase: RitualPhase }[] = [
  { at: 900, phase: "gather" },
  { at: 2400, phase: "sprout" },
  { at: 3800, phase: "awaken" },
  { at: 5200, phase: "alive" },
];

function readFrozenPhase(): RitualPhase | null {
  if (typeof window === "undefined") return null;
  const at = new URLSearchParams(window.location.search).get("at");
  if (at === "night" || at === "gather" || at === "sprout" || at === "awaken" || at === "alive") {
    return at;
  }
  return null;
}

function readStartPlace(): PlaceId {
  if (typeof window === "undefined") return "home";
  const p = new URLSearchParams(window.location.search).get("place");
  if (p === "garden" || p === "tide" || p === "home" || p === "song" || p === "seek" || p === "draw")
    return p;
  return "home";
}

function moodLine(mood: YaYaMood, name: string, place: PlaceId, profile: AgeProfile): string {
  if (place === "song") {
    if (mood === "happy") return profile.shortCopy ? "好听！" : `好听！再敲一个吧，${name}。`;
    if (mood === "welcome") return profile.shortCopy ? "光会唱歌。" : `${name}，今晚的光会唱歌。`;
    return "摸摸看。";
  }
  if (place === "garden") {
    if (mood === "happy") return profile.shortCopy ? "开花啦。" : `花园里也听得到你，${name}。`;
    if (mood === "welcome") return profile.shortCopy ? "香香的。" : `${name}，花园在轻轻香。`;
    return profile.shortCopy ? "摸摸地。" : "花朵好像在看你。";
  }
  if (place === "tide") {
    if (mood === "happy") return profile.shortCopy ? "哗——" : `潮水也说：嗯，听到啦。`;
    if (mood === "welcome") return profile.shortCopy ? "听潮水。" : `${name}，潮汐滩到了。`;
    return profile.shortCopy ? "摸摸水。" : "听听潮水，一来一回。";
  }
  switch (mood) {
    case "welcome":
      return welcomeByTone(profile.yayaTone, name);
    case "happy":
      return profile.shortCopy ? "嗯！" : `嗯！${name}叫我啦～`;
    case "listening":
      return profile.shortCopy ? "……" : "我在听……";
    case "sleepy":
      return profile.shortCopy ? "困……" : "芽芽有一点点困……你还在就好。";
    case "idle":
    default:
      if (profile.sparseUi) return "摸摸芽芽。点「跟芽芽走」去玩。";
      return "摸摸我；点「跟芽芽走」去花园、潮汐或画室；月亮可换天亮天黑。";
  }
}

export function MoonIsland() {
  const [phase, setPhase] = useState<RitualPhase>("night");
  const [booted, setBooted] = useState(false);
  const [place, setPlace] = useState<PlaceId>("home");
  const [atmosphere, setAtmosphere] = useState<Atmosphere>("night");
  const [memory, setMemory] = useState<WorldMemory>({ gardenBlooms: [], tideMarks: 0, updatedAt: 0 });
  const [transit, setTransit] = useState<string | null>(null);
  const [name, setName] = useState("宝贝");
  const [profile, setProfile] = useState<AgeProfile>(() => getAgeProfile("2"));
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [vault, setVault] = useState<MelodyWork[]>([]);
  const [doodles, setDoodles] = useState<Doodle[]>([]);
  const [festive, setFestive] = useState<string | null>(null);
  const [softTip, setSoftTip] = useState<string | null>(null);
  const [parentOpen, setParentOpen] = useState(false);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [showWays, setShowWays] = useState(false);
  const [viewingDoodle, setViewingDoodle] = useState<Doodle | null>(null);
  const [season, setSeason] = useState<SeasonId>("spring");
  const [quietOn, setQuietOn] = useState(false);
  const [mutedOn, setMutedOn] = useState(false);
  const waysIntroSaid = useRef(false);
  const seekFoundRef = useRef(false);
  const songSavedRef = useRef(false);
  const tipHoldUntil = useRef(0);
  const brandTaps = useRef(0);
  const brandTimer = useRef<number | null>(null);
  const [mood, setMood] = useState<YaYaMood>("welcome");
  const idleTimer = useRef<number | null>(null);
  const moodTimer = useRef<number | null>(null);
  const seasonSaid = useRef(false);

  const clearTimers = useCallback(() => {
    if (idleTimer.current) window.clearTimeout(idleTimer.current);
    if (moodTimer.current) window.clearTimeout(moodTimer.current);
    idleTimer.current = null;
    moodTimer.current = null;
  }, []);

  const scheduleIdle = useCallback(() => {
    if (idleTimer.current) window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => {
      setMood("sleepy");
      idleTimer.current = window.setTimeout(() => setMood("idle"), 4200);
    }, 9000);
  }, []);

  const callYaya = useCallback(() => {
    if (phase !== "alive") return;
    ensureAmbient();
    setAmbientForAtmosphere(atmosphere);
    clearTimers();
    setMood("listening");
    moodTimer.current = window.setTimeout(() => {
      setMood("happy");
      moodTimer.current = window.setTimeout(() => {
        setMood("idle");
        scheduleIdle();
      }, 2200);
    }, 480);
  }, [phase, atmosphere, clearTimers, scheduleIdle]);

  const cycleSky = useCallback(() => {
    if (phase !== "alive") return;
    ensureAmbient();
    setAtmosphere((a) => {
      const next = nextAtmosphere(a);
      setAmbientForAtmosphere(next);
      setMood("happy");
      const skyTip =
        next === "dawn"
          ? "天亮一点点啦。"
          : next === "day"
            ? "阳光暖暖的。"
            : "夜晚又回来啦。";
      tipHoldUntil.current = Date.now() + 4500;
      setSoftTip(skyTip);
      window.setTimeout(() => setSoftTip(null), 3200);
      return next;
    });
  }, [phase]);

  const spawnRipple = useCallback((clientX: number, clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const id = Date.now() + Math.random();
    setRipples((r) => [
      ...r.slice(-6),
      {
        id,
        x: ((clientX - rect.left) / rect.width) * 100,
        y: ((clientY - rect.top) / rect.height) * 100,
      },
    ]);
    window.setTimeout(() => {
      setRipples((r) => r.filter((x) => x.id !== id));
    }, 700);
  }, []);

  const onBrandTap = useCallback(() => {
    brandTaps.current += 1;
    if (brandTimer.current) window.clearTimeout(brandTimer.current);
    brandTimer.current = window.setTimeout(() => {
      brandTaps.current = 0;
    }, 2500);
    if (brandTaps.current >= 5) {
      brandTaps.current = 0;
      setParentOpen(true);
    }
  }, []);

  const celebrate = useCallback((id: MilestoneId) => {
    const { list, newly } = unlockMilestone(id);
    setMilestones(list);
    if (newly) {
      playBloomChime();
      setFestive(list.find((m) => m.id === id)?.title ?? "一颗新星星");
      window.setTimeout(() => setFestive(null), 2800);
    }
  }, []);

  const playVault = useCallback((work: MelodyWork) => {
    ensureAmbient();
    setSoftTip("听听挂在岛上的小旋律。");
    work.notes.forEach((n, i) => {
      window.setTimeout(() => playMelodyNote(n), i * 320);
    });
    window.setTimeout(() => setSoftTip(null), Math.max(2200, work.notes.length * 320 + 600));
  }, []);

  const plantBloom = useCallback((x: number, y: number) => {
    playBloomChime();
    setMemory((prev) => {
      const next = addGardenBloom(prev, x, Math.min(82, Math.max(28, y)));
      saveMemory(next);
      return next;
    });
    setMood("happy");
    tipHoldUntil.current = Date.now() + 4000;
    setSoftTip(profile.shortCopy ? "花开了。" : "一朵花开了，给你。");
    window.setTimeout(() => setSoftTip(null), 2400);
    celebrate("first_bloom");
  }, [celebrate, profile.shortCopy]);

  const touchTide = useCallback(() => {
    playBloomChime();
    setMemory((prev) => {
      const next = addTideMark(prev);
      saveMemory(next);
      return next;
    });
    setMood("happy");
    tipHoldUntil.current = Date.now() + 4000;
    setSoftTip(profile.shortCopy ? "亮印留下了。" : "潮水留下一颗小亮印。");
    window.setTimeout(() => setSoftTip(null), 2400);
  }, [profile.shortCopy]);

  const goPlace = useCallback(
    (next: PlaceId) => {
      if (phase !== "alive" && next !== "home") return;
      ensureAmbient();
      const leavingGarden = place === "garden" && next === "home";
      const leavingTide = place === "tide" && next === "home";
      const leavingDraw = place === "draw" && next === "home";
      const leavingSong = place === "song" && next === "home";
      const leavingSeek = place === "seek" && next === "home";
      const enteringGarden = next === "garden" && place !== "garden";
      const enteringTide = next === "tide" && place !== "tide";
      const enteringDraw = next === "draw" && place !== "draw";
      const enteringSong = next === "song" && place !== "song";
      const enteringSeek = next === "seek" && place !== "seek";
      if (enteringGarden) {
        playSoftWhoosh();
        setTransit("走进花香里……");
        window.setTimeout(() => {
          setPlace("garden");
          setTransit(null);
          setMood("welcome");
          scheduleIdle();
        }, 1100);
        return;
      }
      if (enteringTide) {
        playSoftWhoosh();
        setTransit("潮水轻轻过来了……");
        window.setTimeout(() => {
          setPlace("tide");
          setTransit(null);
          setMood("welcome");
          scheduleIdle();
        }, 1100);
        return;
      }
      if (enteringDraw) {
        playSoftWhoosh();
        setTransit("走进云朵里……");
        window.setTimeout(() => {
          setPlace("draw");
          setTransit(null);
          setMood("welcome");
          scheduleIdle();
        }, 1000);
        return;
      }
      if (enteringSong) {
        playSoftWhoosh();
        setTransit("夜色里，光点亮起来……");
        window.setTimeout(() => {
          setPlace("song");
          setTransit(null);
          setMood("welcome");
          scheduleIdle();
        }, 1000);
        return;
      }
      if (enteringSeek) {
        playSoftWhoosh();
        setTransit("芽芽藏好啦……");
        window.setTimeout(() => {
          setPlace("seek");
          setTransit(null);
          setMood("welcome");
          scheduleIdle();
        }, 1000);
        return;
      }
      if (leavingGarden) {
        playSoftWhoosh();
        setTransit("花还在这儿等你。");
        window.setTimeout(() => {
          setPlace("home");
          setTransit(null);
          setMood("idle");
          scheduleIdle();
        }, 1000);
        return;
      }
      if (leavingTide) {
        playSoftWhoosh();
        setTransit("潮印还在，轻轻发光。");
        window.setTimeout(() => {
          setPlace("home");
          setTransit(null);
          setMood("idle");
          scheduleIdle();
        }, 1000);
        return;
      }
      if (leavingDraw) {
        playSoftWhoosh();
        setTransit("云还在天上等你。");
        window.setTimeout(() => {
          setPlace("home");
          setTransit(null);
          setMood("idle");
          scheduleIdle();
        }, 1000);
        return;
      }
      if (leavingSong) {
        playSoftWhoosh();
        const justSaved = songSavedRef.current;
        songSavedRef.current = false;
        setTransit("歌声还在风里。");
        window.setTimeout(() => {
          setPlace("home");
          setTransit(null);
          setMood("idle");
          scheduleIdle();
          if (justSaved) {
            tipHoldUntil.current = Date.now() + 5000;
            setSoftTip(profile.shortCopy ? "歌声挂上啦。" : "小旋律挂回小岛啦，摸摸听听。");
            window.setTimeout(() => setSoftTip(null), 3600);
          }
        }, 1000);
        return;
      }
      if (leavingSeek) {
        playSoftWhoosh();
        const justFound = seekFoundRef.current;
        seekFoundRef.current = false;
        setTransit(justFound ? "找到啦，一起回家。" : "芽芽又笑嘻嘻回来了。");
        window.setTimeout(() => {
          setPlace("home");
          setTransit(null);
          setMood(justFound ? "happy" : "idle");
          scheduleIdle();
          if (justFound) {
            setSoftTip(profile.shortCopy ? "找到啦！" : "你找到芽芽啦，真棒。");
            window.setTimeout(() => setSoftTip(null), 3200);
          }
        }, 1000);
        return;
      }
      setPlace(next);
      setMood("welcome");
      clearTimers();
      moodTimer.current = window.setTimeout(() => {
        setMood("idle");
        scheduleIdle();
      }, 2600);
    },
    [phase, place, clearTimers, scheduleIdle, profile.shortCopy],
  );

  useLayoutEffect(() => {
    const frozen = readFrozenPhase();
    const startPlace = readStartPlace();
    setName(getChildName());
    setMemory(loadMemory());
    setProfile(getAgeProfile(loadAgeBand()));
    setMilestones(loadMilestones());
    setVault(loadVault());
    setDoodles(loadDoodles());
    loadMuted();
    loadQuietHours();
    setQuietOn(isQuietHours());
    setMutedOn(isMuted());
    const currentSeason = readSeason();
    setSeason(currentSeason);

    if (frozen) {
      setPhase(frozen);
      if (frozen === "alive") setPlace(startPlace);
      setBooted(true);
      return;
    }

    // 回访：跳过长仪式，直接苏醒（?ritual=1 可强制再看）
    const forceRitual = new URLSearchParams(window.location.search).get("ritual") === "1";
    const returning = window.localStorage.getItem("lunara.visited.v1") === "1";
    if (returning && !forceRitual) {
      setPhase("alive");
      setPlace(startPlace);
      setBooted(true);
      return;
    }

    setBooted(true);
    const timers = TIMELINE.map((step) =>
      window.setTimeout(() => setPhase(step.phase), step.at),
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  useEffect(() => {
    if (phase !== "alive") return;
    try {
      window.localStorage.setItem("lunara.visited.v1", "1");
    } catch {
      /* ignore */
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== "alive" || seasonSaid.current) return;
    seasonSaid.current = true;
    const tip = isBirthdayToday(loadBirthday())
      ? birthdayLine(name)
      : seasonLine(season);
    tipHoldUntil.current = Date.now() + 6000;
    setSoftTip(tip);
    const t = window.setTimeout(() => setSoftTip(null), 4800);
    return () => window.clearTimeout(t);
  }, [phase, season, name]);

  useEffect(() => {
    if (phase !== "alive") return;
    setMood("welcome");
    const t = window.setTimeout(() => {
      setMood("idle");
      scheduleIdle();
    }, 3200);
    return () => {
      window.clearTimeout(t);
      clearTimers();
    };
  }, [phase, scheduleIdle, clearTimers]);

  useEffect(() => {
    if (phase !== "alive" || parentOpen) return;
    let minutes = 20;
    try {
      const raw = window.localStorage.getItem("lunara.parent.v1");
      if (raw) minutes = JSON.parse(raw).minutes || 20;
    } catch {
      /* ignore */
    }
    const tip = window.setTimeout(() => {
      setSoftTip((prev) => prev ?? "玩一会儿啦，要不要抱抱芽芽休息一下？");
      window.setTimeout(() => setSoftTip((prev) => (prev?.includes("休息") ? null : prev)), 5000);
    }, Math.max(3000, minutes * 60 * 1000));
    return () => window.clearTimeout(tip);
  }, [phase, parentOpen]);

  useEffect(() => {
    if (phase !== "alive" || parentOpen || place !== "home" || showWays || softTip) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const delay = quietOn ? 22000 : 14000;
    const gurgle = window.setTimeout(() => {
      if (Date.now() < tipHoldUntil.current) return;
      const text = quietOn
        ? "……"
        : profile.shortCopy
          ? "……芽芽在。"
          : "我在这儿陪你。";
      setSoftTip((prev) => prev ?? text);
      window.setTimeout(() => {
        setSoftTip((prev) =>
          prev === "……" || prev === "……芽芽在。" || prev === "我在这儿陪你。" ? null : prev,
        );
      }, quietOn ? 1800 : 2800);
    }, delay);
    return () => window.clearTimeout(gurgle);
  }, [phase, parentOpen, place, showWays, profile.shortCopy, quietOn, atmosphere, softTip]);

  const closeDoodleViewer = useCallback(() => {
    setViewingDoodle(null);
    setSoftTip(profile.shortCopy ? "画还在岛上。" : "画还挂在岛上，想看再摸摸。");
    window.setTimeout(() => setSoftTip(null), 2800);
  }, [profile.shortCopy]);

  useEffect(() => {
    if (!viewingDoodle) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDoodleViewer();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewingDoodle, closeDoodleViewer]);

  if (!booted) {
    return (
      <section className={styles.island} aria-label="月芽岛" aria-busy="true" data-phase="boot">
        <div className={styles.veil} aria-hidden />
      </section>
    );
  }

  if (transit) {
    return (
      <section className={styles.transit} aria-live="polite" data-transit="true">
        <p className={styles.transitText}>{transit}</p>
      </section>
    );
  }

  const presenceOn = phase === "alive";
  const line = presenceOn
    ? [
        moodLine(mood, name, place, profile),
        mood === "idle" && !profile.shortCopy ? `现在是${ATMOSPHERE_LABEL[atmosphere]}。` : "",
      ]
        .filter(Boolean)
        .join("")
    : RITUAL_COPY[phase];

  if (presenceOn && place === "draw") {
    return (
      <CloudStudio
        onHome={() => goPlace("home")}
        thickDefault={profile.sparseUi}
        emptyIsland={doodles.length === 0}
        onSave={(dataUrl) => {
          setDoodles(saveDoodle(dataUrl));
          celebrate("first_draw");
        }}
      />
    );
  }

  if (presenceOn && place === "seek") {
    return (
      <ShadowSeek
        onHome={() => goPlace("home")}
        onFound={() => {
          seekFoundRef.current = true;
          setMood("happy");
          playBloomChime();
          celebrate("first_find");
        }}
      />
    );
  }

  if (presenceOn && place === "song") {
    return (
      <SongNight
        onHome={() => goPlace("home")}
        onNote={() => celebrate("first_song")}
        onSaveMelody={(notes) => {
          const next = saveMelody(notes);
          setVault(next);
          songSavedRef.current = true;
        }}
        line={line}
        emptyVault={vault.length === 0}
        shortCopy={profile.shortCopy}
      />
    );
  }

  if (presenceOn && (place === "garden" || place === "tide")) {
    return (
      <PlaceScene
        place={place}
        atmosphere={atmosphere}
        blooms={memory.gardenBlooms}
        tideMarks={memory.tideMarks}
        onHome={() => goPlace("home")}
        onCallYaya={callYaya}
        onCycleSky={cycleSky}
        onPlant={plantBloom}
        onTideTouch={touchTide}
        line={softTip ?? line}
      />
    );
  }

  return (
    <>
    <section
      className={`${styles.island} ${styles[`phase_${phase}`]} ${styles[`sky_${atmosphere}`]} ${presenceOn ? styles[`mood_${mood}`] : ""} ${profile.sparseUi ? styles.ageSparse : styles.ageRich} ${quietOn ? styles.quietMode : ""}`}
      aria-label="月芽岛"
      data-phase={phase}
      data-place={place}
      data-atmosphere={atmosphere}
      data-age={profile.band}
      data-season={season}
      data-birthday={isBirthdayToday(loadBirthday()) ? "1" : "0"}
      data-quiet={quietOn ? "1" : "0"}
      data-muted={mutedOn ? "1" : "0"}
      data-tone={profile.yayaTone}
      data-stars={milestones.length}
      data-vault={vault.length}
      data-doodles={doodles.length}
      data-mood={presenceOn ? mood : undefined}
      data-ripple={ripples.length}
      onPointerDown={(e) => {
        if (!presenceOn) return;
        const t = e.target as HTMLElement;
        if (t.closest("button") || t.closest("a")) return;
        spawnRipple(e.clientX, e.clientY, e.currentTarget);
      }}
    >
      <div className={styles.veil} aria-hidden />

      <div className={styles.motes} aria-hidden>
        <span className={`${styles.mote} ${styles.mote1}`} />
        <span className={`${styles.mote} ${styles.mote2}`} />
        <span className={`${styles.mote} ${styles.mote3}`} />
        <span className={`${styles.mote} ${styles.mote4}`} />
        <span className={`${styles.mote} ${styles.mote5}`} />
        <span className={`${styles.mote} ${styles.mote6}`} />
      </div>

      <div className={styles.sky} aria-hidden>
        <span className={styles.star} />
        <span className={`${styles.star} ${styles.starB}`} />
        <span className={`${styles.star} ${styles.starC}`} />
        <span className={`${styles.star} ${styles.starD}`} />
      </div>
      <div className={styles.hangings} aria-label="挂在岛上的创作">
        {milestones.map((m, i) => (
          <button
            key={m.id}
            type="button"
            className={styles.memoryStar}
            style={{ left: `${22 + i * 14}%`, top: `${18 + (i % 2) * 8}%` }}
            title={m.title}
            aria-label={`纪念星：${m.title}`}
            data-memory-star={m.id}
            onClick={() => {
              playBloomChime();
              setSoftTip(profile.shortCopy ? m.title : `这颗星记得：${m.title}`);
              window.setTimeout(() => setSoftTip(null), 3200);
            }}
          />
        ))}
        {vault.map((w, i) => (
          <button
            key={w.id}
            type="button"
            className={styles.vaultNote}
            style={{ left: `${30 + i * 10}%`, top: `${48 + (i % 3) * 5}%` }}
            title="听听挂在岛上的小旋律"
            aria-label="听听挂在岛上的小旋律"
            data-vault-note={w.id}
            onClick={() => playVault(w)}
          />
        ))}
        {doodles.map((d, i) => (
          <button
            key={d.id}
            type="button"
            className={styles.doodleBtn}
            style={{ left: `${12 + i * 12}%`, bottom: `${38 + (i % 2) * 6}%` }}
            data-doodle={d.id}
            aria-label="看看挂在岛上的画"
            onClick={() => setViewingDoodle(d)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.dataUrl} alt="" className={styles.doodleFrame} />
          </button>
        ))}
      </div>
      <div className={styles.aurora} aria-hidden />
      <button
        type="button"
        className={styles.moon}
        aria-label="摸摸月亮，换换天亮天黑"
        data-moon="true"
        disabled={!presenceOn}
        onClick={cycleSky}
      />
      <div className={styles.mist} aria-hidden />
      <div className={styles.land} aria-hidden>
        <div className={styles.hillFar} />
        <div className={styles.hillNear} />
      </div>

      {presenceOn ? (
        <>
          <button
            type="button"
            className={styles.waysToggle}
            data-ways-toggle
            onClick={() => {
              setShowWays((v) => {
                const next = !v;
                if (next) {
                  clearTimers();
                  setMood("listening");
                  if (!waysIntroSaid.current) {
                    waysIntroSaid.current = true;
                    setSoftTip(profile.sparseUi ? "选一个地方，去玩。" : "跟我走吧，选一个想去的地方。");
                    window.setTimeout(() => setSoftTip(null), 3200);
                  }
                } else {
                  setMood("idle");
                  scheduleIdle();
                }
                return next;
              });
            }}
          >
            {showWays ? "收起" : "跟芽芽走"}
          </button>
          {showWays ? (
            <div className={styles.ways} data-ways="true">
              <p className={styles.waysGuide} data-ways-guide>
                {profile.sparseUi ? "去哪儿玩？" : "跟我走，选一个地方。"}
              </p>
              <button
                type="button"
                className={`${styles.portal} ${styles.portalGarden}`}
                data-portal="garden"
                onClick={() => {
                  setShowWays(false);
                  goPlace("garden");
                }}
              >
                花园
              </button>
              <button
                type="button"
                className={`${styles.portal} ${styles.portalTide}`}
                data-portal="tide"
                onClick={() => {
                  setShowWays(false);
                  goPlace("tide");
                }}
              >
                潮汐
              </button>
              {packsForAge(profile.band).some((p) => p.placeId === "song") ? (
                <button
                  type="button"
                  className={`${styles.portal} ${styles.portalSong}`}
                  data-portal="song"
                  onClick={() => {
                    setShowWays(false);
                    goPlace("song");
                  }}
                >
                  声之夜
                </button>
              ) : null}
              {packsForAge(profile.band).some((p) => p.placeId === "draw") ? (
                <button
                  type="button"
                  className={styles.portal}
                  data-portal="draw"
                  onClick={() => {
                    setShowWays(false);
                    goPlace("draw");
                  }}
                >
                  画室
                </button>
              ) : null}
              {packsForAge(profile.band).some((p) => p.placeId === "seek") ? (
                <button
                  type="button"
                  className={`${styles.portal} ${styles.portalSeek}`}
                  data-portal="seek"
                  onClick={() => {
                    setShowWays(false);
                    goPlace("seek");
                  }}
                >
                  捉迷藏
                </button>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}

      <button
        type="button"
        className={styles.sprout}
        title="呼唤芽芽"
        aria-label="呼唤芽芽"
        data-yaya="true"
        data-sprout="true"
        disabled={!presenceOn}
        onClick={callYaya}
      >
        <span className={styles.sproutCore} aria-hidden />
        <span className={styles.sproutLeaf} aria-hidden />
        <span className={styles.sproutGlow} aria-hidden />
        <span className={styles.sproutFace} aria-hidden data-face />
      </button>

      <div className={styles.grain} aria-hidden />
      {ripples.map((r) => (
        <span
          key={r.id}
          className={styles.ripple}
          style={{ left: `${r.x}%`, top: `${r.y}%` }}
          data-ripple-el
        />
      ))}
      {festive ? <div className={styles.growBurst} data-grow-burst aria-hidden /> : null}

      <header className={styles.brand}>
        <button type="button" className={styles.markBtn} data-parent-trigger onClick={onBrandTap}>
          <p className={styles.mark}>Lunara</p>
        </button>
        <h1 className={styles.title}>月芽</h1>
        {profile.shortCopy ? null : (
          <p className={styles.line}>只为你发光的小岛，正在轻轻醒来。</p>
        )}
      </header>

      <p className={styles.hint} aria-live="polite">
        {softTip ? softTip : festive ? `岛上升起一颗星：${festive}` : line}
      </p>

      {presenceOn && !profile.sparseUi ? (
        <button type="button" className={styles.callBtn} onClick={callYaya} data-call="true">
          叫芽芽
        </button>
      ) : null}

      {viewingDoodle ? (
        <button
          type="button"
          className={styles.doodleViewer}
          data-doodle-viewer="true"
          aria-label="收起画"
          onClick={closeDoodleViewer}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={viewingDoodle.dataUrl} alt="放大看的云画" className={styles.doodleViewerImg} />
          <span className={styles.doodleViewerTip}>摸摸空白处收起</span>
        </button>
      ) : null}
    </section>
    <ParentGate
      open={parentOpen}
      onClose={() => setParentOpen(false)}
      onSaved={(band) => {
        setProfile(getAgeProfile(band));
        setName(getChildName());
        loadQuietHours();
        setQuietOn(isQuietHours());
        const muted = loadMuted();
        setMutedOn(muted);
        setSoftTip(muted ? "声音先歇一会儿。" : "可以听见岛的声音了。");
        window.setTimeout(() => setSoftTip(null), 2800);
      }}
      onClearTraces={() => {
        setMemory(clearWorldTraces());
        setSoftTip("花园和潮汐，又变得空空静静。");
        window.setTimeout(() => setSoftTip(null), 3200);
        setParentOpen(false);
      }}
    />
    </>
  );
}
