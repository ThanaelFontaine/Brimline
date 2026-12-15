// Brimline iPhone widget, for the Scriptable app (large widget).
//
// One line per account, as in Brimline's window: its color, its name, the 5 h session and the week, each with a
// gauge and its percentage, and under it when the tightest limit resets. Reads brimline-widget.json, written to
// Scriptable's iCloud Drive folder by extras/iphone-widget/export.sh on the Mac. Reads nothing else, sends nothing.
//
// Setup: extras/iphone-widget/README.md.

const FILE = "brimline-widget.json";
const FR = Device.language().startsWith("fr");
const t = (en, fr) => (FR ? fr : en);

// design/tokens.json, light then dark.
const C = {
  bg: Color.dynamic(new Color("#F5F6F7"), new Color("#111315")),
  text: Color.dynamic(new Color("#15191D"), new Color("#ECEFF2")),
  text2: Color.dynamic(new Color("#56606A"), new Color("#9BA5AF")),
  track: Color.dynamic(new Color("#E7EAED"), new Color("#2B3035")),
  ok: Color.dynamic(new Color("#127A82"), new Color("#3BBDC2")),
  warn: Color.dynamic(new Color("#9A5800"), new Color("#EFA63A")),
  crit: Color.dynamic(new Color("#C0302B"), new Color("#FF6F64")),
  muted: Color.dynamic(new Color("#56606A", 0.55), new Color("#9BA5AF", 0.55)),
};

const STATUS = {
  ok: t("Up to date", "À jour"),
  expired: t("Session expired", "Session expirée"),
  reconnect: t("Sign in again", "À reconnecter"),
  unavailable: t("Unavailable", "Indisponible"),
  signed_out: t("Not signed in", "Pas connecté"),
  pending: t("Not read yet", "Pas encore lu"),
  not_readable: t("Not readable", "Non lisible"),
  format_changed: t("Format changed", "Format modifié"),
};
const PROVIDER = { claude: "Claude", chatgpt: "ChatGPT", gemini: "Gemini", grok: "Grok", cursor: "Cursor" };

// Sizes of the large widget (points).
const PAD = 14;
const BAR_W = 46;
const PCT_W = 34;
const COL_W = BAR_W + 4 + PCT_W;

// ---------------------------------------------------------------------------------------------- data

async function load() {
  let fm;
  try {
    fm = FileManager.iCloud();
  } catch (e) {
    return { error: t("iCloud Drive is off for Scriptable.", "iCloud Drive est coupé pour Scriptable.") };
  }
  const path = fm.joinPath(fm.documentsDirectory(), FILE);
  if (!fm.fileExists(path)) {
    return { error: t("No numbers yet: run export.sh on the Mac.", "Pas encore de chiffres : lance export.sh sur le Mac.") };
  }
  if (!fm.isFileDownloaded(path)) await fm.downloadFileFromiCloud(path);
  try {
    return { data: JSON.parse(fm.readString(path)) };
  } catch (e) {
    return { error: t("The file of numbers cannot be read.", "Le fichier des chiffres est illisible.") };
  }
}

// ---------------------------------------------------------------------------------------------- texts

function duration(seconds) {
  const total = Math.ceil(Math.max(0, seconds) / 60);
  if (total < 1) return t("less than a minute", "moins d'une minute");
  if (total < 60) return `${total} min`;
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const minutes = total % 60;
  if (days > 0) return hours > 0 ? `${days} ${t("d", "j")} ${hours} h` : `${days} ${t("d", "j")}`;
  return minutes > 0 ? `${hours} h ${String(minutes).padStart(2, "0")}` : `${hours} h`;
}

function clock(date, withDay) {
  const f = new DateFormatter();
  f.locale = FR ? "fr_FR" : "en_US";
  f.dateFormat = withDay ? "EEE HH:mm" : "HH:mm";
  return f.string(date);
}

function reset(iso, now) {
  if (!iso) return null;
  const at = new Date(iso);
  const left = (at - now) / 1000;
  if (!(left > 0)) return t("has reset", "remis à zéro");
  return `${t("resets in", "repart dans")} ${duration(left)} (${clock(at, left >= 86400)})`;
}

function age(seconds) {
  return FR ? `il y a ${duration(seconds)}` : `${duration(seconds)} ago`;
}

function limitName(l) {
  switch (l.kind) {
    case "session": return t("5 h session", "Session 5 h");
    case "weekly": return t("Week", "Semaine");
    case "model": return l.label || `${t("Week", "Semaine")} · ${l.model || "?"}`;
    case "daily": return t("Day", "Jour");
    case "monthly": return t("Month", "Mois");
    default: return l.label || t("Period", "Période");
  }
}

// ---------------------------------------------------------------------------------------------- limits

function percentNow(l, now) {
  if (l.percent === null || l.percent === undefined) return null;
  if (l.resets_at && new Date(l.resets_at) <= now) return 0;
  return l.percent;
}

function highest(list, now) {
  return list.reduce((best, l) => (best === null || (percentNow(l, now) ?? -1) > (percentNow(best, now) ?? -1) ? l : best), null);
}

// The two columns: the short window (5 h session, else the day), the long one (week, else the tightest model week,
// else the month, else another period).
function columns(account, now) {
  const by = (kind) => account.limits.filter((l) => l.kind === kind);
  const short = by("session")[0] || by("daily")[0] || null;
  const long = by("weekly")[0] || highest(by("model"), now) || by("monthly")[0] || highest(by("period"), now) || null;
  return [short, long];
}

function gaugeColor(p) {
  if (p >= 90) return C.crit;
  if (p >= 70) return C.warn;
  return C.ok;
}

// ---------------------------------------------------------------------------------------------- drawing

