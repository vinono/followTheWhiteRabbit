import { exhibition } from "../content/artworks";
import { type TransitTicketSummary } from "./journey-stats";

function drawHandwrittenEnd(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((-5 * Math.PI) / 180);
  ctx.scale(scale, scale);
  ctx.strokeStyle = "#1a1a18";
  ctx.lineWidth = 3.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // E outer
  ctx.beginPath();
  ctx.moveTo(91, 30);
  ctx.bezierCurveTo(78, 29, 62, 32, 47, 34);
  ctx.lineTo(34, 108);
  ctx.quadraticCurveTo(59, 105, 80, 107);
  ctx.stroke();

  // E middle bar
  ctx.beginPath();
  ctx.moveTo(44, 68);
  ctx.lineTo(79, 65);
  ctx.stroke();

  // N
  ctx.beginPath();
  ctx.moveTo(109, 108);
  ctx.quadraticCurveTo(116, 66, 122, 31);
  ctx.bezierCurveTo(129, 57, 140, 87, 153, 108);
  ctx.quadraticCurveTo(160, 68, 170, 28);
  ctx.stroke();

  // D stem
  ctx.beginPath();
  ctx.moveTo(195, 33);
  ctx.quadraticCurveTo(188, 71, 181, 108);
  ctx.stroke();

  // D bowl
  ctx.beginPath();
  ctx.moveTo(193, 33);
  ctx.bezierCurveTo(257, 17, 268, 51, 252, 79);
  ctx.bezierCurveTo(240, 100, 211, 110, 181, 108);
  ctx.stroke();

  ctx.restore();
}

