"use client";

import { useEffect, useRef, useState } from "react";
import { playBloomChime } from "@/world/ambient";
import styles from "./CloudStudio.module.css";

type Props = {
  onHome: () => void;
  onSave: (dataUrl: string) => void;
  /** 两岁档默认更粗的笔 */
  thickDefault?: boolean;
  /** 岛上尚无挂画时用更短引导 */
  emptyIsland?: boolean;
};

const COLORS = ["#efd36a", "#e59b62", "#7f9e9a", "#f4f0e6", "#6a8564"];

export function CloudStudio({ onHome, onSave, thickDefault = false, emptyIsland = false }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [color, setColor] = useState(COLORS[0]);
  const [brush, setBrush] = useState<12 | 22 | 34>(thickDefault ? 34 : 22);
  const [dirty, setDirty] = useState(false);
  const tip = emptyIsland
    ? thickDefault
      ? "空白处画画。"
      : "在空白处画画，画完可以挂回小岛。"
    : thickDefault
      ? "再画一幅。"
      : "用手指在云上画画，画完可以挂回小岛。";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.floor(rect.width * ratio);
      canvas.height = Math.floor(rect.height * ratio);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.fillStyle = "rgba(244, 240, 230, 0.08)";
      ctx.fillRect(0, 0, rect.width, rect.height);
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drawing.current = true;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = pos(e);
    ctx.strokeStyle = color;
    ctx.lineWidth = brush;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = pos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setDirty(true);
  };

  const end = () => {
    drawing.current = false;
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    ctx.fillStyle = "rgba(244, 240, 230, 0.08)";
    ctx.fillRect(0, 0, rect.width, rect.height);
    setDirty(false);
  };

  const hang = () => {
    const canvas = canvasRef.current;
    if (!canvas || !dirty) {
      onHome();
      return;
    }
    playBloomChime();
    onSave(canvas.toDataURL("image/png"));
    onHome();
  };

  return (
    <section className={styles.scene} aria-label="云朵画室" data-place="draw">
      <header className={styles.brand}>
        <p className={styles.kicker}>Lunara</p>
        <h1 className={styles.title}>云朵画室</h1>
        <p className={styles.tip} data-place-tip>
          {tip}
        </p>
      </header>

      <div className={styles.stage}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          data-draw-canvas
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        />
      </div>

      <div className={styles.palette} role="group" aria-label="颜色">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            className={color === c ? styles.swatchOn : styles.swatch}
            style={{ background: c }}
            data-color={c}
            aria-label={`颜色 ${c}`}
            onClick={() => setColor(c)}
          />
        ))}
        <span className={styles.brushGroup} role="group" aria-label="粗细">
          {(
            [
              [12, "细"],
              [22, "中"],
              [34, "粗"],
            ] as const
          ).map(([size, label]) => (
            <button
              key={size}
              type="button"
              className={brush === size ? styles.brushOn : styles.brush}
              data-brush={size}
              aria-label={`${label}笔`}
              onClick={() => setBrush(size)}
            >
              {label}
            </button>
          ))}
        </span>
        <button type="button" className={styles.tool} data-clear onClick={clear}>
          擦掉
        </button>
      </div>

      <button type="button" className={styles.homeBtn} data-hang onClick={hang}>
        {dirty ? "挂上小岛" : "回小岛"}
      </button>
    </section>
  );
}
