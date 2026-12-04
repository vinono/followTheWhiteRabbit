"use client";

import { type Ref, useState } from "react";
import { exhibition } from "../content/artworks";
import { type TransitTicketSummary } from "../lib/journey-stats";
import { renderTransitTicketPng } from "../lib/transit-ticket-canvas";
import styles from "./TransitTicket.module.css";

interface TransitTicketProps {
  summary: TransitTicketSummary;
  dialogRef: Ref<HTMLElement>;
  onClose: () => void;
}

export function TransitTicket({ summary, dialogRef, onClose }: TransitTicketProps) {
  const [downloadState, setDownloadState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const handleDownload = async () => {
    if (downloadState === "saving") return;
    setDownloadState("saving");
    try {
      const blob = await renderTransitTicketPng(summary);
      if (!blob) {
        setDownloadState("error");
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `follow-the-white-rabbit-${summary.ticketCode.toLowerCase()}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDownloadState("saved");
    } catch {
      setDownloadState("error");
    }
  };

  return (
    <section
      id="transit-ticket"
      ref={dialogRef}
      className={styles.modal}
      role="dialog"
      aria-modal="true"
      aria-labelledby="transit-ticket-title"
    >
      <div className={styles.card}>
        <div className={styles.topRow}>
          <span className={styles.mono}>TRANSIT PASS · IN TRANSIT</span>
          <span className={styles.mono}>NO. {summary.ticketCode}</span>
        </div>

        <div className={styles.titleBlock}>
          <h2 id="transit-ticket-title" className={styles.title}>{exhibition.title}</h2>
          <p className={styles.subtitle}>城市通勤与陌生相遇 · 完展纪念车票</p>
        </div>

        <div className={styles.routeBlock} aria-label={`共经过 ${summary.stopsCount} 站，停留最久的是第 ${summary.longestArtwork.label} 站`}>
          <div className={styles.routeMeta}>
            <span className={styles.mono}>ROUTE 01 — {String(summary.stopsCount).padStart(2, "0")}</span>
            <span className={styles.mono}>STOP {summary.longestArtwork.label} LONGEST</span>
          </div>
          <div className={styles.routeTrack} aria-hidden="true">
            {summary.dwellWeights.map((_, index) => (
              <span
                key={index}
                className={`${styles.stopDot} ${index === summary.longestIndex ? styles.stopLongest : ""}`}
              />
            ))}
          </div>
        </div>

        <dl className={styles.details}>
          <div className={styles.detailRow}>
            <dt className={styles.mono}>入站时刻 / BOARDED</dt>
            <dd className={styles.detailValue}>{summary.dateLabel}</dd>
          </div>
          <div className={styles.detailRow}>
            <dt className={styles.mono}>驻留时长 / DURATION</dt>
            <dd className={styles.detailSplit}>
              <span className={styles.detailValue}>{summary.durationLabel}</span>
              <span className={styles.mono}>{summary.durationShort}</span>
            </dd>
          </div>
          <div className={styles.detailRow}>
            <dt className={styles.mono}>停留最久 / LONGEST PAUSE</dt>
            <dd className={styles.detailSplit}>
              <span className={styles.detailValue}>
                {summary.longestArtwork.label} · {summary.longestArtwork.title}
              </span>
              <span className={styles.mono}>{summary.longestDwellSeconds}s</span>
            </dd>
          </div>
        </dl>

        <div className={styles.stampRow} aria-hidden="true">
          <svg className={styles.miniEnd} viewBox="0 0 300 140" fill="none">
            <g stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M91 30 C78 29 62 32 47 34 L34 108 Q59 105 80 107" />
              <path d="M44 68 L79 65" />
              <path d="M109 108 Q116 66 122 31 C129 57 140 87 153 108 Q160 68 170 28" />
              <path d="M195 33 Q188 71 181 108" />
              <path d="M193 33 C257 17 268 51 252 79 C240 100 211 110 181 108" />
            </g>
          </svg>
        </div>

        <div className={styles.perforation} aria-hidden="true" />

        <div className={styles.stub}>
          <p className={styles.quote}>“{summary.quote}”</p>
          <div className={styles.barcode} aria-hidden="true">
            {summary.dwellWeights.map((weight, index) => (
              <span
                key={index}
                className={`${styles.bar} ${index === summary.longestIndex ? styles.barLongest : ""}`}
                style={{ height: `${Math.round(weight * 100)}%` }}
              />
            ))}
          </div>
          <div className={styles.stubMeta}>
            <span className={styles.mono}>DWELL RHYTHM · 01 — {String(summary.stopsCount).padStart(2, "0")}</span>
            <span className={styles.mono}>VALID FOR REVISIT</span>
          </div>
        </div>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.saveButton}
          onClick={handleDownload}
          disabled={downloadState === "saving"}
        >
          {downloadState === "saving"
            ? "正在生成车票…"
            : downloadState === "saved"
              ? "已保存车票 PNG"
              : downloadState === "error"
                ? "当前环境暂不支持导出"
                : "保存车票图片"}
        </button>
        <button
          type="button"
          className={styles.closeButton}
          onClick={onClose}
          aria-label="Close transit ticket"
        >
          关闭
        </button>
      </div>
    </section>
  );
}
