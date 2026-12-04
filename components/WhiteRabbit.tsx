"use client";

import Image from "next/image";
import { type CSSProperties, useSyncExternalStore } from "react";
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

function subscribeToWidth(callback: () => void) {
  const query = window.matchMedia("(max-width: 760px)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
function isNarrow() { return window.matchMedia("(max-width: 760px)").matches; }
function serverFalse() { return false; }

function subscribeToReducedMotion(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
function isReducedMotion() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

export function WhiteRabbit({ edge, position, stage, isExiting, onClick }: WhiteRabbitProps) {
  const narrow = useSyncExternalStore(subscribeToWidth, isNarrow, serverFalse);
  const reducedMotion = useSyncExternalStore(subscribeToReducedMotion, isReducedMotion, serverFalse);
  // Keep the smaller phone cue on a horizontal frame edge, away from the centre.
  const safeEdge = narrow && (edge === "left" || edge === "right")
    ? edge === "left" ? "top" : "bottom"
    : edge;

  const assetVariant = reducedMotion ? "v1" : "anim";
  const assetWidth = !reducedMotion && safeEdge === "top" ? 280 : 220;
  const assetHeight = !reducedMotion && safeEdge === "top" ? 186 : 330;

  return (
    <button
      className={`${styles.rabbitButton} ${styles[safeEdge]} ${isExiting ? styles.exiting : ""}`}
      style={{ "--rabbit-position": `${position}%` } as CSSProperties}
      data-stage={stage}
      data-edge={safeEdge}
      onClick={onClick}
      disabled={isExiting}
      aria-label="Follow the White Rabbit"
      title="Follow the White Rabbit"
    >
      <Image
        className={styles.asset}
        src={`/rabbit/white-rabbit-${safeEdge}-${assetVariant}.webp`}
        alt=""
        width={reducedMotion ? 512 : assetWidth}
        height={reducedMotion ? 768 : assetHeight}
        sizes="(max-width: 760px) 76px, 100px"
        draggable={false}
        priority
        unoptimized
      />
    </button>
  );
}
