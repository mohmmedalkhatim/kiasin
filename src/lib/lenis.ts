import Lenis from "lenis";

if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

export const lenis = new Lenis({
  // Let inner scroll areas (editor page, kanban columns, sheets) scroll natively
  allowNestedScroll: true,
});
