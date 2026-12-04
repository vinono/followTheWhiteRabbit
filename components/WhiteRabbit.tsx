"use client";

import Image from "next/image";
import { type CSSProperties, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { type RabbitEdge } from "../content/artworks";
import { type RabbitStage } from "../lib/exhibition-fsm";
import styles from "./WhiteRabbit.module.css";

interface WhiteRabbitProps {
  edge: RabbitEdge;
  position: number;
  stage: RabbitStage;
  isExiting: boolean;
  onClick: () => void;
}

type MicroGesture = "idle" | "twitch" | "tilt" | "nudge" | "flinch";

const GESTURE_DURATIONS: Record<Exclude<MicroGesture, "idle">, number> = {
  twitch: 560,
  tilt: 1450,
  nudge: 900,
  flinch: 340,
};

function subscribeToWidth(callback: () => void) {
  const query = window.matchMedia("(max-width: 760px)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
function isNarrow() { return window.matchMedia("(max-width: 760px)").matches; }
function serverWidth() { return false; }

export function WhiteRabbit({ edge, position, stage, isExiting, onClick }: WhiteRabbitProps) {
  const narrow = useSyncExternalStore(subscribeToWidth, isNarrow, serverWidth);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [gesture, setGesture] = useState<MicroGesture>("idle");
  const lastPointerRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const flinchCooldownRef = useRef(0);
  const gestureEndTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep the smaller phone cue on a horizontal frame edge, away from the centre.
  const safeEdge = narrow && (edge === "left" || edge === "right")
    ? edge === "left" ? "top" : "bottom"
    : edge;

  // Organic non-repeating micro-gestures (ear perk, curious head tilt, subtle peek nudge).
  useEffect(() => {
    if (isExiting) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let nextTimer: ReturnType<typeof setTimeout> | null = null;
    let active = true;

    const triggerGesture = (kind: Exclude<MicroGesture, "idle">) => {
      if (!active) return;
      setGesture(kind);
      if (gestureEndTimerRef.current) clearTimeout(gestureEndTimerRef.current);
      gestureEndTimerRef.current = setTimeout(() => {
        if (active) setGesture("idle");
      }, GESTURE_DURATIONS[kind]);
    };

    const scheduleNext = () => {
      const minGap = stage === "farewell" ? 3600 : 2500;
      const spread = stage === "farewell" ? 2400 : 2300;
      nextTimer = setTimeout(() => {
        if (!active) return;
        const pool: Array<Exclude<MicroGesture, "idle">> =
          stage === "shy" ? ["twitch", "tilt"] : ["twitch", "tilt", "nudge"];
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        triggerGesture(chosen);
        scheduleNext();
      }, minGap + Math.random() * spread);
    };

    scheduleNext();
    return () => {
      active = false;
      if (nextTimer) clearTimeout(nextTimer);
      if (gestureEndTimerRef.current) clearTimeout(gestureEndTimerRef.current);
    };
  }, [isExiting, stage, safeEdge, position]);

  // Subtle cursor-proximity curiosity lean & startled micro-flinch on fast sweeps (desktop only).
  useEffect(() => {
    if (isExiting) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    let rafId: number | null = null;
    let pending: { x: number; y: number } | null = null;

    const applyLook = () => {
      rafId = null;
      const el = buttonRef.current;
      const pt = pending;
      if (!el || !pt) return;

      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = pt.x - cx;
      const dy = pt.y - cy;
      const dist = Math.hypot(dx, dy);

      const radius = 260;
      if (dist < radius) {
        const pull = 1 - dist / radius;
        const maxShift = stage === "shy" ? 3.5 : 6;
        const nx = dist > 1 ? dx / dist : 0;
        const ny = dist > 1 ? dy / dist : 0;
        const lookX = nx * maxShift * pull;
        const lookY = ny * maxShift * pull;
        const lookRot = (nx * 3.2 - ny * 1.1) * pull;
        el.style.setProperty("--look-x", `${lookX.toFixed(2)}px`);
        el.style.setProperty("--look-y", `${lookY.toFixed(2)}px`);
        el.style.setProperty("--look-rot", `${lookRot.toFixed(2)}deg`);

        // Detect rapid pointer whip right past the rabbit -> brief startled tuck.
        const prev = lastPointerRef.current;
        const now = performance.now();
        if (prev && dist < 170 && now > flinchCooldownRef.current) {
          const dt = Math.max(8, now - prev.t);
          const speed = Math.hypot(pt.x - prev.x, pt.y - prev.y) / dt;
          if (speed > 2.4) {
            flinchCooldownRef.current = now + 2200;
            setGesture("flinch");
            if (gestureEndTimerRef.current) clearTimeout(gestureEndTimerRef.current);
            gestureEndTimerRef.current = setTimeout(() => setGesture("idle"), GESTURE_DURATIONS.flinch);
          }
        }
      } else {
        el.style.setProperty("--look-x", "0px");
        el.style.setProperty("--look-y", "0px");
        el.style.setProperty("--look-rot", "0deg");
      }
      lastPointerRef.current = { x: pt.x, y: pt.y, t: performance.now() };
    };

    const onPointerMove = (event: PointerEvent) => {
      pending = { x: event.clientX, y: event.clientY };
      if (rafId === null) rafId = requestAnimationFrame(applyLook);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isExiting, stage]);

  const stageClass = styles[`stage_${stage}`];
  const gestureClass = !isExiting && gesture !== "idle" ? styles[`gesture_${gesture}`] : "";

  return (
    <button
      ref={buttonRef}
      className={`${styles.rabbitButton} ${styles[safeEdge]} ${stageClass} ${isExiting ? styles.exiting : ""}`}
      style={{ "--rabbit-position": `${position}%` } as CSSProperties}
      data-stage={stage}
      data-edge={safeEdge}
      onClick={onClick}
      disabled={isExiting}
      aria-label="Follow the White Rabbit"
      title="Follow the White Rabbit"
    >
      <span className={`${styles.rig} ${gestureClass}`}>
        <Image
          className={styles.asset}
          src={`/rabbit/white-rabbit-${safeEdge}-v1.webp`}
          alt=""
          width={512}
          height={768}
          sizes="(max-width: 760px) 76px, 100px"
          draggable={false}
          priority
          unoptimized
        />
      </span>
    </button>
  );
}
