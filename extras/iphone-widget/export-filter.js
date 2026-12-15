// Brimline iPhone widget: turns `brimline status --json` into the small file the widget reads.
//
// Run by export.sh through `osascript -l JavaScript` (always on macOS, nothing to install):
//   osascript -l JavaScript export-filter.js <status.json> <settings.json> <output.json>
//
// The output goes to iCloud Drive, so it keeps only what the widget draws: no id, no folder, no
// source path (they carry the name of the macOS account), no organization. Hidden accounts are left out.
// The name of an account is the label given in Brimline's settings, else its address.

var PALETTE = [
  ["#7445D6", "#B48CFF"], // providerClaude
  ["#1C68C9", "#62AEF5"], // providerChatgpt
  ["#B03A86", "#F08BCB"], // providerGemini
  ["#5E7A12", "#B3CC5C"], // providerGrok
  ["#15191D", "#ECEFF2"], // providerCursor
  ["#1B6B4C", "#5CCB98"], // accountPine
  ["#8C7400", "#F4D63A"], // accountGold
  ["#1D3270", "#B9CAFE"], // accountNavy
  ["#703821", "#CA9678"], // accountCocoa
  ["#7A6A96", "#E9C6F6"], // accountLilac
];
var PROVIDER_SLOT = { claude: 0, chatgpt: 1, gemini: 2, grok: 3, cursor: 4 };
var PROVIDER_NAME = { claude: "Claude", chatgpt: "ChatGPT", gemini: "Gemini", grok: "Grok", cursor: "Cursor" };
var KINDS = ["session", "weekly", "model", "daily", "monthly", "period"];

function text(value, max) {
  if (typeof value !== "string") return null;
  var t = value.replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, "").trim();
  return t.length === 0 ? null : t.slice(0, max);
}

function number(value) {
  return typeof value === "number" && isFinite(value) ? value : null;
}

// The color Brimline's settings give the account, else the color of its provider, else a free slot.
function colorFor(account, settings, usedSlots) {
  var stored = settings && settings.accountColors ? settings.accountColors[account.id] : null;
  if (stored && typeof stored.slot === "number" && PALETTE[stored.slot]) {
    return { light: PALETTE[stored.slot][0], dark: PALETTE[stored.slot][1] };
  }
  if (stored && typeof stored.hex === "string" && /^#?[0-9A-Fa-f]{6}$/.test(stored.hex)) {
    var hex = "#" + stored.hex.replace("#", "").toUpperCase();
    return { light: hex, dark: hex };
  }
  var own = PROVIDER_SLOT[account.provider];
  var slot = own !== undefined && !usedSlots[own] ? own : [5, 6, 7, 8, 9, 0, 1, 2, 3, 4].filter(function (s) { return !usedSlots[s]; })[0];
  if (slot === undefined) slot = 0;
  usedSlots[slot] = true;
  return { light: PALETTE[slot][0], dark: PALETTE[slot][1] };
}

function shape(status, settings, now) {
  var accounts = Array.isArray(status && status.accounts) ? status.accounts : [];
  var usedSlots = {};
  if (settings && settings.accountColors) {
    Object.keys(settings.accountColors).forEach(function (id) {
      var c = settings.accountColors[id];
      if (c && typeof c.slot === "number") usedSlots[c.slot] = true;
    });
  }
  var out = [];
  accounts.forEach(function (a) {
    if (!a || a.hidden === true) return;
    var provider = PROVIDER_NAME[a.provider] ? a.provider : null;
    if (!provider) return;
    var limits = (Array.isArray(a.limits) ? a.limits : []).filter(function (l) {
      return l && KINDS.indexOf(l.kind) >= 0;
    }).map(function (l) {
      var p = number(l.current_percent);
      if (p === null) p = number(l.percent);
      return {
        kind: l.kind,
        model: text(l.model, 64),
        label: text(l.label, 64),
        window_seconds: number(l.window_seconds),
        percent: p === null ? null : Math.max(0, Math.min(100, Math.round(p))),
        resets_at: text(l.resets_at, 40),
      };
    });
    out.push({
      provider: provider,
      name: text(a.label, 64) || text(a.email, 200) || PROVIDER_NAME[provider],
      email: text(a.email, 200),
      status: text(a.status, 32) || "unavailable",
      stale: a.stale === true,
      fetched_at: text(a.fetched_at, 40),
      message: text(a.message, 160),
      color: colorFor(a, settings, usedSlots),
      limits: limits,
    });
  });
  return {
    schema_version: 1,
    exported_at: now.toISOString(),
    generated_at: text(status && status.generated_at, 40),
    accounts: out,
  };
}

if (typeof module !== "undefined") {
  module.exports = { shape: shape };
}

// eslint-disable-next-line no-unused-vars
function run(argv) {
  ObjC.import("Foundation");
  function read(path) {
    var s = $.NSString.stringWithContentsOfFileEncodingError(path, $.NSUTF8StringEncoding, null);
    return s.isNil() ? null : ObjC.unwrap(s);
  }
  var statusText = read(argv[0]);
  if (statusText === null) throw new Error("Cannot read " + argv[0]);
  var settings = null;
  var settingsText = read(argv[1]);
  if (settingsText !== null) {
    try { settings = JSON.parse(settingsText); } catch (e) { settings = null; }
  }
  var result = JSON.stringify(shape(JSON.parse(statusText), settings, new Date()), null, 1);
  var ok = $.NSString.alloc.initWithUTF8String(result).writeToFileAtomicallyEncodingError(argv[2], true, $.NSUTF8StringEncoding, null);
  if (!ok) throw new Error("Cannot write " + argv[2]);
  return "";
}
