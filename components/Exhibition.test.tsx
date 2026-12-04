import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Exhibition } from "./Exhibition";
import { artworks } from "../content/artworks";
import { COMPLETION_KEY, RABBIT_EXIT_MS } from "../lib/exhibition-fsm";

async function advance(milliseconds: number) {
  await act(async () => { vi.advanceTimersByTime(milliseconds); });
}
function start() { fireEvent.click(screen.getByRole("button", { name: "开始观看" })); }
async function loadPhoto(index = 0) {
  await act(async () => { fireEvent.load(screen.getByAltText(artworks[index].alt)); });
}
async function reveal(index = 0) {
  await loadPhoto(index);
  await advance(500);
  await advance(2000);
  await advance(500);
}
function restoreCompletedVisit() {
  sessionStorage.setItem(COMPLETION_KEY, "true");
  return render(<Exhibition />);
}
function openDock() { fireEvent.click(screen.getByRole("button", { name: "Browse artworks" })); }
function selectFromGallery(number: number) {
  for (let step = 0; step < artworks.length; step++) {
    const card = screen.queryByRole("button", { name: `View artwork ${number}` });
    if (card?.tabIndex === 0) break;
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowRight" });
  }
  fireEvent.click(screen.getByRole("button", { name: `View artwork ${number}` }));
}

