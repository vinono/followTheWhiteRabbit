"use client";

import { type Ref, useEffect, useState } from "react";
import { exhibition } from "../content/artworks";
import { type TransitTicketSummary } from "../lib/journey-stats";
import { renderTransitTicketPng } from "../lib/transit-ticket-canvas";
import styles from "./TransitTicket.module.css";

interface TransitTicketProps {
  summary: TransitTicketSummary;
  dialogRef: Ref<HTMLElement>;
  onClose: () => void;
}

function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /MicroMessenger|WeCom|QQ\/|Weibo/i.test(navigator.userAgent);
}

function isMobileBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent);
}

export function TransitTicket({ summary, dialogRef, onClose }: TransitTicketProps) {
  const [downloadState, setDownloadState] = useState<"idle" | "saving" | "saved" | "shared" | "preview" | "error">("idle");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleDownload = async () => {
    if (downloadState === "saving") return;
    setDownloadState("saving");
    try {
      const blob = await renderTransitTicketPng(summary);
      if (!blob) {
        setDownloadState("error");
        return;
      }

      const fileName = `follow-the-white-rabbit-${summary.ticketCode.toLowerCase()}.png`;

      // In WeChat/in-app browsers, <a download> is often blocked; show a long-pressable PNG image instead.
      if (isInAppBrowser()) {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(URL.createObjectURL(blob));
        setDownloadState("preview");
        return;
      }

      // On mobile browsers supporting Web Share with files, invoke the native share / save sheet.
      if (isMobileBrowser() && typeof File !== "undefined" && typeof navigator !== "undefined" && "share" in navigator) {
        const file = new File([blob], fileName, { type: "image/png" });
        if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: exhibition.title });
            setDownloadState("shared");
            return;
          } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") {
              setDownloadState("idle");
              return;
            }
          }
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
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
      {previewUrl ? (
        <div className={styles.previewWrap}>
          <h2 id="transit-ticket-title" className="srOnly">{exhibition.title} 观展车票图片</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt={`${exhibition.title} 观展车票`}
            className={styles.previewImage}
          />
          <p className={styles.previewHint}>长按上方车票图片即可保存到相册</p>
        </div>
      ) : (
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
            <div
            className={styles.barcode}
            style={{ gridTemplateColumns: `repeat(${summary.dwellWeights.length}, 1fr)` }}
            aria-hidden="true"
          >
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
      )}

      <div className={styles.actions}>
        {previewUrl ? (
          <button
            type="button"
            className={styles.saveButton}
            onClick={() => {
              URL.revokeObjectURL(previewUrl);
              setPreviewUrl(null);
              setDownloadState("idle");
            }}
          >
            返回车票视图
          </button>
        ) : (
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
                : downloadState === "shared"
                  ? "已调起系统分享"
                  : downloadState === "error"
                    ? "当前环境暂不支持导出"
                    : "保存车票图片"}
          </button>
        )}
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
