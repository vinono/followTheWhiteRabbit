import { artworks, exhibition, type Artwork } from "../content/artworks";

export const JOURNEY_STORAGE_KEY = "white-rabbit:journey:v1";

export interface JourneyRecord {
  startedAt: number;
  completedAt: number;
  dwellByArtwork: Record<number, number>;
}

export interface TransitTicketSummary {
  ticketCode: string;
  dateLabel: string;
  totalDurationMs: number;
  durationLabel: string;
  durationShort: string;
  longestIndex: number;
  longestArtwork: Artwork;
  longestDwellSeconds: number;
  dwellWeights: number[];
  stopsCount: number;
  quote: string;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatTicketDate(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  return `${year}.${month}.${day} · ${hours}:${minutes}`;
}

export function formatTicketCode(timestamp: number): string {
  const date = new Date(timestamp);
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  return `WR-${month}${day}-${hours}${minutes}`;
}

export function formatDurationZh(ms: number): string {
  const totalSeconds = Math.max(1, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds} 秒`;
  return `${minutes} 分 ${pad2(seconds)} 秒`;
}

export function formatDurationEn(ms: number): string {
  const totalSeconds = Math.max(1, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${pad2(minutes)}m ${pad2(seconds)}s`;
}

export function buildTransitTicketSummary(
  record: Partial<JourneyRecord> | null,
  now = Date.now(),
): TransitTicketSummary {
  const completedAt = typeof record?.completedAt === "number" && Number.isFinite(record.completedAt)
    ? record.completedAt
    : now;
  const startedAt = typeof record?.startedAt === "number" && Number.isFinite(record.startedAt)
    ? Math.min(record.startedAt, completedAt)
    : completedAt - artworks.length * 4000;

  const dwellByArtwork = record?.dwellByArtwork ?? {};
  const dwellValues = artworks.map((_, index) => {
    const raw = dwellByArtwork[index];
    return typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? raw : 0;
  });

  const sumDwell = dwellValues.reduce((acc, value) => acc + value, 0);
  const wallDuration = Math.max(0, completedAt - startedAt);
  const totalDurationMs = Math.max(1000, sumDwell > 0 ? Math.max(sumDwell, wallDuration) : wallDuration);

  let longestIndex = artworks.length - 1;
  let longestDwellMs = 0;
  for (let index = 0; index < dwellValues.length; index++) {
    if (dwellValues[index] > longestDwellMs) {
      longestDwellMs = dwellValues[index];
      longestIndex = index;
    }
  }

  const maxDwell = Math.max(...dwellValues, 1);
  const dwellWeights = dwellValues.map((value, index) => {
    if (sumDwell === 0) {
      // Subtle deterministic rhythm when viewing a restored session without recorded dwell data.
      return 0.35 + ((index * 5 + 3) % 7) * 0.08;
    }
    return 0.24 + (value / maxDwell) * 0.76;
  });

  const longestDwellSeconds = longestDwellMs > 0
    ? Math.max(1, Math.round(longestDwellMs / 1000))
    : Math.max(3, Math.round(totalDurationMs / (artworks.length * 1000)));

  return {
    ticketCode: formatTicketCode(completedAt),
    dateLabel: formatTicketDate(startedAt),
    totalDurationMs,
    durationLabel: formatDurationZh(totalDurationMs),
    durationShort: formatDurationEn(totalDurationMs),
    longestIndex,
    longestArtwork: artworks[longestIndex],
    longestDwellSeconds,
    dwellWeights,
    stopsCount: artworks.length,
    quote: exhibition.about[2] ?? "请停下来。等待那只白兔出现。",
  };
}

export function readJourneyRecord(): JourneyRecord | null {
  try {
    const raw = sessionStorage.getItem(JOURNEY_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const candidate = parsed as Partial<JourneyRecord>;
    if (typeof candidate.startedAt !== "number" || typeof candidate.completedAt !== "number") return null;
    const dwellByArtwork: Record<number, number> = {};
    if (candidate.dwellByArtwork && typeof candidate.dwellByArtwork === "object") {
      for (const [key, value] of Object.entries(candidate.dwellByArtwork)) {
        const idx = Number(key);
        if (Number.isInteger(idx) && idx >= 0 && idx < artworks.length && typeof value === "number" && value >= 0) {
          dwellByArtwork[idx] = value;
        }
      }
    }
    return {
      startedAt: candidate.startedAt,
      completedAt: candidate.completedAt,
      dwellByArtwork,
    };
  } catch {
    return null;
  }
}

export function saveJourneyRecord(record: JourneyRecord): void {
  try {
    sessionStorage.setItem(JOURNEY_STORAGE_KEY, JSON.stringify(record));
  } catch {
    /* Storage is optional; the in-memory ticket still works. */
  }
}
