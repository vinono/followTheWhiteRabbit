"use client";

import Image, { getImageProps } from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { artworks, exhibition, getArtworkUrl } from "../content/artworks";
import { getRabbitStage, useExhibitionFSM } from "../lib/exhibition-fsm";
import {
  buildTransitTicketSummary,
  readJourneyRecord,
  saveJourneyRecord,
  type JourneyRecord,
  type TransitTicketSummary,
} from "../lib/journey-stats";
import { WhiteRabbit } from "./WhiteRabbit";
import { EndScreen } from "./EndScreen";
import { GalleryDock } from "./GalleryDock";
import { TransitTicket } from "./TransitTicket";

const artworkSizes = "(max-width: 760px) calc(100vw - 3rem), min(760px, 58vw)";
const rabbitAssets = [
  "/rabbit/white-rabbit-top-anim.webp",
  "/rabbit/white-rabbit-bottom-anim.webp",
  "/rabbit/white-rabbit-left-anim.webp",
  "/rabbit/white-rabbit-right-anim.webp",
] as const;

export function Exhibition() {
  const [isDockOpen, setIsDockOpen] = useState(false);
  const [ticketSummary, setTicketSummary] = useState<TransitTicketSummary | null>(null);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const dockRef = useRef<HTMLElement | null>(null);
  const dockTriggerRef = useRef<HTMLButtonElement | null>(null);
  const ticketRef = useRef<HTMLElement | null>(null);
  const ticketTriggerRef = useRef<HTMLButtonElement | null>(null);
  const ticketReturnFocusRef = useRef<"end" | "dock">("end");
  const lightboxRef = useRef<HTMLElement | null>(null);
  const zoomTriggerRef = useRef<HTMLButtonElement | null>(null);
  const stageRef = useRef<HTMLElement | null>(null);
  const wasDockOpen = useRef(false);
  const wasTicketOpen = useRef(false);
  const wasZoomOpen = useRef(false);
  const startedAtRef = useRef<number | null>(null);
  const dwellByArtworkRef = useRef<Record<number, number>>({});
  const latestJourneyRef = useRef<JourneyRecord | null>(null);

  const isTicketOpen = ticketSummary !== null;
  const isOverlayOpen = isDockOpen || isTicketOpen || isZoomOpen;

  const {
    current, status, rabbit, completed, generation, imageFailed,
    onArtworkLoaded, onArtworkError, retryArtwork, startExhibition, onRabbitClick, gotoArtwork,
  } = useExhibitionFSM(isOverlayOpen);

  const artwork = artworks[current];
  const isIntro = status === "INTRO";
  const isEnding = status === "ENDING";
  const canZoom = completed && !isIntro && !isEnding && !imageFailed && status !== "LOADING_ARTWORK";
  const nextArtwork = isIntro ? artworks[0] : artworks[current + 1];

  if (isIntro) {
    for (const src of rabbitAssets) {
      preload(src, { as: "image", fetchPriority: "low" });
    }
  }

  if (nextArtwork && !isEnding) {
    const { props } = getImageProps({
      src: getArtworkUrl(nextArtwork),
      alt: "",
      width: nextArtwork.width,
      height: nextArtwork.height,
      sizes: artworkSizes,
    });
    preload(props.src, {
      as: "image",
      imageSrcSet: props.srcSet,
      imageSizes: props.sizes,
      fetchPriority: "low",
    });
  }

  const closeDock = useCallback(() => setIsDockOpen(false), []);
  const closeTicket = useCallback(() => setTicketSummary(null), []);
  const closeZoom = useCallback(() => setIsZoomOpen(false), []);

  const openTicket = useCallback((source: "end" | "dock" = "end") => {
    ticketReturnFocusRef.current = source;
    setIsDockOpen(false);
    setIsZoomOpen(false);
    const record = latestJourneyRef.current ?? readJourneyRecord();
    setTicketSummary(buildTransitTicketSummary(record));
  }, []);

  const openTicketFromEnd = useCallback(() => openTicket("end"), [openTicket]);
  const openTicketFromDock = useCallback(() => openTicket("dock"), [openTicket]);

  const handleStart = useCallback(() => {
    if (!completed || startedAtRef.current === null) {
      startedAtRef.current = Date.now();
      dwellByArtworkRef.current = {};
    }
    startExhibition();
  }, [completed, startExhibition]);

  // Quietly measure dwell time per artwork while visible in the foreground.
  useEffect(() => {
    const isActivelyViewing =
      (status === "ENTERING_ARTWORK" ||
        status === "VIEWING" ||
        status === "WAITING_FOR_RABBIT" ||
        status === "RABBIT_VISIBLE") &&
      !imageFailed &&
      !isOverlayOpen;
    if (!isActivelyViewing) return;

    let sliceStart: number | null = document.hidden ? null : Date.now();
    const flush = () => {
      if (sliceStart === null) return;
      const elapsed = Date.now() - sliceStart;
      if (elapsed > 0) {
        dwellByArtworkRef.current[current] = (dwellByArtworkRef.current[current] ?? 0) + elapsed;
      }
      sliceStart = null;
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        flush();
      } else {
        sliceStart = Date.now();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      flush();
    };
  }, [status, current, imageFailed, isOverlayOpen]);

  // Finalize and persist journey summary upon reaching END.
  useEffect(() => {
    if (status !== "ENDING" || startedAtRef.current === null) return;
    const record: JourneyRecord = {
      startedAt: startedAtRef.current,
      completedAt: Date.now(),
      dwellByArtwork: { ...dwellByArtworkRef.current },
    };
    latestJourneyRef.current = record;
    saveJourneyRecord(record);
  }, [status, generation]);

  // Manage focus trap and keyboard dismissal for active modal overlays.
  useEffect(() => {
    if (wasDockOpen.current && !isDockOpen && !isTicketOpen && !isZoomOpen) dockTriggerRef.current?.focus();
    wasDockOpen.current = isDockOpen;
    if (wasTicketOpen.current && !isTicketOpen && !isDockOpen && !isZoomOpen) {
      if (ticketReturnFocusRef.current === "end") {
        ticketTriggerRef.current?.focus();
      } else {
        dockTriggerRef.current?.focus();
      }
    }
    wasTicketOpen.current = isTicketOpen;
    if (wasZoomOpen.current && !isZoomOpen && !isDockOpen && !isTicketOpen) zoomTriggerRef.current?.focus();
    wasZoomOpen.current = isZoomOpen;

    if (!isOverlayOpen) return;
    const dialog = isZoomOpen ? lightboxRef.current : isTicketOpen ? ticketRef.current : dockRef.current;
    const closeActive = isZoomOpen ? closeZoom : isTicketOpen ? closeTicket : closeDock;
    dialog?.querySelector<HTMLButtonElement>("button")?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeActive();
      if (event.key !== "Tab" || !dialog) return;
      const buttons = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button:not([tabindex="-1"]):not([disabled])'));
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDockOpen, isTicketOpen, isZoomOpen, isOverlayOpen, closeDock, closeTicket, closeZoom]);

  useEffect(() => {
    if (generation > 0) stageRef.current?.focus({ preventScroll: true });
  }, [generation]);

  const chooseArtwork = (index: number) => {
    gotoArtwork(index);
    setIsDockOpen(false);
  };

  return (
    <main className="exhibition">
      <section
        ref={stageRef}
        className={`stage ${isIntro || isEnding ? "textStage" : ""}`}
        tabIndex={-1}
        inert={isOverlayOpen}
        aria-label={isIntro ? "展览序言" : isEnding ? "展览结束" : `Artwork ${current + 1} of ${artworks.length}`}
      >
        {isIntro ? (
          <article className="artworkFrame textFrame introFrame">
            <div className="introContent">
              <p className="eyebrow">{exhibition.eyebrow}</p>
              <h1>{exhibition.title}</h1>
              <div className="introText">
                {exhibition.about.map((paragraph, index) => (
                  <p
                    className={index === exhibition.about.length - 1 ? "finalLine" : undefined}
                    key={paragraph}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
              <button className="startButton" onClick={handleStart}>
                开始观看 <span aria-hidden="true">↗</span>
              </button>
            </div>
          </article>
        ) : isEnding ? (
          <EndScreen onOpenTicket={openTicketFromEnd} ticketTriggerRef={ticketTriggerRef} />
        ) : (
          <>
            <div className="frameScene">
              <div className="artworkFrame">
                {imageFailed ? (
                  <div className="artworkFallback" role="alert">
                    <p className="artworkFallbackLabel">{artwork.label} · {artwork.title}</p>
                    <p className="artworkFallbackText">影像暂时未能显影，你可重试加载，或跟随白兔继续前行。</p>
                    <button type="button" className="artworkRetryButton" onClick={retryArtwork}>
                      重新加载
                    </button>
                  </div>
                ) : (
                  <div className={`artworkSurface ${status === "LOADING_ARTWORK" ? "isLoading" : ""}`}>
                    {completed ? (
                      <button
                        ref={zoomTriggerRef}
                        type="button"
                        className="artworkZoomTrigger"
                        onClick={() => { if (canZoom) setIsZoomOpen(true); }}
                        disabled={!canZoom}
                        aria-label={`放大查看作品 ${artwork.label}`}
                        aria-haspopup="dialog"
                      >
                        <Image
                          key={generation}
                          className={`artwork ${status === "LOADING_ARTWORK" ? "isLoading" : "isLoaded"}`}
                          src={getArtworkUrl(artwork)}
                          alt={artwork.alt}
                          width={artwork.width}
                          height={artwork.height}
                          onLoad={onArtworkLoaded}
                          onError={onArtworkError}
                          priority
                          sizes={artworkSizes}
                        />
                      </button>
                    ) : (
                      <Image
                        key={generation}
                        className={`artwork ${status === "LOADING_ARTWORK" ? "isLoading" : "isLoaded"}`}
                        src={getArtworkUrl(artwork)}
                        alt={artwork.alt}
                        width={artwork.width}
                        height={artwork.height}
                        onLoad={onArtworkLoaded}
                        onError={onArtworkError}
                        priority
                        sizes={artworkSizes}
                      />
                    )}
                  </div>
                )}
              </div>
              {rabbit && (status === "RABBIT_VISIBLE" || status === "RABBIT_EXITING") && !isOverlayOpen && (
                <WhiteRabbit
                  edge={rabbit.edge}
                  position={rabbit.position}
                  stage={getRabbitStage(current, artworks.length, completed)}
                  isExiting={status === "RABBIT_EXITING"}
                  onClick={onRabbitClick}
                />
              )}
            </div>
            <div className="label">
              <span className="exhibitionTitle">{exhibition.title}</span>
              <span className="collectionName">{artwork.title || exhibition.collectionLabel}</span>
            </div>
          </>
        )}
      </section>
      {status === "RABBIT_VISIBLE" && !isOverlayOpen && (
        <p className="srOnly" role="status">White Rabbit is ready to follow.</p>
      )}
      {completed && (
        <div className={`dockTriggerWrap ${isEnding ? "isEndingDelay" : ""}`} inert={isOverlayOpen}>
          <button
            ref={dockTriggerRef}
            className="dockTrigger"
            onClick={() => setIsDockOpen(true)}
            aria-expanded={isDockOpen}
            aria-controls="gallery-dock"
            aria-haspopup="dialog"
          >
            <span className="srOnly">Browse artworks</span>
          </button>
        </div>
      )}
      {/* The completed exhibition opens into a circular photo gallery. */}
      {isDockOpen && (
        <>
          <div className="dockBackdrop" onClick={closeDock} aria-hidden="true" />
          <GalleryDock
            current={isIntro || isEnding ? null : current}
            dialogRef={dockRef}
            onChoose={chooseArtwork}
            onClose={closeDock}
            onOpenTicket={openTicketFromDock}
          />
        </>
      )}
      {ticketSummary && (
        <>
          <div className="dockBackdrop" onClick={closeTicket} aria-hidden="true" />
          <TransitTicket
            summary={ticketSummary}
            dialogRef={ticketRef}
            onClose={closeTicket}
          />
        </>
      )}
      {isZoomOpen && canZoom && (
        <section
          ref={lightboxRef}
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={artwork.title}
          onClick={closeZoom}
        >
          <button
            type="button"
            className="lightboxClose"
            onClick={(event) => {
              event.stopPropagation();
              closeZoom();
            }}
            aria-label="Close zoomed artwork"
          >
            ×
          </button>
          <figure className="lightboxFigure" onClick={(event) => event.stopPropagation()}>
            <div className="lightboxFrame">
              <Image
                className="lightboxImage"
                src={getArtworkUrl(artwork)}
                alt={artwork.alt}
                width={artwork.width}
                height={artwork.height}
                sizes="92vw"
                priority
              />
            </div>
            <figcaption className="lightboxCaption">
              <span>{artwork.label}</span>
              <span>{artwork.title}</span>
            </figcaption>
          </figure>
        </section>
      )}
    </main>
  );
}
