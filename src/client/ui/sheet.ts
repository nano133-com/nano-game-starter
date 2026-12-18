// One sheet (a <dialog>) for the looks, the sign-in and the pay screen. It traps focus, Escape closes it,
// and on a phone it rises from the bottom. A controller moves through it, and its B closes it (`sheetOpened`); while the controller is the last
// input, a line at the bottom says so (`padHint`: B's picture and "Back").

import { padHint, sheetOpened } from "@nano133/nanoterra/input";
import { h } from "./dom";

export class Sheet {
  readonly dialog: HTMLDialogElement;
  private readonly title: HTMLElement;
  private readonly body: HTMLElement;
  private cleanups: (() => void)[] = [];
  private padDone = () => {};
  onOpenChange: (open: boolean) => void = () => {};

  constructor(root: HTMLElement) {
    this.title = h("h2", { id: "sheet-title" });
    this.body = h("div", { class: "sheet-body" });
    const close = h("button", { class: "btn btn-ghost sheet-close", type: "button", "aria-label": "Close", onclick: () => this.close() }, "Close");
    const back = padHint("East", "Back");
    back.classList.add("sheet-pad");
    this.dialog = h("dialog", { class: "sheet", "aria-labelledby": "sheet-title" }, h("div", { class: "sheet-head" }, this.title, close), this.body, back);
    this.dialog.addEventListener("close", () => this.closed());
    // Escape closes the dialog before its `close` event: the controller's list must not hold a hidden sheet in between.
    this.dialog.addEventListener("cancel", () => this.padDone());
    this.dialog.addEventListener("click", (e) => {
      if (e.target === this.dialog) this.close();
    });
    root.append(this.dialog);
  }

  /** Shows `content` under `title`. `cleanup` runs when the sheet closes or shows something else. */
  show(title: string, content: Node, cleanup?: () => void) {
    this.runCleanups();
    if (cleanup) this.cleanups.push(cleanup);
    this.title.textContent = title;
    this.body.replaceChildren(content);
    if (!this.dialog.open) {
      this.dialog.showModal();
      this.padDone = sheetOpened({ root: this.dialog, back: () => this.close() });
      this.onOpenChange(true);
    }
    this.body.scrollTop = 0;
  }

  onClose(fn: () => void) {
    this.cleanups.push(fn);
  }

  get open() {
    return this.dialog.open;
  }

  close() {
    if (!this.dialog.open) return;
    // Before the dialog goes: its `close` event comes a task later, and a controller read in between would find a hidden sheet.
    this.padDone();
    this.dialog.close();
  }

  private runCleanups() {
    const list = this.cleanups;
    this.cleanups = [];
    for (const fn of list) fn();
  }

  private closed() {
    this.padDone();
    this.runCleanups();
    this.onOpenChange(false);
  }
}
