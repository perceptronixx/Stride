export function todayInZone(timeZone = "Asia/Kolkata") {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function nowTimeInZone(timeZone = "Asia/Kolkata") {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
}

export function addDays(isoDate, days) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function minutesUntilDue(dueTime, timeZone) {
  if (!dueTime) return null;
  const [hh, mm] = dueTime.split(":").map(Number);
  const now = nowTimeInZone(timeZone);
  const [nh, nm] = now.split(":").map(Number);
  return hh * 60 + mm - (nh * 60 + nm);
}