describe("Exhibition visitor flow", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    vi.spyOn(Math, "random").mockReturnValue(0);
    vi.stubGlobal("matchMedia", vi.fn((query: string) => ({
      matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

  it("shows the framed introduction without navigation or background progression", async () => {
    render(<Exhibition />);
    expect(screen.getByRole("heading", { name: "Follow the white rabbit" })).toBeTruthy();
    expect(screen.getByText("请停下来。等待那只白兔出现。")).toBeTruthy();
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByRole("button", { name: "Browse artworks" })).toBeNull();
    await advance(60000);
    expect(screen.queryByRole("button", { name: "Follow the White Rabbit" })).toBeNull();
    expect(screen.queryByAltText(artworks[0].alt)).toBeNull();
  });

  it("waits for the image load, entrance, dwell, and random wait without stealing focus", async () => {
    render(<Exhibition />);
    start();
    const stage = screen.getByRole("region", { name: `Artwork 1 of ${artworks.length}` });
    expect(document.activeElement).toBe(stage);
    await advance(60000);
    expect(screen.queryByRole("button", { name: "Follow the White Rabbit" })).toBeNull();
    await loadPhoto();
    await advance(500);
    await advance(1999);
    expect(screen.queryByRole("button", { name: "Follow the White Rabbit" })).toBeNull();
    await advance(1);
    await advance(499);
    expect(screen.queryByRole("button", { name: "Follow the White Rabbit" })).toBeNull();
    await advance(1);
    expect(screen.getByRole("button", { name: "Follow the White Rabbit" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("ready to follow");
    expect(document.activeElement).toBe(stage);
    expect(screen.queryByRole("button", { name: "Next artwork" })).toBeNull();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByAltText(artworks[0].alt)).toBeTruthy();
  });

  it.each([["Enter", "{Enter}"], ["Space", " "]])("supports Tab and %s to follow the rabbit once", async (_name, key) => {
    render(<Exhibition />);
    start();
    await reveal();
    vi.useRealTimers();
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Follow the White Rabbit" }));
    await user.keyboard(key);
    expect(await screen.findByAltText(artworks[1].alt)).toBeTruthy();
  });

  it("completes all 14 photographs before unlocking END, then restores the directory after refresh", async () => {
    const view = render(<Exhibition />);
    start();
    for (let index = 0; index < artworks.length; index++) {
      expect(screen.getByAltText(artworks[index].alt)).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Browse artworks" })).toBeNull();
      await reveal(index);
      const rabbit = screen.getByRole("button", { name: "Follow the White Rabbit" });
      fireEvent.click(rabbit);
      fireEvent.click(rabbit);
      expect(screen.queryByRole("heading", { name: "END" })).toBeNull();
      await advance(RABBIT_EXIT_MS);
    }
    expect(screen.getByRole("heading", { name: "END" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Restart" })).toBeNull();
    expect(sessionStorage.getItem(COMPLETION_KEY)).toBe("true");
    openDock();
    const dialog = screen.getByRole("dialog", { name: "Browse artworks" });
    expect(dialog.querySelectorAll("[data-card]")).toHaveLength(artworks.length);
    expect(within(dialog).getAllByRole("button", { name: /View artwork/ })).toHaveLength(7);
    selectFromGallery(4);
    await loadPhoto(3);
    expect(screen.getByRole("button", { name: "Follow the White Rabbit" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Browse artworks" })).toBeTruthy();
    view.unmount();
    render(<Exhibition />);
    expect(screen.getByRole("button", { name: "开始观看" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Browse artworks" })).toBeTruthy();
    // Clicking Start after same-tab refresh still reveals the rabbit immediately upon load
    start();
    await loadPhoto(0);
    expect(screen.getByRole("button", { name: "Follow the White Rabbit" })).toBeTruthy();
  });

  it("restores keyboard focus after directory open and close", async () => {
    // Complete first visit to unlock dock
    const { container } = render(<Exhibition />);
    start();
    for (let index = 0; index < artworks.length; index++) {
      await reveal(index);
      fireEvent.click(screen.getByRole("button", { name: "Follow the White Rabbit" }));
      await advance(RABBIT_EXIT_MS);
    }
    expect(screen.getByRole("heading", { name: "END" })).toBeTruthy();

    openDock();
    const dockDialog = screen.getByRole("dialog", { name: "Browse artworks" });
    const ticketEntry = within(dockDialog).getByRole("button", { name: "观展车票" });
    expect(document.activeElement).toBe(ticketEntry);
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close gallery" }));
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(ticketEntry);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Browse artworks" }));
    openDock();
    fireEvent.click(container.querySelector(".dockBackdrop")!);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keeps consecutive desktop rabbits on opposite or different permitted edges", async () => {
    render(<Exhibition />);
    start();
    await reveal();
    const first = screen.getByRole("button", { name: "Follow the White Rabbit" }).querySelector("img")?.getAttribute("src");
    fireEvent.click(screen.getByRole("button", { name: "Follow the White Rabbit" }));
    await advance(RABBIT_EXIT_MS);
    await reveal(1);
    const second = screen.getByRole("button", { name: "Follow the White Rabbit" }).querySelector("img")?.getAttribute("src");
    expect(first).toContain("top");
    expect(second).toContain("bottom");
  });

  it("uses a vertical safe edge on narrow screens", async () => {
    vi.stubGlobal("matchMedia", vi.fn((query: string) => ({
      matches: query.includes("max-width"), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
    render(<Exhibition />);
    start();
    // Advance to Between Bodies which on desktop only permits left/right
    const horizontalOnlyIndex = artworks.findIndex(
      (item) => item.allowedEdges?.every((edge) => edge === "left" || edge === "right"),
    );
    for (let i = 0; i < horizontalOnlyIndex; i++) {
      await reveal(i);
      fireEvent.click(screen.getByRole("button", { name: "Follow the White Rabbit" }));
      await advance(RABBIT_EXIT_MS);
    }
    await reveal(horizontalOnlyIndex);
    const rabbit = screen.getByRole("button", { name: "Follow the White Rabbit" });
    expect(rabbit.querySelector("img")?.getAttribute("src")).toMatch(/top|bottom/);
  });

  it("does not replace the rabbit when the system requests reduced motion", async () => {
    vi.stubGlobal("matchMedia", vi.fn((query: string) => ({
      matches: query.includes("prefers-reduced-motion"), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
    render(<Exhibition />);
    start(); await reveal();
    const rabbit = screen.getByRole("button", { name: "Follow the White Rabbit" });
    expect(rabbit).toBeTruthy();
    expect(rabbit.querySelector("img")?.getAttribute("src")).toContain("-v1.webp");
    expect(screen.queryByRole("button", { name: "Next artwork" })).toBeNull();
  });

  it("works with unavailable session storage and treats a new session as incomplete", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    render(<Exhibition />);
    start(); await reveal();
    expect(screen.getByRole("button", { name: "Follow the White Rabbit" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Browse artworks" })).toBeNull();
  });

  it("loads decorative directory thumbnails lazily and reveals the rabbit immediately on revisited final photo", async () => {
    restoreCompletedVisit();
    openDock();
    const thumbnail = screen.getByRole("button", { name: "View artwork 1" }).querySelector("img");
    expect(thumbnail?.getAttribute("loading")).toBe("lazy");
    expect(thumbnail?.getAttribute("alt")).toBe("");
    selectFromGallery(artworks.length);
    await loadPhoto(artworks.length - 1);
    const rabbit = screen.getByRole("button", { name: "Follow the White Rabbit" });
    expect(rabbit).toBeTruthy();
    expect(screen.getByRole("button", { name: "Browse artworks" })).toBeTruthy();
    fireEvent.click(rabbit);
    await advance(RABBIT_EXIT_MS);
    expect(screen.getByRole("heading", { name: "END" })).toBeTruthy();
  });

  it("handles image load failures without trapping the visitor and allows retry or continuing", async () => {
    render(<Exhibition />);
    start();
    await act(async () => {
      fireEvent.error(screen.getByAltText(artworks[0].alt));
    });
    expect(screen.getByRole("alert").textContent).toContain("影像暂时未能显影");
    expect(screen.getByRole("button", { name: "Follow the White Rabbit" })).toBeTruthy();

    // Retry remounts the image cleanly
    fireEvent.click(screen.getByRole("button", { name: "重新加载" }));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByAltText(artworks[0].alt)).toBeTruthy();

    // Failing again still allows advancing via the White Rabbit
    await act(async () => {
      fireEvent.error(screen.getByAltText(artworks[0].alt));
    });
    fireEvent.click(screen.getByRole("button", { name: "Follow the White Rabbit" }));
    await advance(RABBIT_EXIT_MS);
    expect(screen.getByAltText(artworks[1].alt)).toBeTruthy();
  });

  it("offers a commemorative transit ticket on END with longest-pause highlight and keyboard dismissal", async () => {
    render(<Exhibition />);
    start();
    for (let index = 0; index < artworks.length; index++) {
      await reveal(index);
      if (index === 2) {
        await advance(9000);
      }
      fireEvent.click(screen.getByRole("button", { name: "Follow the White Rabbit" }));
      await advance(RABBIT_EXIT_MS);
    }
    expect(screen.getByRole("heading", { name: "END" })).toBeTruthy();

    const ticketTrigger = screen.getByRole("button", { name: /领取观展车票/ });
    fireEvent.click(ticketTrigger);
    const dialog = screen.getByRole("dialog", { name: "Follow the white rabbit" });
    expect(dialog.textContent).toContain("TRANSIT PASS");
    expect(dialog.textContent).toContain(artworks[2].title);
    expect(screen.getByRole("button", { name: "保存车票图片" })).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(ticketTrigger);
  });

  it("supports opening transit ticket from the gallery dock and zooming revisited photographs", async () => {
    restoreCompletedVisit();
    openDock();
    selectFromGallery(5);
    await loadPhoto(4);

    // Zoom into revisited photograph
    const zoomTrigger = screen.getByRole("button", { name: "放大查看作品 05" });
    fireEvent.click(zoomTrigger);
    expect(screen.getByRole("dialog", { name: artworks[4].title })).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(zoomTrigger);

    // Reopen transit ticket directly from the dock header while on artwork 05
    openDock();
    fireEvent.click(screen.getByRole("button", { name: /观展车票/ }));
    expect(screen.getByRole("dialog", { name: "Follow the white rabbit" })).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Browse artworks" }));
  });
});