function drawTicketShape(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  width: number,
  height: number,
  notchY: number,
  notchRadius: number,
) {
  const right = left + width;
  const bottom = top + height;
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(right, top);
  ctx.lineTo(right, notchY - notchRadius);
  ctx.arc(right, notchY, notchRadius, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(right, bottom);
  ctx.lineTo(left, bottom);
  ctx.lineTo(left, notchY + notchRadius);
  ctx.arc(left, notchY, notchRadius, Math.PI / 2, -Math.PI / 2, true);
  ctx.closePath();
}

export async function renderTransitTicketPng(summary: TransitTicketSummary): Promise<Blob | null> {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  const width = 760;
  const height = 1220;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Paper backdrop
  ctx.fillStyle = "#f4f4ef";
  ctx.fillRect(0, 0, width, height);

  // Ticket card with subway stub notches
  const cardX = 64;
  const cardY = 64;
  const cardW = width - cardX * 2;
  const cardH = height - cardY * 2;
  const notchY = 856;
  const notchR = 18;

  ctx.save();
  ctx.shadowColor = "rgba(24, 24, 20, 0.08)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  drawTicketShape(ctx, cardX, cardY, cardW, cardH, notchY, notchR);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  drawTicketShape(ctx, cardX, cardY, cardW, cardH, notchY, notchR);
  ctx.strokeStyle = "#dcdcd4";
  ctx.lineWidth = 2;
  ctx.stroke();

  const innerX = cardX + 56;
  const innerRight = cardX + cardW - 56;
  const innerW = innerRight - innerX;

  // Header metadata
  ctx.fillStyle = "#8a8a81";
  ctx.font = '500 18px "SF Mono", Menlo, Consolas, monospace';
  ctx.textAlign = "left";
  ctx.fillText("TRANSIT PASS · IN TRANSIT", innerX, cardY + 74);
  ctx.textAlign = "right";
  ctx.fillText(`NO. ${summary.ticketCode}`, innerRight, cardY + 74);

  // Thin rule
  ctx.strokeStyle = "#ecece6";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, cardY + 98);
  ctx.lineTo(innerRight, cardY + 98);
  ctx.stroke();

  // Exhibition title
  ctx.textAlign = "left";
  ctx.fillStyle = "#1c1c1a";
  ctx.font = '400 50px Georgia, "Times New Roman", serif';
  ctx.fillText(exhibition.title, innerX, cardY + 174);

  ctx.fillStyle = "#6c6c64";
  ctx.font = '400 22px Georgia, "Songti SC", "STSong", serif';
  ctx.fillText("城市通勤与陌生相遇 · 完展纪念车票", innerX, cardY + 216);

  // Route map of all exhibition stops
  const stopsLabel = String(summary.stopsCount).padStart(2, "0");
  const routeY = cardY + 312;
  ctx.fillStyle = "#8a8a81";
  ctx.font = '500 16px "SF Mono", Menlo, Consolas, monospace';
  ctx.fillText(`ROUTE  01 — ${stopsLabel}`, innerX, routeY - 30);
  ctx.textAlign = "right";
  ctx.fillText(`STOP ${summary.longestArtwork.label} LONGEST`, innerRight, routeY - 30);

  ctx.strokeStyle = "#dcdcd4";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerX + 8, routeY);
  ctx.lineTo(innerRight - 8, routeY);
  ctx.stroke();

  const stepX = (innerW - 16) / Math.max(1, summary.stopsCount - 1);
  for (let i = 0; i < summary.stopsCount; i++) {
    const cx = innerX + 8 + i * stepX;
    const isLongest = i === summary.longestIndex;
    if (isLongest) {
      ctx.beginPath();
      ctx.arc(cx, routeY, 12, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#222220";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, routeY, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#222220";
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(cx, routeY, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#b9b9b0";
      ctx.fill();
    }
  }

  // Metadata rows
  const rows: Array<[string, string, string]> = [
    ["入站时刻 / BOARDED", summary.dateLabel, ""],
    ["驻留时长 / DURATION", summary.durationLabel, summary.durationShort],
    [
      "停留最久 / LONGEST PAUSE",
      `${summary.longestArtwork.label} · ${summary.longestArtwork.title}`,
      `${summary.longestDwellSeconds}s`,
    ],
  ];

  let rowY = cardY + 414;
  for (const [label, value, detail] of rows) {
    ctx.strokeStyle = "#f0f0ea";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(innerX, rowY - 34);
    ctx.lineTo(innerRight, rowY - 34);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#8a8a81";
    ctx.font = '500 16px "SF Mono", Menlo, Consolas, monospace';
    ctx.fillText(label, innerX, rowY);

    ctx.fillStyle = "#20201d";
    ctx.font = '400 26px Georgia, "Songti SC", "STSong", serif';
    ctx.fillText(value, innerX, rowY + 38);

    if (detail) {
      ctx.textAlign = "right";
      ctx.fillStyle = "#7a7a72";
      ctx.font = '500 18px "SF Mono", Menlo, Consolas, monospace';
      ctx.fillText(detail, innerRight, rowY + 38);
    }

    rowY += 106;
  }

  // Handwritten END stamp
  drawHandwrittenEnd(ctx, innerRight - 178, notchY - 122, 0.54);

  // Perforation divider
  ctx.save();
  ctx.strokeStyle = "#d4d4cc";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(cardX + notchR + 12, notchY);
  ctx.lineTo(cardX + cardW - notchR - 12, notchY);
  ctx.stroke();
  ctx.restore();

  // Curatorial quote in stub
  ctx.textAlign = "left";
  ctx.fillStyle = "#56564f";
  ctx.font = '400 22px Georgia, "Songti SC", "STSong", serif';
  ctx.fillText(`“${summary.quote}”`, innerX, notchY + 68);

  // 14-station dwell rhythm barcode
  const barBaseY = cardY + cardH - 64;
  const barMaxH = 74;
  const barCount = summary.dwellWeights.length;
  const barGap = 16;
  const barW = (innerW - barGap * (barCount - 1)) / barCount;

  for (let i = 0; i < barCount; i++) {
    const weight = summary.dwellWeights[i];
    const barH = Math.max(12, Math.round(barMaxH * weight));
    const bx = innerX + i * (barW + barGap);
    ctx.fillStyle = i === summary.longestIndex ? "#1d1d1b" : "#b8b8af";
    ctx.fillRect(bx, barBaseY - barH, barW, barH);
  }

  ctx.fillStyle = "#8f8f86";
  ctx.font = '500 14px "SF Mono", Menlo, Consolas, monospace';
  ctx.textAlign = "left";
  ctx.fillText(`DWELL RHYTHM · 01 — ${stopsLabel}`, innerX, cardY + cardH - 34);
  ctx.textAlign = "right";
  ctx.fillText("VALID FOR REVISIT", innerRight, cardY + cardH - 34);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}