function addGauge(row, limit, now, muted) {
  const col = row.addStack();
  col.size = new Size(COL_W, 14);
  col.centerAlignContent();
  const p = limit ? percentNow(limit, now) : null;

  const track = col.addStack();
  track.size = new Size(BAR_W, 5);
  track.cornerRadius = 2.5;
  track.backgroundColor = C.track;
  if (p !== null && p > 0) {
    const fill = track.addStack();
    fill.size = new Size(Math.max(5, (BAR_W * p) / 100), 5);
    fill.cornerRadius = 2.5;
    fill.backgroundColor = muted ? C.muted : gaugeColor(p);
  }
  track.addSpacer();

  col.addSpacer(4);
  const pct = col.addStack();
  pct.size = new Size(PCT_W, 14);
  pct.addSpacer();
  const label = pct.addText(p === null ? "·" : FR ? `${p} %` : `${p}%`);
  label.font = Font.semiboldSystemFont(12);
  label.textColor = muted || p === null ? C.text2 : p >= 90 ? C.crit : C.text;
  label.minimumScaleFactor = 0.8;
  label.lineLimit = 1;
}

function detail(account, cols, now) {
  const bits = [];
  if (account.provider !== "claude" && account.name !== PROVIDER[account.provider]) bits.push(PROVIDER[account.provider]);
  if (account.status !== "ok") {
    bits.push(STATUS[account.status] || account.status);
  } else if (account.limits.length === 0) {
    bits.push(account.message || t("No limit to show", "Aucune limite à montrer"));
  } else {
    const shown = cols.filter(Boolean);
    const tight = highest(shown.length ? shown : account.limits, now);
    if (account.stale && account.fetched_at) bits.push(t("value from ", "valeur d'") + age((now - new Date(account.fetched_at)) / 1000));
    const r = tight ? reset(tight.resets_at, now) : null;
    if (tight) bits.push(r ? `${limitName(tight)} ${r}` : limitName(tight));
  }
  return bits.join(" · ");
}

function addAccount(list, account, now, compact) {
  const muted = account.status !== "ok" || account.stale;
  const cols = columns(account, now);

  const row = list.addStack();
  row.centerAlignContent();
  const dot = row.addStack();
  dot.size = new Size(8, 8);
  dot.cornerRadius = 4;
  dot.backgroundColor = Color.dynamic(new Color(account.color.light), new Color(account.color.dark));
  row.addSpacer(6);
  const name = row.addText(account.name);
  name.font = Font.semiboldSystemFont(13);
  name.textColor = C.text;
  name.lineLimit = 1;
  name.minimumScaleFactor = 0.75;
  row.addSpacer();
  addGauge(row, cols[0], now, muted);
  row.addSpacer(8);
  addGauge(row, cols[1], now, muted);

  if (!compact) {
    const sub = list.addStack();
    sub.addSpacer(14);
    const text = sub.addText(detail(account, cols, now));
    text.font = Font.systemFont(10.5);
    text.textColor = C.text2;
    text.lineLimit = 1;
    text.minimumScaleFactor = 0.85;
    sub.addSpacer();
  }
}

function addHeader(w, data, now) {
  const head = w.addStack();
  head.centerAlignContent();
  const title = head.addText("Brimline");
  title.font = Font.semiboldSystemFont(14);
  title.textColor = C.text;
  head.addSpacer(6);
  const exported = data && data.exported_at ? new Date(data.exported_at) : null;
  if (exported) {
    const old = (now - exported) / 1000;
    const when = head.addText(old > 1800 ? `Mac ${age(old)}` : clock(exported, false));
    when.font = Font.systemFont(11);
    when.textColor = old > 1800 ? C.warn : C.text2;
  }
  head.addSpacer();
  for (const [i, name] of [t("5 h", "5 h"), t("Week", "Semaine")].entries()) {
    if (i > 0) head.addSpacer(8);
    const col = head.addStack();
    col.size = new Size(COL_W, 14);
    col.addSpacer();
    const label = col.addText(name);
    label.font = Font.mediumSystemFont(11);
    label.textColor = C.text2;
  }
}

function build(result) {
  const now = new Date();
  const w = new ListWidget();
  w.backgroundColor = C.bg;
  w.setPadding(PAD, PAD, PAD, PAD);
  w.url = "scriptable:///run/" + encodeURIComponent(Script.name());
  w.refreshAfterDate = new Date(now.getTime() + 5 * 60 * 1000);

  addHeader(w, result.data, now);
  w.addSpacer(10);

  if (result.error) {
    const e = w.addText(result.error);
    e.font = Font.systemFont(13);
    e.textColor = C.text2;
    w.addSpacer();
    return w;
  }

  const accounts = result.data.accounts || [];
  if (accounts.length === 0) {
    const e = w.addText(t("No account to show.", "Aucun compte à montrer."));
    e.font = Font.systemFont(13);
    e.textColor = C.text2;
    w.addSpacer();
    return w;
  }

  const compact = accounts.length > 7;
  const max = compact ? 12 : 7;
  const shown = accounts.slice(0, max);
  const list = w.addStack();
  list.layoutVertically();
  list.spacing = compact ? 7 : 3;
  shown.forEach((a, i) => {
    if (i > 0 && !compact) list.addSpacer(5);
    addAccount(list, a, now, compact);
  });
  if (accounts.length > max) {
    list.addSpacer(4);
    const more = list.addText(t(`and ${accounts.length - max} more`, `et ${accounts.length - max} de plus`));
    more.font = Font.systemFont(10.5);
    more.textColor = C.text2;
  }
  w.addSpacer();
  return w;
}

const widget = build(await load());
if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  await widget.presentLarge();
}
Script.complete();
