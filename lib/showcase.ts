export type Mode = 0 | 1 | 2;

export type ShowcaseState = {
  mode: Mode;
  choice: number;
  device: "" | "wide" | "phone";
  tab: number;
  look: number;
  mood: number;
  voice: number;
  decision: number;
  paid: boolean;
  task: boolean;
  proof: boolean;
  keep: boolean;
  later: boolean;
  watch: boolean;
  folded: boolean;
  overlay: "" | "picker" | "search" | "portrait" | "daySheet" | "menuSheet" | "whoSheet";
  added: boolean;
  large: boolean;
  railPane: 0 | 1;
  lastDone: "" | "task" | "proof";
  galleryMood: number;
  galleryLook: number;
};

const serverState: ShowcaseState = {
  mode: 1,
  choice: 0,
  device: "",
  tab: 0,
  look: 0,
  mood: 1,
  voice: 0,
  decision: 0,
  paid: true,
  task: false,
  proof: false,
  keep: true,
  later: false,
  watch: false,
  folded: false,
  overlay: "",
  added: false,
  large: false,
  railPane: 0,
  lastDone: "",
  galleryMood: 1,
  galleryLook: 0,
};

let state: ShowcaseState = serverState;
let booted = false;
const listeners = new Set<() => void>();

function boot(): void {
  if (booted || typeof window === "undefined") return;
  booted = true;
  const demo = new URLSearchParams(window.location.search).get("demo") || "";
  let mode: Mode = 1;
  let choice = 0;
  if (demo === "persona") {
    mode = 2;
    choice = 1;
  } else if (demo === "done") {
    mode = 0;
    choice = 2;
  } else if (demo === "schedule") {
    mode = 0;
    choice = 0;
  }
  state = {
    ...serverState,
    mode,
    choice,
    look: mode === 2 ? choice : 0,
    decision: mode === 0 ? choice : 0,
  };
}

function commit(next: ShowcaseState): void {
  state = next;
  listeners.forEach((listener) => listener());
}

function withChoice(next: ShowcaseState): ShowcaseState {
  if (next.mode === 0) return { ...next, choice: next.decision };
  if (next.mode === 2) return { ...next, choice: next.look };
  return next;
}

export function subscribeShowcase(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getShowcase(): ShowcaseState {
  boot();
  return state;
}

export function getServerShowcase(): ShowcaseState {
  return serverState;
}

export const showcaseScroll = { panel: [0, 0] as [number, number], chat: 0 };

export function rememberShowcaseScroll(root: ParentNode | null): void {
  if (!root) return;
  const chat = root.querySelector<HTMLElement>(".main4 .chat");
  if (chat) showcaseScroll.chat = chat.scrollTop;
  const list = root.querySelector<HTMLElement>(".railPanel:not([hidden]) .railScroll");
  if (list) showcaseScroll.panel[state.railPane] = list.scrollTop;
}

export function applyShowcaseDom(root: ParentNode | null): void {
  if (!root) return;
  const chat = root.querySelector<HTMLElement>(".main4 .chat");
  if (chat) chat.scrollTop = showcaseScroll.chat;
  const region = root.querySelector<HTMLElement>(".railPanel:not([hidden]) .railScroll");
  if (region) region.scrollTop = showcaseScroll.panel[state.railPane];
  root.querySelectorAll<HTMLElement>(".app > :not(.scrim)").forEach((element) => {
    element.inert = Boolean(state.overlay);
  });
}

function resetShowcaseScroll(): void {
  showcaseScroll.panel = [0, 0];
  showcaseScroll.chat = 0;
}

export function spentAmount(current: ShowcaseState): number {
  return 2172 + (current.paid ? 68 : 0) + (current.watch ? 25 : 0);
}

export function budgetLabel(current: ShowcaseState): string {
  return "HK$" + (6000 - spentAmount(current)).toLocaleString("en-US");
}

export function setShowcaseMode(mode: Mode): void {
  boot();
  const choice = mode === 0 ? state.decision : mode === 2 ? state.look : 0;
  commit({ ...state, mode, choice });
}

export function chooseShowcase(choice: number): void {
  boot();
  if (state.mode === 0) {
    const mood = [1, 2, 0][choice] ?? 1;
    commit({ ...state, choice, decision: choice, mood, tab: 0 });
  } else if (state.mode === 2) commit({ ...state, choice, look: choice });
  else commit({ ...state, choice, paid: true, tab: 3 });
}

export function setShowcasePane(pane: 0 | 1): void {
  boot();
  commit({ ...state, railPane: pane });
}

export function setShowcaseDevice(device: ShowcaseState["device"]): void {
  boot();
  commit({ ...state, device, overlay: "", large: false });
}

export function toggleShowcaseZoom(): void {
  boot();
  commit({ ...state, large: !state.large });
}

export function clearShowcaseOverlay(): void {
  boot();
  commit({ ...state, overlay: "" });
}

export function pressShowcase(action: string): void {
  boot();
  const index = Number(action.slice(-1));
  const previous = state.overlay;
  let next: ShowcaseState = { ...state, overlay: "" };
  if (action === "daySheet" || action === "menuSheet" || action === "whoSheet") next.overlay = action;
  else if (action === "portrait") {
    next.overlay = "portrait";
    next.galleryMood = state.mood;
    next.galleryLook = state.look;
  } else if (action.startsWith("peek")) {
    next.galleryMood = index;
    next.overlay = "portrait";
  } else if (action.startsWith("skin")) {
    next.galleryLook = index;
    next.overlay = "portrait";
  } else if (action.startsWith("tab")) {
    next.tab = index;
    if (index === 5) next.added = true;
  } else if (action.startsWith("look")) next.look = index;
  else if (action.startsWith("voice")) next.voice = index;
  else if (action.startsWith("mood")) next.mood = index;
  else if (action === "task" || action === "proof") {
    if (action === "task") next.task = !state.task;
    else next.proof = !state.proof;
    const done = action === "task" ? next.task : next.proof;
    next.lastDone = done ? action : "";
    if (previous === "daySheet") next.overlay = "daySheet";
  } else if (action === "restoreTask") {
    if (state.lastDone === "task") next.task = false;
    else if (state.lastDone === "proof") next.proof = false;
    next.lastDone = "";
    if (previous === "daySheet") next.overlay = "daySheet";
  } else if (action === "memory") next.keep = !state.keep;
  else if (action === "later") next.later = !state.later;
  else if (action === "paid") {
    next.paid = true;
    next.tab = 3;
  } else if (action === "watch") {
    if (state.watch) {
      next.watch = false;
      next.paid = false;
      if (state.mode === 1) next.choice = 0;
    } else next.watch = true;
  } else if (action === "fold") next.folded = !state.folded;
  else if (action === "picker" || action === "search") next.overlay = action;
  else if (action === "yes") {
    next.decision = 2;
    next.mood = 0;
  } else if (action === "no") {
    next.decision = 1;
    next.mood = 2;
  } else if (action === "again") {
    next.mood = 1;
    next.decision = 0;
    next.tab = 0;
  } else if (action === "reset") {
    resetShowcaseScroll();
    next = {
      ...next,
      railPane: 0,
      lastDone: "",
      mood: 1,
      decision: 0,
      tab: 0,
      keep: true,
      paid: true,
      task: false,
      proof: false,
      later: false,
      watch: false,
      added: false,
      folded: false,
      galleryMood: 1,
      galleryLook: 0,
    };
  } else if (action === "close") next.overlay = "";
  commit(withChoice(next));
}
