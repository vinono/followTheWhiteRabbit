import { beforeEach, describe, expect, it, vi } from "vitest";
import { artworks } from "../content/artworks";
import {
  buildTransitTicketSummary,
  formatDurationEn,
  formatDurationZh,
  JOURNEY_STORAGE_KEY,
  readJourneyRecord,
  saveJourneyRecord,
} from "./journey-stats";

describe("journey stats and transit ticket summary", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("identifies the longest-lingered artwork and normalizes dwell weights", () => {
    const startedAt = new Date(2026, 11, 4, 10, 30).getTime();
    const completedAt = startedAt + 102_000;
    const summary = buildTransitTicketSummary({
      startedAt,
      completedAt,
      dwellByArtwork: { 0: 4000, 7: 18_200, 13: 6000 },
    });

    expect(summary.longestIndex).toBe(7);
    expect(summary.longestArtwork).toBe(artworks[7]);
    expect(summary.longestDwellSeconds).toBe(18);
    expect(summary.durationLabel).toBe("1 分 42 秒");
    expect(summary.durationShort).toBe("01m 42s");
    expect(summary.ticketCode).toBe("WR-1204-1031");
    expect(summary.dwellWeights).toHaveLength(artworks.length);
    expect(summary.dwellWeights[7]).toBe(1);
    expect(summary.dwellWeights[0]).toBeGreaterThan(0.2);
  });

  it("falls back gracefully when no dwell record exists", () => {
    const now = new Date(2026, 11, 4, 21, 5).getTime();
    const summary = buildTransitTicketSummary(null, now);
    expect(summary.stopsCount).toBe(artworks.length);
    expect(summary.longestArtwork).toBe(artworks[artworks.length - 1]);
    expect(summary.dwellWeights).toHaveLength(artworks.length);
    expect(formatDurationZh(42_000)).toBe("42 秒");
    expect(formatDurationEn(42_000)).toBe("00m 42s");
  });

  it("persists and restores journey records safely even if storage fails", () => {
    const record = { startedAt: 1000, completedAt: 50_000, dwellByArtwork: { 2: 9500 } };
    saveJourneyRecord(record);
    expect(readJourneyRecord()).toEqual(record);

    sessionStorage.setItem(JOURNEY_STORAGE_KEY, "{broken json");
    expect(readJourneyRecord()).toBeNull();

    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(readJourneyRecord()).toBeNull();
    vi.restoreAllMocks();
  });
});
