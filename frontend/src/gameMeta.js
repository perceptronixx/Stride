export const PRIORITY_XP = { 1: 55, 2: 40, 3: 28, 4: 18, 5: 12 };
export const PRIORITY_LABEL = { 1: "P1 first", 2: "P2 high", 3: "P3 mid", 4: "P4 low", 5: "P5 later" };

export function todayIso() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

export function xpHint(priority) {
  return `${PRIORITY_XP[priority] || 20}+ XP`;
}
