(() => {
  "use strict";

  const CFG = window.WALLET_CONFIG || {};
  const root = document.getElementById("app");
  const toastEl = document.getElementById("toast");
  const SVGNS = "http://www.w3.org/2000/svg";
  const TABLES = ["accounts", "categories", "transactions", "rules", "settings", "people", "loan_entries"];
  const COLS = {
    accounts: ["id", "user_id", "name", "currency", "kind", "opening_balance", "sort", "archived", "enc", "deleted_at"],
    categories: ["id", "user_id", "name", "kind", "bucket", "color", "budget", "sort", "enc", "deleted_at"],
    transactions: ["id", "user_id", "kind", "amount", "currency", "rate", "account_id", "to_account_id", "to_amount", "category_id", "note", "occurred_on", "rule_id", "receipt", "enc", "deleted_at"],
    rules: ["id", "user_id", "kind", "amount", "currency", "account_id", "category_id", "note", "day", "next_on", "active", "remind", "enc", "deleted_at"],
    settings: ["id", "user_id", "data", "enc", "deleted_at"],
    people: ["id", "user_id", "name", "direction", "currency", "phone", "share_token", "sort", "enc", "senc", "deleted_at"],
    loan_entries: ["id", "user_id", "person_id", "amount", "note", "occurred_on", "enc", "senc", "deleted_at"]
  };
  const DEFAULTS = { sort: 0, archived: false, active: true, opening_balance: 0, color: "#5b7083", data: {} };
  const ID_RE = /^[A-Za-z0-9_:@.\-]{1,160}$/;
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const COLORS = ["#2e9e6b", "#3b7dd8", "#7a5cd6", "#d9a521", "#d9622b", "#d6455d", "#c2508f", "#1f9bb0", "#8a9a2b", "#5f6ad1", "#b5793a", "#5b7083"];
  const P_EMOJI = ["😎", "🦁", "🐻", "🦊", "🐼", "🌸", "⚽", "🎮", "☕", "🍕", "✈️", "💼", "🏠", "👑"];
  const pColor = (p, i = 0) => COLORS[(Number.isInteger(p.color) && p.color >= 0 && p.color < COLORS.length ? p.color : (p.sort || i)) % COLORS.length];
  const pMark = p => typeof p.emoji === "string" && P_EMOJI.includes(p.emoji) ? p.emoji : String(p.name || "?").trim().charAt(0).toUpperCase();
  const BUCKET_COLORS = ["#2f74c9", "#c14a87", "#b8892a", "#2e9e6b", "#7a5cd6", "#d9622b", "#1f9bb0", "#5b7083"];
  const BUCKET_ID = /^[a-z0-9_-]{1,40}$/;
  const DEFAULT_BUCKETS = [
    { id: "needs", name: "Needs", pct: 50, color: "#2f74c9", save: false },
    { id: "wants", name: "Wants", pct: 30, color: "#c14a87", save: false },
    { id: "savings", name: "Savings", pct: 20, color: "#b8892a", save: true }
  ];
  const HOLD_TYPES = ["gold", "silver", "crypto", "stock", "other"];
  const CRYPTOS = [["bitcoin", "BTC", "Bitcoin"], ["ethereum", "ETH", "Ethereum"], ["tether", "USDT", "Tether"], ["binancecoin", "BNB", "BNB"], ["solana", "SOL", "Solana"], ["ripple", "XRP", "XRP"], ["usd-coin", "USDC", "USD Coin"], ["dogecoin", "DOGE", "Dogecoin"], ["cardano", "ADA", "Cardano"], ["tron", "TRX", "TRON"], ["the-open-network", "TON", "Toncoin"], ["avalanche-2", "AVAX", "Avalanche"], ["polkadot", "DOT", "Polkadot"], ["chainlink", "LINK", "Chainlink"], ["litecoin", "LTC", "Litecoin"], ["shiba-inu", "SHIB", "Shiba Inu"], ["bitcoin-cash", "BCH", "Bitcoin Cash"], ["stellar", "XLM", "Stellar"], ["monero", "XMR", "Monero"], ["pepe", "PEPE", "Pepe"]];
  const OZ_G = 31.1035;
  const HOLD_FORMS = {
    gold: [["lira", "coin", "Lira"], ["ounce", "ounce", "Ounce"], ["bar", "ingot", "Bar"], ["jewel", "ring", "Jewelry"], ["loose", "scale", "By weight"]],
    silver: [["coin", "coin", "Coins"], ["bar", "ingot", "Bar"], ["loose", "scale", "By weight"]]
  };
  const barSizes = list => list.map(g => [`b${String(g).replace(".", "-")}`, g === OZ_G ? "Bar 1 oz" : g >= 1000 ? `Bar ${g / 1000} kg` : `Bar ${g} g`, g, 24]);
  const HOLD_MODELS = {
    "gold:lira": [["sovereign", "English lira", 7.988, 22], ["local", "Lebanese lira", 8, 21], ["half-local", "Half Lebanese lira", 4, 21], ["quarter-local", "Quarter Lebanese lira", 2, 21], ["half-sovereign", "Half English lira", 3.994, 22], ["five-sovereign", "Five English liras", 39.94, 22], ["ottoman", "Ottoman lira (Rashadi)", 7.216, 22], ["local-rashadi", "Local Rashadi", 7.2, 21], ["lira-other", "Other lira", null, 22]],
    "gold:ounce": [["ounce-bar", "Ounce bar", OZ_G, 24], ["maple", "Maple Leaf", OZ_G, 24], ["britannia", "Britannia", OZ_G, 24], ["philharmonic", "Philharmonic", OZ_G, 24], ["kangaroo", "Kangaroo", OZ_G, 24], ["buffalo", "American Buffalo", OZ_G, 24], ["eagle", "American Eagle", 33.931, 22], ["krugerrand", "Krugerrand", 33.931, 22], ["ounce-other", "Other ounce", OZ_G, 24]],
    "gold:bar": [...barSizes([1, 2.5, 5, 10, 20, OZ_G, 50, 100, 250, 500, 1000]), ["tola", "Bar 10 tola", 116.638, 24], ["bar-other", "Other bar", null, 24]],
    "gold:jewel": [["ring", "Ring", null, 18], ["bracelet", "Bracelet", null, 21], ["necklace", "Necklace", null, 18], ["earrings", "Earrings", null, 18], ["pendant", "Pendant", null, 18], ["set", "Jewelry set", null, 18], ["jewel-other", "Other jewelry", null, 18]],
    "silver:coin": [["maple", "Maple Leaf", OZ_G, 24], ["eagle", "American Eagle", OZ_G, 24], ["britannia", "Britannia", OZ_G, 24], ["philharmonic", "Philharmonic", OZ_G, 24], ["kangaroo", "Kangaroo", OZ_G, 24], ["krugerrand", "Krugerrand", OZ_G, 24], ["coin-other", "Other coin", null, 24]],
    "silver:bar": [...barSizes([OZ_G, 50, 100, 250, 500, 1000, 5000]), ["bar-other", "Other bar", null, 24]]
  };
  const HOLD_BRANDS = ["Valcambi", "PAMP", "Argor-Heraeus", "Heraeus", "Metalor", "Umicore", "Credit Suisse", "Emirates Gold", "Istanbul Gold Refinery", "Nadir", "Perth Mint", "Royal Mint", "Royal Canadian Mint", "Rand Refinery"];
  const HOLD_CUSTODY = {
    crypto: ["Binance", "Bybit", "OKX", "Kraken", "Coinbase", "KuCoin", "Ledger", "Trezor", "Trust Wallet", "MetaMask"],
    stock: ["Amana", "Interactive Brokers", "eToro", "Saxo", "Swissquote", "XTB", "Trading 212", "Revolut"]
  };
  const HOLD_KINDS = [["land", "Land"], ["home", "House"], ["car", "Car"], ["watch", "Watch"], ["art", "Art"], ["business", "Business"], ["fund", "Fund or deposit"], ["something", "Something else"]];
  const HOLD_PHOTO_RE = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/;
  const HOLD_META = { gold: ["coin", "#c99a1c", "Gold"], silver: ["coin", "#8a97a6", "Silver"], crypto: ["chip", "#e8892b", "Crypto"], stock: ["chart", "#3b74d0", "Stock or ETF"], other: ["piggy", "#7a5cd6", "Other"] };
  const KIND_LABEL = { cash: "Cash", bank: "Bank", card: "Card", wallet: "E-wallet", savings: "Savings" };
  const KIND_ICON = { cash: "cash", bank: "bank", card: "card", wallet: "phone", savings: "piggy" };
  const DEFAULT_CATS = [
    ["groceries", "Groceries", "expense", "needs", "#2e9e6b"],
    ["home", "Rent & home", "expense", "needs", "#3b7dd8"],
    ["bills", "Bills & internet", "expense", "needs", "#7a5cd6"],
    ["generator", "Electricity & water", "expense", "needs", "#d9a521"],
    ["transport", "Fuel & transport", "expense", "needs", "#d9622b"],
    ["parking", "Parking", "expense", "needs", "#4f7cac"],
    ["health", "Health", "expense", "needs", "#d6455d"],
    ["care", "Personal care", "expense", "wants", "#8e5bb5"],
    ["eating", "Eating out & coffee", "expense", "wants", "#c2508f"],
    ["shopping", "Shopping", "expense", "wants", "#1f9bb0"],
    ["fun", "Going out & fun", "expense", "wants", "#8a9a2b"],
    ["subs", "Subscriptions", "expense", "wants", "#5f6ad1"],
    ["gifts", "Gifts & family", "expense", "wants", "#b5793a"],
    ["debt", "Loan repayments", "expense", "savings", "#5b7083"],
    ["salary", "Salary", "income", null, "#2e9e6b"],
    ["freelance", "Freelance & side work", "income", null, "#3b7dd8"],
    ["remit", "Family support & remittances", "income", null, "#0f8a6c"],
    ["giftsin", "Gifts received", "income", null, "#c2508f"],
    ["otherin", "Other income", "income", null, "#5b7083"]
  ];
  const VERSION = "3.141.0";
  const ICONS = {
    globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 9h17M3.5 15h17M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9c-2.4-2.5-3.6-5.5-3.6-9s1.2-6.5 3.6-9z",
    home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
    list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
    grid: "M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z",
    chart: "M3 3v18h18M7 15l4-4 3 3 6-6",
    cam: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
    chev: "M6 9l6 6 6-6",
    help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.3a2.5 2.5 0 0 1 4.8.8c0 1.7-2.4 2.1-2.4 3.6M12 17h.01",
    up: "M12 19V5M5 12l7-7 7 7",
    down: "M12 5v14M5 12l7 7 7-7",
    plan: "M12 3a9 9 0 1 0 9 9h-9zM15 2.6A9 9 0 0 1 21.4 9H15z",
    plus: "M12 5v14M5 12h14",
    gear: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4",
    bubble: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
    eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
    eyeOff: "M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6",
    back: "M15 18l-6-6 6-6",
    fwd: "M9 18l6-6-6-6",
    close: "M18 6 6 18M6 6l12 12",
    search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3",
    sync: "M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4",
    cloudOff: "M3 3l18 18M8 8a5 5 0 0 0-.5 9H17M20.6 15.7A4 4 0 0 0 17 10h-1.3A7 7 0 0 0 11 6.1",
    swap: "M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7",
    link: "M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1",
    people: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
    chat: "M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5z",
    cart: "M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20 8H6.2M9 20h.01M17 20h.01",
    wifi: "M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 9a15 15 0 0 1 20 0M12 19.5h.01",
    bolt: "M13 2 4 14h7l-1 8 9-12h-7z",
    car: "M5 17h14M6 17v2.5M18 17v2.5M4 13l2-6h12l2 6v4H4zM7.5 14h.01M16.5 14h.01",
    heart: "M20.8 5.6a5 5 0 0 0-7.6.6L12 7.4l-1.2-1.2a5 5 0 0 0-7.6 6.5L12 21l8.8-8.3a5 5 0 0 0 0-7.1z",
    cup: "M17 8h1a3 3 0 0 1 0 6h-1M3 8h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM7 2v3M11 2v3",
    bag: "M6 7h12l1 13H5zM9 7a3 3 0 0 1 6 0",
    star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
    gift: "M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9S10 4 7.5 4a2.5 2.5 0 0 0 0 5M12 9s2-5 4.5-5a2.5 2.5 0 0 1 0 5",
    share: "M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v8h14v-8",
    cash: "M2.5 6.5h19v11h-19zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 9.5v5M18 9.5v5",
    card: "M2.5 5.5h19v13h-19zM2.5 10h19M6.5 15h4",
    phone: "M7 2.5h10a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1zM10.5 18.5h3M9 7.5h6M9 11h6",
    piggy: "M4 11.5C4 8 7.6 5.5 11.5 5.5c1.6 0 3 .4 4.2 1L18 5v3.2c.9.8 1.5 1.8 1.8 2.8H21v3.5h-1.6a6 6 0 0 1-2.4 2.6V20h-3v-1.6a9 9 0 0 1-2.5.1V20h-3v-2.4C5.6 16.4 4 14.1 4 11.5zM15.5 10h.01M10 8.5h3",
    bank: "M3 21h18M5 21V10M19 21V10M9 21v-6M15 21v-6M2 10l10-6 10 6z",
    work: "M3 8h18v12H3zM8 8V5h8v3M3 13h18",
    laptop: "M4 5h16v11H4zM2 19h20",
    coin: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v10M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.6-.6-3-1.6",
    bell: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0",
    shield: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z",
    users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
    mail: "M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 7l9 6 9-6",
    lock: "M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zM8 11V7a4 4 0 0 1 8 0v4",
    pencil: "M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4",
    trash: "M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3",
    del: "M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1zM17 9l-5 6M12 9l5 6",
    check: "M5 12.5l4.5 4.5L19 7.5",
    minus: "M5 12h14",
    cal: "M3 9h18M8 3v4M16 3v4M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z",
    note: "M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16z",
    repeat: "M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3",
    sun: "M12 3v2M12 19v2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M3 12h2M19 12h2M5.6 18.4L7 17M17 7l1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z",
    cut: "M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12",
    park: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM10 17V7h3a3 3 0 0 1 0 6h-3",
    ounce: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z",
    ingot: "M7.5 7h9L20.5 17h-17zM9.5 12.5h5",
    ring: "M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM9.5 3h5l2 2.5L12 9 7.5 5.5z",
    scale: "M12 4v16M8 20h8M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z",
    gem: "M6 3h12l4 6-10 12L2 9zM2 9h20M12 21 8 9l4-6 4 6z",
    chip: "M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3M7 6h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM10 10h4v4h-4z",
    more: "M5 12h.01M12 12h.01M19 12h.01",
    user: "M20 21a8 8 0 0 0-16 0M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
    tag: "M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9zM7.5 7.5h.01",
    warn: "M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"
  };

  const S = {
    uid: null, email: "", session: null, offline: false,
    data: Object.fromEntries(TABLES.map(t => [t, new Map()])),
    last: {}, outbox: [], syncing: false, syncError: false, syncedAt: null,
    hidden: false, view: "home", month: null,
    filter: { q: "", kind: "all", account: null }, limit: 50,
    restore: null, armed: null
  };
  applyTheme();
  let sb = null;
  let renderQueued = false;
  const scheduleRender = () => {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => { renderQueued = false; render(); });
  };
  let shell = null;
  let ver = 0;
  const memo = new Map();

  const I18N = window.WALLET_I18N || { words: {}, patterns: [] };
  const LANGS = { en: "English", fr: "Français", ar: "العربية" };
  let LANG = (() => { try { const v = localStorage.getItem("wallet:lang"); return LANGS[v] ? v : "en"; } catch { return "en"; } })();
  const PATTERNS = I18N.patterns.map(([re, fr, ar]) => [new RegExp(re), fr, ar]);
  const trCache = new Map();
  const trBase = str => {
    if (LANG === "en" || typeof str !== "string" || !str) return str;
    const i = LANG === "fr" ? 0 : 1;
    const w = I18N.words[str];
    if (w) return w[i];
    if (trCache.has(str)) return trCache.get(str);
    let out = str;
    let hit = false;
    for (const [re, fr, ar] of PATTERNS) {
      const m = str.match(re);
      if (m) { out = (i === 0 ? fr : ar).replace(/\$(\d)/g, (_, n) => i === 1 ? `\u2068${tr(m[Number(n)])}\u2069` : tr(m[Number(n)])); hit = true; break; }
    }
    if (!hit && str.length < 400) {
      for (const sep of [" · ", ", "]) {
        if (!str.includes(sep)) continue;
        const parts = str.split(sep);
        const done = parts.map(tr);
        if (done.some((d, k) => d !== parts[k])) { out = done.join(LANG === "ar" && sep === ", " ? "، " : sep); break; }
      }
    }
    if (trCache.size > 500) trCache.clear();
    trCache.set(str, out);
    return out;
  };
  const PERIOD_SAYS = [/^(this month|This month|Biggest this month|so far this month|Over budget this month|Spending fast this month|Last 6 months|Average of your last 3 months)$/, /^entr(y|ies) this month$/, /left over this month\. Keep/, /^This month: /, /over plan this month\??$/, /^You're now over this month's plan\.$/, /spent this month$/, /spen[dt] this month\?$/, /^Came in this month and not/, /^Money you gave to people this month/, /back to you this month\.$/, /^Put this month's savings aside/];
  const PERIOD_WORDS = [
    [/\b(this|This|last|Last) month\b/g, "$1 period"], [/\blast (\d) months\b/g, "last $1 periods"], [/\bLast 6 months\b/g, "Last 6 periods"],
    [/\bce mois(-ci)?\b/g, "cette période"], [/\bCe mois(-ci)?\b/g, "Cette période"], [/\bdu mois\b/g, "de la période"], [/\b(\d) derniers mois\b/g, "$1 dernières périodes"],
    [/هذا الشهر/g, "هذه الفترة"]
  ];
  const tr = str => {
    const out = trBase(str);
    if (typeof str !== "string" || !/month/.test(str) || !PERIOD_SAYS.some(re => re.test(str)) || !payOn()) return out;
    return PERIOD_WORDS.reduce((t, [re, to]) => t.replace(re, to), out);
  };
  const brandMark = () => { const [a, b] = LANG === "ar" ? ["ميزانية ", "وتقسيم"] : ["Budget", "Split"]; return [document.createTextNode(a), h("span", { class: "brand-split" }, document.createTextNode(b))]; };
  const dateLocale = () => LANG === "fr" ? "fr-FR" : LANG === "ar" ? "ar-LB-u-nu-latn" : "en-GB";
  const applyLang = () => { document.documentElement.lang = LANG; document.documentElement.dir = "ltr"; };
  const setLang = v => { if (!LANGS[v] || v === LANG) return; LANG = v; trCache.clear(); try { localStorage.setItem("wallet:lang", v); } catch { } applyLang(); shell = null; render(); };
  const toTop = () => { window.scrollTo(0, 0); if (document.scrollingElement) document.scrollingElement.scrollTop = 0; if (shell && shell.main) shell.main.scrollTop = 0; };
  const langChosen = () => { try { return !!LANGS[localStorage.getItem("wallet:lang")]; } catch { return true; } };
  function ringMark() {
    const el = (tag, at) => { const n = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(at)) n.setAttribute(k, v); return n; };
    const svg = el("svg", { viewBox: "103 103 306 306", class: "start-ring", "aria-hidden": "true" });
    svg.append(el("path", { d: "M307.2 140.9A126 126 0 1 1 140.9 307.2", class: "ring-a", pathLength: "1" }), el("path", { d: "M132.8 229.8A126 126 0 0 1 229.8 132.8", class: "ring-b", pathLength: "1" }));
    return svg;
  }
  const startTitle = () => h("h1", { class: "start-title" });
  const startField = (id, ic, label, input, trailing) => (input.setAttribute("aria-label", tr(label)), h("label", { class: "start-field", for: id }, h("span", { class: "start-ic" }, icon(ic, "ico")), h("span", { class: "start-in" }, h("small", null, label), input), trailing || null));
  function startPage(title, panel) {
    root.replaceChildren(h("div", { class: "start" }, h("header", { class: "start-top" }, ringMark(), title), panel));
    paintBar();
    queueFx();
  }
  function renderLangPick() {
    shell = null;
    const pick = k => { LANG = k; trCache.clear(); try { localStorage.setItem("wallet:lang", k); } catch { } applyLang(); render(); };
    const phone = String(navigator.language || "en").slice(0, 2);
    const main = LANGS[phone] ? phone : "en";
    const says = { en: "Choose your language", fr: "Choisissez votre langue", ar: "اختر لغتك" };
    root.replaceChildren(h("div", { class: "start full" }, ringMark(),
      h("div", { class: "start-low" },
        h("h1", { class: "start-title" }, h("span", null, "Budget"), h("span", null, "Split")),
        h("p", { lang: main }, document.createTextNode(says[main])),
        Object.entries(LANGS).map(([k, name]) => h("button", { type: "button", class: "start-btn" + (k === main ? " main" : ""), lang: k, "aria-label": `${name}. ${says[k]}`, on: { click: () => pick(k) } }, document.createTextNode(name))))));
    paintBar();
  }
  const TR_ATTRS = new Set(["placeholder", "aria-label", "title", "alt"]);

  function dispatch(e) {
    const fn = this.__on && this.__on[e.type];
    if (fn) return fn.call(this, e);
  }
  const PROPS = ["checked", "disabled", "readOnly", "hidden"];
  function morph(old, neu) {
    if (old.nodeType !== neu.nodeType || old.nodeName !== neu.nodeName) { old.replaceWith(neu); return; }
    if (old.nodeType === 3) { if (old.nodeValue !== neu.nodeValue) old.nodeValue = neu.nodeValue; return; }
    if (old.nodeType !== 1) return;
    if (old.namespaceURI !== "http://www.w3.org/1999/xhtml" || old.id !== neu.id) { if (!old.isEqualNode(neu)) old.replaceWith(neu); return; }
    const fanCard = old.classList.contains("acard") && old.parentNode && old.parentNode.__fan;
    const keep = fanCard ? { css: old.style.cssText, front: old.classList.contains("front"), tab: old.getAttribute("tabindex") } : null;
    for (const a of [...old.attributes]) if (!neu.hasAttribute(a.name)) old.removeAttribute(a.name);
    for (const a of neu.attributes) if (old.getAttribute(a.name) !== a.value) { if (a.name === "style") old.style.cssText = neu.style.cssText; else old.setAttribute(a.name, a.value); }
    if (keep) { old.style.cssText = keep.css; old.classList.toggle("front", keep.front); if (keep.tab != null) old.setAttribute("tabindex", keep.tab); }
    const on = neu.__on || null;
    if (on) for (const ev of Object.keys(on)) if (!old.__on || !old.__on[ev]) old.addEventListener(ev, dispatch);
    old.__on = on;
    for (const k of PROPS) if (k in old && old[k] !== neu[k]) old[k] = neu[k];
    const tag = old.nodeName;
    if (tag === "INPUT" && old.type === "file") return;
    let o = old.firstChild, n = neu.firstChild;
    while (n) {
      const nextN = n.nextSibling;
      if (!o) { old.appendChild(n); n = nextN; continue; }
      if (n.nodeType === 1 && n.id && !(o.nodeType === 1 && o.id === n.id)) {
        let hit = null;
        for (let x = o.nextSibling; x; x = x.nextSibling) if (x.nodeType === 1 && x.id === n.id) { hit = x; break; }
        if (hit) { old.insertBefore(hit, o); o = hit; }
        else { old.insertBefore(n, o); n = nextN; continue; }
      }
      const nextO = o.nextSibling;
      morph(o, n);
      o = nextO; n = nextN;
    }
    while (o) { const nextO = o.nextSibling; o.remove(); o = nextO; }
    if ((tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") && document.activeElement !== old && old.value !== neu.value) old.value = neu.value;
  }

  const AR_RE = /[\u0600-\u06FF]/;
  const rtlText = t => { if (LANG !== "ar" || !AR_RE.test(t)) return t; const b = document.createElement("bdi"); b.dir = "rtl"; b.textContent = t; return b; };
  const h = (tag, props, ...kids) => {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === "class") el.className = v;
        else if (k === "on") { el.__on = { ...(el.__on || {}), ...v }; for (const ev of Object.keys(v)) el.addEventListener(ev, dispatch); }
        else if (k === "style") for (const [p, val] of Object.entries(v)) { if (p.startsWith("--")) el.style.setProperty(p, val); else el.style[p] = val; }
        else if (k === "value" || k === "checked" || k === "disabled" || k === "readOnly" || k === "hidden") el[k] = v;
        else el.setAttribute(k, v === true ? "" : TR_ATTRS.has(k) ? tr(String(v)) : String(v));
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid instanceof Node ? kid : rtlText(tr(String(kid))));
    }
    return el;
  };
  const icon = (name, cls = "ico") => {
    const svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", cls);
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(SVGNS, "path");
    path.setAttribute("d", ICONS[name]);
    svg.append(path);
    return svg;
  };

  const gioMark = (cls = "gio") => {
    const id = "gio-" + cls.replace(/[^a-z-]+/gi, "-");
    const el = (tag, at, ...kids) => { const n = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(at)) n.setAttribute(k, v); n.append(...kids); return n; };
    const stop = (o, c) => el("stop", { offset: o, "stop-color": c });
    return el("svg", { viewBox: "0 0 32 32", class: cls, "aria-hidden": "true" },
      el("defs", {},
        el("linearGradient", { id: id + "b", x1: "0", y1: "0", x2: "1", y2: "1" }, stop("0", "#3ee8a5"), stop(".55", "#0f9d74"), stop("1", "#09523e")),
        el("linearGradient", { id: id + "g", x1: "0", y1: "0", x2: "1", y2: "1" }, stop("0", "#fff4cc"), stop(".5", "#f5c451"), stop("1", "#c98a1e"))),
      el("rect", { x: "3", y: "3", width: "26", height: "26", rx: "9.5", fill: `url(#${id}b)` }),
      el("ellipse", { cx: "11.5", cy: "8.6", rx: "5.5", ry: "3", fill: "#fff", opacity: ".22", transform: "rotate(-28 11.5 8.6)" }),
      el("circle", { cx: "16", cy: "16", r: "9.4", fill: "none", stroke: `url(#${id}g)`, "stroke-width": "1.2", opacity: ".75" }),
      el("path", { class: "gio-spark", d: "M16 8.6Q16.9 15.1 23.4 16Q16.9 16.9 16 23.4Q15.1 16.9 8.6 16Q15.1 15.1 16 8.6Z", fill: `url(#${id}g)` }),
      el("path", { class: "gio-mini", d: "M24.4 4.4Q24.7 7.1 27.4 7.4Q24.7 7.7 24.4 10.4Q24.1 7.7 21.4 7.4Q24.1 7.1 24.4 4.4Z", fill: "#fff" }));
  };

  const pad = n => String(n).padStart(2, "0");
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  let todayCache = { t: 0, v: "" };
  const today = () => { const n = Date.now(); if (n - todayCache.t > 1000) todayCache = { t: n, v: ymd(new Date(n)) }; return todayCache.v; };
  const calMonthOf = s => String(s).slice(0, 7);
  const thisMonth = () => monthOf(today());
  const monthOf = s => { const p = payPeriods(); return p ? p.keyOf(String(s)) : calMonthOf(s); };
  const shiftMonth = (m, k) => { const [y, mo] = m.split("-").map(Number); return ymd(new Date(y, mo - 1 + k, 1)).slice(0, 7); };
  const calDays = m => { const [y, mo] = m.split("-").map(Number); return new Date(y, mo, 0).getDate(); };
  const addDays = (d, k) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + k); return ymd(x); };
  const dayGap = (a, b) => Math.round((Date.parse(b + "T12:00:00") - Date.parse(a + "T12:00:00")) / 864e5);
  const PAY = { cal: 0, key: "", v: null };
  const asCalendar = fn => { PAY.cal++; try { return fn(); } finally { PAY.cal--; } };
  const payTx = id => { const x = S.data.transactions.get(id); return x && x.kind === "income" && DATE_RE.test(x.occurred_on) ? x : null; };
  const payOn = () => !!payPeriods();
  function payPeriods() {
    if (PAY.cal) return null;
    const cfg = settings().pay;
    if (!cfg.on) return null;
    const t = today(), key = ver + "|" + t + "|" + cfg.on + "|" + cfg.day + "|" + cfg.ids.join();
    if (PAY.key !== key) { PAY.key = key; PAY.v = buildPeriods(cfg, t); }
    return PAY.v;
  }
  const payKey = (d, day) => {
    const m = calMonthOf(d);
    return [shiftMonth(m, -1), m, shiftMonth(m, 1)].map(k => ({ k, gap: Math.abs(dayGap(d, `${k}-${pad(Math.min(day, calDays(k)))}`)) })).sort((a, b) => a.gap - b.gap)[0].k;
  };
  function buildPeriods(cfg, t) {
    const starts = [...new Set(cfg.ids.map(payTx).filter(x => x && x.occurred_on <= t).map(x => x.occurred_on))].sort();
    if (!starts.length) return null;
    const list = [];
    for (const start of starts) {
      const prev = list[list.length - 1], k = payKey(start, cfg.day);
      if (prev) prev.end = addDays(start, -1);
      list.push({ k: prev && k <= prev.k ? shiftMonth(prev.k, 1) : k, start, end: "" });
    }
    const rule = rows("rules").find(r => r.active && isSalaryRule(r)), day = rule ? Number(rule.day) || cfg.day : cfg.day;
    const cur = list[list.length - 1];
    let next = `${calMonthOf(cur.start)}-${pad(Math.min(day, calDays(calMonthOf(cur.start))))}`;
    while (dayGap(cur.start, next) < 15) next = nextMonthDay(next, day);
    cur.end = addDays(next, -1) < t ? t : addDays(next, -1);
    const first = list[0], before = shiftMonth(first.k, -1), byKey = new Map(list.map(p => [p.k, p]));
    let old = null;
    const oldStart = () => {
      if (old) return old;
      const from = calMonthOf(first.start) < before ? `${calMonthOf(first.start)}-01` : `${before}-01`;
      let seen = "";
      for (const x of rows("transactions")) if (x.occurred_on >= from && x.occurred_on < first.start && (!seen || x.occurred_on < seen)) seen = x.occurred_on;
      return old = seen && !rows("transactions").some(x => x.occurred_on < from) ? seen : from;
    };
    const ahead = n => { let start = addDays(cur.end, 1), end = start; for (let i = 1; ; i++) { let nx = nextMonthDay(start, day); if (dayGap(start, nx) < 15) nx = nextMonthDay(nx, day); end = addDays(nx, -1); if (i === n) return { start, end }; start = nx; } };
    const range = k => {
      const hit = byKey.get(k);
      if (hit) return hit;
      if (k > cur.k) { let n = 0; for (let x = cur.k; x < k; x = shiftMonth(x, 1)) n++; return ahead(n); }
      if (k === before) return { start: oldStart(), end: addDays(first.start, -1) };
      return { start: `${k}-01`, end: `${k}-${pad(calDays(k))}` };
    };
    const keys = new Map();
    const find = d => {
      if (!DATE_RE.test(d)) return calMonthOf(d);
      if (d < first.start) { const k = calMonthOf(d); return k > before ? before : k; }
      if (d > cur.end) { let k = cur.k; do k = shiftMonth(k, 1); while (range(k).end < d); return k; }
      for (let i = list.length - 1; i >= 0; i--) if (d >= list[i].start) return list[i].k;
      return before;
    };
    return { list, range, gap: k => k > first.k && k < cur.k && !byKey.has(k), keyOf: d => { let k = keys.get(d); if (!k) keys.set(d, k = find(d)); return k; } };
  }
  const monthStart = m => { const p = payPeriods(); return p ? p.range(m).start : m + "-01"; };
  const monthEnd = m => { const p = payPeriods(); return p ? p.range(m).end : `${m}-${pad(calDays(m))}`; };
  const daysInMonth = m => { const p = payPeriods(); return p ? dayGap(p.range(m).start, p.range(m).end) + 1 : calDays(m); };
  const dayAt = (m, d) => payOn() ? addDays(monthStart(m), d - 1) : `${m}-${pad(d)}`;
  const dayNo = () => dayGap(monthStart(thisMonth()), today()) + 1;
  const FMT_CACHE = new Map();
  const dfmt = opts => { const loc = dateLocale(), k = "d" + loc + JSON.stringify(opts); let f = FMT_CACHE.get(k); if (!f) { f = new Intl.DateTimeFormat(loc, opts); FMT_CACHE.set(k, f); } return f; };
  const nfmt = opts => { const k = "n" + JSON.stringify(opts); let f = FMT_CACHE.get(k); if (!f) { f = new Intl.NumberFormat("en-US", opts); FMT_CACHE.set(k, f); } return f; };
  const calLabel = m => dfmt({ month: "long", year: "numeric" }).format(new Date(m + "-01T12:00:00"));
  const calShort = m => dfmt({ month: "short" }).format(new Date(m + "-01T12:00:00"));
  const calName = m => dfmt({ month: "long" }).format(new Date(m + "-01T12:00:00"));
  const dayMonth = d => dfmt({ day: "numeric", month: "short" }).format(new Date(d + "T12:00:00"));
  const monthName = m => payOn() ? `${dayMonth(monthStart(m))} – ${dayMonth(monthEnd(m))}` : calName(m);
  const monthLabel = m => payOn() ? monthName(m) : calLabel(m);
  const monthShort = m => payOn() ? dayMonth(monthStart(m)) : calShort(m);
  const spentIn = m => payOn() ? `${tr("Spent")} · ${monthName(m)}` : `Spent in ${monthName(m)}`;
  const dayLabel = s => {
    if (s === today()) return "Today";
    if (s === ymd(new Date(Date.now() - 864e5))) return "Yesterday";
    const d = new Date(s + "T12:00:00");
    return dfmt({ weekday: "short", day: "numeric", month: "short", year: s.slice(0, 4) === today().slice(0, 4) ? undefined : "numeric" }).format(d);
  };
  const nextMonthDay = (s, day) => {
    const [y, m] = s.split("-").map(Number);
    const first = new Date(y, m, 1);
    const dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return ymd(new Date(first.getFullYear(), first.getMonth(), Math.min(day, dim)));
  };
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const ago = iso => {
    const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
    return dfmt({ day: "numeric", month: "short" }).format(new Date(iso));
  };

  const CURRENCIES = {
    USD: { name: "US dollar", symbol: "$", rate: 1 },
    LBP: { name: "Lebanese lira", symbol: "LBP", tag: "LL", dec: 0, big: true, rate: 89500 },
    EUR: { name: "Euro", symbol: "€", rate: 0.86 },
    GBP: { name: "British pound", symbol: "£", rate: 0.76 },
    AED: { name: "UAE dirham", symbol: "AED", rate: 3.6725 },
    SAR: { name: "Saudi riyal", symbol: "SAR", rate: 3.75 },
    QAR: { name: "Qatari riyal", symbol: "QAR", rate: 3.64 },
    KWD: { name: "Kuwaiti dinar", symbol: "KWD", rate: 0.307 },
    BHD: { name: "Bahraini dinar", symbol: "BHD", rate: 0.376 },
    OMR: { name: "Omani rial", symbol: "OMR", rate: 0.385 },
    JOD: { name: "Jordanian dinar", symbol: "JOD", rate: 0.709 },
    EGP: { name: "Egyptian pound", symbol: "EGP", rate: 48 },
    TRY: { name: "Turkish lira", symbol: "TRY", rate: 41 },
    IQD: { name: "Iraqi dinar", symbol: "IQD", dec: 0, big: true, rate: 1310 },
    CAD: { name: "Canadian dollar", symbol: "CA$", rate: 1.39 },
    AUD: { name: "Australian dollar", symbol: "A$", rate: 1.53 },
    CHF: { name: "Swiss franc", symbol: "CHF", rate: 0.8 },
    JPY: { name: "Japanese yen", symbol: "¥", dec: 0, rate: 150 },
    CNY: { name: "Chinese yuan", symbol: "CNY", rate: 7.1 },
    INR: { name: "Indian rupee", symbol: "₹", rate: 88 },
    BRL: { name: "Brazilian real", symbol: "R$", rate: 5.4 }
  };
  const CUR_RE = /^[A-Z]{3}$/;
  const curInfo = c => CURRENCIES[c] || { name: c, symbol: c };
  const curDec = c => curInfo(c).dec ?? 2;
  const isBig = c => !!curInfo(c).big;
  const curTag = c => curInfo(c).tag || curInfo(c).symbol;
  const curSymbol = c => curInfo(c).symbol;
  const accOpt = (a, selected, bal) => h("option", { value: a.id, selected, "data-cur": curTag(a.currency) }, a.name, bal === false ? null : [h("span", { class: "opt-sep" }, " · "), h("span", { class: "opt-bal num" }, fmt(bal != null ? bal : balances().get(a.id) || 0, a.currency))]);
  const roundCur = (v, c) => curDec(c) === 0 ? Math.round(v) : Math.round(v * 100) / 100;
  const withSymbol = (c, num) => { const sym = curSymbol(c); return sym.length === 1 || /^[A-Z]{1,2}\$$/.test(sym) ? sym + num : `${sym} ${num}`; };

  const fmt = (n, cur, opts = {}) => {
    if (S.hidden && !opts.show) return withSymbol(cur, "•••");
    const dec = curDec(cur);
    const raw = Number(n) || 0;
    const a = Math.abs(raw);
    const neg = raw < 0 && (dec === 0 || opts.whole ? Math.round(a) : Math.round(a * 100) / 100) > 0;
    let num;
    if (opts.compact && a >= 1e6) num = nfmt({ maximumFractionDigits: 1 }).format((a / 1e6)) + "M";
    else if (opts.compact && a >= 1e4 && !isBig(cur)) num = nfmt({ maximumFractionDigits: 1 }).format((a / 1e3)) + "k";
    else if (dec === 0 || opts.whole) num = nfmt({}).format(Math.round(a));
    else { const r = Math.round(a * 100) / 100; num = nfmt({ minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(r); }
    return (neg ? "−" : "") + withSymbol(cur, num);
  };
  const money = (n, opts) => fmt(n, mainCur(), opts);
  const decComma = raw => { const t = String(raw || "").trim(); return /^[^\d]*\d+,\d{1,2}$/.test(t.replace(/\s/g, "")) ? t.replace(",", ".") : t; };
  const parseAmt = raw => {
    const s = decComma(raw).replace(/[,\s]/g, "").replace(/^[^\d.]+/, "");
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
    const v = Number(s);
    return v > 0 && v < 1e13 ? v : null;
  };
  const parseQty = raw => {
    const t = String(raw || "").replace(/\s/g, "");
    const s = /^\d+,(\d{1,2}|\d{4,8})$/.test(t) ? t.replace(",", ".") : t.replace(/,/g, "");
    if (!/^\d*\.?\d{1,8}$/.test(s) && !/^\d+\.$/.test(s)) return null;
    const v = Number(s);
    return v > 0 && v < 1e13 ? v : null;
  };
  const parseSigned = raw => {
    const s = String(raw || "").replace(/[,\s$]/g, "").replace("−", "-");
    if (s === "") return 0;
    if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return null;
    const v = Number(s);
    return Math.abs(v) < 1e13 ? v : null;
  };

  const lsKey = k => `wallet:v1:${S.uid}:${k}`;
  const store = {
    get(k, fallback) {
      try { const v = localStorage.getItem(lsKey(k)); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
    },
    set(k, v) {
      try { localStorage.setItem(lsKey(k), JSON.stringify(v)); return true; } catch { return false; }
    }
  };
  let persistTimer = null;
  const persist = () => {
    const ok = store.set("data", Object.fromEntries(TABLES.map(t => [t, [...S.data[t].values()]])))
      && store.set("last", S.last) && store.set("outbox", S.outbox);
    if (!ok) toast("This phone is out of space for the app. Export a backup in Settings.");
  };
  const save = () => { clearTimeout(persistTimer); persistTimer = setTimeout(persist, 120); };
  const loadCache = () => {
    const d = store.get("data", {});
    for (const t of TABLES) S.data[t] = new Map((Array.isArray(d[t]) ? d[t] : []).filter(r => r && r.id).map(r => [r.id, r]));
    S.last = store.get("last", {});
    S.outbox = store.get("outbox", []);
    S.syncedAt = store.get("syncedAt", null);
    S.hidden = store.get("hidden", false) || !!storedSettings().hideOnStart;
    loadGroupCache();
    LINKED.clear();
    const cachedLinks = store.get("linked", []);
    if (Array.isArray(cachedLinks)) for (const pair of cachedLinks) if (Array.isArray(pair) && pair[1] && Array.isArray(pair[1].entries)) LINKED.set(pair[0], pair[1]);
    ver++;
  };

  const rows = t => [...S.data[t].values()];
  const acc = id => S.data.accounts.get(id);
  const LOAN_CATS = { __lent: { id: "__lent", name: "Lent & paid for others", kind: "expense", color: "#4f86f0", virtual: true }, __borrowed: { id: "__borrowed", name: "Borrowed & paid back to you", kind: "income", color: "#14b8a6", virtual: true } };
  const cat = id => S.data.categories.get(id) || LOAN_CATS[id];
  const MAX_SUBS = 20, SUB_LEN = 30;
  const SUB_ID = /^[A-Za-z0-9-]{1,40}$/;
  const subName = v => String(v || "").trim().replace(/\s+/g, " ").slice(0, SUB_LEN);
  const cleanSubs = list => {
    const out = [];
    for (const o of Array.isArray(list) ? list : []) {
      const name = o && typeof o.name === "string" ? subName(o.name) : "";
      if (name && SUB_ID.test(String(o.id)) && !out.some(k => k.id === o.id) && out.length < MAX_SUBS) out.push({ id: String(o.id), name });
    }
    return out.length ? out : null;
  };
  const subsOf = c => c && Array.isArray(c.subs) ? c.subs : [];
  const subOf = x => x && x.sub ? subsOf(cat(x.category_id)).find(o => o.id === x.sub) || null : null;
  const subCount = c => { const n = subsOf(c).length; return n ? `${n} ${n === 1 ? "subcategory" : "subcategories"}` : null; };
  const withSub = (name, x) => { const o = subOf(x); return o ? `${tr(name)} · ${o.name}` : name; };
  const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();
  const CAT_ICON_KEYS = { groceries: "cart", home: "home", bills: "wifi", generator: "bolt", transport: "car", parking: "park", care: "cut", health: "heart", eating: "cup", shopping: "bag", fun: "star", subs: "repeat", gifts: "gift", debt: "bank", fees: "bank", salary: "work", freelance: "laptop", giftsin: "gift", remit: "globe", otherin: "coin" };
  const CAT_ICON_WORDS = [[/parking|valet|garage/i, "park"], [/hair|barber|salon|beauty|nail|spa|personal care|groom/i, "cut"], [/grocer|food|super|market/i, "cart"], [/rent|home|house|apart/i, "home"], [/bill|internet|phone|mobile|wifi/i, "wifi"], [/generat|electric|power|ampere/i, "bolt"], [/fuel|petrol|car|transport|taxi|uber|bus/i, "car"], [/health|doctor|pharm|medic|hospital|gym/i, "heart"], [/eat|coffee|restaurant|lunch|dinner|cafe|drink/i, "cup"], [/shop|cloth|amazon/i, "bag"], [/fun|going out|movie|party|travel|trip/i, "star"], [/subscri|netflix|spotify|apple|icloud/i, "repeat"], [/remit|abroad|transfer from|family support/i, "globe"], [/gift|family/i, "gift"], [/loan|debt|bank|repay/i, "bank"], [/salary|work|job|wage/i, "work"], [/freelance|side|client/i, "laptop"]];
  const catIconName = c => {
    if (!c) return null;
    const m = String(c.id).match(/:cat:([a-z]+)$/);
    if (m && CAT_ICON_KEYS[m[1]]) return CAT_ICON_KEYS[m[1]];
    const w = CAT_ICON_WORDS.find(([re]) => re.test(c.name));
    return w ? w[1] : (c.kind === "income" ? "coin" : null);
  };
  const catGlyph = (c, cls = "ico") => { const n = catIconName(c); return n ? icon(n, cls) : (c ? c.name.charAt(0).toUpperCase() : "?"); };
  const settingsId = () => "settings:" + S.uid;
  const storedSettings = () => (S.data.settings.get(settingsId()) || {}).data || {};
  let settingsSrc = null, settingsCache = null;
  const idList = v => Array.isArray(v) ? [...new Set(v.filter(x => typeof x === "string" && x.length <= 160))].slice(-60) : [];
  const settings = () => {
    const d = storedSettings();
    if (settingsCache && settingsSrc === d) return settingsCache;
    settingsSrc = d;
    settingsCache = {
      main: CUR_RE.test(d.main || "") ? d.main : "USD",
      rates: { LBP: Number(d.rate) > 0 ? Number(d.rate) : 89500, ...(d.rates && typeof d.rates === "object" ? Object.fromEntries(Object.entries(d.rates).filter(([k, v]) => CUR_RE.test(k) && Number(v) > 0).map(([k, v]) => [k, Number(v)])) : {}) },
      loanDue: d.loanDue && typeof d.loanDue === "object" ? Object.fromEntries(Object.entries(d.loanDue).filter(([k, v]) => typeof k === "string" && DATE_RE.test(String(v)))) : {},
      autoRates: d.autoRates !== false,
      strictVault: d.strictVault === true,
      claudeShare: d.claudeShare === true,
      noteRequired: d.noteRequired !== false,
      manualRates: Array.isArray(d.manualRates) ? d.manualRates.filter(c => CUR_RE.test(c)) : [],
      ratesAt: DATE_RE.test(d.ratesAt || "") ? d.ratesAt : "",
      holdings: Array.isArray(d.holdings) ? d.holdings.filter(x => x && typeof x.id === "string" && HOLD_TYPES.includes(x.type)).slice(0, 60).map(x => ({
        id: x.id.slice(0, 40), type: x.type, sym: String(x.sym || "").replace(/[^A-Za-z0-9.^=_-]/g, "").slice(0, 40), name: String(x.name || "").slice(0, 40),
        qty: Number(x.qty) > 0 ? Number(x.qty) : 0, unit: ["g", "oz", "kg"].includes(x.unit) ? x.unit : "g", karat: [24, 22, 21, 18, 14].includes(Number(x.karat)) ? Number(x.karat) : 24,
        cost: Number(x.cost) > 0 ? Number(x.cost) : null, costCur: CUR_RE.test(x.costCur || "") ? x.costCur : null,
        value: Number(x.value) > 0 ? Number(x.value) : null, valCur: CUR_RE.test(x.valCur || "") ? x.valCur : null,
        from: typeof x.from === "string" && ID_RE.test(x.from) ? x.from : null,
        fees: Number(x.fees) > 0 ? Number(x.fees) : null,
        feeTx: Array.isArray(x.feeTx) ? x.feeTx.filter(t => typeof t === "string" && ID_RE.test(t)).slice(-24) : [],
        form: (HOLD_FORMS[x.type] || []).some(k => k[0] === x.form) ? x.form : null,
        model: typeof x.model === "string" && /^[a-z0-9-]{1,24}$/.test(x.model) ? x.model : null,
        pcs: Number.isInteger(Number(x.pcs)) && Number(x.pcs) >= 1 && Number(x.pcs) <= 9999 ? Number(x.pcs) : null,
        gw: Number(x.gw) > 0 ? Number(x.gw) : null,
        brand: String(x.brand || "").slice(0, 40), place: String(x.place || "").slice(0, 40), shop: String(x.shop || "").slice(0, 40), serial: String(x.serial || "").slice(0, 60),
        cond: ["sealed", "opened"].includes(x.cond) ? x.cond : null,
        kind: x.type === "other" && HOLD_KINDS.some(k => k[0] === x.kind) ? x.kind : null,
        bought: DATE_RE.test(x.bought || "") ? x.bought : null,
        spot: Number(x.spot) > 0 ? Number(x.spot) : null,
        photo: HOLD_PHOTO_RE.test(x.photo || "") ? x.photo : null
      })) : [],
      goals: Array.isArray(d.goals) ? d.goals.filter(g => g && typeof g.id === "string" && Number(g.target) > 0).slice(0, 12).map((g, i) => ({ id: g.id.slice(0, 40), name: String(g.name || "Goal").slice(0, 40), target: Number(g.target), saved: Math.max(0, Number(g.saved) || 0), account: typeof g.account === "string" ? g.account.slice(0, 64) : "", by: /^\d{4}-\d{2}$/.test(g.by || "") ? g.by : "", boost: Array.isArray(g.boost) ? [...new Set(g.boost.map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= 12))].sort((p, q) => p - q) : [], bx: Number(g.bx) >= 1.1 && Number(g.bx) <= 5 ? Math.round(Number(g.bx) * 100) / 100 : 1.75, color: /^#[0-9a-f]{6}$/i.test(g.color) ? g.color : COLORS[i % COLORS.length] })) : [],
      buckets: Array.isArray(d.buckets) && d.buckets.length
        ? d.buckets.filter(b => b && BUCKET_ID.test(b.id)).slice(0, 8).map((b, i) => ({ id: b.id, name: String(b.name || "Group").slice(0, 24), pct: Math.max(0, Math.min(100, Math.round(Number(b.pct) || 0))), color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : BUCKET_COLORS[i % BUCKET_COLORS.length], save: !!b.save }))
        : DEFAULT_BUCKETS.map(b => ({ ...b, pct: d.plan && Number.isFinite(d.plan[b.id]) ? d.plan[b.id] : b.pct })),
      income: Number(d.income) > 0 ? Number(d.income) : 0,
      incomeMode: d.incomeMode === "fixed" || d.incomeMode === "auto" ? d.incomeMode : (Number(d.income) > 0 ? "fixed" : "auto"),
      incomeSteps: d.incomeSteps && typeof d.incomeSteps === "object" ? Object.fromEntries(Object.entries(d.incomeSteps).filter(([k, v]) => /^\d{4}-\d{2}$/.test(k) && Number(v) > 0).map(([k, v]) => [k, Number(v)])) : {},
      incomeByMonth: d.incomeByMonth && typeof d.incomeByMonth === "object" ? Object.fromEntries(Object.entries(d.incomeByMonth).filter(([k, v]) => /^\d{4}-\d{2}$/.test(k) && Number(v) > 0).map(([k, v]) => [k, Number(v)])) : {},
      pay: (p => ({ on: p.on === true, day: Number(p.day) >= 1 && Number(p.day) <= 28 ? Math.round(Number(p.day)) : 1, ids: idList(p.ids), skip: idList(p.skip) }))(d.pay && typeof d.pay === "object" ? d.pay : {}),
      seeded: !!d.seeded,
      name: typeof d.name === "string" ? d.name : ""
    };
    return settingsCache;
  };
  const bySort = (a, b) => (a.sort || 0) - (b.sort || 0) || a.name.localeCompare(b.name);
  const byRecent = (a, b) => b.occurred_on.localeCompare(a.occurred_on) || String(b.created_at || "").localeCompare(String(a.created_at || ""));
  const mainCur = () => settings().main;
  const planGroups = () => settings().buckets;
  const groupOf = c => {
    const groups = planGroups();
    if (c && groups.some(g => g.id === c.bucket)) return c.bucket;
    return (groups.find(g => !g.save) || groups[0] || { id: "wants" }).id;
  };
  const groupInfo = id => planGroups().find(g => g.id === id) || { id, name: "Other", color: "#5b7083", pct: 0, save: false };
  const rateOf = c => c === "USD" ? 1 : (settings().rates[c] || curInfo(c).rate || 1);
  const convert = (amount, from, to) => from === to ? Number(amount) : Number(amount) / rateOf(from) * rateOf(to);
  const toMain = (amount, currency) => convert(amount, currency, mainCur());
  const txMain = x => {
    const m = mainCur();
    if (x.currency === m) return Number(x.amount);
    const perUsd = x.currency === "USD" ? 1 : (Number(x.rate) > 0 ? Number(x.rate) : rateOf(x.currency));
    return Number(x.amount) / perUsd * rateOf(m);
  };
  const usedCurrencies = () => [...new Set([mainCur(), ...rows("accounts").map(a => a.currency), ...rows("people").map(p => p.currency)].filter(c => CUR_RE.test(c)))];

  const putMany = items => {
    for (const { t, r } of items) {
      const what = { transactions: "entry", people: "person", loan_entries: "loan", accounts: "account", categories: "category", rules: "repeat" }[t];
      if (t === "loan_entries" && !TRACK.mute) { const lp = S.data.people.get(r.person_id); if (lp && lp.share_token && LINKS.owned.has(lp.share_token)) schedulePing(lp.share_token); }
      if (what && !(r.rule_id && !S.data[t].has(r.id))) track(r.deleted_at ? "delete" : S.data[t].has(r.id) ? "edit" : "add", t === "transactions" && r.kind ? r.kind : what);
      const full = { ...r, user_id: S.uid };
      if (full.deleted_at) S.data[t].delete(full.id); else S.data[t].set(full.id, full);
      S.outbox = S.outbox.filter(o => !(o.t === t && o.r.id === full.id));
      S.outbox.push({ t, r: full });
    }
    ver++;
    save();
    scheduleRender();
    flushSoon();
  };
  const put = (t, r) => putMany([{ t, r }]);
  const removeRow = (t, r) => { put(t, { ...r, deleted_at: new Date().toISOString() }); if (t === "transactions") reopenSalary(r); };
  function reopenSalary(x) {
    const m = String(x.id).match(/^(.+)@(\d{4}-\d{2}-\d{2})$/);
    if (!m) return;
    const r = S.data.rules.get(m[1]);
    if (!r || !r.active || r.deleted_at || !isSalaryRule(r) || r.next_on !== nextMonthDay(m[2], r.day)) return;
    put("rules", { ...r, next_on: m[2] });
  }
  const saveSettings = patch => put("settings", { id: settingsId(), data: { ...storedSettings(), ...patch } });

  const clean = (t, r) => Object.fromEntries(COLS[t].map(c => [c, r[c] ?? DEFAULTS[c] ?? null]));
  const isPermanent = e => !!e && ((typeof e.code === "string" && /^[0-9A-Z]{5}$/.test(e.code)) || (e.status >= 400 && e.status < 500 && ![401, 408, 429].includes(e.status)));
  let flushing = false;
  let flushTimer = null;
  const flushSoon = () => { clearTimeout(flushTimer); flushTimer = setTimeout(() => flush().then(renderStatus), 400); };

  async function upsert(t, list) {
    if (!VAULT.key) throw new Error("locked");
    const { error } = await sb.from(t).upsert(await Promise.all(list.map(o => sealRow(t, clean(t, o.r), o.r))), { onConflict: "id" });
    if (error) throw error;
  }

  async function flush() {
    if (flushing || !sb || !S.session || !VAULT.key || !S.outbox.length || !navigator.onLine) return;
    flushing = true;
    try {
      while (S.outbox.length) {
        const t = S.outbox[0].t;
        const group = S.outbox.filter(o => o.t === t).slice(0, 200);
        try {
          await upsert(t, group);
        } catch (e) {
          if (!isPermanent(e)) throw e;
          for (const o of group) {
            try { await upsert(t, [o]); } catch (e2) {
              if (!isPermanent(e2)) throw e2;
              S.outbox = S.outbox.filter(x => x !== o);
              toast("One change couldn't be saved online and was skipped.");
              continue;
            }
            S.outbox = S.outbox.filter(x => x !== o);
          }
          save();
          continue;
        }
        S.outbox = S.outbox.filter(o => !group.includes(o));
        save();
      }
      S.syncError = false;
    } catch (e) {
      S.syncError = true;
      if (navigator.onLine) reportError("sync_up", e && (e.message || e.code || e));
    } finally {
      flushing = false;
    }
  }

  async function pull() {
    let changed = 0, unreadable = 0;
    const full = !!S.fullPull;
    await Promise.all(TABLES.map(async t => {
      const seen = full ? new Set() : null;
      const since = !full && S.last[t] ? new Date(new Date(S.last[t]).getTime() - 120000).toISOString() : "1970-01-01T00:00:00Z";
      let from = 0;
      let max = S.last[t] || null;
      for (;;) {
        const { data, error } = await sb.from(t).select("*").gte("updated_at", since).order("updated_at", { ascending: true }).order("id", { ascending: true }).range(from, from + 999);
        if (error) throw error;
        for (const r of data) {
          const prev = S.data[t].get(r.id);
          if (seen && !r.deleted_at) seen.add(r.id);
          if (r.deleted_at) { if (prev) { S.data[t].delete(r.id); changed++; } }
          else if (full || !prev || prev.updated_at !== r.updated_at) { if (await openRow(t, r)) { S.data[t].set(r.id, r); changed++; } else unreadable++; }
          if (!max || r.updated_at > max) max = r.updated_at;
        }
        if (data.length < 1000) break;
        from += 1000;
      }
      if (max) S.last[t] = max;
      if (seen) for (const id of [...S.data[t].keys()]) if (!seen.has(id) && !S.outbox.some(o => o.t === t && o.r.id === id)) { S.data[t].delete(id); changed++; }
    }));
    if (unreadable) toast(`${unreadable} item${unreadable === 1 ? "" : "s"} couldn't be opened on this device. Sign out and back in to fix it.`, "error");
    for (const o of S.outbox) {
      if (o.r.deleted_at) S.data[o.t].delete(o.r.id); else S.data[o.t].set(o.r.id, o.r);
    }
    if (full) S.fullPull = false;
    if (changed) ver++;
    return changed;
  }

  const LIVE = { ch: null, uid: null, timers: {}, again: false, retry: 0 };
  function startLive() {
    if (!sb || !S.session || !VAULT.key || typeof sb.channel !== "function") return;
    if (LIVE.ch && LIVE.uid === S.uid) return;
    stopLive();
    LIVE.uid = S.uid;
    LIVE.ch = sb.channel("live-" + S.uid)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "sync_events", filter: `user_id=eq.${S.uid}` }, p => liveEvent(p && p.new && p.new.kind))
      .subscribe(status => {
        if (status === "SUBSCRIBED") { LIVE.retry = 0; return; }
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          stopLive();
          LIVE.retry = Math.min(LIVE.retry + 1, 6);
          setTimeout(startLive, 1000 * Math.pow(2, LIVE.retry));
        }
      });
  }
  function stopLive() {
    if (LIVE.ch) { try { sb.removeChannel(LIVE.ch); } catch { } }
    LIVE.ch = null; LIVE.uid = null;
  }
  function liveEvent(kind) {
    const k = ["data", "group", "loan", "inbox"].includes(kind) ? kind : "data";
    clearTimeout(LIVE.timers[k]);
    LIVE.timers[k] = setTimeout(() => {
      if (k === "data") { if (S.syncing) LIVE.again = true; else sync(); }
      else if (k === "group") loadGroups();
      else if (k === "loan") { importShared(); loadLinked(); }
      else (INBOX.loading ? INBOX.p : Promise.resolve()).then(() => loadInbox(true));
    }, 150);
  }

  async function sync() {
    if (S.syncing || !sb || !S.session || !VAULT.key || !navigator.onLine) return renderStatus();
    S.syncing = true;
    renderStatus();
    try {
      await flush();
      const changed = await pull();
      S.syncedAt = new Date().toISOString();
      loadInbox();
      store.set("syncedAt", S.syncedAt);
      S.syncError = false;
      ensureDefaults();
      runRules();
      refreshRates();
      ensureEscrow();
      importQuick();
      importShared();
      flushSharedOut();
      loadLinked().then(processPendingJoin);
      publishKey().then(() => loadGroups()).then(processGroupJoin).catch(() => { });
      if (changed) { save(); scheduleRender(); }
      pushClaude();
    } catch (e) {
      S.syncError = true;
      if (navigator.onLine) reportError("sync_down", e && (e.message || e.code || e));
    } finally {
      S.syncing = false;
      renderStatus();
      startLive();
      if (LIVE.again) { LIVE.again = false; setTimeout(sync, 50); }
    }
  }

  const REGION_CUR = { US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", CH: "CHF", JP: "JPY", CN: "CNY", IN: "INR", BR: "BRL", AE: "AED", SA: "SAR", QA: "QAR", KW: "KWD", BH: "BHD", OM: "OMR", JO: "JOD", EG: "EGP", TR: "TRY", IQ: "IQD", FR: "EUR", DE: "EUR", IT: "EUR", ES: "EUR", PT: "EUR", NL: "EUR", BE: "EUR", AT: "EUR", IE: "EUR", FI: "EUR", GR: "EUR", LU: "EUR", CY: "EUR", MT: "EUR", SK: "EUR", SI: "EUR", EE: "EUR", LV: "EUR", LT: "EUR", HR: "EUR" };
  const guessCur = () => {
    for (const l of [...(navigator.languages || []), navigator.language]) {
      const r = String(l || "").split(/[-_]/)[1];
      if (r && REGION_CUR[r.toUpperCase()]) return REGION_CUR[r.toUpperCase()];
    }
    return "USD";
  };

  function ensureDefaults() {
    if (settings().seeded && !storedSettings().v3100) {
      const pre = `${S.uid}:cat:`, cats = rows("categories");
      const broken = cats.length <= 5 && cats.every(c => String(c.id).startsWith(pre)) && !rows("transactions").some(t => t.category_id && !S.data.categories.has(t.category_id));
      const items = [];
      if (broken) {
        let sort = Math.max(-1, ...cats.map(c => c.sort || 0));
        DEFAULT_CATS.forEach(([k, name, kind, bucket, color]) => { const id = pre + k; if (!S.data.categories.has(id)) items.push({ t: "categories", r: { id, name, kind, bucket, color, budget: null, sort: ++sort } }); });
      }
      items.push({ t: "settings", r: { id: settingsId(), data: { ...storedSettings(), v3100: true } } });
      TRACK.mute = true; putMany(items); TRACK.mute = false;
    }
    if (settings().seeded) {
      const ss = storedSettings();
      if (!ss.v362) {
        const c = S.data.categories.get(`${S.uid}:cat:care`);
        const fix = c && c.name === "Haircut & personal care" ? [{ t: "categories", r: { ...c, name: "Personal care" } }] : [];
        TRACK.mute = true; putMany([...fix, { t: "settings", r: { id: settingsId(), data: { ...storedSettings(), v362: true } } }]); TRACK.mute = false;
      }
      const ss2 = storedSettings();
      if (ss2.v326 && ss2.v346 && ss2.v358) return;
      const items = [];
      if (!ss.v358) {
        const cid = `${S.uid}:cat:care`;
        if (!S.data.categories.has(cid) && !rows("categories").some(c => c.kind === "expense" && /hair|barber|salon|beauty|personal care/i.test(c.name))) {
          const after = S.data.categories.get(`${S.uid}:cat:health`);
          items.push({ t: "categories", r: { id: cid, name: "Personal care", kind: "expense", bucket: "wants", color: "#8e5bb5", budget: null, sort: after ? Math.round(Number(after.sort) || 0) : rows("categories").length } });
        }
      }
      if (!ss.v346) {
        const pid = `${S.uid}:cat:parking`;
        if (!S.data.categories.has(pid) && !rows("categories").some(c => c.kind === "expense" && /park/i.test(c.name))) {
          const after = S.data.categories.get(`${S.uid}:cat:transport`);
          items.push({ t: "categories", r: { id: pid, name: "Parking", kind: "expense", bucket: "needs", color: "#4f7cac", budget: null, sort: after ? Math.round(Number(after.sort) || 0) : rows("categories").length } });
        }
      }
      if (ss.v326) { items.push({ t: "settings", r: { id: settingsId(), data: { ...storedSettings(), v346: true, v358: true } } }); TRACK.mute = true; putMany(items); TRACK.mute = false; return; }
      items.push({ t: "settings", r: { id: settingsId(), data: { ...storedSettings(), remit: true, v326: true, v346: true, v358: true } } });
      const id = `${S.uid}:cat:remit`;
      const cur = S.data.categories.get(id);
      if (cur) items.unshift({ t: "categories", r: { ...cur, sort: Math.round(Number(cur.sort) || 0) } });
      else if (!rows("categories").some(c => c.kind === "income" && /remit/i.test(c.name))) {
        const after = S.data.categories.get(`${S.uid}:cat:freelance`) || S.data.categories.get(`${S.uid}:cat:salary`);
        items.unshift({ t: "categories", r: { id, name: "Family support & remittances", kind: "income", bucket: null, color: "#0f8a6c", budget: null, sort: after ? Math.round(Number(after.sort) || 0) : rows("categories").length } });
      }
      TRACK.mute = true; putMany(items); TRACK.mute = false;
      return;
    }
    const p = S.uid;
    if (S.data.accounts.size || S.data.categories.size) {
      const items = [];
      if (!S.data.categories.size) DEFAULT_CATS.forEach(([k, name, kind, bucket, color], i) => items.push({ t: "categories", r: { id: `${p}:cat:${k}`, name, kind, bucket, color, budget: null, sort: i } }));
      items.push({ t: "settings", r: { id: settingsId(), data: { ...storedSettings(), seeded: true, remit: true, v326: true, v346: true, v358: true, v362: true, v3100: true } } });
      TRACK.mute = true; putMany(items); TRACK.mute = false;
      return;
    }
    const items = [];
    const gc = guessCur();
    [["cash-usd", "Cash", gc, "cash"], ["bank", "Bank account", gc, "bank"], ["savings", "Savings", gc, "savings"]]
      .forEach(([k, name, currency, kind], i) => items.push({ t: "accounts", r: { id: `${p}:acc:${k}`, name, currency, kind, opening_balance: 0, sort: i, archived: false } }));
    DEFAULT_CATS.forEach(([k, name, kind, bucket, color], i) => items.push({ t: "categories", r: { id: `${p}:cat:${k}`, name, kind, bucket, color, budget: null, sort: i } }));
    items.push({ t: "settings", r: { id: settingsId(), data: { ...storedSettings(), seeded: true, remit: true, v326: true, v346: true, v358: true, v362: true, v3100: true } } });
    TRACK.mute = true;
    putMany(items);
    TRACK.mute = false;
  }

  function addSub(c, value) {
    const cur = S.data.categories.get(c.id) || c, name = subName(value), list = subsOf(cur);
    if (!name) return { error: "Give the subcategory a name." };
    const same = list.find(o => sameName(o.name, name));
    if (same) return { id: same.id };
    if (list.length >= MAX_SUBS) return { error: "A category can have up to 20 subcategories." };
    const id = newId().slice(0, 13);
    put("categories", { ...cur, subs: [...list, { id, name }] });
    return { id };
  }
  const catKey = n => String(n || "").trim().toLowerCase();
  function missingDefaultCats(kind) {
    const have = new Set();
    for (const c of rows("categories")) if (c.kind === kind) { have.add(catKey(c.name)); have.add(catKey(tr(c.name))); }
    return DEFAULT_CATS.filter(([k, name, kd]) => kd === kind && !S.data.categories.has(`${S.uid}:cat:${k}`) && !have.has(catKey(name)) && !have.has(catKey(tr(name))))
      .map(([k, name, kd, bucket, color]) => ({ id: `${S.uid}:cat:${k}`, name, kind: kd, bucket, color }));
  }
  function addDefaultCat(d) {
    const maxSort = Math.max(-1, ...rows("categories").map(r => r.sort || 0));
    const bucket = d.kind === "expense" ? (planGroups().some(g => g.id === d.bucket) ? d.bucket : groupOf(null)) : null;
    const row = { id: d.id, name: d.name, kind: d.kind, bucket, color: d.color, budget: null, sort: maxSort + 1 };
    put("categories", row);
    return row;
  }

  const NOTE_SKIP_DEFAULT = ["groceries", "home", "bills", "generator", "transport", "parking", "care", "subs", "salary", "debt"];
  function noteSkipSet() {
    const v = storedSettings().noteSkip;
    if (Array.isArray(v)) return new Set(v);
    return new Set(rows("categories").filter(c => NOTE_SKIP_DEFAULT.includes(String(c.id).split(":cat:")[1])).map(c => c.id));
  }
  const noteNeeded = catId => settings().noteRequired && !(catId && noteSkipSet().has(catId));
  const noteRule = f => f.kind === "loan" ? noteNeeded(null) : f.adjust ? !(f.category && (noteSkipSet().has(f.category) || isSalaryCat(cat(f.category)))) : noteNeeded(f.category) && !isSalaryCat(cat(f.category));
  const isSalaryCat = c => !!c && c.kind === "income" && (/:cat:salary$/.test(c.id) || /salary|salaire|wage|راتب|معاش/i.test(c.name));
  function settlePlan(payday) {
    const src = acc(payday.account_id);
    if (!src) return [];
    const bal = balances();
    let left = Number(payday.amount) || 0;
    const out = [];
    const owing = rows("accounts").filter(o => !o.archived && o.id !== src.id && (bal.get(o.id) || 0) < 0)
      .sort((p, q) => (q.kind === "card") - (p.kind === "card") || bySort(p, q));
    for (const o of owing) {
      if (left <= 0) break;
      const owed = -(bal.get(o.id) || 0);
      const pay = Math.min(left, roundCur(convert(owed, o.currency, src.currency), src.currency));
      if (pay <= 0) continue;
      const toAmt = o.currency === src.currency ? pay : Math.min(owed, roundCur(convert(pay, src.currency, o.currency), o.currency));
      out.push({ acc: o, pay, toAmt, owed });
      left = roundCur(left - pay, src.currency);
    }
    return out;
  }
  function settleSheet(payday, plan) {
    const src = acc(payday.account_id);
    const on = new Set(plan.map(p => p.acc.id));
    const body = h("div", { class: "form" });
    const btn = h("button", { type: "button", class: "btn" });
    const draw = () => {
      const total = plan.filter(p => on.has(p.acc.id)).reduce((t, p) => t + p.pay, 0);
      body.replaceChildren(
        h("p", null, `Some accounts went below zero. Pay them back from ${src.name} now?`),
        h("div", { class: "card flush" }, plan.map(p => h("label", { class: "row settle-row" },
          h("input", { type: "checkbox", checked: on.has(p.acc.id), on: { change: e => { if (e.target.checked) on.add(p.acc.id); else on.delete(p.acc.id); draw(); } } }),
          h("span", { class: "row-main" }, h("span", { class: "row-title" }, p.acc.name), h("span", { class: "row-sub" }, p.toAmt < p.owed ? `Owes ${fmt(p.owed, p.acc.currency, { show: true })} · part of it` : `Owes ${fmt(p.owed, p.acc.currency, { show: true })}`)),
          h("span", { class: "amt num" }, fmt(p.pay, src.currency, { show: true }))))),
        h("p", { class: "hint" }, "Each one is saved as a transfer, so you can edit or delete it later."),
        h("button", { type: "button", class: "btn alt", on: { click: () => { track("add", "settle_no"); closeSheet(); } } }, "Not now"));
      btn.textContent = total > 0 ? tr("Pay back") + " " + fmt(total, src.currency, { show: true }) : tr("Pick at least one");
      btn.disabled = total <= 0;
    };
    btn.addEventListener("click", () => {
      const now = new Date().toISOString();
      const items = plan.filter(p => on.has(p.acc.id)).map(p => ({ t: "transactions", r: { id: `${payday.id}~set~${p.acc.id}`.slice(0, 160), kind: "transfer", amount: p.pay, currency: src.currency, rate: rateOf(src.currency), account_id: src.id, to_account_id: p.acc.id, to_amount: p.toAmt, category_id: null, note: "Paid back from salary", occurred_on: payday.occurred_on, rule_id: null, receipt: null, created_at: now } })).filter(i => !S.data.transactions.has(i.r.id));
      if (items.length) putMany(items);
      track("add", "settle_yes");
      closeSheet();
      toast(items.length === 1 ? "1 account paid back." : `${items.length} accounts paid back.`);
    });
    draw();
    toneSheet("#3b74d0", "Pay back what you owe?", body, btn);
  }

  const isSalaryRule = r => r.kind === "income" && r.remind == null && isSalaryCat(cat(r.category_id));
  const dueSalary = () => rows("rules").filter(r => r.active && !r.deleted_at && acc(r.account_id) && DATE_RE.test(r.next_on) && r.next_on <= today() && isSalaryRule(r) && store.get("paySnooze:" + r.id, "") !== today()).sort((a, b) => a.next_on < b.next_on ? -1 : 1)[0] || null;
  function confirmSalary(r, amount, on) {
    const a = acc(r.account_id);
    if (!a) return;
    const id = `${r.id}@${r.next_on}`;
    const items = [];
    let row = null;
    if (amount > 0 && !S.data.transactions.has(id)) {
      row = { id, kind: "income", amount: roundCur(amount, a.currency), currency: a.currency, rate: rateOf(a.currency), account_id: a.id, to_account_id: null, to_amount: null, category_id: r.category_id, sub: r.sub || null, note: r.note, occurred_on: DATE_RE.test(on || "") && on <= today() && on <= r.next_on ? on : r.next_on <= today() ? r.next_on : today(), rule_id: r.id, receipt: null, created_at: new Date().toISOString() };
      items.push({ t: "transactions", r: row });
    }
    items.push({ t: "rules", r: { ...r, next_on: nextMonthDay(r.next_on, r.day) } });
    putMany(items);
    track("add", amount > 0 ? "salary_yes" : "salary_skip");
    if (!row) return;
    toast(`${fmt(amount, a.currency, { show: true })} added to ${a.name}.`);
    const plan = settlePlan(row);
    if (plan.length) setTimeout(() => settleSheet(row, plan), 450);
    else setTimeout(() => goalNudge(row), 450);
  }
  function goalNudge(pay) {
    const src = acc(pay.account_id);
    if (!src) return;
    const list = settings().goals.map(g => ({ g, a: goalAcc(g), n: goalNeed(g) }))
      .filter(x => x.a && x.a.id !== src.id && x.n.toDo > 0)
      .map(x => ({ ...x, amt: Math.min(Number(pay.amount) || 0, roundCur(convert(x.n.toDo, mainCur(), src.currency), src.currency)) }))
      .filter(x => x.amt > 0);
    if (!list.length) return;
    const go = x => { closeSheet(); setTimeout(() => txnSheet(null, { kind: "transfer", account: src.id, to: x.a.id, amount: String(x.amt), note: x.g.name }), 320); };
    const body = h("div", { class: "form goal-nudge" },
      h("p", { class: "hint" }, "Move it now, before the month's spending starts."),
      h("div", { class: "card flush" }, list.map(x => h("div", { class: "row" },
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, x.g.name), h("span", { class: "row-sub" }, `${src.name} → ${x.a.name}`)),
        h("button", { type: "button", class: "btn sm", on: { click: () => go(x) } }, `Move ${fmt(x.amt, src.currency, { whole: true })}`)))));
    toneSheet("#17936a", "Put this month's savings aside?", body, h("button", { type: "button", class: "btn alt", on: { click: () => { track("goal", "nudge_later"); closeSheet(); } } }, "Not now"));
    track("goal", "nudge");
  }
  function salaryOther(r) {
    const a = acc(r.account_id);
    const input = h("input", { class: "input num", id: "pay-amt", inputmode: "decimal", value: String(Number(r.amount)), autocomplete: "off" });
    const hi = today(), lo = r.next_on > hi ? addDays(r.next_on, -EARLY_DAYS) : r.next_on;
    const dIn = h("input", { class: "input", id: "pay-day", type: "date", value: r.next_on < hi ? r.next_on : hi, min: lo, max: hi });
    const err = h("p", { class: "form-err", role: "alert" });
    const body = h("div", { class: "form" },
      h("label", { class: "field" }, h("span", null, "Day you got paid"), dIn),
      h("label", { class: "field" }, h("span", null, `How much did you get? (${curSymbol(a.currency)})`), input),
      h("label", { class: "check" }, h("input", { type: "checkbox", id: "pay-keep" }), h("span", null, "Use this amount every month from now on")),
      err,
      h("button", { type: "button", class: "btn alt", on: { click: () => { closeSheet(); confirmSalary(r, 0); toast("Skipped this month."); } } }, "I didn't get it this month"));
    const save = h("button", { type: "button", class: "btn", on: { click: () => {
      const v = parseAmt(input.value);
      if (!v) { err.textContent = tr("Enter an amount above zero."); return; }
      const on = dIn.value;
      if (!DATE_RE.test(on) || on < lo || on > hi) { err.textContent = tr("Pick a day between the last 10 days and today."); return; }
      const keep = document.getElementById("pay-keep").checked;
      const rule = keep ? { ...r, amount: roundCur(v, a.currency) } : r;
      closeSheet();
      confirmSalary(rule, v, on);
    } } }, "Add it");
    toneSheet("#17936a", "Your salary", body, save);
  }
  function salaryGuess() {
    const sc = rows("categories").filter(c => isSalaryCat(c)).sort((p, q) => /:cat:salary$/.test(q.id) - /:cat:salary$/.test(p.id))[0] || null;
    const rule = rows("rules").filter(r => isSalaryRule(r)).sort((p, q) => q.active - p.active)[0] || null;
    const last = rows("transactions").filter(x => x.kind === "income" && isSalaryCat(cat(x.category_id))).sort(byRecent)[0] || null;
    const accs = rows("accounts").filter(o => !o.archived).sort(bySort);
    const spendable = id => id && acc(id) && !acc(id).archived && acc(id).kind !== "savings";
    const pickAcc = rule && acc(rule.account_id) ? rule.account_id : [last && last.account_id, store.get("lastAcc:income", null), (accs.find(o => o.kind === "bank") || {}).id, (accs.find(o => o.kind !== "savings") || {}).id].find(spendable) || (accs[0] || {}).id || null;
    const a = acc(pickAcc);
    const plan = fixedIncome(thisMonth()) || 0;
    const amount = rule ? Number(rule.amount) : a && plan ? roundCur(convert(plan, mainCur(), a.currency), a.currency) : last ? roundCur(convert(Number(last.amount), last.currency, a ? a.currency : last.currency), a ? a.currency : last.currency) : 0;
    const day = rule ? rule.day : last ? Math.min(28, Number(last.occurred_on.slice(8)) || 1) : 1;
    return { cat: sc, rule, account: pickAcc, amount, day };
  }
  const salaryOn = () => rows("rules").some(r => r.active && isSalaryRule(r));
  const EARLY_DAYS = 10;
  const earlySalary = (on = today()) => rows("rules").filter(r => r.active && !r.deleted_at && acc(r.account_id) && DATE_RE.test(r.next_on) && isSalaryRule(r)
    && r.next_on > on && dayGap(on, r.next_on) <= EARLY_DAYS && !S.data.transactions.has(`${r.id}@${r.next_on}`)).sort((a, b) => a.next_on < b.next_on ? -1 : 1)[0] || null;
  function salaryMatch(f, a, amt) {
    if (f.kind !== "income" || !a || !(amt > 0) || !DATE_RE.test(f.date) || f.date > today()) return null;
    const r = earlySalary(f.date);
    if (!r) return null;
    if (isSalaryCat(cat(f.category))) return r;
    if (f.category && cat(f.category) && cat(f.category).kind === "income") return null;
    const want = Number(r.amount), got = convert(amt, a.currency, r.currency || acc(r.account_id).currency);
    return want > 0 && Math.abs(got - want) <= want * 0.15 ? r : null;
  }
  const salaryGotEarly = r => rows("transactions").find(t => t.rule_id === r.id && t.kind === "income" && monthOf(t.occurred_on) === thisMonth() && String(t.id).startsWith(r.id + "@") && t.id.slice(r.id.length + 1) > t.occurred_on) || null;
  function firstPayday(day) {
    const t = today();
    const [y, m] = t.split("-").map(Number);
    const dim = new Date(y, m, 0).getDate();
    const here = `${t.slice(0, 7)}-${String(Math.min(day, dim)).padStart(2, "0")}`;
    return here >= t ? here : nextMonthDay(here, day);
  }
  function salarySheet() {
    const g = salaryGuess();
    if (!g.cat) { toast("Add an income category named Salary first.", "error"); return; }
    const accs = rows("accounts").filter(o => !o.archived).sort(bySort);
    if (!accs.length) { toast("Add an account first."); return; }
    const f = { amount: g.amount ? String(g.amount) : "", account: g.account || accs[0].id, day: g.day };
    const editing = g.rule && g.rule.active;
    const err = h("p", { class: "form-err", role: "alert" });
    const amountIn = h("input", { id: "sal-amt", class: "input num", inputmode: "decimal", autocomplete: "off", placeholder: "0", value: f.amount, on: { input: e => { f.amount = e.target.value; } } });
    const accSel = h("select", { id: "sal-acc", class: "input", on: { change: e => { f.account = e.target.value; draw(); } } }, accs.map(o => accOpt(o, o.id === f.account)));
    const daySel = h("select", { id: "sal-day", class: "input", on: { change: e => { f.day = Number(e.target.value); draw(); } } }, Array.from({ length: 28 }, (_, i) => h("option", { value: String(i + 1), selected: i + 1 === f.day }, String(i + 1))));
    const preview = h("p", { class: "sal-preview" });
    const body = h("div", { class: "form" },
      h("p", { class: "hint" }, "Every month on payday, Home asks if your salary came in. Tap yes and it's added to your account. Nothing is added without your yes."),
      h("label", { class: "field" }, h("span", null, "How much do you get?"), amountIn),
      h("label", { class: "field" }, h("span", null, "Paid into"), accSel),
      h("label", { class: "field" }, h("span", null, "Payday (day of the month)"), daySel),
      preview, err,
      editing ? h("button", { type: "button", class: "btn alt danger-text", on: { click: () => { putMany([{ t: "rules", r: { ...g.rule, active: false } }]); closeSheet(); toast("Salary stopped. You can turn it on again anytime."); } } }, "Stop adding my salary") : null);
    const draw = () => {
      const a = acc(f.account);
      preview.replaceChildren(icon("cal", "ico sm"), h("span", null, `${tr("Next payday")}: ${dayLabel(firstPayday(f.day))}${a ? ` · ${a.name}` : ""}`));
      const sym = a ? curSymbol(a.currency) : "";
      amountIn.parentElement && (amountIn.parentElement.firstChild.textContent = `${tr("How much do you get?")} (${sym})`);
    };
    const save = h("button", { type: "button", class: "btn", on: { click: () => {
      const a = acc(f.account);
      const v = parseAmt(amountIn.value);
      if (!v) { err.textContent = tr("Enter an amount above zero."); amountIn.focus(); return; }
      const amount = roundCur(v, a.currency);
      const base = g.rule || { id: newId(), note: null };
      const keepNext = g.rule && g.rule.active && g.rule.day === f.day && DATE_RE.test(g.rule.next_on);
      putMany([{ t: "rules", r: { ...base, kind: "income", amount, currency: a.currency, account_id: a.id, category_id: g.cat.id, day: f.day, next_on: keepNext ? g.rule.next_on : firstPayday(f.day), active: true } }]);
      store.set("salSugOff", true);
      track("add", editing ? "salary_edit" : "salary_on");
      closeSheet();
      toast(editing ? "Salary updated." : "Done. On payday we'll ask you before adding it.");
    } } }, editing ? "Save" : "Turn it on");
    draw();
    toneSheet("#17936a", editing ? "Your salary" : "Add my salary every month", body, save);
  }
  function salarySuggest() {
    if (salaryOn() || store.get("salSugOff", false)) return null;
    const g = salaryGuess();
    if (!g.cat || !g.account) return null;
    const a = acc(g.account);
    return h("section", { class: "sal-teaser" },
      h("button", { type: "button", class: "split-teaser-x", "aria-label": "Hide", on: { click: () => { store.set("salSugOff", true); render(); } } }, icon("close", "ico sm")),
      h("span", { class: "payday-ico" }, icon("work")),
      h("div", null, h("strong", null, "Add your salary automatically?"), h("small", null, g.amount > 0 ? `${tr("Suggested")}: ${fmt(g.amount, a.currency, { show: true })} → ${a.name}. ${tr("You can change it.")}` : "Set it once. On payday we ask you, then add it to your account.")),
      h("button", { type: "button", class: "btn sm", on: { click: salarySheet } }, "Set it up"));
  }

  const payDraft = {};
  function payForm(r, a) {
    const hi = today(), lo = r.next_on > hi ? addDays(r.next_on, -EARLY_DAYS) : r.next_on;
    const key = `${r.id}@${r.next_on}`;
    const d = payDraft[key] || (payDraft[key] = { on: r.next_on < hi ? r.next_on : hi, amt: String(Number(r.amount)) });
    const dIn = h("input", { class: "input", id: "home-payday", type: "date", value: d.on, min: lo, max: hi, on: { input: e => { d.on = e.target.value; }, change: e => { d.on = e.target.value; } } });
    const aIn = h("input", { class: "input num", id: "home-payamt", inputmode: "decimal", autocomplete: "off", value: d.amt, on: { input: e => { d.amt = e.target.value; } } });
    const err = h("p", { class: "form-err", role: "alert" });
    return h("div", { class: "pay-form" },
      h("label", { class: "pay-f" }, h("span", null, "Day you got paid"), dIn),
      h("label", { class: "pay-f" }, h("span", null, `${tr("Amount")} (${curSymbol(a.currency)})`), aIn),
      err,
      h("button", { type: "button", class: "btn sm pay-go", on: { click: () => {
        const v = parseAmt(aIn.value), on = dIn.value;
        if (!v) { err.textContent = tr("Enter an amount above zero."); return; }
        if (!DATE_RE.test(on) || on < lo || on > hi) { err.textContent = tr("Pick a day between the last 10 days and today."); return; }
        track("add", "salary_home");
        delete payDraft[key];
        confirmSalary(r, v, on);
      } } }, icon("check", "ico sm"), h("span", null, "Got paid")));
  }

  function paydayCard() {
    const r = dueSalary();
    if (!r) {
      const e = earlySalary();
      if (!e) return null;
      const ea = acc(e.account_id), ec = cat(e.category_id);
      return h("section", { class: "payday soon" },
        h("span", { class: "payday-ico" }, icon(ec ? catIconName(ec) || "work" : "work")),
        h("div", { class: "payday-main" },
          h("strong", null, `${tr("Salary")} · ${tr("due")} ${tr(dayLabel(e.next_on))}`),
          h("small", null, `${fmt(Number(e.amount), e.currency || ea.currency, { show: true })} → ${ea.name}`)),
        payForm(e, ea));
    }
    const a = acc(r.account_id), c = cat(r.category_id);
    const late = r.next_on < today();
    return h("section", { class: "payday" },
      h("span", { class: "payday-ico" }, icon(c ? catIconName(c) || "work" : "work")),
      h("div", { class: "payday-main" },
        h("strong", null, late ? `Did your ${calName(r.next_on.slice(0, 7))} salary come in?` : "Payday! Did your salary come in?"),
        h("small", null, `${fmt(Number(r.amount), r.currency || a.currency, { show: true })} → ${a.name}`)),
      h("div", { class: "payday-acts" },
        h("button", { type: "button", class: "btn sm", on: { click: () => confirmSalary(r, Number(r.amount)) } }, "Yes, add it"),
        h("button", { type: "button", class: "btn sm alt", on: { click: () => salaryOther(r) } }, "Other amount"),
        h("button", { type: "button", class: "link-btn", on: { click: () => { store.set("paySnooze:" + r.id, today()); render(); } } }, "Not yet")));
  }

  const salaryRows = () => rows("transactions").filter(x => x.kind === "income" && isSalaryCat(cat(x.category_id)) && x.occurred_on <= today()).sort(byRecent);
  function usualPay(list) {
    const rule = rows("rules").find(r => r.active && isSalaryRule(r));
    return rule ? toMain(Number(rule.amount), rule.currency) : Math.max(0, ...list.map(txMain));
  }
  function mainPaydays() {
    const list = salaryRows(), min = usualPay(list) * 0.5, out = [];
    for (const x of [...list].reverse()) if (txMain(x) >= min && (!out.length || dayGap(out[out.length - 1].occurred_on, x.occurred_on) > 10)) out.push(x);
    return out;
  }
  const payDay = list => { const g = salaryGuess(); return g.rule ? Number(g.rule.day) || 1 : list.length ? Math.min(28, Number(list[list.length - 1].occurred_on.slice(8))) : 1; };
  function periodCard() {
    const p = payPeriods();
    if (!p) return null;
    const cfg = settings().pay, last = p.list[p.list.length - 1];
    const pays = salaryRows(), min = usualPay(pays) * 0.5;
    const x = pays.find(r => r.occurred_on > last.start && txMain(r) >= min && !cfg.skip.includes(r.id) && !cfg.ids.includes(r.id));
    if (!x) return null;
    const answer = patch => { saveSettings({ pay: { ...settings().pay, ...patch } }); S.month = null; };
    return h("section", { class: "payday" },
      h("span", { class: "payday-ico" }, icon("cal")),
      h("div", { class: "payday-main" },
        h("strong", null, `Start a new period from ${dayMonth(x.occurred_on)}?`),
        h("small", null, `${fmt(Number(x.amount), x.currency, { show: !S.hidden })} · ${tr("Budgets and statistics start again from that day.")}`)),
      h("div", { class: "payday-acts" },
        h("button", { type: "button", class: "btn sm", on: { click: () => { answer({ ids: [...settings().pay.ids, x.id] }); track("plan", "period_new"); toast("New period started."); } } }, "Yes, start"),
        h("button", { type: "button", class: "btn sm alt", on: { click: () => answer({ skip: [...settings().pay.skip, x.id] }) } }, "No, it's extra")));
  }
  function periodSheet() {
    const cfg = settings().pay, list = salaryRows().slice(0, 24);
    let on = cfg.on;
    const picked = new Set((cfg.ids.some(payTx) ? cfg.ids : mainPaydays().map(x => x.id)));
    const body = h("div", { class: "form period-form" });
    const err = h("p", { class: "form-err", role: "alert" });
    const chosen = () => salaryRows().filter(x => picked.has(x.id));
    const draw = () => {
      err.textContent = "";
      const pick = (v, title, sub) => h("button", { type: "button", class: "period-opt", "aria-pressed": String(on === v), on: { click: () => { on = v; draw(); } } }, icon(v ? "work" : "cal", "ico"), h("span", null, h("strong", null, title), h("small", null, sub)));
      const kids = [h("div", { class: "period-opts" }, pick(false, "On the 1st", "Calendar months"), pick(true, "On payday", "Paycheck to paycheck"))];
      if (on && !list.length) kids.push(h("p", { class: "hint" }, "No salary logged yet. Add your salary first, then come back here."));
      if (on && list.length) {
        const pv = buildPeriods({ day: payDay(chosen()), ids: [...picked] }, today()), cur = pv && pv.list[pv.list.length - 1];
        kids.push(h("p", { class: "period-now" }, cur ? `${tr("Now")}: ${dayMonth(cur.start)} – ${dayMonth(cur.end)}` : tr("Pick at least one payday.")),
          h("span", { class: "hlabel" }, "Which ones start a new period?"),
          h("div", { class: "card flush" }, list.map(x => h("label", { class: "row period-row" },
            h("span", { class: "row-main" }, h("span", { class: "row-title" }, dayLabel(x.occurred_on)), h("span", { class: "row-sub" }, `${fmt(Number(x.amount), x.currency, { show: !S.hidden })} · ${(acc(x.account_id) || {}).name || ""}`)),
            h("input", { type: "checkbox", checked: picked.has(x.id), "aria-label": dayLabel(x.occurred_on), on: { change: e => { if (e.target.checked) picked.add(x.id); else picked.delete(x.id); draw(); } } })))),
          h("p", { class: "hint" }, "Leave small extras off. When a new salary comes in, Home asks before starting a new period."));
      }
      kids.push(h("p", { class: "hint" }, "Your entries and their dates don't change, only how they are grouped."), err);
      body.replaceChildren(...kids);
    };
    const save = () => {
      const days = chosen();
      if (on && !days.length) return fail(err, list.length ? "Pick at least one payday." : "Add your salary first.");
      const ids = on ? days.map(x => x.id) : cfg.ids;
      const newest = days[0] ? days[0].occurred_on : "";
      const skip = on ? list.filter(x => !picked.has(x.id) && x.occurred_on >= newest).map(x => x.id) : cfg.skip;
      saveSettings({ pay: { on, day: on ? payDay([...days].reverse()) : cfg.day, ids, skip } });
      S.month = null; S.calDay = null;
      track("plan", on ? "period_pay" : "period_cal");
      closeSheet();
      render();
      toast(on ? "Your months now start on payday." : "Your months start on the 1st again.");
    };
    draw();
    toneSheet("#d39a1c", "When your month starts", body, h("button", { type: "button", class: "btn", on: { click: save } }, "Save"));
  }

  const checkMonth = () => {
    const d = dayNo(), m = thisMonth(), last = daysInMonth(m);
    return d >= last - 1 ? m : d <= 7 ? shiftMonth(m, -1) : null;
  };
  const leftOver = m => { const st = monthStats(m); return roundCur(st.income - st.spent, mainCur()); };
  function monthEndCard() {
    if (storedSettings().monthCheckOff) return null;
    const m = checkMonth();
    if (!m || store.get("mcheck:" + m, false) || store.get("mcheckSnooze", "") === today()) return null;
    if (!monthStats(m).count || !rows("accounts").some(a => !a.archived)) return null;
    const left = leftOver(m), over = m < thisMonth();
    return h("section", { class: "payday mcheck" },
      h("span", { class: "payday-ico" }, icon("piggy")),
      h("div", { class: "payday-main" },
        h("strong", null, over ? `${monthName(m)} is over. Is your money still right?` : `${monthName(m)} is ending. Is your money still right?`),
        h("small", null, left > 0 ? `${money(left, { show: true })} left over this month. Keep it or move it to savings.` : "Check your accounts match the money you really have.")),
      h("div", { class: "payday-acts" },
        h("button", { type: "button", class: "btn sm", on: { click: () => monthEndSheet(m) } }, "Check now"),
        h("button", { type: "button", class: "link-btn", on: { click: () => { store.set("mcheckSnooze", today()); render(); } } }, "Later")));
  }
  const weekKey = () => { const d = new Date(today() + "T12:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); };
  const cashAccounts = () => rows("accounts").filter(a => !a.archived && a.kind === "cash").sort(bySort);
  function cashCheckCard() {
    if (storedSettings().cashCheckOff) return null;
    const dow = new Date(today() + "T12:00:00").getDay();
    if (dow !== 0 && dow !== 1) return null;
    const wk = weekKey(), list = cashAccounts();
    if (!list.length || store.get("ccheck", "") === wk || store.get("ccheckSnooze", "") === today()) return null;
    const since = ymd(new Date(Date.now() - 7 * 864e5));
    const ids = new Set(list.map(a => a.id));
    if (!rows("transactions").some(x => x.occurred_on >= since && (ids.has(x.account_id) || ids.has(x.to_account_id)))) return null;
    return h("section", { class: "payday mcheck" },
      h("span", { class: "payday-ico" }, icon("cash")),
      h("div", { class: "payday-main" },
        h("strong", null, "Quick cash count"),
        h("small", null, "Does the cash in the app match what's in your pocket? It takes 10 seconds and keeps your balance right.")),
      h("div", { class: "payday-acts" },
        h("button", { type: "button", class: "btn sm", on: { click: cashCheckSheet } }, "Count now"),
        h("button", { type: "button", class: "link-btn", on: { click: () => { store.set("ccheckSnooze", today()); render(); } } }, "Later")));
  }
  function cashCheckSheet() {
    const done = () => { store.set("ccheck", weekKey()); track("add", "cash_check"); render(); };
    const bal = balances();
    const body = h("div", { class: "form" },
      h("p", { class: "hint" }, "Count the cash you have. If it's different, tap Fix and enter the real amount."),
      h("div", { class: "card flush" }, cashAccounts().map(a => h("div", { class: "row" },
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, a.name), h("span", { class: "row-sub num" }, fmt(bal.get(a.id) || 0, a.currency, { show: true }))),
        h("button", { type: "button", class: "btn sm alt mcheck-fix", on: { click: () => { done(); closeSheet(); setTimeout(() => balanceSheet(a), 320); } } }, "Fix")))),
      h("button", { type: "button", class: "link-btn mcheck-off", on: { click: () => { saveSettings({ cashCheckOff: true }); closeSheet(); toast("Weekly cash count turned off. Turn it on again in Settings, App."); } } }, "Don't ask me every week"));
    const btn = h("button", { type: "button", class: "btn", on: { click: () => { done(); closeSheet(); toast("Great, your cash is right."); } } }, "It matches");
    toneSheet("#c9621d", "Cash count", body, btn);
  }
  function monthEndSheet(m) {
    const done = () => { store.set("mcheck:" + m, true); store.set("ccheck", weekKey()); track("add", "month_check"); render(); };
    const list = rows("accounts").filter(a => !a.archived).sort(bySort);
    const bal = balances();
    const left = leftOver(m);
    const savings = list.find(a => a.kind === "savings");
    const from = list.filter(a => a.kind !== "savings").sort((p, q) => toMain(bal.get(q.id) || 0, q.currency) - toMain(bal.get(p.id) || 0, p.currency))[0];
    const fromBal = from ? roundCur(bal.get(from.id) || 0, from.currency) : 0;
    const saveAmt = left > 0 ? Math.min(fromBal, roundCur(convert(left, mainCur(), from.currency), from.currency)) : fromBal;
    const body = h("div", { class: "form" },
      h("p", { class: "hint" }, "Compare each account with the money you really have. If one is different, fix it so your history stays right."),
      h("div", { class: "card flush" }, list.map(a => h("div", { class: "row" },
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, a.name), h("span", { class: "row-sub num" }, fmt(bal.get(a.id) || 0, a.currency, { show: true }))),
        h("button", { type: "button", class: "btn sm alt mcheck-fix", on: { click: () => { done(); closeSheet(); setTimeout(() => balanceSheet(a), 320); } } }, "Fix")))),
      fromBal > 0 ? h("div", { class: "mcheck-save" },
        h("span", { class: "payday-ico" }, icon("piggy")),
        h("div", null, h("strong", null, left > 0 ? `${money(left, { show: true })} left over in ${monthName(m)}` : `${fmt(fromBal, from.currency, { show: true })} still in ${from.name}`), h("small", null, savings ? `Put some aside in ${savings.name}?` : "Put some aside in a savings account?")),
        h("button", { type: "button", class: "btn sm", on: { click: () => { done(); closeSheet(); setTimeout(() => txnSheet(null, { kind: "transfer", account: from.id, to: savings ? savings.id : undefined, amount: String(saveAmt), note: `${monthName(m)} left over` }), 320); } } }, "Move to savings")) : null,
      h("button", { type: "button", class: "link-btn mcheck-off", on: { click: () => { saveSettings({ monthCheckOff: true }); closeSheet(); toast("Month-end check turned off. Turn it on again in Settings, App."); } } }, "Don't ask me every month"));
    const btn = h("button", { type: "button", class: "btn", on: { click: () => { done(); closeSheet(); toast("Great, all set for next month."); } } }, "Everything is right");
    toneSheet("#1c8a96", `${monthName(m)} check`, body, btn);
  }

  function runRules() {
    const t = today();
    const items = [];
    for (const r of rows("rules")) {
      if (!r.active || !acc(r.account_id) || !DATE_RE.test(r.next_on)) continue;
      if (isSalaryRule(r)) continue;
      let next = r.next_on;
      let n = 0;
      while (next <= t && n < 24) {
        const id = `${r.id}@${next}`;
        if (!S.data.transactions.has(id)) {
          items.push({ t: "transactions", r: { id, kind: r.kind, amount: Number(r.amount), currency: r.currency, rate: rateOf(r.currency), account_id: r.account_id, to_account_id: null, to_amount: null, category_id: r.category_id, sub: r.sub || null, note: r.note, occurred_on: next, rule_id: r.id, created_at: new Date().toISOString() } });
        }
        next = nextMonthDay(next, r.day);
        n++;
      }
      if (next !== r.next_on) items.push({ t: "rules", r: { ...r, next_on: next } });
    }
    if (items.length) putMany(items);
  }

  let balMemo = { ver: -1, value: null };
  function balances() {
    if (balMemo.ver === ver) return balMemo.value;
    const b = new Map(rows("accounts").map(a => [a.id, Number(a.opening_balance) || 0]));
    const add = (id, v) => b.set(id, (b.get(id) || 0) + v);
    for (const x of rows("transactions")) {
      const amt = Number(x.amount) || 0;
      if (x.kind === "income" || x.kind === "loan_in") add(x.account_id, amt);
      else if (x.kind === "expense" || x.kind === "loan_out") add(x.account_id, -amt);
      else {
        add(x.account_id, -amt);
        if (x.to_account_id) add(x.to_account_id, Number(x.to_amount) || 0);
      }
    }
    balMemo = { ver, value: b };
    return b;
  }

  function loanOnlyTx(m) {
    const linked = new Set();
    for (const x of rows("transactions")) if (String(x.id).startsWith("ln-")) linked.add(String(x.id).slice(3));
    const out = [];
    for (const e of rows("loan_entries")) {
      if ((m && monthOf(e.occurred_on) !== m) || linked.has(String(e.id)) || e.note === "Starting balance") continue;
      const p = S.data.people.get(e.person_id); if (!p) continue;
      const a = Number(e.amount) || 0; if (!a) continue;
      const lent = owesMe(p) ? a > 0 : a < 0;
      out.push({ id: "ln-" + e.id, kind: lent ? "loan_out" : "loan_in", amount: Math.abs(a), currency: p.currency, rate: rateOf(p.currency), account_id: null, to_account_id: null, category_id: null, note: e.note || null, occurred_on: e.occurred_on, created_at: e.created_at || "", virtual: true });
    }
    return out;
  }
  function monthStats(m) {
    const k = ver + ":" + (payOn() ? "p:" : "") + m;
    if (memo.has(k)) return memo.get(k);
    const s = { spent: 0, income: 0, byCat: new Map(), buckets: Object.fromEntries(planGroups().map(g => [g.id, 0])), days: new Map(), biggest: null, count: 0 };
    for (const x of [...rows("transactions"), ...loanOnlyTx(m)]) {
      if (monthOf(x.occurred_on) !== m) continue;
      const u = txMain(x);
      if (x.kind === "expense") {
        s.spent += u;
        s.count++;
        s.byCat.set(x.category_id, (s.byCat.get(x.category_id) || 0) + u);
        const c = cat(x.category_id);
        const g = groupOf(c);
        s.buckets[g] = (s.buckets[g] || 0) + u;
        s.days.set(x.occurred_on, (s.days.get(x.occurred_on) || 0) + u);
        if (!s.biggest || u > txMain(s.biggest)) s.biggest = x;
      } else if (x.kind === "income") {
        s.income += u;
      } else if (x.kind === "loan_out") {
        s.spent += u;
        s.count++;
        s.loanOut = (s.loanOut || 0) + u;
        s.byCat.set("__lent", (s.byCat.get("__lent") || 0) + u);
        s.days.set(x.occurred_on, (s.days.get(x.occurred_on) || 0) + u);
      } else if (x.kind === "loan_in") {
        s.income += u;
        s.loanIn = (s.loanIn || 0) + u;
      } else if (x.kind === "transfer") {
        const from = acc(x.account_id);
        const to = acc(x.to_account_id);
        const saveGroup = planGroups().find(g => g.save);
        if (saveGroup && to && to.kind === "savings" && !(from && from.kind === "savings")) s.buckets[saveGroup.id] = (s.buckets[saveGroup.id] || 0) + u;
      } else if (x.kind === "invest") {
        s.invested = (s.invested || 0) + u;
        const saveGroup = planGroups().find(g => g.save);
        if (saveGroup) s.buckets[saveGroup.id] = (s.buckets[saveGroup.id] || 0) + u;
      }
    }
    if (memo.size > 60) memo.clear();
    memo.set(k, s);
    return s;
  }

  function fixedIncome(m) {
    const st = settings();
    const k = Object.keys(st.incomeSteps).filter(x => x <= m).sort().pop();
    return k ? st.incomeSteps[k] : st.income;
  }

  function incomeBase(m) {
    const st = settings();
    const s = monthStats(m);
    const own = st.incomeByMonth[m];
    if (own > 0) return { base: own, source: "month" };
    const fixed = fixedIncome(m);
    if (st.incomeMode === "fixed" && fixed > 0) return { base: fixed, source: "fixed" };
    if (s.income > 0) return { base: s.income, source: "actual" };
    const prev = [1, 2, 3].map(k => monthStats(shiftMonth(m, -k)).income).filter(v => v > 0);
    if (prev.length) return { base: prev.reduce((a, b) => a + b, 0) / prev.length, source: "estimate" };
    return { base: 0, source: "none" };
  }

  function planFor(m) {
    const st = settings();
    const s = monthStats(m);
    const { base, source } = incomeBase(m);
    return {
      base, source, s,
      buckets: st.buckets.map(g => ({ k: g.id, g, planned: base * g.pct / 100, actual: s.buckets[g.id] || 0 }))
    };
  }

  function safeToSpend() {
    const m = thisMonth();
    const p = planFor(m);
    if (!(p.base > 0)) return null;
    const left = p.buckets.filter(b => !b.g.save).reduce((a, b) => a + b.planned - b.actual, 0);
    const daysLeft = daysInMonth(m) - dayNo() + 1;
    return { perDay: Math.max(0, left) / daysLeft, left, daysLeft };
  }

  function shake(el) {
    if (!el) return;
    el.classList.remove("shake", "attn");
    void el.offsetWidth;
    el.classList.add("shake", "attn");
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    setTimeout(() => el.classList.remove("attn"), 1600);
  }
  function fail(errEl, msg, target) {
    if (errEl) errEl.textContent = tr(msg);
    toast(msg, "error");
    shake(target || errEl);
  }
  function toast(msg, kind) {
    toastEl.className = kind === "error" ? "error" : "";
    toastEl.replaceChildren(icon(kind === "error" ? "warn" : "check", "ico sm"), h("span", null, msg));
    toastEl.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => toastEl.classList.remove("show"), 2800);
  }

  function keepFocus(fn) {
    const a = document.activeElement;
    const id = a && a.id;
    let sel = null;
    try { if (a && typeof a.selectionStart === "number") sel = [a.selectionStart, a.selectionEnd]; } catch { sel = null; }
    fn();
    if (!id) return;
    const el = document.getElementById(id);
    if (el && el !== document.activeElement) {
      el.focus({ preventScroll: true });
      if (sel) try { el.setSelectionRange(sel[0], sel[1]); } catch { }
    }
  }

  function go(view) {
    S.view = view;
    S.accFrom = null;
    track("view", view);
    S.armed = null;
    if (view === "settings") { Object.assign(S, { setPage: null, setTab: "money", setDir: "", setFind: false, setQuery: "", setY: 0 }); loadPushState(); }
    if (view === "insights" || view === "plan") S.month = S.month || thisMonth();
    render();
    window.scrollTo(0, 0);
  }

  const VIEWS = {
    home: { title: "BudgetSplit", draw: viewHome },
    activity: { title: "Activity", draw: viewActivity },
    insights: { title: "Insights", draw: viewInsights },
    plan: { title: "Plan", draw: viewPlan },
    people: { title: "Shared", draw: viewPeople },
    admin: { title: "Admin", draw: viewAdmin },
    settings: { title: "Settings", draw: viewSettings }
  };

  function closeFan() {
    const f = document.querySelector(".add-fan");
    if (!f) return;
    f.classList.remove("open");
    setTimeout(() => f.remove(), 220);
  }
  function spendState() {
    const m = thisMonth(), p = planFor(m);
    let total = 0, used = 0;
    if (p.base > 0) for (const b of p.buckets) { if (!b.g.save) { total += b.planned; used += b.actual; } }
    if (!(total > 0)) {
      total = 0; used = 0;
      const st = monthStats(m);
      for (const c of rows("categories")) if (c.kind === "expense" && Number(c.budget) > 0) { total += Number(c.budget); used += st.byCat.get(c.id) || 0; }
    }
    if (!(total > 0)) return { mood: "calm", share: 0 };
    const share = used / total, time = dayNo() / daysInMonth(m);
    return { mood: share > 1 ? "over" : share > 0.25 && share > time + 0.12 ? "fast" : "calm", share: Math.max(0, Math.min(1, share)) };
  }
  const ADD_SAYS = { calm: "", fast: "Spending fast this month", over: "Over budget this month" };
  function pocketButton() {
    const el = (tag, at, ...kids) => { const n = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(at)) n.setAttribute(k, v); n.append(...kids); return n; };
    const grad = (id, ...cls) => el("linearGradient", { id, x1: "0", y1: "0", x2: ".7", y2: "1" }, ...cls.map((c, k) => el("stop", { offset: String(k / (cls.length - 1)), class: c })));
    const EDGE = "M9 40C22 40 22 81 60 81S98 40 111 40";
    const card = (cls, x, y, w, r, id) => el("g", { class: "pk-card " + cls },
      el("rect", { x, y, width: w, height: 90, rx: r, fill: `url(#${id})` }),
      el("rect", { x: x + .5, y: y + .5, width: w - 1, height: 89, rx: r - .5, class: "pk-rim" }));
    const front = card("pk-front", 27, 21, 66, 15, "pk-g1");
    front.append(el("path", { d: "M27 21H70L48 92H27Z", class: "pk-sheen", "clip-path": "url(#pk-c2)" }), el("path", { d: "M50 50H70M60 40V60", class: "pk-plus" }));
    return el("svg", { viewBox: "0 0 120 90", class: "pocket", "aria-hidden": "true" },
      el("defs", {}, grad("pk-g1", "s1", "s2", "s3"), grad("pk-g2", "s4", "s5"), grad("pk-g3", "s6", "s7"),
        el("clipPath", { id: "pk-c1" }, el("path", { d: "M0 -30H120V40H111C98 40 98 81 60 81S22 40 9 40H0Z" })),
        el("clipPath", { id: "pk-c2" }, el("rect", { x: 27, y: 21, width: 66, height: 90, rx: 15 }))),
      el("g", { "clip-path": "url(#pk-c1)" }, card("pk-b2", 39, 7, 42, 11, "pk-g3"), card("pk-b1", 33, 14, 54, 13, "pk-g2"), front, el("g", { "clip-path": "url(#pk-c2)" }, ...[18, 16, 14, 12, 10, 8, 6, 4].map(w => el("path", { d: EDGE, class: "pk-shade", "stroke-width": w })))),
      el("path", { d: EDGE, class: "pk-track" }),
      el("path", { d: EDGE, class: "pk-fill", pathLength: "100" }));
  }
  function paintAdd() {
    const add = document.querySelector(".tab-add");
    if (!add) return;
    const { mood, share } = spendState();
    add.dataset.mood = mood;
    add.classList.toggle("has-share", share > 0);
    add.querySelector(".pk-fill").style.strokeDasharray = `${(share * 100).toFixed(1)} 100`;
    add.setAttribute("aria-label", [tr("Add. Press and hold for more choices"), tr(ADD_SAYS[mood])].filter(Boolean).join(". "));
  }
  function addFan() {
    if (document.querySelector(".add-fan")) return;
    const go2 = fn => () => { closeFan(); fn(); };
    const item = (k, ic, label, fn, disabled) => h("button", { type: "button", class: "fan-item k-" + k, disabled: !!disabled, on: { click: go2(fn) } }, h("span", { class: "fan-ico" }, icon(ic)), h("span", null, label));
    const many = rows("accounts").filter(a => !a.archived).length > 1;
    const fan = h("div", { class: "add-fan", on: { click: e => { if (e.target === fan) closeFan(); } } },
      h("div", { class: "fan-row" },
        item("expense", "down", "Spent", () => txnSheet(null, { kind: "expense" })),
        item("income", "up", "Received", () => txnSheet(null, { kind: "income" })),
        item("transfer", "swap", "Transfer", () => txnSheet(null, { kind: "transfer" }), !many),
        item("loan", "coin", "Loan", () => txnSheet(null, { kind: "loan" })),
        item("split", "people", "Split", () => { go("people"); setTimeout(newGroupSheet, 300); }),
        item("bill", "bell", "Bill", () => billSheet(null))));
    document.body.append(fan);
    track("add", "hold_menu");
    requestAnimationFrame(() => fan.classList.add("open"));
    store.set("fanSeen", true);
  }
  function splitAttention() {
    let n = 0;
    for (const g of GROUPS.list.values()) {
      if (!g.joined) n++;
      else n += g.entries.filter(e => e.votes.length && !e.votes.includes(S.uid)).length;
    }
    const bal = loanBalances();
    for (const p of rows("people")) { const d = dueInfo(p); if (d && d.late && (bal.get(p.id) || 0) > 0) n++; }
    return n;
  }
  function paintSplitBadge() {
    const b = shell && shell.tabs[3] && shell.tabs[3].querySelector(".tab-badge");
    if (!b) return;
    const n = splitAttention();
    b.textContent = n ? String(Math.min(n, 9)) : "";
    b.classList.toggle("on", n > 0);
  }

  const toggleHidden = () => { S.hidden = !S.hidden; store.set("hidden", S.hidden); render(); };
  const eyeButton = () => h("button", { type: "button", class: "eye-in" + (S.hidden ? " on" : ""), role: "switch", "aria-checked": String(!!S.hidden), "aria-label": tr(S.hidden ? "Show amounts" : "Hide amounts"), on: { click: toggleHidden } }, icon(S.hidden ? "eyeOff" : "eye", "ico sm"));
  function gioStar() {
    const svg = document.createElementNS(SVGNS, "svg"), path = document.createElementNS(SVGNS, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "gio-star");
    svg.setAttribute("aria-hidden", "true");
    path.setAttribute("d", "M11 3.5c.9 5.2 3.3 7.6 8.5 8.5-5.2.9-7.6 3.3-8.5 8.5-.9-5.2-3.3-7.6-8.5-8.5C7.7 11.1 10.1 8.7 11 3.5zM19.5 2c.3 1.7 1 2.4 2.5 2.7-1.5.3-2.2 1-2.5 2.7-.3-1.7-1-2.4-2.5-2.7 1.5-.3 2.2-1 2.5-2.7z");
    svg.append(path);
    return svg;
  }
  const meName = () => String(settings().name || "").trim();
  const meMail = () => String((S.session && S.session.user && S.session.user.email) || "").trim();
  function topLine() {
    if (S.view === "home") return dfmt({ weekday: "long", day: "numeric", month: "short" }).format(new Date());
    if (S.view === "activity") { const m = thisMonth(), n = rows("transactions").filter(x => monthOf(x.occurred_on) === m).length; return `${n} ${tr(n === 1 ? "entry this month" : "entries this month")}`; }
    if (S.view === "people") { const t = owedTotals(); return t.owed > 0.5 ? tr(`${money(t.owed, { whole: true })} to collect`) : t.owe > 0.5 ? tr(`${money(t.owe, { whole: true })} to pay back`) : ""; }
    if (S.view === "insights") return tr("Where your money goes");
    if (S.view === "plan") return tr("Your monthly budget");
    if (S.view === "settings") return meName() || meMail();
    return "";
  }
  function meSheet() {
    const n = unreadCount();
    const row = (ic, c, label, fn, side) => h("button", { type: "button", class: "set-row", style: { "--c": c }, on: { click: fn } }, h("span", { class: "set-glyph" }, icon(ic, "ico sm")), h("span", { class: "set-row-t" }, label), side || null, icon("fwd", "ico sm"));
    const then = fn => () => { closeSheet(); setTimeout(fn, 330); };
    toneSheet("#5f7085", meName() || "Profile", h("div", { class: "form me-menu" },
      meMail() ? h("p", { class: "hint" }, document.createTextNode(meMail())) : null,
      h("div", { class: "hcard" },
        row("bell", "#e8892b", "Notifications", () => inboxSheet(), n ? h("span", { class: "set-pill num" }, `${n} ${tr("new")}`) : null),
        row("gear", "#5b7083", "Settings", then(() => go("settings"))),
        row(S.hidden ? "eye" : "eyeOff", "#3b74d0", S.hidden ? "Show amounts" : "Hide amounts", () => { closeSheet(); toggleHidden(); }),
        row("people", "#8a6be0", "Switch profile", () => profilesSheet()))));
  }
  function buildShell() {
    const title = h("h1");
    const status = h("button", { type: "button", class: "status", on: { click: () => sync() } });
    const bell = h("button", { type: "button", class: "key bell-btn", "aria-label": "Notifications", on: { click: inboxSheet } }, icon("bell"), h("span", { class: "bell-badge" }));
    const eye = h("button", { type: "button", class: "key eye-btn", role: "switch", on: { click: toggleHidden } }, h("span", { class: "priv-knob" }));
    const help = h("button", { type: "button", class: "help-btn ask-pill", "aria-label": "Ask Gio", on: { click: assistantSheet } }, gioMark("gio ask-gio"), gioStar(), h("span", { class: "ask-tx" }, "Ask Gio"), h("span", { class: "ask-short" }, "Gio"));
    let pressT = 0, pressed = false;
    const gear = h("button", { type: "button", class: "key gear-btn me-btn", "aria-label": "Profile and settings", on: {
      pointerdown: () => { pressed = false; clearTimeout(pressT); pressT = setTimeout(() => { pressed = true; if (navigator.vibrate) navigator.vibrate(10); profilesSheet(); }, 450); },
      pointerup: () => clearTimeout(pressT), pointerleave: () => clearTimeout(pressT), pointercancel: () => clearTimeout(pressT),
      contextmenu: e => e.preventDefault(),
      click: e => { if (pressed) { pressed = false; e.preventDefault(); return; } meSheet(); } } }, h("span", { class: "me-init" }));
    const sub = h("small", { class: "top-sub" });
    const main = h("main", { class: "view" });
    const tab = (view, label, ic) => h("button", { type: "button", class: "tab", "data-view": view, on: { click: () => go(view) } }, icon(ic), h("span", null, label));
    const tabs = [tab("home", "Home", "home"), tab("activity", "Activity", "list"), tab("plan", "Plan", "plan"), tab("people", "Shared", "people")];
    tabs[3].append(h("span", { class: "tab-badge", "aria-hidden": "true" }));
    let holdT = null, held = false;
    const add = h("button", { type: "button", class: "tab-add", "aria-label": "Add. Press and hold for more choices", on: {
      pointerdown: () => { held = false; clearTimeout(holdT); holdT = setTimeout(() => { held = true; if (navigator.vibrate) navigator.vibrate(10); addFan(); }, 420); },
      pointerup: () => clearTimeout(holdT), pointerleave: () => clearTimeout(holdT), pointercancel: () => clearTimeout(holdT),
      contextmenu: e => e.preventDefault(),
      click: () => { if (held) { held = false; return; } if (document.querySelector(".add-fan")) return closeFan(); txnSheet(null); }
    } }, pocketButton());
    const lens = h("span", { class: "lens", "aria-hidden": "true" });
    const brand = h("div", { class: "side-brand" }, h("img", { src: "icons/icon-192-r.png", alt: "" }), h("span", null, ...brandMark()));
    const sideAdd = h("button", { type: "button", class: "side-add", on: { click: () => txnSheet(null) } }, icon("plus", "ico"), "New entry");
    const sideSettings = h("button", { type: "button", class: "tab side-only", "data-view": "settings", on: { click: () => go("settings") } }, icon("gear"), h("span", null, "Settings"));
    const tabsEl = h("div", { class: "tabs glass" }, lens, tabs[0], tabs[1], add, tabs[2], tabs[3], sideSettings);
    const ORDER = ["home", "activity", null, "plan", "people"];
    let drag = null, dragEnd = 0;
    const dragStop = () => { tabsEl.classList.remove("dragging"); tabs.forEach(t => t.classList.remove("over")); drag = null; };
    const snap = near => { const i = near; return ORDER[i] ? i : (S.view === "activity" || near < 2 ? 1 : 3); };
    tabsEl.addEventListener("pointerdown", e => {
      if (window.innerWidth >= 900 || (e.pointerType === "mouse" && e.button !== 0) || e.target.closest(".tab-add")) return;
      const r = tabsEl.getBoundingClientRect();
      drag = { id: e.pointerId, x0: e.clientX, left: r.left + 5, w: (r.width - 10) / 5, moved: false, pos: 0 };
    });
    tabsEl.addEventListener("pointermove", e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.abs(e.clientX - drag.x0) < 8) return;
      if (!drag.moved) { drag.moved = true; try { tabsEl.setPointerCapture(e.pointerId); } catch { } tabsEl.classList.add("dragging"); }
      const pos = Math.max(0, Math.min(4 * drag.w, e.clientX - drag.left - drag.w / 2));
      drag.pos = pos;
      lens.style.transform = `translateX(${pos}px)`;
      const idx = snap(Math.round(pos / drag.w));
      tabs.forEach(t => t.classList.toggle("over", t.dataset.view === ORDER[idx]));
    });
    const dragDone = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      dragStop();
      if (!d.moved) return;
      dragEnd = Date.now();
      const view = ORDER[snap(Math.round(d.pos / d.w))];
      if (e.type === "pointerup" && view && view !== S.view) go(view); else render();
    };
    tabsEl.addEventListener("pointerup", dragDone);
    tabsEl.addEventListener("pointercancel", dragDone);
    tabsEl.addEventListener("click", e => { if (Date.now() - dragEnd < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
    const nav = h("nav", { class: "dock", "aria-label": "Sections" }, brand, sideAdd, tabsEl);
    const dockBal = h("button", { type: "button", class: "top-bal", tabindex: "-1", "aria-hidden": "true", on: { click: () => window.scrollTo({ top: 0, behavior: RM.matches ? "auto" : "smooth" }) } }, h("span", { class: "top-bal-amt num" }), h("span", { class: "top-bal-safe num" }));
    const top = h("header", { class: "top" }, gear, h("div", { class: "top-title" }, title, sub, dockBal), h("div", { class: "tool keys" }, status, eye, bell, help));
    const ptr = h("div", { class: "ptr", "aria-hidden": "true" }, icon("sync"));
    root.replaceChildren(h("div", { class: "shell" }, top, ptr, main, nav));
    shell = { title, sub, status, eye, bell, gear, main, tabs: [...tabs, sideSettings], top, ptr, lens, dockBal, lastView: null };
  }

  function renderStatus() {
    if (!shell) return;
    const el = shell.status;
    const pending = S.outbox.length;
    let text = "";
    let ic = "sync";
    let cls = "status";
    let label;
    if (!navigator.onLine || S.offline) {
      ic = "cloudOff"; cls += " warn";
      text = pending ? `Offline · ${pending}` : "Offline";
      label = pending ? `Offline. ${pending} changes will sync when you're back online.` : "Offline. Showing your saved copy.";
    } else if (S.syncing) {
      cls += " spin"; label = "Syncing";
    } else if (S.syncError) {
      ic = "warn"; cls += " warn"; text = "Retry";
      label = "Couldn't sync. Tap to try again.";
    } else if (pending) {
      text = String(pending); label = `${pending} changes waiting to sync. Tap to sync now.`;
    } else {
      label = S.syncedAt ? `Synced ${ago(S.syncedAt)}. Tap to sync now.` : "Tap to sync now.";
    }
    el.className = cls + (!text && !(!navigator.onLine || S.offline) ? " quiet" : "");
    el.setAttribute("aria-label", tr(label));
    el.title = tr(label);
    el.replaceChildren(icon(ic), ...(text ? [h("span", null, text)] : []));
  }

  let budgetVer = -1, budgetBoot = true;
  function budgetWatch() {
    if (budgetVer === ver || !S.uid) return;
    budgetVer = ver;
    const m = thisMonth(), st = monthStats(m), hits = [];
    for (const c of rows("categories")) {
      const b = Number(c.budget) || 0;
      if (c.kind !== "expense" || b <= 0) continue;
      const pct = (st.byCat.get(c.id) || 0) / b * 100, lvl = pct >= 100 ? 100 : pct >= 80 ? 80 : 0;
      const key = `bAlert:${m}:${c.id}`;
      if (lvl && store.get(key, 0) < lvl) { store.set(key, lvl); hits.push({ c, lvl, spent: st.byCat.get(c.id) || 0, b }); }
    }
    const boot = budgetBoot;
    budgetBoot = false;
    if (!hits.length || storedSettings().budgetAlertsOff || ISLAND.until > Date.now()) return;
    const top = hits.sort((p, q) => q.lvl - p.lvl)[0];
    const title = top.lvl >= 100 ? `${tr(top.c.name)}: over budget` : `${tr(top.c.name)}: 80% of budget used`;
    const body = `${money(top.spent, { show: true })} ${tr("of")} ${money(top.b, { show: true })} ${tr("this month")}`;
    toast(`${tr(title)} · ${body}`, top.lvl >= 100 ? "error" : undefined);
    if (!boot && document.visibilityState !== "visible" && "Notification" in window && Notification.permission === "granted" && navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.showNotification(tr(title), { body, tag: "budget-" + top.c.id, icon: "icons/icon-192-r.png" })).catch(() => { });
  }

  const bandWatch = window.ResizeObserver ? new ResizeObserver(() => fitBand()) : null;
  let bandEl = null;
  function fitBand() {
    requestAnimationFrame(() => {
      if (!shell || !document.body.dataset.view || !shell.main.isConnected) return;
      const stack = shell.main.firstElementChild;
      if (!stack) return;
      if (bandWatch && bandEl !== stack) { if (bandEl) bandWatch.unobserve(bandEl); bandWatch.observe(stack); bandEl = stack; }
      const acts = stack.querySelector(":scope > .aura-wrap > .aura-acts");
      const full = acts || stack.querySelector(":scope > .wallet .hero, :scope > .split-hero, :scope > .sx-tabs, :scope > .pl-hero, :scope > .nh-hero, :scope > .ins-sum");
      const a = stack.firstElementChild, b = a && a.nextElementSibling;
      const top = el => { let t = 0; for (let n = el; n; n = n.offsetParent) t += n.offsetTop; return t; };
      const bottom = acts ? top(acts) + 44 : full ? top(full) + full.offsetHeight + 22 : b && b.matches(".card, section") ? top(b) + 44 : b ? top(b) + b.offsetHeight + 30 : a ? top(a) + a.offsetHeight + 30 : 0;
      document.body.style.setProperty("--band", `${Math.max(0, Math.round(bottom))}px`);
    });
  }
  addEventListener("resize", () => { fitBand(); paintBar(); placeLens(); });
  function render() {
    document.body.removeAttribute("data-view");
    queueMicrotask(paintBar);
    if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) return renderSetup();
    if (!langChosen()) return renderLangPick();
    if (!S.session && !S.offline && !S.booting) return renderAuth();
    if (S.session && !VAULT.key && !S.booting) return renderUnlock();
    if (!shell) buildShell();
    maybeOnboard();
    const v = VIEWS[S.view] || VIEWS.home;
    document.body.dataset.view = VIEWS[S.view] ? S.view : "home";
    if (v.title === "BudgetSplit") shell.title.replaceChildren(...brandMark());
    else shell.title.textContent = tr(v.title);
    { const t = topLine(); if (shell.sub.textContent !== t) shell.sub.textContent = t; }
    shell.eye.querySelector(".priv-knob").replaceChildren(icon(S.hidden ? "eyeOff" : "eye"));
    shell.eye.classList.toggle("on", !!S.hidden);
    shell.eye.setAttribute("aria-checked", String(!!S.hidden));
    { const nm = String(settings().name || (S.session && S.session.user && S.session.user.email) || "").trim(); const init = shell.gear.querySelector(".me-init"); const t = nm ? nm[0].toUpperCase() : ""; if (init.textContent !== t) init.textContent = t; if (!t && !init.firstChild) init.append(icon("user")); }
    shell.eye.setAttribute("aria-label", tr(S.hidden ? "Show amounts" : "Hide amounts"));
    const sameView = shell.lastView === S.view;
    if (sameView) { clearTimeout(shell.enterTimer); shell.main.classList.remove("enter"); }
    const next = v.draw();
    const cur = shell.main.firstElementChild;
    if (sameView && cur && shell.main.childNodes.length === 1) morph(cur, next);
    else keepFocus(() => shell.main.replaceChildren(next));
    if (!sameView) {
      shell.main.classList.remove("enter");
      void shell.main.offsetWidth;
      if (!S.vt) shell.main.classList.add("enter");
      shell.lastView = S.view;
      clearTimeout(shell.enterTimer);
      shell.enterTimer = setTimeout(() => { if (shell) { shell.main.classList.remove("enter"); fitBand(); } }, 700);
    }
    paintDockBal();
    fitBand();
    const tabOf = S.view === "insights" ? "plan" : S.view;
    for (const t of shell.tabs) t.setAttribute("aria-current", t.dataset.view === tabOf ? "page" : "false");
    const tabIndex = ["home", "activity", null, "plan", "people"].indexOf(tabOf);
    shell.lens.style.opacity = tabIndex < 0 ? "0" : "1";
    if (tabIndex >= 0) placeLens();
    paintSplitBadge();
    paintAdd();
    renderStatus();
    paintBell();
    maybeTour();
    maybeAskHome();
    maybeWhatsNew();
    maybeMonthlyReport();
    budgetWatch();
    queueQuickSummary();
    queueQuickLists();
    queueFx(!sameView);
  }

  function placeLens() {
    const on = shell && shell.tabs.find(t => t.getAttribute("aria-current") === "page" && !t.classList.contains("side-only"));
    if (!on || !on.offsetWidth) return;
    shell.lens.style.width = `${on.offsetWidth}px`;
    shell.lens.style.transform = `translateX(${on.offsetLeft - shell.lens.offsetLeft}px)`;
  }
  function paintDockBal() {
    const on = S.view === "home" && S.homeTotal != null;
    if (on) {
      const [amt, safe] = shell.dockBal.children;
      shell.dockTexts = [money(S.homeTotal), money(S.homeTotal, { whole: true }), money(S.homeTotal, { whole: true, compact: true })];
      if (!shell.dockTexts.includes(amt.textContent)) amt.textContent = shell.dockTexts[0];
      const sf = S.homeSafe ? `${money(S.homeSafe.perDay, { whole: true })} ${tr("a day")}` : tr("Total balance");
      if (safe.textContent !== sf) safe.textContent = sf;
    }
    shell.top.classList.toggle("has-bal", on);
    if (on && shell.top.classList.contains("docked")) fitDockBal();
    dockCheck();
  }
  function dockCheck() {
    if (!shell) return;
    const hero = shell.top.classList.contains("has-bal") && document.querySelector(".wallet, .nh-hero");
    const docked = !!hero && hero.getBoundingClientRect().bottom < shell.top.getBoundingClientRect().bottom + 8;
    if (shell.top.classList.contains("docked") === docked) return;
    if (docked) fitDockBal();
    shell.top.classList.toggle("docked", docked);
  }
  function fitDockBal() {
    const pill = shell.dockBal, safe = pill.children[1];
    const x0 = pill.parentElement.getBoundingClientRect().left;
    let edge = Infinity;
    for (const k of shell.top.querySelector(".tool.keys").children) { const r = k.getBoundingClientRect(); if (r.width > 0) edge = Math.min(edge, r.left); }
    const max = Math.max(90, (edge === Infinity ? innerWidth - 16 : edge) - x0 - 8);
    pill.style.setProperty("--bal-max", max + "px");
    const amt = pill.children[0], fits = () => pill.scrollWidth <= max + 1;
    amt.textContent = shell.dockTexts[0];
    safe.hidden = !safe.textContent;
    if (!safe.hidden && !fits()) safe.hidden = true;
    for (let i = 1; i < 3 && !fits(); i++) amt.textContent = shell.dockTexts[i];
  }

  function renderSetup() {
    shell = null;
    root.replaceChildren(h("div", { class: "auth" }, h("div", { class: "auth-box" },
      h("img", { class: "auth-mark", src: "icons/icon-192-r.png", alt: "" }),
      h("h1", null, "Almost ready"),
      h("p", null, "Add your Supabase project URL and anon key to ", h("code", null, "config.js"), ", then reload this page.")
    )));
  }

  const PROVIDERS = { list: [], loaded: false };
  async function loadProviders() {
    if (PROVIDERS.loaded) return false;
    try {
      const res = await fetch(`${CFG.supabaseUrl}/auth/v1/settings`, { headers: { apikey: CFG.supabaseAnonKey }, credentials: "omit" });
      const j = res.ok ? await res.json() : null;
      const ext = (j && j.external) || {};
      PROVIDERS.list = [["google", "Google"], ["azure", "Microsoft"]].filter(([id]) => ext[id] === true);
      PROVIDERS.loaded = true;
      return PROVIDERS.list.length > 0;
    } catch { return false; }
  }
  async function oauthSignIn(provider) {
    if (!navigator.onLine) return toast("Connect to the internet to sign in.", "error");
    const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname, scopes: provider === "azure" ? "email" : undefined } });
    if (error) toast("Couldn't start sign-in. Try again.", "error");
  }
  const isOAuth = () => { try { return localStorage.getItem("wallet:oauth") === "1"; } catch { return false; } };
  const setOAuth = on => { try { if (on) localStorage.setItem("wallet:oauth", "1"); else localStorage.removeItem("wallet:oauth"); } catch { } };

  const PROF_MAX = 5;
  const profiles = () => { try { const v = JSON.parse(localStorage.getItem("wallet:profiles") || "[]"); return Array.isArray(v) ? v.filter(p => p && typeof p.uid === "string" && ID_RE.test(p.uid)).slice(0, PROF_MAX) : []; } catch { return []; } };
  const saveProfiles = list => { try { localStorage.setItem("wallet:profiles", JSON.stringify(list.slice(0, PROF_MAX))); } catch { } };
  const parked = uid => { try { return localStorage.getItem("wallet:sess:" + uid); } catch { return null; } };
  function rememberProfile() {
    if (!S.uid || !S.session) return;
    const list = profiles().filter(p => p.uid !== S.uid);
    let name = "";
    try { name = String(settings().name || "").slice(0, 40); } catch { }
    list.unshift({ uid: S.uid, email: String(S.email || "").slice(0, 120), name, oauth: isOAuth() });
    saveProfiles(list);
  }
  function parkSession() {
    if (!S.uid) return;
    try { const raw = localStorage.getItem("wallet-auth"); if (raw) localStorage.setItem("wallet:sess:" + S.uid, raw); } catch { }
  }
  const leave = () => { try { persist(); } catch { } try { flushTrack(); } catch { } try { sb.auth.stopAutoRefresh(); } catch { } };
  function switchProfile(uid) {
    const p = profiles().find(x => x.uid === uid), raw = parked(uid);
    if (!p || uid === S.uid) return;
    if (!raw) { saveProfiles(profiles().filter(x => x.uid !== uid)); toast("That profile was signed out. Add it again.", "error"); return render(); }
    rememberProfile(); parkSession(); leave();
    try {
      localStorage.setItem("wallet-auth", raw);
      localStorage.setItem("wallet:lastUser", uid);
      localStorage.removeItem("wallet:adding");
    } catch { }
    setOAuth(!!p.oauth);
    location.reload();
  }
  function addProfile() {
    if (!navigator.onLine) return toast("Connect to the internet to add a profile.", "error");
    if (profiles().length >= PROF_MAX) return toast("You can add up to 5 profiles.", "error");
    rememberProfile(); parkSession(); leave();
    try {
      localStorage.setItem("wallet:adding", S.uid || "");
      localStorage.removeItem("wallet-auth");
      localStorage.removeItem("wallet:lastUser");
    } catch { }
    setOAuth(false);
    location.reload();
  }
  async function revokeParked(raw) {
    try {
      const j = JSON.parse(raw), sess = j && (j.currentSession || j);
      if (!sess || !sess.refresh_token) return;
      const tmp = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "wallet-tmp" } });
      const r = await tmp.auth.setSession({ access_token: sess.access_token, refresh_token: sess.refresh_token });
      if (!r.error) await tmp.auth.signOut({ scope: "local" });
    } catch { }
  }
  function wipeLocal(uid) {
    try {
      const prefix = `wallet:v1:${uid}:`;
      Object.keys(localStorage).filter(k => k.startsWith(prefix)).forEach(k => localStorage.removeItem(k));
      localStorage.removeItem("wallet:sess:" + uid);
      if (localStorage.getItem("wallet:deviceOwner") === uid) localStorage.removeItem("wallet:deviceOwner");
    } catch { }
  }
  async function removeProfile(uid) {
    if (uid === S.uid) return;
    const raw = parked(uid);
    saveProfiles(profiles().filter(x => x.uid !== uid));
    wipeLocal(uid);
    if (raw && navigator.onLine) revokeParked(raw);
    toast("Profile removed from this phone.");
    profilesSheet();
  }
  const profAva = (p, i) => h("span", { class: "prof-ava", style: { "--c": COLORS[i % COLORS.length] } }, String(p.name || p.email || "?").trim().charAt(0).toUpperCase());
  function profilesSheet() {
    rememberProfile();
    const list = profiles();
    let armed = null;
    const body = h("div", { class: "prof-list" });
    const draw = () => body.replaceChildren(...list.map((p, i) => {
      const me = p.uid === S.uid;
      return h("div", { class: "prof-row" + (me ? " me" : "") },
        h("button", { type: "button", class: "prof-hit", disabled: me, "aria-label": `${tr("Switch to")} ${p.email}`, on: { click: () => switchProfile(p.uid) } },
          profAva(p, i),
          h("span", { class: "prof-who" }, h("strong", null, p.name || p.email.split("@")[0]), h("small", null, p.email)),
          me ? h("span", { class: "prof-now" }, icon("check", "ico sm"), tr("Open")) : icon("fwd", "ico sm")),
        me ? null : h("button", { type: "button", class: "prof-x" + (armed === p.uid ? " armed" : ""), "aria-label": tr("Remove from this phone"), on: { click: () => { if (armed === p.uid) removeProfile(p.uid); else { armed = p.uid; draw(); } } } }, armed === p.uid ? tr("Remove") : icon("close", "ico sm")));
    }));
    draw();
    toneSheet("#5f7085", "Profiles", h("div", { class: "form" },
      h("p", { class: "hint" }, "Each profile is a separate login with its own data. Switch without signing out."),
      body),
      h("button", { type: "button", class: "btn", disabled: list.length >= PROF_MAX, on: { click: () => { closeSheet(); addProfile(); } } }, icon("plus", "ico sm"), list.length >= PROF_MAX ? "Up to 5 profiles" : "Add a profile"));
  }
  function profileBack() {
    let from = null;
    try { from = localStorage.getItem("wallet:adding"); } catch { }
    if (!from || !parked(from)) return null;
    const p = profiles().find(x => x.uid === from);
    if (!p) return null;
    return h("button", { type: "button", class: "link-btn login-link center prof-back", on: { click: () => switchProfile(from) } }, icon("back", "ico sm"), `${tr("Back to")} ${p.name || p.email}`);
  }

  const knownDevice = () => {
    try {
      if (localStorage.getItem("wallet:known") === "1") return true;
      for (let i = 0; i < localStorage.length; i++) if (String(localStorage.key(i)).startsWith("wallet:v1:")) return true;
    } catch { }
    return false;
  };
  function renderAuth() {
    shell = null;
    let mode = knownDevice() || isOAuth() ? "signin" : "create";
    let busy = false;
    const notice = S.notice; S.notice = null;
    let showPass = false;
    let email = "";
    let password = "";
    const err = h("p", { class: "form-err", role: "alert" });
    const title = startTitle();
    const panel = h("form", { class: "start-panel", novalidate: true });

    const draw = () => {
      const create = mode === "create";
      const forgot = mode === "forgot";
      const emailIn = h("input", { id: "a-email", type: "email", autocomplete: "username", inputmode: "email", autocapitalize: "none", spellcheck: "false", enterkeyhint: "next", placeholder: "you@mail.com", value: email, "aria-label": "Email",
        on: { input: e => { email = e.target.value; } } });
      const passIn = h("input", { id: "a-pass", type: showPass ? "text" : "password", autocomplete: create ? "new-password" : "current-password", enterkeyhint: "go", placeholder: create ? "10+ characters" : "Your password", maxlength: "72", value: password, "aria-label": "Password",
        on: { input: e => { password = e.target.value; meter(); } } });
      const eye = h("button", { type: "button", class: "start-eye", "aria-label": showPass ? "Hide password" : "Show password", on: { click: () => { showPass = !showPass; draw(); document.getElementById("a-pass").focus(); } } }, icon(showPass ? "eyeOff" : "eye", "ico"));
      const strength = h("div", { class: "login-meter", "aria-hidden": "true" }, h("span"), h("span"), h("span"));
      const meterText = h("p", { class: "login-hint" });
      const meter = () => {
        if (!create) return;
        const p = password;
        const score = !p ? 0 : p.length < 10 ? 1 : (/[A-Z]/.test(p) + /[0-9]/.test(p) + /[^A-Za-z0-9]/.test(p) + (p.length >= 14)) >= 2 ? 3 : 2;
        strength.dataset.score = String(score);
        meterText.textContent = tr(!p ? "Use at least 10 characters." : score === 1 ? `${10 - p.length} more character${10 - p.length === 1 ? "" : "s"} needed.` : score === 2 ? "Okay. Add numbers or symbols to make it stronger." : "Strong password.");
      };
      title.textContent = tr(forgot ? "Reset your password" : create ? "Create your free account" : "Welcome back");
      panel.replaceChildren(...[
        create || forgot ? h("p", { class: "start-note" }, forgot ? "Enter your email and we'll send you a link to choose a new password." : "Track spending, plan your month and split bills with friends.") : null,
        h("div", { class: "start-fields" },
          startField("a-email", "mail", "Email", emailIn),
          forgot ? null : startField("a-pass", "lock", create ? "New password" : "Password", passIn, eye)),
        mode === "signin" ? h("button", { type: "button", class: "link-btn login-link", on: { click: () => { mode = "forgot"; err.textContent = ""; draw(); } } }, "Forgot password?") : null,
        create ? h("div", { class: "login-strength" }, strength, meterText) : null,
        err,
        h("button", { class: "btn login-go", type: "submit", disabled: busy }, busy ? h("span", { class: "spinner", "aria-hidden": "true" }) : null, busy ? "One moment…" : forgot ? "Send reset link" : create ? "Create account" : "Sign in"),
        forgot ? h("button", { type: "button", class: "link-btn login-link center", on: { click: () => { mode = "signin"; err.textContent = ""; draw(); } } }, "Back to sign in") : null,
        !forgot && PROVIDERS.list.length ? h("div", { class: "login-or" }, h("span", null, "or")) : null,
        ...(!forgot ? PROVIDERS.list.map(([id, name]) => h("button", { type: "button", class: "btn alt login-provider", disabled: busy, on: { click: () => oauthSignIn(id) } }, `Continue with ${name}`)) : []),
        forgot ? null : h("p", { class: "login-switch" }, create ? "Already have an account?" : "New to BudgetSplit?", " ", h("button", { type: "button", class: "link-btn", on: { click: () => { mode = create ? "signin" : "create"; err.textContent = ""; draw(); } } }, create ? "Sign in" : "Create an account")),
        h("p", { class: "login-note" }, icon("shield", "ico sm"), h("span", null, "Your data is private and encrypted in transit.")),
        profileBack(),
        h("div", { class: "login-langs" }, Object.entries(LANGS).map(([k, name]) => h("button", { type: "button", class: "link-btn", "aria-pressed": String(k === LANG), on: { click: () => setLang(k) } }, name))),
        legalLinks("login-legal")].filter(Boolean));
      meter();
    };

    panel.addEventListener("submit", async ev => {
      ev.preventDefault();
      if (busy) return;
      err.textContent = "";
      const target = email.trim().toLowerCase();
      if (!navigator.onLine) return fail(err, "You're offline. Connect to the internet to sign in.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target) || target.length > 254) return fail(err, "Enter a valid email address.", panel.querySelector(".start-field"));
      if (mode === "forgot") {
        busy = true; draw();
        const { error } = await sb.auth.resetPasswordForEmail(target, { redirectTo: location.origin + location.pathname });
        busy = false;
        if (error && error.status === 429) { draw(); return fail(err, "Too many attempts. Wait a few minutes and try again."); }
        mode = "signin"; draw();
        return toast("If that email has an account, a reset link is on its way.");
      }
      if (!password) return fail(err, "Enter your password.", panel.querySelectorAll(".start-field")[1]);
      if (mode === "create" && (password.length < 10 || password.length > 72)) return fail(err, "Use a password of at least 10 characters.", panel.querySelectorAll(".start-field")[1]);
      busy = true; draw();
      const res = mode === "create"
        ? await sb.auth.signUp({ email: target, password })
        : await sb.auth.signInWithPassword({ email: target, password });
      busy = false;
      if (res.error) {
        draw();
        const m = String(res.error.message || "");
        return fail(err, res.error.status === 429 ? "Too many attempts. Wait a minute and try again."
          : /banned/i.test(m) ? "This account is blocked."
          : /not allowed|disabled/i.test(m) ? "New accounts are turned off for this wallet."
          : /registered|exists/i.test(m) ? "That email already has an account. Sign in instead."
          : /confirm/i.test(m) ? "Confirm your email first, using the link we sent you."
          : /weak|pwned|password/i.test(m) && mode === "create" ? "That password is too weak. Try a longer one."
          : mode === "create" ? "We couldn't create the account. Try again." : "Incorrect email or password.");
      }
      if (!res.data.session) { mode = "signin"; draw(); return fail(err, "Account created. Check your email to confirm it, then sign in."); }
      setOAuth(false);
      setSession(res.data.session);
      const unlocked = await unlockVault(password);
      password = "";
      if (unlocked.need) S.unlockNeed = "recovery";
      render();
      if (unlocked.ok) { recoverySheet(); sync(); }
    });

    draw();
    loadProviders().then(changed => { if (changed && !busy && root.contains(panel)) draw(); });
    if (notice) err.textContent = notice;
    startPage(title, panel);
  }

  const legalLinks = cls => h("nav", { class: "legal-links " + cls },
    h("a", { href: "privacy.html", target: "_blank", rel: "noopener" }, "Privacy Policy"),
    h("a", { href: "terms.html", target: "_blank", rel: "noopener" }, "Terms of Use"),
    h("a", { href: "support.html", target: "_blank", rel: "noopener" }, "Support"));

  const isLoanTx = x => x.kind === "loan_out" || x.kind === "loan_in";
  const loanOf = x => { const lid = String(x.id).replace(/^ln-/, ""); const e = S.data.loan_entries.get(lid) || (lid.startsWith("se-") ? virtualEntry(lid) : null); const p = e && S.data.people.get(e.person_id); return { e, p }; };
  function loanTitle(x) {
    const { p } = loanOf(x);
    const name = p ? p.name : tr("someone");
    return x.kind === "loan_out" ? `${tr("You gave")} ${name}` : `${name} ${tr("gave you")}`;
  }


  function loanAccount(p) {
    const list = rows("accounts").filter(a => !a.archived).sort(bySort);
    const saved = store.get("loanAcc:" + p.id, null);
    if (saved && list.some(a => a.id === saved)) return saved;
    const same = list.find(a => a.currency === p.currency && a.kind === "cash") || list.find(a => a.currency === p.currency);
    return same ? same.id : null;
  }

  const addKids = (el, ...kids) => el.append(...kids.flat(Infinity).filter(k => k != null && k !== false));
  const rowDate = d => DATE_RE.test(String(d)) ? dfmt(d.slice(0, 4) !== today().slice(0, 4) ? { day: "numeric", month: "short", year: "numeric" } : { day: "numeric", month: "short" }).format(new Date(d + "T12:00:00")) : null;

  function txnRow(x) {
    if (isLoanTx(x)) {
      const a = acc(x.account_id);
      const { p } = loanOf(x);
      const out = x.kind === "loan_out";
      const gx = String(x.id).startsWith("gx-") ? groupOfTx(x) : null;
      const title = gx ? `${out ? "Paid" : "Received"} · ${gx.g.meta.name}` : String(x.id).startsWith("gx-") ? (out ? "Paid for a shared group" : "Received from a shared group") : loanTitle(x);
      return h("button", { type: "button", class: "row", on: { click: () => { if (gx) groupSheet(gx.g.id); else if (p) personSheet(p); } } },
        h("span", { class: "dot neutral" }, icon("people", "ico sm")),
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, title, h("em", { class: "loan-tag" }, "Loan")), h("span", { class: "row-sub" }, [rowDate(x.occurred_on), x.note, a ? a.name : null].filter(Boolean).join(" · "))),
        h("span", { class: "row-end" + (out ? " neg" : " pos") }, (out ? "−" : "+") + fmt(Number(x.amount), x.currency), x.currency !== mainCur() ? h("small", null, "≈ " + money(txMain(x))) : null));
    }
    const c = cat(x.category_id);
    const a = acc(x.account_id);
    let title, dot, sign = "", cls = "row-end";
    if (x.kind === "transfer") {
      const to = acc(x.to_account_id);
      title = `${a ? a.name : "Account"} → ${to ? to.name : "Account"}`;
      dot = h("span", { class: "dot neutral" }, icon("swap", "ico sm"));
    } else if (x.kind === "invest") {
      title = "Invested";
      dot = h("span", { class: "dot", style: { background: HOLD_META.stock[1] } }, icon("chart", "ico sm"));
      sign = "−";
      cls += " neg";
    } else {
      title = c ? withSub(c.name, x) : (x.kind === "income" ? "Income" : "Uncategorized");
      dot = h("span", { class: "dot", style: { background: c ? c.color : "#5b7083" } }, c ? catGlyph(c, "ico sm") : title.charAt(0).toUpperCase());
      sign = x.kind === "income" ? "+" : "−";
      cls += x.kind === "income" ? " pos" : " neg";
    }
    const sub = [rowDate(x.occurred_on), x.note, x.kind !== "transfer" && a ? a.name : null, x.rule_id ? "Monthly" : null, x.receipt ? "Receipt" : null].filter(Boolean).join(" · ");
    const toAcc = acc(x.to_account_id);
    const other = x.kind === "transfer" && toAcc && toAcc.currency !== x.currency && x.to_amount
      ? h("small", null, "→ " + fmt(Number(x.to_amount), toAcc.currency))
      : (x.currency !== mainCur() ? h("small", null, "≈ " + money(txMain(x))) : null);
    return h("div", { class: "swipe", id: "tx-" + x.id, "data-sw": x.id },
      h("button", { type: "button", class: "sw-act sw-edit", tabindex: "-1", "aria-hidden": "true" }, h("span", { class: "sw-in" }, icon("pencil", "ico sm"), "Edit")),
      h("button", { type: "button", class: "sw-act sw-del", tabindex: "-1", "aria-hidden": "true" }, h("span", { class: "sw-in" }, icon("trash", "ico sm"), "Delete")),
      h("button", { type: "button", class: "row sw-front", on: { click: () => x.kind === "invest" ? portfolioSheet() : txnSheet(x) } },
        dot,
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, title), sub ? h("span", { class: "row-sub" }, sub) : null),
        h("span", { class: cls }, sign + fmt(Number(x.amount), x.currency), other)));
  }

  function confirmDelete(x) {
    const c = cat(x.category_id), a = acc(x.account_id), to = acc(x.to_account_id);
    const what = x.kind === "transfer" ? `${a ? a.name : "Account"} → ${to ? to.name : "Account"}` : x.kind === "invest" ? tr("Invested") : c ? withSub(c.name, x) : x.kind === "income" ? "Income" : "Uncategorized";
    const btn = h("button", { type: "button", class: "btn danger", on: { click: () => {
      const cur = S.data.transactions.get(x.id);
      if (cur) removeRow("transactions", cur);
      closeSheet();
      toast("Entry deleted.");
    } } }, icon("trash", "ico sm"), "Delete");
    const body = h("div", { class: "form" },
      h("p", { class: "hint" }, "Your account balance goes back to what it was before this entry. This can't be undone."),
      h("button", { type: "button", class: "btn alt", on: { click: closeSheet } }, "Keep it"));
    toneSheet(["#c94a48", { sub: what, big: fmt(Number(x.amount), x.currency, { show: true }), pill: [rowDate(x.occurred_on), x.note].filter(Boolean).join(" · ") }], "Delete entry?", body, btn);
  }

  const SW = { el: null, open: null, x0: 0, y0: 0, dx: 0, on: false, eat: 0, t0: 0, w: 92 };
  const swW = el => { const t = Math.max(...[...el.querySelectorAll(".sw-in")].map(n => n.scrollWidth)); return Math.round(Math.min(el.offsetWidth * 0.72, Math.max(68, t + 24) * 2 + 21)); };
  const swShut = el => { if (!el) return; el.classList.remove("sw-l", "sw-drag"); el.style.setProperty("--sw", "0px"); const f = el.querySelector(".sw-front"); if (f) f.style.transform = ""; if (SW.open === el) SW.open = null; };
  function initSwipe() {
    const rtl = () => document.dir === "rtl" ? -1 : 1;
    const start = (x, y, target) => {
      const el = target.closest && target.closest(".swipe");
      if (SW.open && SW.open !== el) { swShut(SW.open); if (!el && !target.closest(".sheet")) SW.eat = Date.now() + 500; }
      if (!el || !target.closest(".sw-front")) return;
      SW.el = el; SW.x0 = x; SW.y0 = y; SW.dx = 0; SW.on = false; SW.t0 = Date.now(); SW.w = swW(el);
      SW.base = SW.open === el ? -SW.w : 0;
    };
    const move = (x, y) => {
      const el = SW.el;
      if (!el) return false;
      const dx = x - SW.x0, dy = y - SW.y0;
      if (!SW.on) {
        if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx) * 0.8) { SW.el = null; return false; }
        if (Math.abs(dx) < 8) return false;
        SW.on = true; SW.x0 = x; el.classList.add("sw-drag");
        return true;
      }
      let v = SW.base + (x - SW.x0) * rtl();
      v = Math.max(-el.offsetWidth * 0.8, Math.min(0, v));
      SW.dx = v;
      el.classList.toggle("sw-l", v < 0);
      el.style.setProperty("--sw", Math.abs(v).toFixed(1) + "px");
      el.style.setProperty("--swk", Math.min(1, Math.abs(v) / SW.w).toFixed(3));
      el.querySelector(".sw-front").style.transform = `translateX(${v * rtl()}px)`;
      return true;
    };
    const end = () => {
      const el = SW.el;
      SW.el = null;
      if (!el || !SW.on) return;
      SW.eat = Date.now() + 500;
      el.classList.remove("sw-drag");
      const W = SW.w, v = SW.dx, f = el.querySelector(".sw-front"), fast = Date.now() - SW.t0 < 260;
      const moved = v - SW.base;
      if (!(fast && moved > 40) && (v < -W * 0.5 || (fast && moved < -40))) { el.classList.add("sw-l"); el.style.setProperty("--sw", W + "px"); el.style.setProperty("--swk", "1"); f.style.transform = `translateX(${-W * rtl()}px)`; SW.open = el; if (navigator.vibrate) navigator.vibrate(6); return; }
      swShut(el);
    };
    const cancel = () => { if (SW.el && SW.on) end(); else SW.el = null; };
    document.addEventListener("touchstart", e => { if (e.touches.length > 1) { cancel(); return; } const t = e.touches[0]; start(t.clientX, t.clientY, e.target); }, { capture: true, passive: true });
    document.addEventListener("touchmove", e => { if (!SW.el) return; const t = e.touches[0]; if (move(t.clientX, t.clientY) && e.cancelable) e.preventDefault(); }, { capture: true, passive: false });
    document.addEventListener("touchend", end, true);
    document.addEventListener("touchcancel", cancel, true);
    document.addEventListener("pointerdown", e => { if (e.pointerType === "touch" || e.button > 0) return; start(e.clientX, e.clientY, e.target); }, true);
    document.addEventListener("pointermove", e => { if (e.pointerType !== "touch") move(e.clientX, e.clientY); }, true);
    document.addEventListener("pointerup", e => { if (e.pointerType !== "touch") end(); }, true);
    document.addEventListener("pointercancel", e => { if (e.pointerType !== "touch") cancel(); }, true);
    document.addEventListener("contextmenu", e => { if (SW.on || (e.target.closest && e.target.closest(".swipe"))) e.preventDefault(); }, true);
    document.addEventListener("click", e => {
      const act = e.target.closest && e.target.closest(".sw-act");
      if (SW.eat > Date.now() && !act) { SW.eat = 0; e.preventDefault(); e.stopPropagation(); return; }
      if (!act) return;
      e.preventDefault(); e.stopPropagation();
      const el = act.closest(".swipe"), x = S.data.transactions.get(el.dataset.sw);
      swShut(el);
      if (!x) return;
      if (act.classList.contains("sw-del")) confirmDelete(x); else if (x.kind === "invest") portfolioSheet(); else txnSheet(x);
    }, true);
  }

  function budgetState(catId) {
    const m = thisMonth();
    const c = cat(catId);
    const budget = c ? Number(c.budget) || 0 : 0;
    const spent = monthStats(m).byCat.get(catId) || 0;
    const safe = safeToSpend();
    return { c: budget > 0 ? c : null, budget, ratio: budget > 0 ? spent / budget : 0, left: safe ? safe.left : 0 };
  }

  const monthsUntil = by => { const [y1, m1] = thisMonth().split("-").map(Number); const [y2, m2] = by.split("-").map(Number); return (y2 - y1) * 12 + (m2 - m1); };
  const goalAcc = g => { const a = g.account ? acc(g.account) : null; return a && !a.deleted_at ? a : null; };
  const goalSaved = g => { const a = goalAcc(g); return a ? Math.max(0, toMain(balances().get(a.id) || 0, a.currency)) : g.saved; };
  const goalFlow = (a, m) => {
    let v = 0;
    for (const x of rows("transactions")) {
      if (monthOf(x.occurred_on) !== m) continue;
      const amt = Number(x.amount) || 0;
      if (x.account_id === a.id) v += x.kind === "income" || x.kind === "loan_in" ? amt : -amt;
      if (x.kind === "transfer" && x.to_account_id === a.id) v += Number(x.to_amount) || 0;
    }
    return toMain(v, a.currency);
  };
  const goalWeights = (g, from, n) => Array.from({ length: n }, (_, i) => { const m = shiftMonth(from, i); return { m, w: g.boost.includes(Number(m.slice(5))) ? g.bx : 1 }; });
  const boostText = g => g.boost.map(n => calShort(`2000-${String(n).padStart(2, "0")}`)).join(", ");
  const goalNeed = g => {
    const saved = goalSaved(g);
    const left = Math.max(0, g.target - saved);
    if (!left) return { left: 0, perMonth: 0, months: 0, late: false, plan: [] };
    if (!g.by) return { left, perMonth: 0, months: 0, late: false, plan: [] };
    const months = monthsUntil(g.by) + 1;
    if (months <= 0) return { left, perMonth: left, months: 0, late: true, plan: [] };
    const a = goalAcc(g);
    const inNow = a ? goalFlow(a, thisMonth()) : null;
    const start = a && g.target - (saved - inNow) > 0 ? saved - inNow : saved;
    const list = goalWeights(g, thisMonth(), months);
    const unit = (g.target - start) / list.reduce((t, p) => t + p.w, 0);
    let run = start;
    const plan = list.map(p => ({ ...p, amt: unit * p.w, total: (run += unit * p.w) }));
    let pace = null;
    if (a) {
      const past = [1, 2, 3].map(k => goalFlow(a, shiftMonth(thisMonth(), -k)));
      if (past.some(v => v !== 0)) {
        const avg = past.reduce((t, v) => t + v, 0) / past.length;
        let r = start;
        pace = { avg, path: list.map(p => (r += avg * p.w)) };
      }
    }
    const done = inNow == null ? null : inNow >= plan[0].amt - 0.5;
    return { left, months, late: false, plan, pace, inNow, done, perMonth: plan[0].amt, normal: unit, toDo: inNow == null ? null : Math.max(0, plan[0].amt - inNow) };
  };
  const goalPlanText = (g, n) => g.boost.length && n.plan.some(p => p.w !== 1)
    ? `${money(n.normal, { whole: true })} a month, ${money(n.normal * g.bx, { whole: true })} in ${boostText(g)}`
    : `${money(n.perMonth, { whole: true })} a month until ${calLabel(g.by)}`;
  const saveGoals = list => saveSettings({ goals: list });

  function goalChart(g, n) {
    const plan = n.plan;
    if (plan.length < 2 || plan.length > 36) return null;
    const W = 320, H = 130, padY = 10, gap = 3;
    const hi = Math.max(g.target, ...(n.pace ? n.pace.path : [0])) * 1.04;
    const y = v => H - padY - Math.max(0, v) / hi * (H - 2 * padY);
    const bw = (W - gap * (plan.length - 1)) / plan.length;
    const el = (tag, attrs) => { const e = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "goal-chart", role: "img", preserveAspectRatio: "none", "aria-label": plan.map(p => `${calName(p.m)}: ${money(p.total, { whole: true, show: true })}`).join(". ") });
    plan.forEach((p, i) => svg.append(el("rect", { x: (i * (bw + gap)).toFixed(1), y: y(p.total).toFixed(1), width: bw.toFixed(1), height: (H - padY - y(p.total)).toFixed(1), rx: "3", fill: g.color, class: p.w !== 1 ? "gc-bar boost" : "gc-bar" })));
    svg.append(el("line", { x1: "0", x2: String(W), y1: y(g.target).toFixed(1), y2: y(g.target).toFixed(1), class: "gc-target" }));
    if (n.pace) {
      const pts = n.pace.path.map((v, i) => `${(i * (bw + gap) + bw / 2).toFixed(1)},${y(v).toFixed(1)}`);
      svg.append(el("path", { d: `M${pts.join(" L")}`, class: "gc-pace" }));
    }
    const step = Math.ceil(plan.length / 8);
    return h("div", { class: "goal-fc" },
      svg,
      h("div", { class: "nw-labels" }, plan.map((p, i) => h("span", { class: p.w !== 1 ? "gc-boost" : null }, i % step === 0 || i === plan.length - 1 ? calShort(p.m) : ""))),
      h("div", { class: "gc-key" },
        h("span", null, h("i", { class: "gc-sw", style: { background: g.color } }), "Plan"),
        n.pace ? h("span", null, h("i", { class: "gc-sw pace" }), "Your pace") : null,
        h("span", null, h("i", { class: "gc-sw target" }), "Target")));
  }

  function goalStatus(g, n) {
    if (!n.left || n.late || !g.by) return null;
    const lines = [];
    if (n.done != null) lines.push(h("p", { class: "goal-sub " + (n.done ? "pos" : "neg") }, n.done ? "This month: done" : `This month: ${money(n.toDo, { whole: true })} more to put aside`));
    if (n.pace) {
      const end = n.pace.path[n.pace.path.length - 1];
      lines.push(h("p", { class: "goal-sub" + (end >= g.target - 0.5 ? " pos" : "") }, end >= g.target - 0.5 ? `At your pace you'll reach it by ${calLabel(g.by)}` : `At your pace: ${money(Math.max(0, end), { whole: true })} by ${calLabel(g.by)}, ${money(g.target - end, { whole: true })} short`));
    }
    return lines;
  }

  function goalsCard(always) {
    const goals = settings().goals;
    if (!goals.length && !always) return null;
    const card = h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, "Savings goals"), h("button", { type: "button", class: "link-btn", on: { click: () => goalSheet(null) } }, "Add")));
    for (const g of goals) {
      const n = goalNeed(g);
      const saved = goalSaved(g);
      const pct = Math.min(100, saved / g.target * 100);
      card.append(h("button", { type: "button", class: "cat-row", on: { click: () => goalSheet(g) } },
        h("div", { class: "cat-line" }, h("span", { class: "swatch", style: { background: g.color } }), h("span", { class: "name" }, g.name), h("span", { class: "val" }, `${money(saved, { whole: true })} / ${money(g.target, { whole: true })}`)),
        h("div", { class: "bar" }, h("span", { style: { width: pct + "%", background: g.color } })),
        h("span", { class: "goal-sub" + (n.late ? " neg" : "") }, !n.left ? "Goal reached" : n.late ? `${money(n.left, { whole: true })} to go · target date passed` : g.by ? goalPlanText(g, n) : `${money(n.left, { whole: true })} to go`),
        n.done != null && n.left && !n.late ? h("span", { class: "goal-sub " + (n.done ? "pos" : "neg") }, n.done ? "This month: done" : `This month: ${money(n.toDo, { whole: true })} more to put aside`) : null));
    }
    if (!goals.length) card.append(h("p", { class: "empty" }, "Set a target, such as an emergency fund or a trip, and see how much to put aside each month."));
    return card;
  }

  function goalSheet(g) {
    track("goal", g ? "open" : "new");
    const st = settings();
    const cur = mainCur();
    const accounts = rows("accounts").filter(a => !a.archived).sort(bySort);
    const linked = g ? goalAcc(g) : null;
    const f = { name: g ? g.name : "", target: g ? String(g.target) : "", by: g ? g.by : "", boost: g ? [...g.boost] : [], bx: g ? String(g.bx) : "1.75", account: g ? (linked ? linked.id : "") : (accounts.find(a => a.kind === "savings") || {}).id || "" };
    const otherAcc = a => accounts.find(o => o.id !== a.id && o.currency === a.currency && o.kind !== "savings") || accounts.find(o => o.id !== a.id);
    const moveLinked = sign => {
      const a = linked, o = otherAcc(a);
      if (!o) { toast("Add another account to move money from."); return; }
      closeSheet();
      setTimeout(() => txnSheet(null, sign > 0 ? { kind: "transfer", account: o.id, to: a.id, note: g.name } : { kind: "transfer", account: a.id, to: o.id, note: g.name }), 320);
    };
    const err = h("p", { class: "form-err", role: "alert" });
    const body = h("form", { class: "form", id: "goal-form", novalidate: true });
    const bxWrap = h("label", { class: "field", hidden: !f.boost.length }, h("span", null, "Pay in those months (× a normal month)"),
      h("input", { id: "g-bx", class: "input num", inputmode: "decimal", autocomplete: "off", placeholder: "e.g. 1.75", value: f.bx, on: { input: e => { f.bx = e.target.value; } } }));
    const boostField = () => h("div", { class: "field" },
      h("span", { class: "label" }, "Bonus months (optional)"),
      h("div", { class: "chips wrap goal-months" }, Array.from({ length: 12 }, (_, i) => i + 1).map(k => h("button", { type: "button", class: "chip", "aria-pressed": String(f.boost.includes(k)), on: { click: e => {
        f.boost = f.boost.includes(k) ? f.boost.filter(x => x !== k) : [...f.boost, k].sort((p, q) => p - q);
        e.currentTarget.setAttribute("aria-pressed", String(f.boost.includes(k)));
        bxWrap.hidden = !f.boost.length;
      } } }, calShort(`2000-${String(k).padStart(2, "0")}`)))),
      h("small", { class: "hint" }, "Months you get more pay, like a bonus. The plan asks you to put more aside in those months."),
      bxWrap);
    const move = sign => amountSheet({
      title: sign > 0 ? `Add to ${g.name}` : `Take out of ${g.name}`, cur, max: sign < 0 ? g.saved : null,
      tint: g.color,
      quick: [50, 100, 200, 500].map(n => roundCur(convert(n, "USD", cur), cur)),
      verbFor: v => !v ? "Enter an amount" : sign > 0 ? `Add ${fmt(v, cur, { show: true })}` : `Take out ${fmt(v, cur, { show: true })}`,
      previewFor: v => `Saved so far: ${fmt(g.saved + sign * v, cur, { show: true })} of ${fmt(g.target, cur, { show: true })}`,
      onSave: v => {
        const saved = Math.max(0, g.saved + sign * v);
        saveGoals(st.goals.map(x => x.id === g.id ? { ...x, saved } : x));
        closeSheet();
        toast(saved >= g.target ? `${g.name} reached. Well done.` : `${g.name}: ${fmt(saved, cur, { show: true })} saved.`);
      }
    });
    if (g) {
      const n = goalNeed(g);
      const saved = goalSaved(g);
      body.append(h("div", { class: "goal-top" },
        h("div", { class: "bar" }, h("span", { style: { width: Math.min(100, saved / g.target * 100) + "%", background: g.color } })),
        linked ? h("p", { class: "hint goal-link" }, icon("swap", "ico sm"), `Follows the balance of ${linked.name}`) : null,
        n.left && !n.late && g.by ? h("p", { class: "goal-sub" }, goalPlanText(g, n)) : null,
        goalStatus(g, n),
        n.left && !n.late && g.by ? goalChart(g, n) : null,
        h("div", { class: "inline" },
          h("button", { type: "button", class: "btn", on: { click: () => linked ? moveLinked(1) : move(1) } }, linked ? `Move money in` : "Add money"),
          h("button", { type: "button", class: "btn alt", disabled: !(saved > 0), on: { click: () => linked ? moveLinked(-1) : move(-1) } }, "Take out"))));
    }
    body.append(
      h("label", { class: "field" }, h("span", null, "Name"), h("input", { id: "g-name", class: "input", maxlength: "40", autocomplete: "off", placeholder: "e.g. Emergency fund", value: f.name, on: { input: e => { f.name = e.target.value; } } })),
      h("label", { class: "field" }, h("span", null, `Target amount (${curSymbol(cur)})`), h("input", { id: "g-target", class: "input num", inputmode: "decimal", autocomplete: "off", placeholder: "e.g. 5000", value: f.target, on: { input: e => { f.target = e.target.value; } } })),
      h("label", { class: "field" }, h("span", null, "Target month (optional)"), h("input", { id: "g-by", class: "input", type: "month", min: thisMonth(), value: f.by, on: { input: e => { f.by = e.target.value; } } })),
      boostField(),
      h("label", { class: "field" }, h("span", null, "Linked account"),
        h("select", { id: "g-acc", class: "input", on: { change: e => { f.account = e.target.value; } } },
          h("option", { value: "", selected: !f.account }, "None, I'll add money by hand"),
          accounts.map(a => accOpt(a, f.account === a.id))),
        h("small", { class: "hint" }, "When linked, the goal follows that account's balance.")),
      err);
    const del = g ? holdify(h("button", { type: "button", class: "btn danger", on: { click: () => {
      saveGoals(st.goals.filter(x => x.id !== g.id)); closeSheet(); toast("Goal deleted.");
    } } }, "Hold to delete goal"), undefined, "Hold the button to delete.") : null;
    if (del) body.append(del);
    body.addEventListener("submit", ev => {
      ev.preventDefault();
      const name = f.name.trim();
      const target = parseAmt(f.target);
      if (!name) return fail(err, "Give the goal a name.", document.getElementById("g-name"));
      if (!target) return fail(err, "Enter the target as a number, like 5000.", document.getElementById("g-target"));
      if (f.by && !/^\d{4}-\d{2}$/.test(f.by)) return fail(err, "Pick a target month.", document.getElementById("g-by"));
      const bx = f.boost.length ? parseAmt(String(f.bx).replace(",", ".")) : 1.75;
      if (!(bx >= 1.1 && bx <= 5)) return fail(err, "Enter how much more you get, between 1.1 and 5, like 1.75.", document.getElementById("g-bx"));
      if (!g && st.goals.length >= 12) return fail(err, "You can have up to 12 goals.");
      const next = g
        ? st.goals.map(x => x.id === g.id ? { ...x, name, target, by: f.by, boost: f.boost, bx, account: f.account } : x)
        : [...st.goals, { id: newId(), name, target, saved: 0, by: f.by, boost: f.boost, bx, account: f.account, color: COLORS[st.goals.length % COLORS.length] }];
      saveGoals(next);
      closeSheet();
      toast(g ? "Goal saved." : "Goal added.");
    });
    toneSheet([g ? g.color : "#17936a", g ? { sub: "Saved so far", big: money(goalSaved(g), { whole: true }), pill: `of ${money(g.target, { whole: true, show: true })}${goalNeed(g).left ? ` · ${money(goalNeed(g).left, { whole: true, show: true })} to go` : " · reached"}` } : null], g ? g.name : "New goal", body, h("button", { type: "submit", class: "btn", form: "goal-form" }, g ? "Save changes" : "Add goal"));
  }

  const isBill = r => r.remind != null && r.kind === "expense";
  const daysTo = d => Math.round((new Date(d + "T12:00:00") - new Date(today() + "T12:00:00")) / 864e5);
  function upcomingRules(days) {
    const t = today();
    const end = ymd(new Date(Date.now() + days * 864e5));
    return rows("rules").filter(r => acc(r.account_id) && DATE_RE.test(r.next_on) && ((isBill(r) && r.next_on <= end) || (r.active && r.next_on >= t && r.next_on <= end))).sort((a, b) => a.next_on.localeCompare(b.next_on));
  }

  function payBill(r) {
    txnSheet(null, { kind: "expense", amount: String(Number(r.amount)), account: r.account_id, category: r.category_id, sub: r.sub || null, note: r.note || "", bill: r.id });
  }

  const BILL_TEMPLATES = () => (mainCur() === "LBP"
    ? [["Generator", "generator", "bolt"], ["Electricity (EDL)", "generator", "bolt"], ["Internet", "bills", "wifi"], ["Phone", "bills", "wifi"], ["Rent", "home", "home"], ["School fees", null, "work"], ["Water", "bills", "home"]]
    : [["Rent", "home", "home"], ["Electricity", "bills", "bolt"], ["Internet", "bills", "wifi"], ["Phone", "bills", "wifi"], ["School fees", null, "work"], ["Water", "bills", "home"]]);

  function billSheet(r, draft) {
    const accounts = rows("accounts").filter(a => !a.archived).sort(bySort);
    if (!accounts.length) { toast("Add an account first."); return; }
    const f = r
      ? { name: r.note || "", amount: String(Number(r.amount)), day: String(r.day), account: r.account_id, category: r.category_id, remind: r.remind ?? 3, auto: !!r.active }
      : draft ? { name: draft.note, amount: String(draft.amount), day: String(draft.day), account: acc(draft.account_id) ? draft.account_id : accounts[0].id, category: draft.category_id, remind: 3, auto: false }
      : { name: "", amount: "", day: "", account: (accounts.find(a => a.kind === "cash") || accounts[0]).id, category: null, remind: 3, auto: false };
    const body = h("form", { class: "form", id: "bill-form", novalidate: true });
    const err = h("p", { class: "form-err", role: "alert" });
    const draw = () => {
      const a = acc(f.account) || accounts[0];
      const kids = [
        r ? null : h("div", { class: "chips wrap" }, BILL_TEMPLATES().map(([n, ck, ic]) => h("button", { type: "button", class: "chip", "aria-pressed": String(f.name === tr(n)), on: { click: () => { f.name = tr(n); const c = ck && S.data.categories.get(`${S.uid}:cat:${ck}`); f.category = c ? c.id : f.category; draw(); } } }, icon(ic, "ico sm"), n))),
        h("label", { class: "field" }, h("span", null, "Bill name"), h("input", { id: "b-name", class: "input", maxlength: "60", autocomplete: "off", placeholder: "e.g. Internet", value: f.name, on: { input: e => { f.name = e.target.value; } } })),
        h("div", { class: "two" },
          h("label", { class: "field" }, h("span", null, `Usual amount (${curSymbol(a.currency)})`), h("input", { id: "b-amt", class: "input num", inputmode: "decimal", autocomplete: "off", placeholder: "0", value: f.amount, on: { input: e => { f.amount = e.target.value; } } })),
          h("label", { class: "field" }, h("span", null, "Due on day"), h("input", { id: "b-day", class: "input num", inputmode: "numeric", autocomplete: "off", placeholder: "1 to 28", value: f.day, on: { input: e => { f.day = e.target.value; } } }))),
        h("label", { class: "field" }, h("span", null, "Paid from"), h("select", { id: "b-acc", class: "input", on: { change: e => { f.account = e.target.value; draw(); } } }, accounts.map(o => accOpt(o, o.id === f.account)))),
        h("div", { class: "field" }, h("span", { class: "label" }, "Remind me"), h("div", { class: "chips wrap" }, [[0, "On the day"], [1, "1 day before"], [3, "3 days before"], [7, "A week before"]].map(([d, l]) => h("button", { type: "button", class: "chip", "aria-pressed": String(f.remind === d), on: { click: () => { f.remind = d; draw(); } } }, l)))),
        h("label", { class: "check" }, h("input", { id: "b-auto", type: "checkbox", checked: f.auto, on: { change: e => { f.auto = e.target.checked; } } }), "The amount is always the same: add the expense automatically"),
        h("p", { class: "hint" }, f.auto ? "On the due day the expense is added for you." : "On the due day you tap Pay and confirm the real amount."),
        err,
        r ? holdify(h("button", { type: "button", class: "btn danger", on: { click: () => { removeRow("rules", r); closeSheet(); toast("Bill removed. Past payments stay."); } } }, "Hold to remove bill"), undefined, "Hold the button to remove.") : null
      ];
      keepFocus(() => body.replaceChildren(...kids.filter(Boolean)));
    };
    body.addEventListener("submit", ev => {
      ev.preventDefault();
      const name = f.name.trim().replace(/\s+/g, " ").slice(0, 60);
      const amount = parseAmt(f.amount);
      const day = Number(f.day);
      const a = acc(f.account);
      if (!name) return fail(err, "Give the bill a name.", document.getElementById("b-name"));
      if (!amount) return fail(err, "Enter the usual amount. You can change it when you pay.", document.getElementById("b-amt"));
      if (!Number.isInteger(day) || day < 1 || day > 28) return fail(err, "Pick a day from 1 to 28.", document.getElementById("b-day"));
      if (!a) return fail(err, "Pick an account.");
      const t = today();
      let next = r && r.day === day ? r.next_on : null;
      if (!next) { const cand = `${t.slice(0, 7)}-${pad(day)}`; next = cand >= t ? cand : nextMonthDay(cand, day); }
      put("rules", { ...(r || {}), id: r ? r.id : newId(), kind: "expense", amount: roundCur(amount, a.currency), currency: a.currency, account_id: a.id, category_id: f.category || null, note: name, day, next_on: next, active: f.auto, remind: f.remind });
      closeSheet();
      toast(r ? "Bill saved." : `${name} added. We'll remind you ${f.remind === 0 ? "on the day" : f.remind === 1 ? "the day before" : `${f.remind} days before`}.`);
    });
    draw();
    toneSheet(["#7a5cd2", r ? { sub: `${tr("Next on")} ${dayLabel(r.next_on)}`, big: fmt(Number(r.amount), r.currency, { whole: true }) } : null], r ? f.name || "Bill" : "Add a bill", body, h("button", { type: "submit", class: "btn", form: "bill-form" }, r ? "Save" : "Add bill"));
  }

  function upcomingRow(r, later) {
    const c = cat(r.category_id);
    const d = daysTo(r.next_on);
    const bill = isBill(r);
    const when = !bill && !r.active ? tr("Paused") : d < 0 ? (d === -1 ? tr("Due yesterday") : `${-d} ${tr("days late")}`) : d === 0 ? tr("Due today") : d === 1 ? tr("Tomorrow") : `${tr("In")} ${d} ${tr("days")}`;
    const dt = new Date(r.next_on + "T12:00:00");
    return h("div", { class: "row bill-row up-row" + (bill && d <= 0 ? " due" : "") },
      h("button", { type: "button", class: "row-hit", "aria-label": r.note || (c ? c.name : "Bill"), on: { click: () => bill ? billSheet(typeof later === "object" && later || r) : ruleSheet(typeof later === "object" && later || r) } }),
      h("span", { class: "up-date" + (d <= 0 ? " now" : d <= 3 ? " soon" : "") }, h("b", { class: "num" }, String(dt.getDate())), h("small", null, dfmt({ month: "short" }).format(dt))),
      h("span", { class: "row-main" }, h("span", { class: "row-title" }, r.note || (c ? c.name : "Repeating entry")), h("span", { class: "row-sub" + (bill && d < 0 ? " late" : "") }, [when, bill ? tr("Bill") : r.active ? tr("Added automatically") : null, (acc(r.account_id) || {}).name].filter(Boolean).join(" · "))),
      bill && !r.active && !(later && later.id) ? h("button", { type: "button", class: "chip on pay-chip", on: { click: () => payBill(r) } }, `${tr("Pay")} ${fmt(Number(r.amount), r.currency, { whole: true })}`) : h("span", { class: "row-end num " + (r.kind === "income" ? "pos" : "neg") }, (r.kind === "income" ? "+" : "−") + fmt(Number(r.amount), r.currency, { whole: true })));
  }
  function billsCard() {
    const list = rows("rules").filter(r => !isSalaryRule(r) && DATE_RE.test(r.next_on)).sort((a, b) => (isBill(b) || b.active) - (isBill(a) || a.active) || a.next_on.localeCompare(b.next_on));
    const sum = list.filter(r => r.kind === "expense" && (isBill(r) || r.active)).reduce((t, r) => t + toMain(Number(r.amount), r.currency), 0);
    const all = S.billsAll || list.length <= 5;
    return h("section", { class: "card flush up-card pl-bills", id: "pl-bills" },
      h("div", { class: "card-head" }, h("h2", null, "Bills and repeating"), sum > 0 ? h("span", { class: "hint num" }, `${money(sum, { whole: true })} ${tr("a month")}`) : null),
      list.length ? (all ? list : list.slice(0, 5)).map(upcomingRow) : h("p", { class: "empty" }, "Rent, internet, phone, school fees… Get a reminder before each one is due."),
      all ? null : h("button", { type: "button", class: "row-btn", on: { click: () => { S.billsAll = true; render(); } } }, `${tr("See all")} ${list.length}`),
      h("button", { type: "button", class: "row-btn", on: { click: () => billSheet(null) } }, "Add a bill with a reminder"));
  }
  function openBills() {
    S.month = thisMonth();
    go("plan");
    setTimeout(() => { const el = document.getElementById("pl-bills"); if (el) el.scrollIntoView({ block: "start", behavior: RM.matches ? "auto" : "smooth" }); }, 350);
  }
  function upcomingDates(days) {
    const end = ymd(new Date(Date.now() + days * 864e5)), out = [];
    for (const r of upcomingRules(days)) for (let d = r.next_on, n = 0; d <= end && n < 12; d = nextMonthDay(d, r.day), n++) out.push({ r, d, later: n > 0 });
    return out.sort((a, b) => a.d.localeCompare(b.d));
  }
  function upcomingAll() {
    const list = upcomingDates(90), sums = new Map(), months = new Map();
    for (const x of list) {
      const m = x.d.slice(0, 7) < today().slice(0, 7) ? today().slice(0, 7) : x.d.slice(0, 7);
      if (!months.has(m)) months.set(m, []);
      months.get(m).push(x);
      if (x.r.kind !== "income") sums.set(m, (sums.get(m) || 0) + toMain(Number(x.r.amount), x.r.currency));
    }
    const total = [...sums.values()].reduce((t, v) => t + v, 0);
    const mon = m => dfmt({ month: "short" }).format(new Date(m + "-15T12:00:00"));
    const body = h("div", { class: "stack up-all" },
      h("div", { class: "hhead" },
        h("div", { class: "hhero" }, h("span", { class: "hhero-sub" }, "To pay in the next 90 days"), h("strong", { class: "hhero-big num" }, money(total, { whole: true }))),
        sums.size > 1 ? h("div", { class: "up-months" }, [...sums].map(([m, v]) => h("span", null, h("small", null, mon(m)), h("b", { class: "num" }, money(v, { whole: true }))))) : null),
      list.length ? [...months].map(([m, xs], n) => h("section", { class: "up-group" }, n ? h("h3", { class: "up-m" }, calName(m)) : null, h("div", { class: "card flush" }, xs.map(x => upcomingRow({ ...x.r, next_on: x.d }, x.later ? x.r : null))))) : h("div", { class: "card" }, h("p", { class: "empty" }, "Nothing scheduled.")),
      h("button", { type: "button", class: "btn", on: { click: () => { closeSheet(); setTimeout(() => billSheet(null), 300); } } }, icon("plus", "ico sm"), "Add a bill"));
    toneSheet("#7a5cd2", "Coming up", body, null, { fill: true });
  }
  function upcomingCard() {
    const list = upcomingRules(30);
    const hasBills = rows("rules").some(isBill);
    if (!list.length) {
      if (hasBills || store.get("billTeaserOff", false)) return null;
      return h("section", { class: "bill-teaser" },
        h("button", { type: "button", class: "split-teaser-x", "aria-label": "Hide", on: { click: () => { store.set("billTeaserOff", true); render(); } } }, icon("close", "ico sm")),
        h("span", { class: "bill-badge" }, icon("bell", "ico sm")),
        h("div", null, h("strong", null, "Never miss a bill"), h("small", null, mainCur() === "LBP" ? "Generator, internet, rent, school fees… Get a reminder before each one is due." : "Rent, internet, phone, school fees… Get a reminder before each one is due.")),
        h("button", { type: "button", class: "btn sm", on: { click: () => billSheet(null) } }, "Add a bill"));
    }
    const due = list.filter(r => r.kind !== "income").reduce((t, r) => t + toMain(Number(r.amount), r.currency), 0);
    const week = list.filter(r => r.kind !== "income" && daysTo(r.next_on) <= 7).reduce((t, r) => t + toMain(Number(r.amount), r.currency), 0);
    return h("section", { class: "card flush up-card" },
      h("div", { class: "card-head" }, h("h2", null, "Coming up"), h("button", { type: "button", class: "link-btn", on: { click: upcomingAll } }, "See all")),
      h("div", { class: "up-sum" }, h("div", null, h("small", null, "This week"), h("b", { class: "num" }, money(week, { whole: true }))), h("div", null, h("small", null, "Next 30 days"), h("b", { class: "num" }, money(due, { whole: true })))),
      list.slice(0, 4).map(upcomingRow),
      list.length > 4 ? h("button", { type: "button", class: "row-btn", on: { click: upcomingAll } }, `${tr("See all")} ${list.length}`) : null);
  }

  function recapData(m) {
    const s = monthStats(m);
    const prev = monthStats(shiftMonth(m, -1));
    const p = planFor(m);
    let noSpend = 0;
    for (let d = 1; d <= daysInMonth(m); d++) if (!s.days.has(dayAt(m, d))) noSpend++;
    const top = [...s.byCat].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, v]) => ({ c: cat(id), v }));
    return { s, prev, p, noSpend, top, change: prev.spent > 0 && s.spent > 0 ? Math.round((s.spent - prev.spent) / prev.spent * 100) : null };
  }

  function recapSheet(m) {
    const d = recapData(m);
    const left = d.s.income - d.s.spent;
    const line = (k, v, cls) => h("div", { class: "cat-line" }, h("span", { class: "name" }, k), h("span", { class: "val" + (cls ? " " + cls : "") }, v));
    const body = h("div", { class: "prose" },
      h("div", { class: "tiles" },
        h("div", { class: "tile" }, h("small", null, "Spent"), h("strong", null, money(d.s.spent, { whole: true }))),
        h("div", { class: "tile" }, h("small", null, "Came in"), h("strong", null, money(d.s.income, { whole: true }))),
        h("div", { class: "tile " + (left >= 0 ? "good" : "bad") }, h("small", null, left >= 0 ? "Left over" : "Overspent"), h("strong", null, money(Math.abs(left), { whole: true })))),
      h("section", { class: "card" },
        d.p.base > 0 ? line("Against your plan", d.s.spent <= d.p.base ? `${money(d.p.base - d.s.spent, { whole: true })} under` : `${money(d.s.spent - d.p.base, { whole: true })} over`, d.s.spent <= d.p.base ? "pos" : "neg") : null,
        d.change != null ? line(`Compared with ${monthName(shiftMonth(m, -1))}`, d.change === 0 ? "The same" : `${Math.abs(d.change)}% ${d.change > 0 ? "more" : "less"}`, d.change > 0 ? "neg" : "pos") : null,
        line("Days with no spending", `${d.noSpend} of ${daysInMonth(m)}`),
        line("Expenses logged", String(d.s.count)),
        d.s.biggest ? line("Biggest expense", `${money(txMain(d.s.biggest), { whole: true })} · ${(cat(d.s.biggest.category_id) || { name: "Uncategorized" }).name}`) : null),
      d.top.length ? h("section", { class: "card" }, h("div", { class: "card-head" }, h("h2", null, "Top categories")),
        d.top.map(t => h("div", { class: "cat-line" }, h("span", { class: "swatch", style: { background: t.c ? t.c.color : "#5b7083" } }), h("span", { class: "name" }, t.c ? t.c.name : "Uncategorized"), h("span", { class: "val" }, money(t.v, { whole: true })), h("span", { class: "pct" }, `${Math.round(t.v / d.s.spent * 100)}%`)))) : null,
      d.p.base > 0 ? h("section", { class: "card" }, h("div", { class: "card-head" }, h("h2", null, "Plan groups")),
        d.p.buckets.map(b => h("div", { class: "cat-line" }, h("span", { class: "swatch", style: { background: b.g.color } }), h("span", { class: "name" }, b.g.name), h("span", { class: "val" }, `${money(b.actual, { whole: true })} / ${money(b.planned, { whole: true })}`)))) : null);
    toneSheet("#c9621d", `${monthName(m)} summary`, body, h("button", { type: "button", class: "btn", on: { click: () => { closeSheet(); S.month = m; go("insights"); } } }, "Open full insights"));
  }

  function reminderCard() {
    if (store.get("remindAsk", "") === "no") return null;
    if (PUSH.state === null) {
      const known = store.get("pushState", null);
      loadPushState();
      if (!known) return null;
      PUSH.state = known.state; PUSH.time = known.time; PUSH.extra = Array.isArray(known.extra) ? known.extra : [];
    }
    if (PUSH.state !== "off" && PUSH.state !== "install") return null;
    const later = h("button", { type: "button", class: "btn alt", on: { click: () => { store.set("remindAsk", "no"); render(); toast("You can turn it on later in Settings."); } } }, "Not now");
    if (PUSH.state === "install") return h("section", { class: "card remind" },
      h("div", { class: "remind-top" }, h("span", { class: "dot gold" }, icon("bell", "ico sm")), h("div", null, h("h2", null, "Get a daily reminder"), h("p", null, "Add BudgetSplit to your Home Screen first, then open it from there."))),
      later);
    const timeIn = h("input", { id: "h-remind", class: "input time-input", type: "time", value: PUSH.time || "21:00", "aria-label": "Reminder time", on: { change: e => { if (/^\d{2}:\d{2}$/.test(e.target.value)) PUSH.time = e.target.value; } } });
    return h("section", { class: "card remind" },
      h("div", { class: "remind-top" }, h("span", { class: "dot gold" }, icon("bell", "ico sm")), h("div", null, h("h2", null, "Get a daily reminder"), h("p", null, "A notification at the time you choose, so no expense is forgotten."))),
      h("label", { class: "remind-time" }, h("span", null, "Remind me at"), timeIn),
      h("div", { class: "remind-actions" },
        h("button", { type: "button", class: "btn", disabled: PUSH.busy, on: { click: () => enablePush((document.getElementById("h-remind") || timeIn).value || "21:00") } }, PUSH.busy ? "One moment…" : "Turn on"),
        later));
  }

  function reminderSheet() {
    const timeIn = h("input", { id: "rs-time", class: "input time-input", type: "time", value: PUSH.time || "21:00", "aria-label": "Reminder time" });
    toneSheet("#7a5cd2", "Daily reminder", h("div", { class: "form" },
      h("p", { class: "hint" }, "A notification at the time you choose, so no expense is forgotten."),
      h("label", { class: "remind-time" }, h("span", null, "Remind me at"), timeIn)),
      h("button", { type: "button", class: "btn", on: { click: async () => { const t = /^\d{2}:\d{2}$/.test(timeIn.value) ? timeIn.value : "21:00"; closeSheet(); await enablePush(t); render(); } } }, "Turn on"));
  }

  function reminderPill() {
    const on = PUSH.state === "on";
    const act = () => {
      if (on) { go("settings"); settingsOpen("notifications"); return; }
      if (PUSH.state === "install") return toast("Add BudgetSplit to your Home Screen first, then open it from there.");
      if (PUSH.state === "denied") return toast("Notifications are blocked. Allow them in iPhone Settings → Notifications → Wallet.", "error");
      if (PUSH.state === "unsupported") return toast("This browser can't show notifications.", "error");
      reminderSheet();
    };
    return h("button", { type: "button", class: "remind-pill" + (on ? " on" : ""), on: { click: act } },
      h("span", { class: "dot " + (on ? "neutral" : "gold") }, icon("bell", "ico sm")),
      h("span", { class: "row-main" }, h("span", { class: "row-title" }, on ? "Daily reminder is on" : "Turn on the daily reminder"), h("span", { class: "row-sub" }, on ? `${tr("Every day at")} ${[PUSH.time || "21:00", ...(PUSH.extra || [])].sort().join(", ")}` : "Get a notification to log what you spent.")),
      on ? icon("fwd") : h("span", { class: "pill-cta" }, "Turn on"));
  }

  function budgetSheet(alerts) {
    track("budgets");
    toneSheet("#c94a48", "Budgets to check", h("div", { class: "bud-list" },
      alerts.map(a => {
        const over = a.spent > a.budget;
        const pct = Math.min(100, a.spent / a.budget * 100);
        return h("div", { class: "bud-item" },
          h("span", { class: "cat-ico sm", style: { background: a.c.color } }, catGlyph(a.c, "ico sm")),
          h("span", { class: "bud-main" },
            h("span", { class: "bud-top" }, h("strong", null, a.c.name), h("span", { class: "num bud-amt" + (over ? " over" : "") }, over ? `+${money(a.spent - a.budget, { whole: true })}` : `${Math.round(a.spent / a.budget * 100)}%`)),
            h("span", { class: "bar" }, h("span", { class: over ? "soft-over" : "", style: { width: pct + "%" } })),
            h("small", null, `${money(a.spent, { whole: true })} of ${money(a.budget, { whole: true })}`)));
      }),
      h("button", { type: "button", class: "btn alt", on: { click: () => { closeSheet(); setTimeout(() => go("insights"), 300); } } }, "Open Insights")));
  }

  function recapCard() {
    const pm = shiftMonth(thisMonth(), -1);
    if (dayNo() > 10 || store.get("recapSeen", "") === pm || !monthStats(pm).count) return null;
    const d = recapData(pm);
    const seen = () => store.set("recapSeen", pm);
    return h("section", { class: "card recap" },
      h("div", { class: "card-head" }, h("h2", null, `${monthName(pm)} summary`), h("button", { type: "button", class: "link-btn", on: { click: () => { seen(); render(); } } }, "Dismiss")),
      h("p", null, `You spent ${money(d.s.spent, { whole: true })}${d.change != null && d.change !== 0 ? `, ${Math.abs(d.change)}% ${d.change > 0 ? "more" : "less"} than the ${payOn() ? "period" : "month"} before` : ""}${d.p.base > 0 ? (d.s.spent <= d.p.base ? `, and stayed ${money(d.p.base - d.s.spent, { whole: true })} under plan.` : `, ${money(d.s.spent - d.p.base, { whole: true })} over plan.`) : "."}`),
      h("button", { type: "button", class: "btn alt", on: { click: () => { seen(); recapSheet(pm); } } }, "See the summary"));
  }

  const PRICE_TTL = 10 * 60 * 1000;
  let priceBusy = null, priceFailAt = 0;
  const holdings = () => settings().holdings;
  const holdKey = x => x.type === "gold" || x.type === "silver" ? `metal:${x.type}` : x.type === "crypto" ? `crypto:${x.sym}` : x.type === "stock" ? `stock:${String(x.sym).toUpperCase()}` : null;
  const priceOf = x => { const k = holdKey(x); return k ? (store.get("prices", {})[k] || null) : null; };
  const OZ = 31.1034768;
  function holdUSD(x) {
    if (x.type === "other") return x.value ? convert(x.value, x.valCur || mainCur(), "USD") : null;
    const p = priceOf(x);
    if (!p || !(p.usd >= 0)) return null;
    if (isMetal(x)) return fineOz(x) * p.usd;
    return x.qty * p.usd;
  }
  const holdMain = x => { const v = holdUSD(x); return v == null ? null : convert(v, "USD", mainCur()); };
  const costMain = x => x.cost ? convert(x.cost, x.costCur || mainCur(), mainCur()) : null;
  function holdTotals() {
    let value = 0, cost = 0, costed = 0, missing = 0;
    for (const x of holdings()) {
      const v = holdMain(x);
      if (v == null) { missing++; continue; }
      value += v;
      const c = costMain(x);
      if (c != null) { cost += c; costed += v; }
    }
    return { value, cost, costed, missing, gain: cost ? costed - cost : null };
  }
  async function loadPrices(force, extra) {
    while (priceBusy) await priceBusy;
    const keys = [...new Set([...holdings().map(holdKey), ...(extra || [])].filter(Boolean))];
    if (!keys.length || !S.session || !navigator.onLine) return;
    const cache = store.get("prices", {});
    const stale = keys.filter(k => !cache[k] || Date.now() - new Date(cache[k].at).getTime() > PRICE_TTL);
    if (!force && (!stale.length || Date.now() - priceFailAt < 30000)) return;
    let done;
    priceBusy = new Promise(r => { done = r; });
    try {
      const { data, error } = await sb.functions.invoke("prices", { body: { keys: force ? keys : stale } });
      if (!error && data && data.prices) {
        const next = { ...store.get("prices", {}) };
        for (const [k, v] of Object.entries(data.prices)) if (v && Number(v.usd) >= 0) next[k] = { usd: Number(v.usd), chg: Number.isFinite(Number(v.chg)) ? Number(v.chg) : null, at: v.at || new Date().toISOString() };
        store.set("prices", next);
        render();
      } else priceFailAt = Date.now();
    } catch { priceFailAt = Date.now(); } finally { priceBusy = null; done(); }
  }
  const holdIcon = x => { const [ic, c] = HOLD_META[x.type]; return h("span", { class: "dot", style: { background: x.type === "crypto" ? "#e8892b" : c } }, x.type === "crypto" ? h("span", { class: "hold-tick" }, (CRYPTOS.find(k => k[0] === x.sym) || [, "?"])[1].slice(0, 4)) : x.type === "stock" ? h("span", { class: "hold-tick" }, String(x.sym).toUpperCase().slice(0, 4)) : icon(ic, "ico sm")); };
  const trimNum = n => String(+Number(n).toFixed(8));
  const isMetal = x => x.type === "gold" || x.type === "silver";
  const inPieces = x => isMetal(x) && !!x.form && x.form !== "loose";
  const modelsOf = x => HOLD_MODELS[`${x.type}:${x.form}`] || [];
  const modelOf = x => modelsOf(x).find(m => m[0] === x.model) || null;
  const takesBrand = x => inPieces(x) && (x.form === "bar" || x.model === "ounce-bar" || x.model === "ounce-other");
  const holdPiece = x => { const m = inPieces(x) ? modelOf(x) : null; return m ? `${x.pcs > 1 ? `${x.pcs} × ` : ""}${tr(m[1])}` : ""; };
  const holdGrams = x => x.unit === "oz" ? x.qty * OZ : x.unit === "kg" ? x.qty * 1000 : x.qty;
  const fineOz = x => holdGrams(x) / OZ * (x.type === "gold" ? x.karat / 24 : 1);
  const kindName = x => { const k = HOLD_KINDS.find(o => o[0] === x.kind); return k ? tr(k[1]) : ""; };
  const holdTitle = x => x.name || holdPiece(x) || (x.type === "crypto" ? (CRYPTOS.find(k => k[0] === x.sym) || [, , x.sym])[2] : x.type === "stock" ? String(x.sym).toUpperCase() : x.type === "other" && kindName(x) || tr(HOLD_META[x.type][2]));
  const holdSub = x => {
    if (isMetal(x)) return [x.name ? holdPiece(x) : null, `${inPieces(x) ? +x.qty.toFixed(2) : trimNum(x.qty)} ${x.unit}`, x.type === "gold" ? `${x.karat}K` : null, takesBrand(x) && x.brand ? tr(x.brand) : null].filter(Boolean).join(" · ");
    if (x.type === "crypto") return [`${trimNum(x.qty)} ${(CRYPTOS.find(k => k[0] === x.sym) || [, x.sym])[1]}`, x.place].filter(Boolean).join(" · ");
    if (x.type === "stock") return [`${trimNum(x.qty)} ${tr(x.qty === 1 ? "share" : "shares")}`, x.place].filter(Boolean).join(" · ");
    return x.name && kindName(x) || tr("Value you entered");
  };
  function metalNote(items) {
    const grams = items.reduce((t, x) => t + holdGrams(x), 0);
    const paid = items.filter(x => x.cost && fineOz(x) > 0);
    const oz = paid.reduce((t, x) => t + fineOz(x), 0);
    const avg = oz ? paid.reduce((t, x) => t + costMain(x), 0) / oz : null;
    return h("p", { class: "hint metal-note num" }, [`${tr("Total")} ${grams >= 1000 ? `${+(grams / 1000).toFixed(3)} kg` : `${+grams.toFixed(2)} g`}`, avg ? `${tr("Average paid")} ${money(avg, { whole: true })} / ${tr("oz")}` : null].filter(Boolean).join(" · "));
  }
  function holdRow(x) {
    const v = holdMain(x), c = costMain(x), p = priceOf(x);
    const gain = v != null && c ? v - c : null;
    return h("button", { type: "button", class: "row", on: { click: () => holdingSheet(x) } }, holdIcon(x),
      h("span", { class: "row-main" }, h("span", { class: "row-title" }, holdTitle(x)), h("span", { class: "row-sub" }, holdSub(x)),
        c && v != null ? h("span", { class: "row-sub hold-pv num" }, h("span", null, `${tr("Paid")} ${money(c, { whole: true })}`), h("i", null, "→"), h("b", { class: v >= c ? "pos" : "neg" }, `${tr("Now")} ${money(v, { whole: true })}`)) : null),
      h("span", { class: "row-end num" }, v == null ? h("span", { class: "muted" }, "…") : money(v),
        gain != null ? h("small", { class: gain >= 0 ? "pos" : "neg" }, `${gain >= 0 ? "+" : "−"}${money(Math.abs(gain), { whole: true })} · ${gain >= 0 ? "+" : "−"}${Math.abs(gain / c * 100).toFixed(1)}%`)
          : p && p.chg != null ? h("small", { class: p.chg >= 0 ? "pos" : "neg" }, `${p.chg >= 0 ? "+" : "−"}${Math.abs(p.chg).toFixed(1)}% ${tr("today")}`) : null));
  }
  const TYPE_COLOR = { gold: "#f5c451", silver: "#c9d4e2", crypto: "#ff9f43", stock: "#4cc9f0", other: "#b388ff" };
  function pfStats() {
    const list = holdings();
    const t = holdTotals();
    const by = {};
    for (const x of list) { const v = holdMain(x); if (v != null && v > 0) by[x.type] = (by[x.type] || 0) + v; }
    let dayUSD = 0, dayBase = 0;
    for (const x of list) { const p = priceOf(x), v = holdUSD(x); if (p && p.chg != null && v) { dayUSD += v - v / (1 + p.chg / 100); dayBase += v; } }
    const fees = list.reduce((s2, x) => s2 + (x.fees ? convert(x.fees, x.costCur || mainCur(), mainCur()) : 0), 0);
    return { ...t, by, fees, day: dayBase ? convert(dayUSD, "USD", mainCur()) : null, dayPct: dayBase ? dayUSD / (dayBase - dayUSD) * 100 : null };
  }
  const sgn = v => v >= 0 ? "+" : "−";
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const ORBS = new Set();
  const ORB_DRAG = { at: 0 };
  let orbRaf = 0, orbLast = 0;
  function orb(size, cls = "", extra = {}) {
    const px = Math.round(size * Math.min(2, window.devicePixelRatio || 1));
    return h("canvas", { class: "orb " + cls, "data-size": String(size), width: String(px), height: String(px), style: { width: size + "px", height: size + "px" }, "aria-hidden": "true", ...extra });
  }
  function orbInit(c) {
    const size = Number(c.dataset.size) || 200;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = c.height = Math.round(size * dpr);
    c.style.width = c.style.height = size + "px";
    const n = size > 260 ? 900 : size > 160 ? 620 : 420;
    const pts = new Float32Array(n * 3);
    const ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), t = ga * i;
      pts[i * 3] = Math.cos(t) * r; pts[i * 3 + 1] = y; pts[i * 3 + 2] = Math.sin(t) * r;
    }
    const cols = [];
    for (let k = 0; k < 8; k++) {
      const m = k / 7, rr = Math.round(245 + (52 - 245) * m), gg = Math.round(196 + (211 - 196) * m), bb = Math.round(81 + (153 - 81) * m);
      for (let a = 1; a <= 4; a++) cols.push(`rgba(${rr},${gg},${bb},${(0.25 + a * 0.185).toFixed(2)})`);
    }
    const o = { c, ctx: c.getContext("2d"), size, dpr, pts, n, cols, ry: Math.random() * 6, rx: -0.35, vy: 0.35, auto: 0.35, drag: null, vis: true, t: 0, mix: null, pc: null };
    orbMix(o);
    c.__orb = o;
    c.style.touchAction = "pan-y";
    c.addEventListener("pointerdown", e => { o.drag = { x: e.clientX, y: e.clientY, lx: e.clientX, lt: performance.now(), moved: 0 }; try { c.setPointerCapture(e.pointerId); } catch { } });
    c.addEventListener("pointermove", e => {
      const d = o.drag; if (!d) return;
      const now = performance.now(), dx = e.clientX - d.lx;
      d.moved += Math.abs(dx) + Math.abs(e.clientY - d.y) * 0;
      o.ry += dx * 0.012;
      o.rx = Math.max(-1, Math.min(1, o.rx + (e.clientY - d.y) * 0.004)); d.y = e.clientY;
      o.vy = dx * 0.012 / Math.max(0.008, (now - d.lt) / 1000);
      d.lx = e.clientX; d.lt = now;
      if (RM.matches) orbDraw(o);
    });
    const end = () => { if (o.drag && o.drag.moved > 6) { ORB_DRAG.at = performance.now(); const stop = ev => { ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => window.removeEventListener("click", stop, true), 60); } o.drag = null; };
    c.addEventListener("pointerup", end);
    c.addEventListener("pointercancel", () => { o.drag = null; });
    if ("IntersectionObserver" in window) new IntersectionObserver(es => { for (const en of es) o.vis = en.isIntersecting; orbKick(); }).observe(c);
    ORBS.add(o);
    orbDraw(o);
    orbKick();
  }
  function orbMix(o) {
    const raw = o.c.dataset.mix || "";
    if (raw === o.mix) return;
    o.mix = raw;
    if (!raw) { o.pc = null; return; }
    let parts;
    try { parts = JSON.parse(raw); } catch { o.pc = null; return; }
    const tot = parts.reduce((a, p) => a + p[1], 0);
    if (!tot) { o.pc = null; return; }
    const pal = [];
    for (const [hex] of parts) {
      const m = /^#?([0-9a-f]{6})$/i.exec(hex) || [0, "34d399"], v = parseInt(m[1], 16), r = v >> 16 & 255, g = v >> 8 & 255, b = v & 255;
      const L = x => Math.min(255, Math.round(x + (255 - x) * 0.18));
      for (let a = 1; a <= 4; a++) pal.push(`rgba(${L(r)},${L(g)},${L(b)},${(0.42 + a * 0.145).toFixed(2)})`);
    }
    const pc = new Uint8Array(o.n);
    let acc = 0, k = 0, lim = parts[0][1] / tot * o.n;
    for (let i = 0; i < o.n; i++) { while (i >= lim && k < parts.length - 1) { acc = lim; k++; lim = acc + parts[k][1] / tot * o.n; } pc[i] = k; }
    o.pal = pal; o.pc = pc;
    if (RM.matches) orbDraw(o);
  }
  function orbDraw(o) {
    const { ctx, size, dpr, pts, n, cols } = o;
    const W = size * dpr, R = W * 0.4, cx = W / 2, cy = W / 2;
    ctx.clearRect(0, 0, W, W);
    const sy = Math.sin(o.ry), cyy = Math.cos(o.ry), sx = Math.sin(o.rx), cxx = Math.cos(o.rx);
    for (let i = 0; i < n; i++) {
      let x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2];
      const w = 1 + 0.045 * Math.sin(o.t * 1.6 + y * 5 + x * 2);
      x *= w; y *= w; z *= w;
      const x1 = x * cyy - z * sy, z1 = x * sy + z * cyy;
      const y2 = y * cxx - z1 * sx, z2 = y * sx + z1 * cxx;
      const p = 2.6 / (2.6 - z2);
      const px = cx + x1 * R * p, py = cy + y2 * R * p;
      const depth = (z2 + 1) / 2;
      const a = Math.min(3, Math.floor(depth * 4));
      const k = Math.max(0, Math.min(7, Math.round((x1 + 1) / 2 * 7)));
      ctx.fillStyle = o.pc ? o.pal[o.pc[i] * 4 + a] : cols[k * 4 + a];
      const d = (o.pc ? 1.2 + depth * 2.1 : 0.9 + depth * 1.8) * dpr;
      ctx.fillRect(px - d / 2, py - d / 2, d, d);
    }
  }
  function orbKick() {
    if (orbRaf || RM.matches) return;
    orbLast = performance.now();
    orbRaf = requestAnimationFrame(orbTick);
  }
  function orbTick(now) {
    orbRaf = 0;
    const dt = Math.min(0.05, (now - orbLast) / 1000); orbLast = now;
    let any = false;
    for (const o of ORBS) {
      if (!o.c.isConnected) { ORBS.delete(o); continue; }
      if (!o.vis || document.hidden) continue;
      any = true;
      o.t += dt;
      if (!o.drag) { o.vy += (o.auto - o.vy) * Math.min(1, dt * 1.6); o.ry += o.vy * dt; o.rx += (-0.35 - o.rx) * Math.min(1, dt * 0.8); }
      orbDraw(o);
    }
    if (any) orbRaf = requestAnimationFrame(orbTick);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) orbKick(); });


  function tiltInit(el) {
    el.__tilt = true;
    let on = false, raf = 0, tx = 0, ty = 0;
    const paint = () => { raf = 0; const r = el.getBoundingClientRect(); const px = Math.max(0, Math.min(1, (tx - r.left) / r.width)), py = Math.max(0, Math.min(1, (ty - r.top) / r.height)); el.style.setProperty("--rx", ((0.5 - py) * 7).toFixed(2) + "deg"); el.style.setProperty("--ry", ((px - 0.5) * 9).toFixed(2) + "deg"); el.style.setProperty("--gx", (px * 100).toFixed(1) + "%"); el.style.setProperty("--gy", (py * 100).toFixed(1) + "%"); el.style.setProperty("--go", "1"); };
    const move = e => { if (!on && e.pointerType !== "mouse") return; tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(paint); };
    const reset = () => { on = false; if (raf) cancelAnimationFrame(raf), raf = 0; for (const k of ["--rx", "--ry", "--go"]) el.style.removeProperty(k); };
    el.addEventListener("pointerdown", e => { if (RM.matches) return; on = true; move(e); });
    el.addEventListener("pointermove", e => { if (!RM.matches) move(e); });
    el.addEventListener("pointerup", () => { if (on) setTimeout(reset, 120); });
    el.addEventListener("pointercancel", reset);
    el.addEventListener("pointerleave", reset);
  }

  const CU = new Map();
  function parseMoneyText(t) {
    const m = t.match(/\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?/);
    if (!m) return null;
    const num = m[0], dot = num.indexOf(".");
    return { pre: t.slice(0, m.index), post: t.slice(m.index + num.length), v: parseFloat(num.replace(/,/g, "")), dec: dot < 0 ? 0 : num.length - dot - 1, comma: num.includes(",") || parseFloat(num.replace(/,/g, "")) < 1000 };
  }
  function countUp(el, key) {
    const target = el.textContent;
    if (el.__cu && el.__cu.to === target) return;
    if (el.__cu && el.__cu.last === target) return;
    const p = parseMoneyText(target);
    if (!p) { CU.delete(key); el.__cu = { to: target }; return; }
    const from = CU.has(key) ? CU.get(key) : 0;
    CU.set(key, p.v);
    if (RM.matches || Math.abs(from - p.v) < 0.005) { el.__cu = { to: target }; return; }
    const nf = new Intl.NumberFormat("en-US", { minimumFractionDigits: p.dec, maximumFractionDigits: p.dec, useGrouping: p.comma });
    const st = { to: target, last: null }, t0 = performance.now(), D = 1000;
    el.__cu = st;
    const step = now => {
      if (el.__cu !== st || !el.isConnected) return;
      if (st.last !== null && el.textContent !== st.last && el.textContent !== target) { el.__cu = null; countUp(el, key); return; }
      const k = Math.min(1, (now - t0) / D), e = k >= 1 ? 1 : 1 - Math.pow(2, -10 * k);
      const s = k >= 1 ? target : p.pre + nf.format(from + (p.v - from) * e) + p.post;
      if (el.textContent !== s) el.textContent = s;
      st.last = s;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  let rvRaf = 0;
  function revealCheck() {
    rvRaf = 0;
    const lim = innerHeight * 0.94;
    for (const el of document.querySelectorAll(".rv:not(.rv-in)")) if (el.getBoundingClientRect().top < lim) el.classList.add("rv-in");
  }
  addEventListener("scroll", () => { if (!rvRaf) rvRaf = requestAnimationFrame(revealCheck); }, { passive: true, capture: true });
  addEventListener("resize", () => { if (!rvRaf) rvRaf = requestAnimationFrame(revealCheck); }, { passive: true });
  function revealIn(view) {
    if (!view || RM.matches) return;
    const lim = innerHeight - 8;
    let i = 0;
    for (const el of view.children) {
      if (i++ > 40) break;
      if (el.__rv) continue;
      el.__rv = true;
      if (el.getBoundingClientRect().top < lim) continue;
      el.classList.add("rv");
    }
  }

  document.addEventListener("pointerdown", e => {
    if (RM.matches) return;
    const b = e.target.closest && e.target.closest(".btn, .pf-cta, .key");
    if (!b || b.disabled || b.closest(".top")) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2;
    const sp = document.createElement("span");
    sp.className = "fx-ripple";
    sp.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    b.append(sp);
    const a = sp.animate([{ transform: "scale(0)", opacity: 0.38 }, { transform: "scale(1)", opacity: 0 }], { duration: 650, easing: "cubic-bezier(.2,.7,.2,1)" });
    a.onfinish = () => sp.remove();
  }, { passive: true });

  if (window.visualViewport) {
    const vv = window.visualViewport, de = document.documentElement;
    let vr = 0;
    const upd = () => { vr = 0; const kb = innerHeight - vv.height > 120; de.style.setProperty("--vvh", vv.height + "px"); de.style.setProperty("--vvt", vv.offsetTop + "px"); const was = de.classList.contains("kb"); de.classList.toggle("kb", kb); if (was && !kb) setTimeout(settleView, 60); };
    const q = () => { if (!vr) vr = requestAnimationFrame(upd); };
    vv.addEventListener("resize", q); vv.addEventListener("scroll", q); upd();
  }
  let fxQ = 0, fxReveal = false;
  function queueFx(reveal) {
    if (reveal) fxReveal = true;
    if (fxQ) return;
    fxQ = requestAnimationFrame(() => {
      fxQ = 0;
      for (const c of document.querySelectorAll("canvas.orb")) if (!c.__orb) orbInit(c); else orbMix(c.__orb);
      for (const r of document.querySelectorAll(".acc-rail")) if (!r.__rail) railInit(r); else r.__rail();
      for (const f of document.querySelectorAll(".acc-fan")) if (!f.__fan) fanFx(f); else f.__fan();
      for (const c of document.querySelectorAll("canvas.tank")) if (!c.__tank) tankInit(c); else c.__tank.read();
      for (const c of document.querySelectorAll("canvas.orbit")) if (!c.__orb) orbitFx(c); else c.__orb.sync();
      for (const r of document.querySelectorAll(".rcpt-card")) if (!r.__seen) { r.__seen = true; if (RM.matches || !("IntersectionObserver" in window)) { r.__done = true; r.classList.add("printing", "printed"); } else { const io = new IntersectionObserver(es => { if (es.some(en => en.isIntersecting)) { io.disconnect(); r.__done = true; r.classList.add("printing"); setTimeout(() => r.classList.add("printed"), 1700); } }, { threshold: 0.2 }); io.observe(r); } } else if (r.__done) r.classList.add("printing", "printed");
      for (const el of document.querySelectorAll(".wallet > .hero, .pf-card:not(.pf-empty), .pf-hero")) if (!el.__tilt) tiltInit(el);
      const a = document.querySelector(".wallet > .hero .hero-total"); if (a) countUp(a, "home");
      const nw = document.querySelector(".wallet > .hero .nw-total"); if (nw) countUp(nw, "homeNW");
      const b = document.querySelector(".pf-card .pf-total"); if (b) countUp(b, "pf");
      const c = document.querySelector(".pf-hero .pf-total"); if (c) countUp(c, "pfs");
      if (fxReveal) { fxReveal = false; if (shell && shell.main) revealIn(shell.main.firstElementChild); }
    });
  }

  const PLATE_COLOR = { gold: "#7a4f06", silver: "#8a96a8", crypto: "#c2410c", stock: "#0e7490", other: "#6d28d9" };
  function pfRing(by, total, size = 132, pal = TYPE_COLOR) {
    const r = 54, c = 2 * Math.PI * r;
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 132 132"); svg.setAttribute("width", size); svg.setAttribute("height", size); svg.setAttribute("class", "pf-ring"); svg.setAttribute("aria-hidden", "true");
    const bg = document.createElementNS(NS, "circle");
    bg.setAttribute("class", "pf-track");
    for (const [k, v] of [["cx", 66], ["cy", 66], ["r", r], ["fill", "none"], ["stroke", "rgba(255,255,255,.08)"], ["stroke-width", 12]]) bg.setAttribute(k, v);
    svg.append(bg);
    let off = 0;
    for (const t of HOLD_TYPES) {
      const v = by[t]; if (!v || !total) continue;
      const len = v / total * c;
      const seg = document.createElementNS(NS, "circle");
      for (const [k, val] of [["cx", 66], ["cy", 66], ["r", r], ["fill", "none"], ["stroke", pal[t]], ["stroke-width", 12], ["stroke-linecap", "butt"], ["stroke-dasharray", `${Math.max(0, len - 2)} ${c}`], ["stroke-dashoffset", String(-off)], ["transform", "rotate(-90 66 66)"]]) seg.setAttribute(k, val);
      svg.append(seg);
      off += len;
    }
    const n = holdings().length;
    const t1 = document.createElementNS(NS, "text");
    for (const [k, v] of [["x", 66], ["y", 66], ["text-anchor", "middle"], ["class", "pf-ring-n"]]) t1.setAttribute(k, v);
    t1.textContent = String(n);
    const t2 = document.createElementNS(NS, "text");
    for (const [k, v] of [["x", 66], ["y", 86], ["text-anchor", "middle"], ["class", "pf-ring-l"]]) t2.setAttribute(k, v);
    t2.textContent = tr(n === 1 ? "asset" : "assets");
    svg.append(t1, t2);
    return svg;
  }
  function portfolioCard() {
    const list = holdings();
    if (!list.length) {
      if (store.get("pfTeaserOff", false)) return h("button", { type: "button", class: "pf-mini", on: { click: () => portfolioSheet() } }, icon("gem"), h("span", null, "Portfolio"), h("small", null, "Gold, crypto, stocks"), icon("chev", "ico sm"));
      return h("section", { class: "pf-card pf-empty", role: "button", tabindex: "0", on: { click: e => { if (!e.target.closest(".pf-x")) holdingSheet(null); } } },
        h("span", { class: "pf-grid", "aria-hidden": "true" }),
        orb(190, "pf-orb"),
        h("button", { type: "button", class: "pf-x", "aria-label": "Hide", on: { click: () => { store.set("pfTeaserOff", true); render(); } } }, icon("close", "ico sm")),
        h("span", { class: "pf-kicker" }, icon("gem", "ico sm"), "Portfolio"),
        h("strong", { class: "pf-empty-title" }, "Track gold, crypto and stocks"),
        h("span", { class: "pf-empty-sub" }, "Live prices, your gain since you bought, all in one place."),
        h("span", { class: "pf-cta" }, icon("plus", "ico sm"), "Add your first investment"));
    }
    loadPrices(false);
    const st = pfStats();
    const total = st.value;
    return h("section", { id: "w-pf", class: "pf-card", role: "button", tabindex: "0", "aria-label": "Open portfolio", on: { click: e => { if (!e.target.closest(".pf-add")) portfolioSheet(); }, keydown: e => { if (e.key === "Enter") portfolioSheet(); } } },
      h("span", { class: "pf-grid", "aria-hidden": "true" }),
      h("span", { class: "fx-glare", "aria-hidden": "true" }),
      h("div", { class: "pf-head" }, h("span", { class: "pf-kicker" }, h("i", { class: "pf-live" }), "Portfolio · live"),
        h("button", { type: "button", class: "pf-add", "aria-label": "Add an investment", on: { click: () => holdingSheet(null) } }, icon("plus", "ico sm"))),
      h("div", { class: "pf-main" },
        h("div", { class: "pf-nums" },
          h("strong", { class: "pf-total num" }, money(total)),
          st.cost > 0 ? h("span", { class: "pf-paid num" }, h("small", null, tr("You paid")), ` ${money(st.cost, { whole: true })}`) : null,
          st.gain != null ? h("span", { class: "pf-delta num " + (st.gain >= 0 ? "up" : "down") }, `${sgn(st.gain)}${money(Math.abs(st.gain), { whole: true })} · ${sgn(st.gain)}${Math.abs(st.gain / st.cost * 100).toFixed(1)}%`, h("small", null, tr("all time"))) : null,
          st.day != null ? h("span", { class: "pf-delta small num " + (st.day >= 0 ? "up" : "down") }, `${sgn(st.day)}${money(Math.abs(st.day), { whole: true })} · ${sgn(st.dayPct)}${Math.abs(st.dayPct).toFixed(2)}%`, h("small", null, tr("today"))) : null),
        pfRing(st.by, total, 104, PLATE_COLOR)),
      h("div", { class: "pf-chips" }, HOLD_TYPES.filter(t => st.by[t]).map(t => h("span", { class: "pf-chip", style: { "--c": PLATE_COLOR[t] } }, h("i"), tr(HOLD_META[t][2]), h("b", { class: "num" }, `${Math.round(st.by[t] / total * 100)}%`)))));
  }
  const PF_TILE = { gold: "#c08a12", silver: "#7788a0", crypto: "#e07a24", stock: "#3b74d0", other: "#7a5cd6" };
  function portfolioSheet() {
    PF.open = null;
    const body = h("div", { class: "pf-sheet" });
    const draw = () => {
      const list = holdings();
      const st = pfStats();
      const total = st.value;
      const groups = HOLD_TYPES.map(t => {
        const items = list.filter(x => x.type === t).sort((p, q) => (holdMain(q) || 0) - (holdMain(p) || 0));
        const known = items.filter(x => holdMain(x) != null && costMain(x));
        const paid = known.reduce((n, x) => n + costMain(x), 0);
        return { t, items, value: st.by[t] || 0, gain: paid ? known.reduce((n, x) => n + holdMain(x), 0) - paid : null, waiting: items.every(x => holdMain(x) == null) };
      }).filter(g => g.items.length);
      if (groups.length === 1) PF.open = groups[0].t;
      const open = groups.find(g => g.t === PF.open) || null;
      const pct = v => `${sgn(v)}${Math.abs(v / st.cost * 100).toFixed(1)}%`;
      const kids = [h("div", { class: "hhead" }, h("div", { class: "hhero" },
        h("span", { class: "hhero-sub" }, `${list.length} ${tr(list.length === 1 ? "asset" : "assets")}`),
        h("strong", { class: "hhero-big num" }, money(total)),
        h("div", { class: "pf-pills" },
          st.gain != null ? h("span", { class: "hhero-pill num pf-gain " + (st.gain >= 0 ? "up" : "down") }, `${sgn(st.gain)}${money(Math.abs(st.gain))} · ${pct(st.gain)}`) : null,
          st.day != null ? h("span", { class: "hhero-pill num" }, `${sgn(st.day)}${money(Math.abs(st.day))} ${tr("today")}`) : null)))];
      if (list.length) kids.push(h("div", { class: "hcard pf-sum" },
        st.cost > 0 ? h("div", { class: "pf-sum-r" }, h("div", null, h("small", null, "You paid"), h("b", { class: "num" }, money(st.cost))), icon("fwd", "ico sm"), h("div", null, h("small", null, "Worth now"), h("b", { class: "num" }, money(st.costed)))) : h("p", { class: "hint" }, "Add what you paid to see your gain"),
        total > 0 ? h("div", { class: "pf-bar", "aria-hidden": "true" }, groups.filter(g => g.value > 0).map(g => h("i", { style: { flexGrow: String(g.value / total * 100), background: PF_TILE[g.t] } }))) : null,
        st.cost > 0 && st.costed < total - 0.5 ? h("p", { class: "hint" }, "Only investments where you entered what you paid.") : null,
        st.fees > 0.004 && st.gain != null ? h("p", { class: "hint num" }, `${tr("after").replace(/^./, c => c.toUpperCase())} ${money(st.fees)} ${tr("fees")}: ${sgn(st.gain - st.fees)}${money(Math.abs(st.gain - st.fees))}`) : null));
      else kids.push(h("p", { class: "hcard pf-none" }, "Track gold, silver, crypto and stocks. Their value updates with live prices."));
      if (groups.length) kids.push(h("div", { class: "pl-tiles pf-tiles" + (open ? " pf-one" : "") }, groups.map((g, i) => {
        const on = open === g, metal = g.t === "gold" || g.t === "silver";
        const grams = metal ? g.items.reduce((n, x) => n + holdGrams(x), 0) : 0;
        return h("button", { type: "button", class: "pl-tile pf-tile" + (on ? " on" : "") + (groups.length % 2 && i === groups.length - 1 ? " wide" : ""), style: { "--g": PF_TILE[g.t] }, "aria-expanded": String(on), "aria-controls": "pf-items", on: { click: () => {
          PF.open = on && groups.length > 1 ? null : g.t;
          draw();
          const at = body.querySelector("#pf-items");
          if (at) at.scrollIntoView({ block: "nearest", behavior: RM.matches ? "auto" : "smooth" });
        } } },
          h("span", { class: "pl-tile-h" }, h("b", null, HOLD_META[g.t][2]), total > 0 && !g.waiting ? h("em", { class: "num" }, `${Math.round(g.value / total * 100)}%`) : null),
          h("strong", { class: "num" }, g.waiting ? "…" : money(g.value, { whole: true })),
          h("small", { class: "num" }, [g.gain != null ? `${sgn(g.gain)}${money(Math.abs(g.gain), { whole: true })}` : null, metal ? (grams >= 1000 ? `${+(grams / 1000).toFixed(3)} kg` : `${+grams.toFixed(2)} g`) : `${g.items.length} ${tr(g.items.length === 1 ? "asset" : "assets")}`].filter(Boolean).join(" · ")));
      })));
      if (open) kids.push(h("section", { class: "card flush pf-group", id: "pf-items" }, h("div", { class: "card-head" }, h("h2", null, HOLD_META[open.t][2]), h("span", { class: "card-sub num" }, money(open.value, { whole: true }))), open.t === "gold" || open.t === "silver" ? metalNote(open.items) : null, open.items.map(holdRow)));
      if (list.length) kids.push(h("p", { class: "hint center" }, open ? "Tap an investment to change or remove it. Prices refresh every 10 minutes." : "Tap a color to see what's inside."));
      body.replaceChildren(...kids);
      queueFx();
    };
    draw();
    PF.draw = draw;
    toneSheet("#d39a1c", "Portfolio", body, h("button", { type: "button", class: "btn pf-btn", on: { click: () => holdingSheet(null, true) } }, icon("plus", "ico sm"), "Add an investment"), { fill: true, headBtn: h("button", { type: "button", class: "icon-btn", "aria-label": "Refresh prices", on: { click: async () => { await loadPrices(true); draw(); toast("Prices updated."); } } }, icon("sync")) });
    loadPrices(false).then(() => { if (body.isConnected) draw(); });
  }
  const PF = { draw: null, open: null };
  const investFrom = id => { const a = id ? acc(id) : null; return a && !a.archived ? a.id : null; };
  function paidFromField(f, redraw, feeNote) {
    const list = rows("accounts").filter(a => !a.archived).sort(bySort);
    if (!list.length) return [];
    const a = f.from ? acc(f.from) : null;
    const bal = balances();
    const tile = (id, ic, name, sub) => h("button", { type: "button", class: "from-tile" + ((f.from || null) === id ? " on" : ""), "aria-pressed": String((f.from || null) === id), on: { click: () => { f.from = id; redraw(); } } },
      icon(ic, "ico sm"), h("span", { class: "ft-name" }, name), h("small", { class: "num" }, sub));
    const KIND_ICON = { cash: "cash", bank: "bank", card: "card", savings: "piggy", wallet: "phone" };
    return [h("div", { class: "hold-from" }, h("span", { class: "hlabel" }, "Paid from"),
      h("div", { class: "from-tiles" }, list.map(o => tile(o.id, KIND_ICON[o.kind] || "cash", o.name, fmt(bal.get(o.id) || 0, o.currency, { compact: true }))), tile(null, "minus", tr("None"), tr("Just track it"))),
      h("small", { class: "hint" }, "Takes what you paid out of that account and counts it as saving in your Plan.")),
      a ? h("div", { class: "hcard" }, h("label", { class: "hrow" }, h("i", { class: "hrow-ic", style: { background: "#0a9b6b" } }, icon("bank", "ico sm")),
        h("span", { class: "hrow-main" }, h("span", { class: "hrow-l" }, "Amount sent"), h("small", null, "Fees included")),
        h("span", { class: "hrow-ctl" }, h("input", { class: "hrow-in num h-sent", inputmode: "decimal", value: f.sent || "", placeholder: tr("optional"), on: { input: e => { f.sent = e.target.value; if (feeNote) feeNote(); } } }), h("span", { class: "hrow-cur" }, a.currency)))) : null].filter(Boolean);
  }
  function feeItems(accId, fee, cur, note) {
    const a = acc(accId);
    if (!a || !(fee > 0.004)) return [];
    const amount = roundCur(convert(fee, cur || mainCur(), a.currency), a.currency);
    if (!(amount > 0)) return [];
    const items = [];
    let c = rows("categories").find(k => k.kind === "expense" && /\bfees?\b|frais|رسوم/i.test(k.name));
    if (!c) { c = { id: `${S.uid}:cat:fees`, name: "Fees", kind: "expense", bucket: "needs", color: "#6b7a8f", budget: null, sort: rows("categories").length }; items.push({ t: "categories", r: c }); }
    items.push({ t: "transactions", r: { id: `fee-${newId()}`, kind: "expense", amount, currency: a.currency, rate: rateOf(a.currency), account_id: a.id, to_account_id: null, to_amount: null, category_id: c.id, note: note ? String(note).slice(0, 200) : null, occurred_on: today(), rule_id: null, receipt: null, created_at: new Date().toISOString() } });
    return items;
  }
  function holdingEntries(x) {
    const others = new Set(settings().holdings.filter(y => y.id !== x.id).flatMap(y => y.feeTx || []));
    const fees = new Set((x.feeTx || []).filter(id => !others.has(id)));
    return rows("transactions").filter(e => String(e.id).startsWith(`inv-${x.id}-`) || fees.has(e.id));
  }
  function removeHolding(x) {
    const linked = holdingEntries(x);
    saveSettings({ holdings: settings().holdings.filter(y => y.id !== x.id) });
    if (x.photo) dropReceipt(x.photo);
    if (linked.length) putMany(linked.map(e => ({ t: "transactions", r: { ...e, deleted_at: new Date().toISOString() } })));
  }
  function investTx(hid, accId, cost, cur, note, day) {
    const a = acc(accId);
    if (!a || !(cost > 0.004)) return null;
    const amount = roundCur(convert(cost, cur || mainCur(), a.currency), a.currency);
    if (!(amount > 0)) return null;
    return { t: "transactions", r: { id: `inv-${hid}-${Date.now().toString(36)}`.slice(0, 160), kind: "invest", amount, currency: a.currency, rate: rateOf(a.currency), account_id: a.id, to_account_id: null, to_amount: null, category_id: null, note: note ? String(note).slice(0, 200) : null, occurred_on: day || today(), rule_id: null, receipt: null, created_at: new Date().toISOString() } };
  }
  function holdingSheet(x, stack) {
    if (stack === undefined) stack = !!document.querySelector(".pf-sheet");
    const st = settings();
    const f = x ? { ...x, cost: x.cost ? String(x.cost) : "", value: x.value ? String(x.value) : "", qty: x.qty ? trimNum(x.qty) : "" } : { id: newId(), type: "gold", sym: "", name: "", qty: "", unit: "g", karat: 21, cost: "", costCur: mainCur(), value: "", valCur: mainCur(), bought: today() };
    const metalForm = t => t === "silver" ? "coin" : usedCurrencies().includes("LBP") ? "lira" : "ounce";
    for (const k of ["brand", "place", "shop", "serial"]) f[k] = f[k] || "";
    f.pcs = String(f.pcs || 1);
    f.gw = f.gw ? trimNum(f.gw) : "";
    let brandOther = !!f.brand && f.brand !== "Local" && !HOLD_BRANDS.includes(f.brand), moreOpen = false, saving = false;
    const setModel = id => {
      const m = modelsOf(f).find(o => o[0] === id) || modelsOf(f)[0];
      if (!m) { f.model = null; return; }
      f.model = m[0];
      f.gw = m[2] ? trimNum(m[2]) : "";
      f.karat = m[3];
    };
    const setForm = id => {
      if (f.form === id) return;
      if (id === "loose") { const c = current(); if (inPieces(c)) { f.qty = c.qty ? trimNum(+c.qty.toFixed(3)) : ""; f.unit = "g"; } }
      f.form = id;
      f.pcs = "1";
      if (id !== "loose") setModel();
    };
    if (!x) setForm(metalForm(f.type));
    if (!f.costCur) f.costCur = mainCur();
    if (!f.valCur) f.valCur = mainCur();
    f.from = investFrom(x ? x.from : store.get("lastAcc:invest", null));
    const body = h("form", { class: "form hold-form", on: { submit: e => { e.preventDefault(); save(); } } });
    const err = h("p", { class: "form-err", role: "alert" });
    const hero = h("div", { class: "hhero" });
    f.mode = "qty";
    let removeArmed = false;
    const byAmt = () => f.mode === "amount" && (f.type === "stock" || f.type === "crypto");
    const current = () => {
      const c = { ...f, qty: parseQty(f.qty) || 0, cost: parseAmt(f.cost) || null, value: parseAmt(f.value) || null, sym: f.type === "stock" ? f.sym.toUpperCase().trim() : f.sym, pcs: Math.min(9999, Math.floor(parseQty(f.pcs) || 0)), gw: parseQty(f.gw) || null };
      if (inPieces(c)) { c.qty = +(c.pcs * (c.gw || 0)).toFixed(6); c.unit = "g"; }
      if (byAmt()) {
        const p = priceOf(c);
        const usd = c.cost ? convert(c.cost, c.costCur || mainCur(), "USD") : 0;
        c.qty = p && p.usd > 0 && usd > 0 ? +(usd / p.usd).toFixed(8) : 0;
      }
      return c;
    };
    const heroTitle = c => c.type === "stock" ? (c.sym || tr("Stock or ETF")) : c.type === "crypto" ? (CRYPTOS.find(k => k[0] === c.sym) || [, , tr("Crypto")])[2] : c.type === "other" ? (c.name.trim() || kindName(c) || tr("Other")) : `${holdPiece(c) || tr(HOLD_META[c.type][2])}${c.type === "gold" ? ` · ${c.karat}K` : ""}`;
    const overEl = h("strong", { class: "hold-over num" });
    const spotOf = c => { const p = priceOf(c); return c.bought === today() ? (p ? p.usd : null) : x && c.bought === x.bought ? x.spot || null : null; };
    const paintOver = c => {
      const spot = isMetal(c) && c.cost && c.qty > 0 ? spotOf(c) : null;
      const row = overEl.closest(".hrow");
      if (row) row.hidden = !spot;
      if (!spot) return;
      const base = convert(fineOz(c) * spot, "USD", mainCur()), over = convert(c.cost, c.costCur || mainCur(), mainCur()) - base;
      overEl.textContent = `${sgn(over)}${money(Math.abs(over), { show: true })} · ${sgn(over)}${Math.abs(over / base * 100).toFixed(1)}%`;
    };
    const paint = () => {
      const c = current();
      const v = holdMain(c);
      const p = c.type === "other" ? null : priceOf(c);
      const paidM = c.cost ? convert(c.cost, c.costCur || mainCur(), mainCur()) : null;
      const sub = [heroTitle(c), p ? `${fmt(p.usd, "USD", { show: true })}${c.type === "gold" || c.type === "silver" ? ` / ${tr("oz")}` : ""}` : null].filter(Boolean).join(" · ");
      const waiting = v == null && c.type !== "other" && (c.qty > 0 || byAmt() && c.cost > 0);
      const bits = [c.type !== "other" && c.qty > 0 ? `${byAmt() ? "≈ " : ""}${inPieces(c) ? `${+c.qty.toFixed(2)} g` : holdSub({ ...c, name: "", place: "" })}` : null, v != null && paidM && !byAmt() ? `${sgn(v - paidM)}${money(Math.abs(v - paidM), { show: true })}` : null, waiting ? tr(navigator.onLine ? "Getting the price…" : "Prices show when you're online.") : null].filter(Boolean);
      hero.replaceChildren(h("span", { class: "hhero-sub" }, sub), h("strong", { class: "hhero-big num" }, v != null ? money(v, { show: true }) : paidM ? money(paidM, { show: true }) : "—"), bits.length ? h("span", { class: "hhero-pill num" }, bits.join(" · ")) : null);
      paintOver(c);
    };
    let scanning = false;
    const scanInput = h("input", { type: "file", accept: "image/*", hidden: true, on: { change: async e => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file || scanning) return;
      scanning = true; draw();
      let found = [];
      try { track("add", "invest_scan"); found = await readBroker(file); } catch { found = null; }
      scanning = false;
      if (!body.isConnected) return;
      draw();
      if (!found) return toast("Couldn't read the screenshot. Add it by hand instead.", "error");
      if (!found.length) return toast("No positions found. Try a screenshot of your positions list.", "error");
      brokerSheet(found);
    } } });
    let priceT = 0;
    const askPrice = () => { clearTimeout(priceT); const k = holdKey(current()); if (k && current().sym !== "" || k && (f.type === "gold" || f.type === "silver")) priceT = setTimeout(() => loadPrices(false, [k]).then(paint), 450); paint(); };
    const RC = { tick: ["chart", "#3b74d0"], coin: ["chip", "#e8892b"], name: ["tag", "#7a5cd6"], qty: ["list", "#3b74d0"], paid: ["coin", "#12b886"], val: ["gem", "#7a5cd6"], pur: ["star", "#c99a1c"], piece: ["coin", "#c99a1c"], brand: ["shield", "#b0662a"], pcs: ["grid", "#3b74d0"], gw: ["scale", "#0e8a8a"], date: ["cal", "#d0523b"], over: ["chart", "#7a5cd6"], serial: ["tag", "#56657a"], shop: ["bag", "#c14a87"], place: ["lock", "#2f6f9f"], cond: ["gift", "#2e9e6b"], photo: ["cam", "#8a6be0"], kind: ["home", "#c2571a"] };
    const hrow = (k, label, ctl, hint, tag) => h(tag || "label", { class: "hrow" }, h("i", { class: "hrow-ic", style: { background: RC[k][1] } }, icon(RC[k][0], "ico sm")), h("span", { class: "hrow-main" }, h("span", { class: "hrow-l" }, label), hint ? h("small", null, hint) : null), ctl);
    const ctl = (...k) => h("span", { class: "hrow-ctl" }, ...k);
    const curMini = (id, value, onPick) => h("select", { id, "aria-label": tr("Currency"), on: { change: e => onPick(e.target.value) } }, [...new Set([...usedCurrencies(), ...Object.keys(CURRENCIES)])].map(c => h("option", { value: c, selected: c === value }, c)));
    const numIn = (id, key, then) => h("input", { id, class: "hrow-in num", inputmode: "decimal", value: f[key], placeholder: "0", on: { input: e => { f[key] = e.target.value; if (then) then(); } } });
    const textIn = (id, key, ph, max, listId) => h("input", { id, class: "hrow-in hrow-text", value: f[key], placeholder: ph, maxlength: String(max), autocomplete: "off", list: listId || null, on: { input: e => { f[key] = e.target.value; if (key === "name") paint(); } } });
    const pick = (id, value, opts, onPick) => h("select", { id, class: "hrow-in", on: { change: e => onPick(e.target.value) } }, opts.map(([v, l]) => h("option", { value: v, selected: v === value }, l)));
    const dateRow = () => hrow("date", "Date bought", h("input", { id: "h-bought", class: "hrow-in hrow-date", type: "date", value: f.bought || "", max: today(), on: { change: e => { f.bought = DATE_RE.test(e.target.value) && e.target.value <= today() ? e.target.value : null; paint(); } } }));
    const placeRow = (label, ph) => {
      const opts = HOLD_CUSTODY[f.type];
      return [hrow("place", label, textIn("h-place", "place", ph, 40, opts ? "h-places" : null), tr("optional")), opts ? h("datalist", { id: "h-places" }, opts.map(o => h("option", { value: o }))) : null];
    };
    const pcsIn = h("input", { id: "h-pcs", class: "hrow-in num", inputmode: "numeric", value: f.pcs, "aria-label": "Pieces", on: { input: e => { f.pcs = e.target.value; paint(); } } });
    const step = d => { f.pcs = String(Math.max(1, Math.min(9999, (Math.floor(parseQty(f.pcs)) || 0) + d))); pcsIn.value = f.pcs; paint(); };
    const photoIn = h("input", { type: "file", accept: "image/*", hidden: true, on: { change: async e => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file) return;
      const blob = await shrinkImage(file);
      if (!blob) return toast("That photo couldn't be read. Try another one.", "error");
      f.blob = blob;
      draw();
    } } });
    const metalRows = () => {
      const rows = [];
      if (inPieces(f)) {
        rows.push(hrow("piece", f.form === "bar" ? "Size" : "Type", pick("h-model", f.model, modelsOf(f).map(m => [m[0], m[1]]), v => { setModel(v); draw(); })));
        if (takesBrand(f)) {
          rows.push(hrow("brand", "Brand", pick("h-brand", brandOther ? "*" : f.brand, [["", "Not set"], ["Local", "Local"], ...HOLD_BRANDS.map(b => [b, b]), ["*", "Other brand"]], v => { brandOther = v === "*"; f.brand = brandOther ? "" : v; draw(); })));
          if (brandOther) rows.push(hrow("brand", "Brand name", textIn("h-brandname", "brand", "", 40)));
        }
        pcsIn.value = f.pcs;
        rows.push(hrow("pcs", "Pieces", h("span", { class: "hrow-step" }, h("button", { type: "button", "aria-label": "One less", on: { click: () => step(-1) } }, icon("minus", "ico sm")), pcsIn, h("button", { type: "button", "aria-label": "One more", on: { click: () => step(1) } }, icon("plus", "ico sm"))), null, "div"),
          hrow("gw", "Weight of one piece", ctl(numIn("h-gw", "gw", paint), h("span", { class: "hrow-cur" }, "g"))));
      } else rows.push(hrow("qty", "How much", ctl(numIn("h-qty", "qty", paint), h("select", { id: "h-unit", on: { change: e => { f.unit = e.target.value; paint(); } } }, [["g", "grams"], ["oz", "ounces"], ["kg", "kilos"]].map(([u, l]) => h("option", { value: u, selected: f.unit === u }, tr(l)))))));
      if (f.type === "gold") rows.push(hrow("pur", "Purity", h("span", { class: "hrow-chips hrow-karat" }, [24, 22, 21, 18, 14].map(k => h("button", { type: "button", class: "chip-btn" + (f.karat === k ? " on" : ""), "aria-pressed": String(f.karat === k), on: { click: () => { f.karat = k; draw(); } } }, `${k}K`))), null, "div"));
      return rows;
    };
    const moreCard = () => {
      const has = f.blob || f.photo;
      const photoBtn = h("button", { type: "button", class: "chip-btn" + (has ? " on" : ""), on: { click: () => {
        if (f.blob) { f.blob = null; return draw(); }
        if (f.photo) return receiptViewer(f.photo, () => { f.photo = null; draw(); });
        photoIn.click();
      } } }, f.blob ? "Remove" : f.photo ? "View" : "Add");
      const rows = [hrow("name", "Name", textIn("h-gname", "name", tr("Wedding gift…"), 40))];
      if (inPieces(f) && f.form !== "jewel") rows.push(hrow("serial", "Serial number", textIn("h-serial", "serial", tr("On the certificate"), 60)));
      rows.push(hrow("shop", "Bought from", textIn("h-shop", "shop", tr("Shop name"), 40)), hrow("place", "Kept in", textIn("h-place", "place", tr("Home, bank safe…"), 40)));
      if (inPieces(f) && f.form !== "jewel") rows.push(hrow("cond", "Condition", h("span", { class: "hrow-chips" }, [["sealed", "Sealed"], ["opened", "Opened"]].map(([v, l]) => h("button", { type: "button", class: "chip-btn" + (f.cond === v ? " on" : ""), "aria-pressed": String(f.cond === v), on: { click: () => { f.cond = f.cond === v ? null : v; draw(); } } }, l))), null, "div"));
      rows.push(hrow("photo", "Receipt photo", h("span", { class: "hrow-chips" }, photoBtn), "Private to your account, not encrypted like the rest", "div"), photoIn);
      return h("details", { class: "hcard np-more", open: moreOpen, on: { toggle: e => { moreOpen = e.target.open; } } }, h("summary", null, "More details (optional)"), rows);
    };
    const draw = () => {
      const sh = body.closest(".sheet");
      if (sh) sh.dataset.ht = f.type;
      const kids = [h("div", { class: "hhead" },
        h("div", { class: "hold-types" }, HOLD_TYPES.map(t => h("button", { type: "button", class: "hold-type" + (f.type === t ? " on" : ""), "aria-pressed": String(f.type === t), on: { click: () => { if (x || f.type === t) return; f.type = t; f.sym = t === "crypto" ? "bitcoin" : ""; f.place = ""; f.form = null; f.model = null; if (HOLD_FORMS[t]) setForm(metalForm(t)); draw(); askPrice(); } }, disabled: !!x && f.type !== t },
          h("span", { class: "dot", style: { background: HOLD_META[t][1] } }, icon(HOLD_META[t][0], "ico sm")), h("span", null, HOLD_META[t][2])))),
        hero)];
      if (f.type === "stock" && !x) kids.push(h("button", { type: "button", class: "is-scan hold-scan" + (scanning ? " busy" : ""), disabled: scanning, on: { click: () => scanInput.click() } },
        h("span", { class: "is-scan-ico" }, icon("cam")),
        h("span", null, h("strong", null, scanning ? "Reading the screenshot…" : "Scan a broker screenshot"), h("small", null, scanning ? "This takes a few seconds" : "Your positions are added in one tap. Read on your phone, never uploaded.")),
        scanning ? h("span", { class: "is-spin" }) : icon("fwd", "ico sm")), scanInput);
      if (f.type === "stock" || f.type === "crypto") kids.push(h("div", { class: "seg-row" }, [["qty", f.type === "stock" ? "Number of shares" : "Number of coins"], ["amount", "Amount invested"]].map(([m, l]) => h("button", { type: "button", class: "chip-btn" + (f.mode === m ? " on" : ""), "aria-pressed": String(f.mode === m), on: { click: () => { if (f.mode === m) return; if (m === "qty") { const c = current(); if (c.qty > 0) f.qty = trimNum(c.qty); } f.mode = m; draw(); } } }, l))));
      if (isMetal(f)) kids.push(h("div", { class: "hold-forms n" + HOLD_FORMS[f.type].length, role: "group", "aria-label": "What you have" }, HOLD_FORMS[f.type].map(([k, ic, l]) => { const on = (f.form || "loose") === k; return h("button", { type: "button", class: "hold-shape" + (on ? " on" : ""), "aria-pressed": String(on), on: { click: () => { setForm(k); draw(); } } }, icon(ic), h("span", null, l)); })));
      const rows = [];
      if (f.type === "stock") rows.push(hrow("tick", "Ticker", h("input", { id: "h-sym", class: "hrow-in", value: f.sym, placeholder: "VOO", autocapitalize: "characters", autocomplete: "off", spellcheck: "false", maxlength: "15", on: { input: e => { f.sym = e.target.value.replace(/[^A-Za-z0-9.^=_-]/g, ""); askPrice(); } } })));
      if (f.type === "crypto") rows.push(hrow("coin", "Coin", h("select", { id: "h-coin", class: "hrow-in", on: { change: e => { f.sym = e.target.value; askPrice(); } } }, CRYPTOS.map(([id, t, n]) => h("option", { value: id, selected: f.sym === id }, `${n} · ${t}`)))));
      if (f.type === "other") rows.push(
        hrow("kind", "Kind", pick("h-kind", f.kind || "", [["", "Not set"], ...HOLD_KINDS], v => { f.kind = v || null; paint(); })),
        hrow("name", "Name", h("input", { id: "h-name", class: "hrow-in", value: f.name, placeholder: tr("Land, a watch…"), maxlength: "40", on: { input: e => { f.name = e.target.value; paint(); } } })),
        hrow("val", "What it's worth now", ctl(numIn("h-val", "value", paint), curMini("h-valcur", f.valCur, k => { f.valCur = k; paint(); }))),
        hrow("paid", "You paid", ctl(numIn("h-cost", "cost", paint), curMini("h-costcur", f.costCur, k => { f.costCur = k; paint(); })), tr("optional")),
        dateRow());
      else {
        if (byAmt()) rows.push(hrow("paid", "How much you invested", ctl(numIn("h-amt", "cost", paint), curMini("h-amtcur", f.costCur, k => { f.costCur = k; paint(); })), f.type === "stock" ? "We work out the shares from today's price. For the exact number, use Number of shares." : "We work out the coins from today's price. For the exact number, use Number of coins."));
        else if (isMetal(f)) rows.push(...metalRows());
        else rows.push(hrow("qty", f.type === "stock" ? "Number of shares" : "Number of coins", ctl(numIn("h-qty", "qty", paint))));
        if (!byAmt()) rows.push(hrow("paid", "You paid", ctl(numIn("h-cost", "cost", paint), curMini("h-costcur", f.costCur, k => { f.costCur = k; paint(); })), tr("optional")));
        rows.push(dateRow());
        if (isMetal(f)) rows.push(hrow("over", f.type === "gold" ? "Over the gold price" : "Over the silver price", overEl, "What you paid above the metal itself", "div"));
        else rows.push(...placeRow(f.type === "stock" ? "Broker" : "Kept in", tr(f.type === "stock" ? "Amana, IBKR…" : "Binance, Ledger…")));
      }
      kids.push(h("div", { class: "hcard" }, rows));
      if (f.type === "stock") kids.push(h("p", { class: "hint hcard-note" }, "The symbol you see in your broker app. For other markets add the suffix, like SAP.DE or 2222.SR."));
      if (f.type !== "other") kids.push(...paidFromField(f, draw));
      if (isMetal(f)) kids.push(moreCard());
      kids.push(err);
      if (x) {
        const linked = holdingEntries(x);
        const back = linked.reduce((t, e) => t + txMain(e), 0);
        kids.push(h("button", { type: "button", class: "btn alt danger-text", on: { click: () => {
          if (linked.length && !removeArmed) { removeArmed = true; return draw(); }
          removeHolding(x);
          closeSheet();
          if (PF.draw && document.querySelector(".pf-sheet")) setTimeout(PF.draw, 50);
          toast(linked.length ? "Removed, with its entries." : "Removed.");
        } } }, removeArmed ? `${tr("Tap again to remove it and its entries")} (${money(back, { show: true })})` : "Remove"));
      }
      body.replaceChildren(...kids);
      paint();
    };
    const save = async () => {
      if (saving) return;
      const c = current();
      if (c.type === "stock" && !/^[A-Z0-9.^=_-]{1,15}$/.test(c.sym)) return fail(err, "Enter the ticker, like AAPL.");
      if (byAmt() && !(c.cost > 0)) return fail(err, "Enter how much you invested.");
      if (byAmt() && !(c.qty > 0)) return fail(err, navigator.onLine ? "Getting the price… try again in a moment." : "Prices show when you're online.");
      if (inPieces(c) && !(c.pcs >= 1)) return fail(err, "Enter how many pieces you have.");
      if (inPieces(c) && !(c.gw > 0)) return fail(err, "Enter the weight of one piece.");
      if (c.type === "other" ? !c.value : !(c.qty > 0)) return fail(err, c.type === "other" ? "Enter what it's worth." : "Enter how much you have.");
      if (c.type === "other" && !c.name.trim() && !c.kind) return fail(err, "Give it a name.");
      const item = { id: c.id, type: c.type, sym: c.type === "crypto" || c.type === "stock" ? c.sym : "", name: c.name.trim(), qty: c.type === "other" ? 0 : c.qty, unit: c.unit, karat: c.karat, cost: c.cost, costCur: c.costCur, value: c.type === "other" ? c.value : null, valCur: c.type === "other" ? c.valCur : null, from: c.type === "other" ? null : f.from, fees: x ? x.fees || null : null,
        form: isMetal(c) ? c.form || null : null, model: inPieces(c) ? c.model : null, pcs: inPieces(c) ? c.pcs : null, gw: inPieces(c) ? c.gw : null,
        brand: takesBrand(c) ? c.brand.trim() : "", place: c.type === "other" ? "" : c.place.trim(), shop: isMetal(c) ? c.shop.trim() : "", serial: inPieces(c) && c.form !== "jewel" ? c.serial.trim() : "",
        cond: inPieces(c) && c.form !== "jewel" ? c.cond || null : null, kind: c.type === "other" ? c.kind || null : null, bought: c.bought || null, spot: isMetal(c) ? spotOf(c) : null, photo: isMetal(c) ? f.photo || null : null };
      const list = st.holdings.filter(y => y.id !== item.id);
      if (!x && list.length >= 60) return fail(err, "You can track up to 60 investments.");
      const prevCost = x && x.cost && x.from ? convert(x.cost, x.costCur || mainCur(), c.costCur || mainCur()) : 0;
      const paid = c.cost ? c.cost - prevCost : 0;
      const fa = item.from ? acc(item.from) : null;
      const sent = fa ? parseAmt(f.sent) : null;
      const paidAcc = fa && paid > 0 ? convert(paid, c.costCur || mainCur(), fa.currency) : 0;
      if (sent && sent < paidAcc - 0.004) return fail(err, "The amount sent is less than what you paid.");
      const fee = sent ? sent - paidAcc : 0;
      if (fee > 0.004) item.fees = roundCur((x && x.fees || 0) + convert(fee, fa.currency, c.costCur || mainCur()), c.costCur || mainCur());
      let photoNote = null;
      if (f.blob && isMetal(c)) {
        if (!navigator.onLine) photoNote = "Saved without the photo. Connect to the internet to attach it.";
        else {
          saving = true;
          const path = `${S.uid}/${crypto.randomUUID()}.jpg`;
          let up = null;
          try { up = await sb.storage.from("receipts").upload(path, f.blob, { contentType: "image/jpeg", cacheControl: "3600" }); } catch { up = { error: true }; }
          saving = false;
          if (up.error) photoNote = "Saved, but the photo couldn't be uploaded. Open it to try again.";
          else item.photo = path;
        }
      }
      if (x && x.photo && x.photo !== item.photo) dropReceipt(x.photo);
      const tx = item.from && c.cost ? investTx(item.id, item.from, paid, c.costCur, holdTitle(item), x ? null : item.bought) : null;
      const feeMoves = fee > 0.004 ? feeItems(fa.id, fee, fa.currency, `${tr("Investment fee")} · ${holdTitle(item)}`) : [];
      item.feeTx = [...(x && x.feeTx || []), ...feeMoves.filter(m => m.t === "transactions").map(m => m.r.id)].slice(-24);
      saveSettings({ holdings: x ? settings().holdings.map(y => y.id === item.id ? item : y) : [...settings().holdings, item] });
      const moves = [tx, ...feeMoves].filter(Boolean);
      if (moves.length) putMany(moves);
      if (item.type !== "other") store.set("lastAcc:invest", item.from);
      track("add", "invest_" + c.type);
      closeSheet();
      if (PF.draw && document.querySelector(".pf-sheet")) setTimeout(PF.draw, 50);
      if (photoNote) toast(photoNote, "error");
      else toast(x ? "Saved." : "Added to your investments.");
      loadPrices(false);
    };
    draw();
    askPrice();
    openSheet(x ? holdTitle(x) : "Add an investment", body, h("button", { type: "button", class: "btn", on: { click: save } }, x ? "Save" : "Add"), { stack, cls: "hold-sheet" });
    body.closest(".sheet").dataset.ht = f.type;
  }

  function brokerSheet(found) {
    const has = sym => settings().holdings.find(y => y.type === "stock" && String(y.sym).toUpperCase() === sym);
    const on = new Set(found.map(p => p.sym));
    const pick = { from: investFrom(store.get("lastAcc:invest", null)), sent: "" };
    const feeEl = h("p", { class: "sal-preview" });
    const paidNow = () => found.filter(p => on.has(p.sym)).reduce((t, p) => {
      const y = settings().holdings.find(q => q.type === "stock" && String(q.sym).toUpperCase() === p.sym);
      return t + (p.cost ? Math.max(0, p.cost - (y && y.cost && y.from ? convert(y.cost, y.costCur || mainCur(), "USD") : 0)) : 0);
    }, 0);
    const paintFee = () => {
      const a = pick.from ? acc(pick.from) : null;
      const sent = a ? parseAmt(pick.sent) : null;
      const paid = a ? convert(paidNow(), "USD", a.currency) : 0;
      feeEl.hidden = !sent;
      if (feeEl.hidden) return;
      feeEl.replaceChildren(icon("coin", "ico sm"), h("span", null, sent >= paid - 0.004 ? `${tr("Fee")}: ${fmt(sent - paid, a.currency, { show: true })}` : tr("The amount sent is less than what you paid.")));
    };
    const body = h("div", { class: "form hold-form" });
    const btn = h("button", { type: "button", class: "btn", on: { click: () => save() } });
    const draw = () => {
      const sel = found.filter(p => on.has(p.sym));
      const worth = sel.reduce((t, p) => t + (holdMain({ type: "stock", sym: p.sym, qty: p.qty }) || 0), 0);
      const paidSel = sel.reduce((t, p) => t + (p.cost || 0), 0);
      const gainSel = worth - convert(paidSel, "USD", mainCur());
      body.replaceChildren(
        h("div", { class: "hhead" }, h("div", { class: "hhero" },
          h("span", { class: "hhero-sub" }, `${sel.length} ${tr(sel.length === 1 ? "fund" : "funds")} · ${tr("Worth now")}`),
          h("strong", { class: "hhero-big num" }, money(worth, { show: true })),
          paidSel ? h("span", { class: "hhero-pill num" }, `${tr("paid")} ${fmt(paidSel, "USD", { show: true })} · ${sgn(gainSel)}${money(Math.abs(gainSel), { show: true })}`) : null)),
        h("div", { class: "hcard" }, found.map(p => {
          const v = holdMain({ type: "stock", sym: p.sym, qty: p.qty });
          return h("label", { class: "row settle-row brk-row" },
            h("input", { type: "checkbox", checked: on.has(p.sym), on: { change: e => { if (e.target.checked) on.add(p.sym); else on.delete(p.sym); draw(); } } }),
            h("span", { class: "row-main" }, h("span", { class: "row-title" }, p.sym, " ", h("small", { class: "hold-badge" }, has(p.sym) ? "Update" : "New")),
              h("span", { class: "row-sub" }, [`${trimNum(p.qty)} ${tr(p.qty === 1 ? "share" : "shares")}`, p.cost ? `${tr("paid")} ${fmt(p.cost, "USD", { show: true })}` : null].filter(Boolean).join(" · "))),
            h("span", { class: "amt num" }, v != null ? money(v) : ""));
        })),
        h("p", { class: "hint hcard-note" }, "Check what was read from your screenshot. Funds you already have are updated."),
        h("p", { class: "hint hcard-note" }, "Amounts paid are read in US dollars. You can edit any of them later."),
        ...paidFromField(pick, draw, () => paintFee()), feeEl);
      paintFee();
      const n = on.size;
      btn.disabled = !n;
      btn.textContent = n ? `${tr("Save")} ${n}` : tr("Pick at least one");
    };
    const save = () => {
      const fa = pick.from ? acc(pick.from) : null;
      const sentAll = fa ? parseAmt(pick.sent) : null;
      const paidAll = fa ? convert(paidNow(), "USD", fa.currency) : 0;
      if (sentAll && sentAll < paidAll - 0.004) return toast("The amount sent is less than what you paid.", "error");
      const feeAll = sentAll ? sentAll - paidAll : 0;
      const paidUSD = paidNow();
      const costUSD = found.filter(p => on.has(p.sym)).reduce((t, p) => t + (p.cost || 0), 0) || 1;
      const list = [...settings().holdings];
      const txs = [];
      for (const p of found) {
        if (!on.has(p.sym)) continue;
        const i = list.findIndex(y => y.type === "stock" && String(y.sym).toUpperCase() === p.sym);
        let hid = null, paid = 0;
        if (i >= 0) {
          paid = p.cost ? p.cost - (list[i].cost && list[i].from ? convert(list[i].cost, list[i].costCur || mainCur(), "USD") : 0) : 0;
          list[i] = { ...list[i], qty: p.qty, cost: p.cost || list[i].cost, costCur: p.cost ? "USD" : list[i].costCur, from: pick.from || list[i].from || null };
          hid = list[i].id;
        } else if (list.length < 60) {
          hid = newId();
          paid = p.cost || 0;
          list.push({ id: hid, type: "stock", sym: p.sym, name: "", qty: p.qty, unit: "g", karat: 24, cost: p.cost || null, costCur: "USD", value: null, valCur: null, from: pick.from });
        }
        const tx = hid && pick.from ? investTx(hid, pick.from, paid, "USD", p.sym) : null;
        if (tx) txs.push(tx);
        const k = list.findIndex(y => y.id === hid);
        const share = paidUSD > 0 ? Math.max(0, paid) / paidUSD : (p.cost || 0) / costUSD;
        if (k >= 0 && feeAll > 0.004 && share > 0) list[k] = { ...list[k], fees: roundCur((list[k].fees || 0) + convert(feeAll * share, fa.currency, list[k].costCur || "USD"), list[k].costCur || "USD") };
      }
      if (feeAll > 0.004) {
        const fm = feeItems(fa.id, feeAll, fa.currency, `${tr("Investment fee")} · ${found.filter(p => on.has(p.sym)).map(p => p.sym).join(", ")}`);
        const fid = (fm.find(m => m.t === "transactions") || { r: {} }).r.id;
        if (fid) for (const p of found) { if (!on.has(p.sym)) continue; const k = list.findIndex(y => y.type === "stock" && String(y.sym).toUpperCase() === p.sym); if (k >= 0) list[k] = { ...list[k], feeTx: [...(list[k].feeTx || []), fid].slice(-24) }; }
        txs.push(...fm);
      }
      saveSettings({ holdings: list });
      if (txs.length) putMany(txs);
      store.set("lastAcc:invest", pick.from);
      track("add", "invest_scan_save");
      closeSheet();
      if (document.querySelector(".overlay:not(.closing) .hold-scan")) closeSheet();
      if (PF.draw && document.querySelector(".pf-sheet")) setTimeout(PF.draw, 50);
      toast("Your investments are up to date.");
      loadPrices(false);
    };
    draw();
    openSheet("From your screenshot", body, btn, { stack: true, cls: "hold-sheet" });
    body.closest(".sheet").dataset.ht = "stock";
    loadPrices(false, found.map(p => `stock:${p.sym}`)).then(() => { if (body.isConnected) draw(); });
  }


  function netWorthSeries(m, count) {
    const months = [];
    for (let k = count - 1; k >= 0; k--) months.push(shiftMonth(m, -k));
    const accounts = rows("accounts");
    const txns = rows("transactions");
    const people = new Map(rows("people").map(p => [p.id, p]));
    const loans = loanRows();
    return months.map(mm => {
      const end = monthEnd(mm);
      const b = new Map(accounts.map(a => [a.id, Number(a.opening_balance) || 0]));
      const add = (id, v) => { if (b.has(id)) b.set(id, b.get(id) + v); };
      for (const x of txns) {
        if (x.occurred_on > end) continue;
        const amt = Number(x.amount) || 0;
        if (x.kind === "income" || x.kind === "loan_in") add(x.account_id, amt);
        else if (x.kind === "expense" || x.kind === "loan_out") add(x.account_id, -amt);
        else { add(x.account_id, -amt); if (x.to_account_id) add(x.to_account_id, Number(x.to_amount) || 0); }
      }
      let cash = 0;
      for (const a of accounts) cash += toMain(b.get(a.id) || 0, a.currency);
      let owed = 0;
      for (const e of loans) {
        const p = people.get(e.person_id);
        if (!p || e.occurred_on > end) continue;
        owed += toMain(Number(e.amount) || 0, p.currency) * (owesMe(p) ? 1 : -1);
      }
      return { m: mm, cash, owed, total: cash + owed };
    });
  }

  function netWorthCard(m) {
    const series = netWorthSeries(m, 6);
    const vals = series.map(x => x.total);
    const lo = Math.min(...vals), hi = Math.max(...vals);
    if (!rows("accounts").length) return null;
    const W = 320, H = 120, padX = 8, padY = 14;
    const span = hi - lo || Math.max(1, Math.abs(hi));
    const x = i => padX + i * (W - 2 * padX) / (series.length - 1);
    const y = v => H - padY - (v - lo) / span * (H - 2 * padY);
    const el = (tag, attrs) => { const n = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
    const pts = series.map((p, i) => `${x(i).toFixed(1)},${y(p.total).toFixed(1)}`);
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "nw-chart", role: "img", "aria-label": series.map(p => `${monthName(p.m)}: ${money(p.total, { whole: true, show: true })}`).join(". "), preserveAspectRatio: "none" });
    svg.append(el("path", { d: `M${pts[0]} L${pts.slice(1).join(" L")} L${x(series.length - 1).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z`, class: "nw-area" }),
      el("path", { d: `M${pts[0]} L${pts.slice(1).join(" L")}`, class: "nw-line" }),
      el("circle", { cx: x(series.length - 1).toFixed(1), cy: y(vals[vals.length - 1]).toFixed(1), r: "4", class: "nw-dot" }));
    const last = series[series.length - 1];
    const first = series[0];
    const diff = last.total - first.total;
    return h("section", { class: "card" },
      h("div", { class: "card-head" }, h("h2", null, "Net worth"), h("span", { class: "hint num" }, diff === 0 ? "No change in 6 months" : `${diff > 0 ? "+" : "−"}${money(Math.abs(diff), { whole: true })} in 6 months`)),
      h("p", { class: "income-big num" }, money(last.total, { whole: true })),
      svg,
      h("div", { class: "nw-labels" }, series.map(p => h("span", null, monthShort(p.m)))),
      h("p", { class: "hint" }, last.owed !== 0 ? `Accounts ${money(last.cash, { whole: true })} ${last.owed > 0 ? "plus" : "minus"} ${money(Math.abs(last.owed), { whole: true })} ${last.owed > 0 ? "owed to you" : "you owe"}. Past months use today's exchange rates.` : "Your account balances at the end of each month, at today's exchange rates."));
  }

  const dueOf = p => settings().loanDue[p.id] || null;
  const dueInfo = p => {
    const d = dueOf(p);
    if (!d) return null;
    const days = Math.round((new Date(d + "T12:00:00") - new Date(today() + "T12:00:00")) / 864e5);
    return { late: days < 0, text: days < 0 ? `Overdue by ${-days} day${days === -1 ? "" : "s"}` : days === 0 ? "Due today" : days === 1 ? "Due tomorrow" : `Due ${dayLabel(d).toLowerCase()}` };
  };

  const OCR = { p: null };
  const loadOcr = () => OCR.p || (OCR.p = new Promise((resolve, reject) => {
    if (window.Tesseract) return resolve(window.Tesseract);
    const el = document.createElement("script");
    el.src = "vendor/ocr/tesseract.min.js";
    el.onload = () => window.Tesseract ? resolve(window.Tesseract) : reject(new Error("ocr"));
    el.onerror = () => { OCR.p = null; reject(new Error("ocr")); };
    document.head.append(el);
  }));

  function parseReceipt(text) {
    const lines = String(text || "").split(/\r?\n/).map(l => l.replace(/\s+/g, " ").trim()).filter(Boolean);
    const numsIn = l => [...l.matchAll(/(?<![\d.,])(\d{1,3}(?:[ ,.]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?![\d])/g)].map(m => {
      let v = m[1].replace(/ /g, "");
      if (/[.,]\d{1,2}$/.test(v)) { const dec = v.slice(-3).replace(/^[.,]/, "."); v = v.slice(0, -3).replace(/[.,]/g, "") + (dec.startsWith(".") ? dec : "." + dec.replace(/[.,]/, "")); }
      else v = v.replace(/[.,]/g, "");
      return Number(v);
    }).filter(n => Number.isFinite(n) && n > 0 && n < 1e10);
    const curOf = l => /\bLBP\b|L\.L|ل\.ل|ليرة/i.test(l) ? "LBP" : /\$|USD/i.test(l) ? "USD" : /€|EUR/i.test(l) ? "EUR" : null;
    let amount = null, currency = null;
    const totalRe = /(grand\s*total|total\s*(ttc|due|to pay|amount)?|amount\s*due|net\s*(amount|total|to pay)|to\s*pay|montant|à payer|الإجمالي|المجموع|المبلغ)/i;
    const cands = lines.map((l, i) => ({ l, i })).filter(({ l }) => totalRe.test(l) && !/sub\s*-?\s*total|tax|vat|tva|change|cash\s*(given|tendered)|discount/i.test(l));
    for (const { l, i } of cands.reverse()) {
      const n = numsIn(l);
      const pick = n.length ? n[n.length - 1] : (numsIn(lines[i + 1] || "")[0] || null);
      if (pick) { amount = pick; currency = curOf(l) || curOf(lines[i + 1] || ""); if (/grand/i.test(l)) break; break; }
    }
    if (!amount) {
      const all = lines.filter(l => !/tel|phone|fax|vat\s*no|mof|invoice\s*no|receipt\s*no|#/i.test(l)).flatMap(l => numsIn(l).filter(n => /[.,]\d{2}\b|\$|LBP|L\.L/.test(l) || n >= 1000).map(n => ({ n, l })));
      const best = all.sort((a, b) => b.n - a.n)[0];
      if (best) { amount = best.n; currency = curOf(best.l); }
    }
    if (!currency) currency = lines.map(curOf).find(Boolean) || null;
    let date = null;
    const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
    const ok = (y, m, d) => { if (y < 100) y += 2000; if (m < 1 || m > 12 || d < 1 || d > 31) return null; const s2 = `${y}-${pad(m)}-${pad(d)}`; const t = today(); return s2 <= t && s2 >= ymd(new Date(Date.now() - 366 * 864e5)) ? s2 : null; };
    for (const l of lines) {
      let m = l.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
      if (m && (date = ok(+m[1], +m[2], +m[3]))) break;
      m = l.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/);
      if (m && (date = ok(+m[3], +m[2], +m[1]) || ok(+m[3], +m[1], +m[2]))) break;
      m = l.match(/\b(\d{1,2})[ -]?([A-Za-z]{3})[a-z]*[ -,]*(\d{2,4})\b/);
      if (m && MON[m[2].toLowerCase()] && (date = ok(+m[3], MON[m[2].toLowerCase()], +m[1]))) break;
    }
    const shop = lines.slice(0, 6).find(l => /[A-Za-z\u0600-\u06FF]{3,}/.test(l) && !/receipt|invoice|tel|phone|date|welcome|cashier|table|order|vat|tva|mof|www|http|@/i.test(l)) || null;
    return { amount, currency, date, shop: shop ? shop.replace(/[^\p{L}\p{N} &'.-]/gu, "").trim().slice(0, 60) : null };
  }

  async function readReceipt(file) {
    const T = await loadOcr();
    const worker = await T.createWorker("eng", 1, { workerPath: "vendor/ocr/worker.min.js", corePath: "vendor/ocr", langPath: "vendor/ocr", gzip: true, workerBlobURL: false });
    try {
      const { data } = await worker.recognize(file);
      return parseReceipt(data && data.text);
    } finally { worker.terminate().catch(() => { }); }
  }

  function parseBroker(words) {
    const sorted = words.filter(w => w.t && w.t.trim()).map(w => ({ ...w, c: (w.y0 + w.y1) / 2 })).sort((a, b) => a.c - b.c);
    const lines = [];
    for (const w of sorted) {
      const ln = lines[lines.length - 1];
      if (ln && w.c <= ln.y1 && w.c >= ln.y0) { ln.w.push(w); ln.y0 = Math.min(ln.y0, w.y0); ln.y1 = Math.max(ln.y1, w.y1); }
      else lines.push({ w: [w], y0: w.y0, y1: w.y1 });
    }
    lines.forEach(ln => { ln.w.sort((a, b) => a.x - b.x); ln.text = ln.w.map(w => w.t).join(" "); });
    const num = s => {
      let v = String(s || "").replace(/[^\d.,]/g, "");
      if (!v) return null;
      if (v.includes(".") && v.includes(",")) v = v.replace(/,/g, "");
      else if (v.includes(",")) v = /,\d{3}$/.test(v) && !/^0,/.test(v) ? v.replace(/,/g, "") : v.replace(",", ".");
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? n : null;
    };
    const STOP = new Set(["PL", "BUY", "SELL", "USD", "LTE", "ETF", "AM", "PM", "OK", "LONG", "SHORT", "ALL", "NEW", "TOTAL", "VALUE"]);
    const TICK = /^[A-Z][A-Z0-9]{0,5}(\.[A-Z]{1,3})?$/;
    const QTY = /\b(units|shares|qty|quantity|quantit[ée])\b\s*:?\s*([\d.,]+)/i;
    const tickIn = ln => (ln ? ln.w.map(w => w.t.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9.]+$|\.$/g, "")).find(t => TICK.test(t) && !STOP.has(t)) : null) || null;
    const qIdx = lines.map((ln, i) => QTY.test(ln.text) ? i : -1).filter(i => i >= 0);
    const out = [];
    qIdx.forEach((i, k) => {
      const ln = lines[i];
      const qty = num(ln.text.match(QTY)[2]);
      if (!qty || qty > 1e9) return;
      const before = ln.text.slice(0, ln.text.search(QTY));
      const sym = tickIn({ w: before.split(" ").map(t => ({ t })) }) || tickIn(lines[i - 1]) || (i > 1 && !QTY.test(lines[i - 1].text) ? tickIn(lines[i - 2]) : null);
      let cost = null;
      const end = k + 1 < qIdx.length ? qIdx[k + 1] : lines.length;
      for (let j = i + 1; j < end && cost == null; j++) {
        const head = lines[j].w.find(w => /^(invested|cost)$/i.test(w.t));
        if (!head) continue;
        const inline = lines[j].text.match(/(?:invested|cost)\s*:?\s*\$?\s*([\d.,]+)/i);
        if (inline) { cost = num(inline[1]); break; }
        const next = lines[j + 1];
        if (!next) break;
        const pick = next.w.filter(w => num(w.t)).sort((a, b) => Math.abs(a.x - head.x) - Math.abs(b.x - head.x))[0];
        cost = pick ? num(pick.t) : null;
      }
      if (sym && !out.some(o => o.sym === sym)) out.push({ sym, qty, cost });
    });
    return out;
  }

  async function readBroker(file) {
    if (!file || !/^image\//.test(file.type) || file.size > 25e6) return [];
    const bmp = await createImageBitmap(file);
    const scale = Math.min(2, 2000 / bmp.width, Math.sqrt(12e6 / (bmp.width * bmp.height)));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const g = canvas.getContext("2d", { willReadFrequently: true });
    g.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const img = g.getImageData(0, 0, canvas.width, canvas.height);
    const d = img.data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) { d[i] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; sum += d[i]; }
    const dark = sum / (d.length / 4) < 128;
    for (let i = 0; i < d.length; i += 4) { const y = dark ? 255 - d[i] : d[i]; d[i] = d[i + 1] = d[i + 2] = y < 150 ? 0 : 255; }
    g.putImageData(img, 0, 0);
    const T = await loadOcr();
    const worker = await T.createWorker("eng", 1, { workerPath: "vendor/ocr/worker.min.js", corePath: "vendor/ocr", langPath: "vendor/ocr", gzip: true, workerBlobURL: false });
    try {
      await worker.setParameters({ tessedit_pageseg_mode: "11" });
      const { data } = await worker.recognize(canvas, {}, { blocks: true });
      const words = [];
      for (const bl of (data && data.blocks) || []) for (const pa of bl.paragraphs || []) for (const li of pa.lines || []) for (const w of li.words || []) words.push({ t: w.text, x: w.bbox.x0, y0: w.bbox.y0, y1: w.bbox.y1 });
      return parseBroker(words);
    } finally { worker.terminate().catch(() => { }); }
  }

  async function shrinkImage(file) {
    if (!file || !/^image\//.test(file.type) || file.size > 25e6) return null;
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bmp.width * scale);
      canvas.height = Math.round(bmp.height * scale);
      canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(res => canvas.toBlob(res, "image/jpeg", 0.78));
      return blob && blob.size <= 2e6 ? blob : null;
    } catch { return null; }
  }

  const RECEIPT_RE = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/;
  function dropReceipt(path) {
    if (!RECEIPT_RE.test(path) || !path.startsWith(S.uid + "/") || !navigator.onLine) return;
    sb.storage.from("receipts").remove([path]).catch(() => { });
  }

  async function receiptViewer(path, onRemove) {
    if (!RECEIPT_RE.test(path)) return;
    if (!navigator.onLine) return toast("Connect to the internet to view the receipt.", "error");
    const { data, error } = await sb.storage.from("receipts").createSignedUrl(path, 120);
    if (error || !data || !data.signedUrl) return toast("The receipt couldn't be loaded.", "error");
    const close = () => view.remove();
    const view = h("div", { class: "viewer", role: "dialog", "aria-modal": "true", "aria-label": "Receipt" },
      h("img", { src: data.signedUrl, alt: "Receipt photo" }),
      h("div", { class: "viewer-bar" },
        h("button", { type: "button", class: "btn alt", on: { click: close } }, "Close"),
        h("button", { type: "button", class: "btn danger sure", on: { click: () => { close(); onRemove(); toast("Receipt removed. Save the entry to confirm."); } } }, "Remove")));
    document.body.append(view);
  }

  const parseCsv = text => {
    const rowsOut = [];
    let row = [], cell = "", q = false;
    const first = text.split("\n")[0];
    const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : ",";
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === sep) { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); cell = ""; if (row.some(c => c.trim())) rowsOut.push(row); row = []; }
      else cell += ch;
    }
    row.push(cell);
    if (row.some(c => c.trim())) rowsOut.push(row);
    return rowsOut;
  };
  const csvDate = raw => {
    const v = String(raw || "").trim().replace(/^'/, "");
    let m = v.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
    m = v.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
    if (!m) return null;
    let [, d, mo, y] = m;
    if (Number(mo) > 12 && Number(d) <= 12) [d, mo] = [mo, d];
    if (y.length === 2) y = "20" + y;
    if (y.length !== 4 || Number(mo) < 1 || Number(mo) > 12 || Number(d) < 1 || Number(d) > 31) return null;
    return `${y}-${pad(mo)}-${pad(d)}`;
  };
  const csvNum = raw => {
    let v = String(raw || "").replace(/[^0-9.,()\-]/g, "");
    if (!v) return 0;
    const neg = /^\(.*\)$/.test(v) || v.includes("-");
    v = v.replace(/[()\-]/g, "");
    if (v.includes(",") && v.includes(".")) v = v.lastIndexOf(",") > v.lastIndexOf(".") ? v.replace(/\./g, "").replace(",", ".") : v.replace(/,/g, "");
    else if (v.includes(",")) v = /,\d{1,2}$/.test(v) ? v.replace(",", ".") : v.replace(/,/g, "");
    const n = Number(v);
    return Number.isFinite(n) ? (neg ? -n : n) : 0;
  };

  async function onImportFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 2e6) return toast("That file is too big. Import up to 2 MB at a time.", "error");
    let table;
    try { table = parseCsv((await file.text()).replace(/^﻿/, "")); } catch { table = []; }
    if (table.length < 2) return toast("No rows found in that file.", "error");
    const head = table[0].map(c => c.trim().toLowerCase());
    const find = (...names) => head.findIndex(c => names.some(n => c === n || c.includes(n)));
    const col = { date: find("date"), amount: find("amount", "montant", "value"), debit: find("debit", "withdrawal", "paid out", "débit"), credit: find("credit", "deposit", "paid in", "crédit"), note: find("description", "note", "details", "memo", "narrative", "libell"), cat: find("category", "catégorie"), type: head.indexOf("type") };
    if (col.date < 0 || (col.amount < 0 && col.debit < 0 && col.credit < 0)) return toast("The file needs a Date column and an Amount column (or Debit and Credit).", "error");
    const byName = new Map(rows("categories").map(c => [c.kind + ":" + c.name.toLowerCase(), c]));
    const learned = new Map();
    for (const t of rows("transactions")) if (t.note && t.category_id) learned.set(t.kind + ":" + t.note.trim().toLowerCase(), t.category_id);
    const seen = new Set(rows("transactions").map(t => `${t.occurred_on}|${t.kind}|${Number(t.amount)}|${(t.note || "").trim().toLowerCase()}`));
    const out = [];
    let skipped = 0, dupes = 0;
    for (const r of table.slice(1, 2001)) {
      const date = csvDate(r[col.date]);
      const type = col.type >= 0 ? String(r[col.type] || "").trim().toLowerCase() : "";
      let amt = col.amount >= 0 ? csvNum(r[col.amount]) : 0;
      if (!amt && col.debit >= 0 && csvNum(r[col.debit])) amt = -Math.abs(csvNum(r[col.debit]));
      if (!amt && col.credit >= 0 && csvNum(r[col.credit])) amt = Math.abs(csvNum(r[col.credit]));
      if (!date || !amt || type === "transfer") { skipped++; continue; }
      const kind = type === "income" ? "income" : type === "expense" ? "expense" : amt < 0 ? "expense" : "income";
      const note = col.note >= 0 ? String(r[col.note] || "").trim().replace(/^'/, "").slice(0, 200) : "";
      const named = col.cat >= 0 ? byName.get(kind + ":" + String(r[col.cat] || "").trim().toLowerCase()) : null;
      const category = named ? named.id : learned.get(kind + ":" + note.toLowerCase()) || null;
      const key = `${date}|${kind}|${Math.abs(amt)}|${note.toLowerCase()}`;
      if (seen.has(key)) { dupes++; continue; }
      seen.add(key);
      out.push({ date, kind, amount: Math.abs(amt), note, category });
    }
    if (!out.length) return toast(dupes ? "Everything in that file is already in your wallet." : "No usable rows found in that file.", "error");
    importSheet(out, skipped, dupes);
  }

  function importSheet(list, skipped, dupes) {
    const accounts = rows("accounts").filter(a => !a.archived).sort(bySort);
    if (!accounts.length) return toast("Add an account first.");
    let account = accounts[0].id;
    const body = h("div", { class: "form" });
    const draw = () => {
      const a = acc(account);
      const exp = list.filter(x => x.kind === "expense"), inc = list.filter(x => x.kind === "income");
      const sum = arr => arr.reduce((t, x) => t + x.amount, 0);
      const loose = list.filter(x => !x.category).length;
      body.replaceChildren(
        h("div", { class: "tiles two" },
          h("div", { class: "tile bad" }, h("small", null, `${exp.length} expenses`), h("strong", null, fmt(sum(exp), a.currency, { whole: true }))),
          h("div", { class: "tile good" }, h("small", null, `${inc.length} income`), h("strong", null, fmt(sum(inc), a.currency, { whole: true })))),
        h("div", { class: "field" }, h("span", { class: "label" }, "Add them to"),
          h("div", { class: "chips wrap" }, accounts.map(x => h("button", { type: "button", class: "chip", "aria-pressed": String(x.id === account), on: { click: () => { account = x.id; draw(); } } }, `${x.name} · ${x.currency}`)))),
        h("section", { class: "card flush" }, list.slice(0, 5).map(x => h("div", { class: "row" },
          h("span", { class: "row-main" }, h("span", { class: "row-title" }, x.note || (x.kind === "income" ? "Income" : "Expense")), h("span", { class: "row-sub" }, `${dayLabel(x.date)} · ${x.category && cat(x.category) ? cat(x.category).name : "Uncategorized"}`)),
          h("span", { class: "row-end " + (x.kind === "income" ? "pos" : "neg") }, (x.kind === "income" ? "+" : "−") + fmt(x.amount, a.currency)))),
          list.length > 5 ? h("p", { class: "row-note" }, `and ${list.length - 5} more`) : null),
        h("p", { class: "hint" }, [`Amounts are read in ${a.currency}, the currency of the account you pick.`, loose ? `${loose} have no category yet; open them in Activity to set one.` : null, dupes ? `${dupes} already in your wallet were left out.` : null, skipped ? `${skipped} rows without a date or amount were skipped.` : null].filter(Boolean).join(" ")));
    };
    draw();
    const btn = h("button", { type: "button", class: "btn", on: { click: () => {
      const a = acc(account);
      putMany(list.map(x => ({ t: "transactions", r: { id: newId(), kind: x.kind, amount: roundCur(x.amount, a.currency), currency: a.currency, rate: rateOf(a.currency), account_id: a.id, to_account_id: null, to_amount: null, category_id: x.category, note: x.note || null, occurred_on: x.date, rule_id: null, receipt: null, created_at: new Date().toISOString() } })));
      closeSheet();
      toast(`${list.length} entries imported.`);
    } } }, `Import ${list.length} entries`);
    toneSheet("#3b74d0", "Import from a file", body, btn);
  }

  async function refreshRates(force) {
    const st = settings();
    if (!st.autoRates || !navigator.onLine || !S.session) return false;
    if (!force && st.ratesAt === today()) return false;
    const wanted = usedCurrencies().filter(c => c !== "USD" && !st.manualRates.includes(c));
    if (!wanted.length) return false;
    try {
      const res = await fetch("https://open.er-api.com/v6/latest/USD", { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" });
      if (!res.ok) return false;
      const j = await res.json();
      if (!j || j.result !== "success" || !j.rates) return false;
      const rates = { ...settings().rates };
      for (const c of wanted) {
        const v = Number(j.rates[c]);
        if (v > 0 && Number.isFinite(v)) rates[c] = v;
      }
      saveSettings({ rates, ratesAt: today() });
      return true;
    } catch { return false; }
  }

  async function importQuick() {
    if (!sb || !S.session || !VAULT.key || !navigator.onLine || S.quickBusy) return;
    S.quickBusy = true;
    try {
      const { data, error } = await sb.from("quick_inbox").select("id, amount, note, category, account, created_at").order("created_at", { ascending: true }).limit(100);
      if (error || !Array.isArray(data) || !data.length) return;
      const accounts = rows("accounts").filter(a => !a.archived).sort(bySort);
      if (!accounts.length) return;
      const last = rows("transactions").filter(t => t.kind === "expense" && acc(t.account_id) && !acc(t.account_id).archived).sort(byRecent)[0];
      const a = last ? acc(last.account_id) : accounts[0];
      const cats = rows("categories").filter(c => c.kind === "expense");
      const norm = v => String(v || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
      const findCat = name => {
        const n = norm(name);
        if (!n) return null;
        const hit = cats.find(c => norm(c.name) === n) || cats.find(c => norm(tr(c.name)) === n) || cats.find(c => norm(c.name).startsWith(n) || n.startsWith(norm(c.name))) || cats.find(c => norm(c.name).includes(n));
        return hit ? hit.id : null;
      };
      const findAcc = name => { const n = norm(name); return n ? accounts.find(o => norm(o.name) === n) || accounts.find(o => norm(tr(o.name)) === n) || null : null; };
      const items = data.filter(q => Number(q.amount) > 0).map(q => { const qa = findAcc(q.account) || a; return { t: "transactions", r: { id: `q-${q.id}`, kind: "expense", amount: roundCur(Number(q.amount), qa.currency), currency: qa.currency, rate: rateOf(qa.currency), account_id: qa.id, to_account_id: null, to_amount: null, category_id: findCat(q.category), note: typeof q.note === "string" && q.note ? q.note.slice(0, 200) : null, occurred_on: ymd(new Date(q.created_at)), rule_id: null, receipt: null, created_at: q.created_at } }; });
      if (items.length) putMany(items);
      await sb.from("quick_inbox").delete().in("id", data.map(q => q.id));
      const loose = items.filter(i => !i.r.category_id).length;
      if (items.length) toast(`${items.length} quick ${items.length === 1 ? "entry" : "entries"} added.${loose ? " Tap it on Home to set the category." : ""}`);
    } catch { } finally { S.quickBusy = false; }
  }

  let qlTimer = null;
  function queueQuickLists() {
    if (!store.get("quickToken", null) || !sb || !S.session) return;
    clearTimeout(qlTimer);
    qlTimer = setTimeout(async () => {
      if (!navigator.onLine) return;
      const cutoff = ymd(new Date(Date.now() - 90 * 864e5));
      const use = new Map();
      for (const t of rows("transactions")) if (t.kind === "expense" && t.category_id && t.occurred_on >= cutoff) use.set(t.category_id, (use.get(t.category_id) || 0) + 1);
      const cats = rows("categories").filter(c => c.kind === "expense").sort((p, q) => (use.get(q.id) || 0) - (use.get(p.id) || 0) || bySort(p, q)).map(c => tr(c.name).slice(0, 60)).slice(0, 60);
      const last = rows("transactions").filter(t => t.kind === "expense" && acc(t.account_id)).sort(byRecent)[0];
      const accs = rows("accounts").filter(o => !o.archived).sort((p, q) => (last && q.id === last.account_id) - (last && p.id === last.account_id) || bySort(p, q)).map(o => tr(o.name).slice(0, 60)).slice(0, 30);
      const key = JSON.stringify([cats, accs]);
      if (store.get("qlLast", "") === key) return;
      const { error } = await sb.from("quick_lists").upsert({ user_id: S.uid, cats, accounts: accs, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
      if (!error) store.set("qlLast", key);
    }, 3000);
  }

  let qsTimer = null;
  function queueQuickSummary() {
    if (!storedSettings().quickSummary || !store.get("quickToken", null) || !sb || !S.session) return;
    clearTimeout(qsTimer);
    qsTimer = setTimeout(async () => {
      if (!navigator.onLine) return;
      const m = thisMonth(), s = monthStats(m), plan = planFor(m), safe = safeToSpend();
      const d = new Date().toLocaleDateString("en-US", { day: "numeric", month: "short" });
      const lines = [`Spent today (${d}): ${money(s.days.get(today()) || 0, { whole: true, show: true })}`,
        plan.base > 0 ? `${monthShort(m)}: ${money(s.spent, { whole: true, show: true })} of ${money(plan.base, { whole: true, show: true })} (${money(Math.abs(plan.base - s.spent), { whole: true, show: true })} ${plan.base >= s.spent ? "left" : "over"})` : `${monthShort(m)}: ${money(s.spent, { whole: true, show: true })} spent`,
        safe ? `Safe to spend: ${money(safe.perDay, { whole: true, show: true })} a day` : null].filter(Boolean);
      const text = lines.join("\n").slice(0, 300);
      if (store.get("qsLast", "") === text) return;
      const { error } = await sb.from("quick_summary").upsert({ user_id: S.uid, text, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
      if (!error) store.set("qsLast", text);
    }, 2500);
  }

  const SHORTCUT_LINK = "https://www.icloud.com/shortcuts/be79a7d9ca9544a097e58ce9caabf06b";
  const SHORTCUT_AUTO = true;
  const SHORTCUT_NAME = "Add expense";
  function openShortcutLink() {
    const inApp = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
    if (!inApp || !/iPhone|iPad|iPod/.test(navigator.userAgent)) { window.open(SHORTCUT_LINK, "_blank", "noopener"); return; }
    let left = false;
    const away = () => { left = true; };
    document.addEventListener("visibilitychange", away, { once: true });
    location.href = "x-safari-" + SHORTCUT_LINK;
    setTimeout(() => { document.removeEventListener("visibilitychange", away); if (!left && document.visibilityState === "visible") window.open(SHORTCUT_LINK, "_blank", "noopener"); }, 1200);
  }
  async function ensureQuickToken() {
    const have = store.get("quickToken", null);
    if (have) return have;
    if (!navigator.onLine) { toast("Connect to the internet to set this up.", "error"); return null; }
    const fresh = toUrl(b64u8(rand(32)));
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", te.encode(fresh)))].map(b => b.toString(16).padStart(2, "0")).join("");
    const { error } = await sb.from("quick_tokens").upsert({ user_id: S.uid, token_hash: hash }, { onConflict: "user_id" });
    if (error) { toast("Couldn't set this up. Try again.", "error"); return null; }
    store.set("quickToken", fresh);
    return fresh;
  }

  function quickWizard() {
    const body = h("div", { class: "form qwiz" });
    const auto = SHORTCUT_AUTO;
    const total = auto ? 3 : 2;
    const getIt = token => { if (!auto && navigator.clipboard) navigator.clipboard.writeText(token).catch(() => { }); openShortcutLink(); store.set("qwiz", 2); track("add", "shortcut_get"); setTimeout(draw, 600); };
    const connect = token => { track("add", "shortcut_connect"); store.set("qwiz", 3); location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT_NAME)}&input=text&text=${encodeURIComponent(token)}`; setTimeout(draw, 800); };
    const dots = n => h("div", { class: "qwiz-dots" }, Array.from({ length: total }, (_, i) => h("span", { class: i < n ? "on" : "" })));
    const path = items => h("div", { class: "qwiz-path" }, items.map((t, i) => [i ? h("span", { class: "qwiz-sep" }, "›") : null, h("span", { class: "qwiz-chip" + (i === items.length - 1 ? " last" : "") }, t)]));
    const backTap = n => [dots(n),
      h("h3", { class: "qwiz-title" }, `Step ${n}: turn on Back Tap`),
      h("p", { class: "hint" }, "Open the iPhone Settings app and follow this path:"),
      path(["Settings", "Accessibility", "Touch", "Back Tap", SHORTCUT_NAME]),
      h("p", { class: "hint" }, "Touch is under Physical and Motor. Back Tap is at the very bottom of Touch. Pick Double Tap or Triple Tap, whichever you like, then choose “Add expense”."),
      h("button", { type: "button", class: "btn", on: { click: () => { store.set("qwiz", 9); track("add", "shortcut_done"); draw(); } } }, "Done"),
      h("button", { type: "button", class: "btn alt", on: { click: () => { store.set("qwiz", n - 1); draw(); } } }, "Back")];
    const draw = () => {
      const token = store.get("quickToken", null);
      const st = Math.max(1, store.get("qwiz", 1));
      let kids;
      if (st === 1) kids = [dots(1),
        h("p", { class: "hint center" }, "Tap the back of your iPhone (or say “Hey Siri, Add expense”), pick what it was for, type the amount, and it's saved. Takes about a minute to set up."),
        h("h3", { class: "qwiz-title" }, "Step 1: get the Shortcut"),
        auto
          ? h("ol", { class: "qwiz-list" },
            h("li", null, h("strong", null, "Tap the button below.")),
            h("li", null, "Tap ", h("strong", null, "Add Shortcut"), "."),
            h("li", null, "Come back here to connect it."))
          : h("ol", { class: "qwiz-list" },
            h("li", null, h("strong", null, "Tap the button below."), " Your personal key is copied for you."),
            h("li", null, "On the screen that opens, tap the empty box and choose ", h("strong", null, "Paste"), "."),
            h("li", null, "Tap ", h("strong", null, "Add Shortcut"), ".")),
        auto
          ? h("button", { type: "button", class: "qwiz-mock", disabled: !token, on: { click: () => token && getIt(token) } }, h("small", null, SHORTCUT_NAME), h("span", { class: "qwiz-add" }, "Add Shortcut"))
          : h("button", { type: "button", class: "qwiz-mock", disabled: !token, on: { click: () => token && getIt(token) } }, h("small", null, "Paste your BudgetSplit key"), h("span", { class: "qwiz-field" }, h("span", { class: "qwiz-paste" }, "Paste")), h("span", { class: "qwiz-add" }, "Add Shortcut")),
        h("button", { type: "button", class: "btn", disabled: !token, on: { click: () => token && getIt(token) } }, token ? "Get the Shortcut" : "One moment…"),
        h("p", { class: "hint center" }, "Blank white page? Tap the compass at the bottom right to open it in Safari."),
        h("button", { type: "button", class: "btn alt", on: { click: () => { store.set("qwiz", 2); draw(); } } }, "I already added it")];
      else if (st === 2 && auto) kids = [dots(2),
        h("h3", { class: "qwiz-title" }, "Step 2: connect it"),
        h("p", { class: "hint center" }, "One tap links the Shortcut to your account. The Shortcuts app opens for a second and shows “Connected”. Then come back here."),
        h("div", { class: "qwiz-hero" }, h("span", { class: "qwiz-big" }, icon("link"))),
        h("button", { type: "button", class: "btn", disabled: !token, on: { click: () => token && connect(token) } }, "Connect the Shortcut"),
        h("p", { class: "hint center" }, "If it says the Shortcut wasn't found, add it first with step 1 and keep the name “Add expense”."),
        h("button", { type: "button", class: "btn alt", on: { click: () => { store.set("qwiz", 1); draw(); } } }, "Back to step 1")];
      else if (st === (auto ? 3 : 2)) kids = backTap(auto ? 3 : 2);
      else kids = [
        h("div", { class: "qwiz-hero" }, h("span", { class: "qwiz-big done" }, icon("check")),
          h("h3", null, "You're all set 🎉"),
          h("p", null, "Try it now: tap the back of your iPhone the way you chose and type 1. It shows up here the next time you open the app.")),
        h("div", { class: "qwiz-tip" }, icon("chat", "ico sm"), h("span", null, "No Back Tap? You can also say ", h("strong", null, "“Hey Siri, Add expense”"), ".")),
        h("button", { type: "button", class: "btn", on: { click: closeSheet } }, "Close"),
        auto ? h("button", { type: "button", class: "btn alt", on: { click: () => token && connect(token) } }, "Connect again") : null,
        h("button", { type: "button", class: "link-btn", on: { click: () => { store.set("qwiz", 1); draw(); } } }, "Set it up again")];
      if (st === 1) kids.splice(kids.length - 1, 0, h("div", { class: "qwiz-tip" }, icon("chat", "ico sm"), h("span", null, "As soon as it's set up, you can also say ", h("strong", null, "“Hey Siri, Add expense”"), ".")));
      body.replaceChildren(...kids.filter(Boolean), h("button", { type: "button", class: "link-btn qwiz-more", on: { click: () => { closeSheet(); setTimeout(() => quickSheet(true), 330); } } }, "More options"));
    };
    draw();
    toneSheet("#3b74d0", "Add without opening the app", body);
    if (!store.get("quickToken", null)) ensureQuickToken().then(() => { draw(); render(); });
  }

  async function quickSheet(advanced) {
    if (!advanced && SHORTCUT_LINK && /iPhone|iPad|iPod/.test(navigator.userAgent)) return quickWizard();
    const url = `${CFG.supabaseUrl}/functions/v1/quick-add`;
    const body = h("div", { class: "form" });
    const draw = () => {
      const token = store.get("quickToken", null);
      if (!token) {
        body.replaceChildren(
          h("p", { class: "hint" }, "Add an expense in two seconds without opening the app: tap the back of your iPhone (or use the Lock Screen or the Action Button), type the amount, and it's saved. It appears in BudgetSplit the next time you open it."),
          h("p", { class: "hint" }, "Quick entries wait on the server unencrypted until the app opens and files them, then they are deleted from there."),
          h("button", { type: "button", class: "btn", on: { click: async () => { if (await ensureQuickToken()) { draw(); render(); } } } }, "Turn on quick add"));
        return;
      }
      const step = (n, t, d) => h("div", { class: "prose-part" }, h("h3", null, `${n}. ${t}`), h("p", null, d));
      const easy = SHORTCUT_LINK ? h("section", { class: "card backtap" },
        h("div", { class: "backtap-head" }, h("span", { class: "backtap-ico" }, icon("plus")), h("div", null, h("strong", null, "Set it up in 3 easy steps"), h("small", null, "About one minute. No building needed."))),
        h("ol", { class: "backtap-steps" },
          h("li", null, "Tap Get the Shortcut below. Your key is copied for you."),
          h("li", null, "Tap Add Shortcut, then paste the key when it asks."),
          h("li", null, "In iPhone Settings → Accessibility → Touch → Back Tap, pick Double Tap or Triple Tap, then “Add expense”.")),
        h("button", { type: "button", class: "btn", on: { click: async () => { try { await navigator.clipboard.writeText(token); toast("Key copied. Paste it when the Shortcut asks."); } catch { } openShortcutLink(); } } }, "Get the Shortcut")) : null;
      body.replaceChildren(
        easy,
        SHORTCUT_LINK ? h("p", { class: "hint" }, "Prefer to build it yourself? Here's how:") : null,
        h("div", { class: "prose" },
          step(1, "Create a Shortcut", "Open the Shortcuts app, tap +, and name it “Add expense”."),
          step(2, "Ask for the amount", "Add the action “Ask for Input”. Set the type to Number and the question to “How much?”."),
          step(3, "Send it", "Add the action “Get Contents of URL”. Paste the address below. Set Method to POST and Request Body to JSON, then add three text fields: token (paste your key below), amount (pick the “Ask for Input” result) and, if you want, note."),
          step(4, "Optional: pick the category too", "Before “Get Contents of URL”, add the action “Choose from List” with your category names (copy them below). Then add a fourth text field named category and pick the “Chosen Item” result. Entries then arrive already filed."),
          step(5, "Put it where you want", "Add the Shortcut to your Lock Screen (Customize → widgets → Shortcuts), to the Action Button (Settings → Action Button → Shortcut), or to the Home Screen.")),
        h("section", { class: "card backtap" },
          h("div", { class: "backtap-head" }, h("span", { class: "backtap-ico" }, icon("phone")), h("div", null, h("strong", null, "Tap the back of your iPhone"), h("small", null, "The fastest way: tap the back of the phone, from any screen, even with another app open."))),
          h("ol", { class: "backtap-steps" },
            h("li", null, "Open the iPhone Settings app."),
            h("li", null, "Go to Accessibility → Touch → Back Tap."),
            h("li", null, "Pick Double Tap or Triple Tap, then your “Add expense” Shortcut."),
            h("li", null, "Now tap the back of your iPhone, type the amount, and it's saved. It shows up in BudgetSplit the next time you open it.")),
          h("p", { class: "hint" }, "Works on iPhone 8 and newer. Use the other one (Double or Triple Tap) for the “Today” Shortcut if you like.")),
        h("label", { class: "field" }, h("span", null, "Address"), h("input", { class: "input", readOnly: true, value: url, id: "q-url" })),
        h("button", { type: "button", class: "btn alt", on: { click: () => copyText(url, "q-url") } }, "Copy the address"),
        h("label", { class: "field" }, h("span", null, "Your key (keep it private)"), h("input", { class: "input", readOnly: true, value: token, id: "q-token" })),
        h("button", { type: "button", class: "btn alt", on: { click: () => copyText(token, "q-token") } }, "Copy the key"),
        h("label", { class: "field" }, h("span", null, "Your categories, one per line"), h("textarea", { class: "input", readOnly: true, rows: "4", id: "q-cats" }, rows("categories").filter(c => c.kind === "expense").sort(bySort).map(c => c.name).join("\n"))),
        h("button", { type: "button", class: "btn alt", on: { click: () => copyText(rows("categories").filter(c => c.kind === "expense").sort(bySort).map(c => c.name).join("\n"), "q-cats") } }, "Copy the categories"),
        h("section", { class: "card qs-card" },
          h("div", { class: "row" }, h("span", { class: "dot neutral" }, icon("chart", "ico sm")),
            h("span", { class: "row-main" }, h("span", { class: "row-title" }, "Today's spending in a Shortcut"), h("span", { class: "row-sub wrap" }, storedSettings().quickSummary ? "On" : "See what you spent today and what's left, without opening the app")),
            h("button", { type: "button", class: "switch", role: "switch", "aria-checked": String(!!storedSettings().quickSummary), "aria-label": "Today's spending in a Shortcut", on: { click: async () => {
              const on = !storedSettings().quickSummary;
              saveSettings({ quickSummary: on });
              if (!on) { store.set("qsLast", ""); await sb.from("quick_summary").delete().eq("user_id", S.uid); }
              else queueQuickSummary();
              draw();
            } } }, h("span", { class: "knob" }))),
          storedSettings().quickSummary ? h("div", { class: "prose" },
            step(1, "Create a second Shortcut", "Name it “Today”. Add “Get Contents of URL” with the same address and key as above, Method POST, Request Body JSON, and two text fields: token (your key) and action (type today)."),
            step(2, "Show the answer", "Add “Get Dictionary Value”, set the key to text, then add “Show Notification” (or “Show Result”) with the Dictionary Value."),
            step(3, "Put it on your Home Screen", "Long-press the Home Screen → Edit → Add Widget → Shortcuts, and pick “Today”. One tap shows today's spending and what's left this month.")) : null,
          h("p", { class: "hint" }, "When this is on, the app saves a one-line summary (today's total, this month's total and what's left) on the server so the Shortcut can read it. Your entries stay encrypted.")),
        h("button", { type: "button", class: "btn danger", on: { click: async () => {
          if (!navigator.onLine) return toast("Connect to the internet to turn this off.", "error");
          await sb.from("quick_summary").delete().eq("user_id", S.uid);
          await sb.from("quick_lists").delete().eq("user_id", S.uid);
          store.set("qlLast", "");
          saveSettings({ quickSummary: false });
          const { error } = await sb.from("quick_tokens").delete().eq("user_id", S.uid);
          if (error) return toast("Couldn't turn it off. Try again.", "error");
          try { localStorage.removeItem(lsKey("quickToken")); localStorage.removeItem(lsKey("qwiz")); } catch { }
          draw(); render();
          toast("Quick add turned off. The old key no longer works.");
        } } }, "Turn off quick add"));
    };
    draw();
    toneSheet("#3b74d0", "Add without opening the app", body);
  }

  function maybeOnboard() {
    const st = settings();
    if (S.onboarding || !S.session || !st.seeded || storedSettings().onboarded || S.recoveryCode || document.querySelector(".overlay")) return;
    if (rows("transactions").length || rows("accounts").some(a => Number(a.opening_balance)) || st.income > 0 || Object.keys(st.incomeSteps).length) { saveSettings({ onboarded: true }); return; }
    S.onboarding = true;
    setTimeout(() => { if (document.querySelector(".overlay")) { S.onboarding = false; return; } onboardSheet(); }, 350);
  }

  function onboardSheet() {
    const f = { step: 1, cur: storedSettings().main ? mainCur() : guessCur(), income: "", bal: {}, picks: null };
    const STEPS = 4;
    const lebanese = () => f.cur === "LBP";
    const templates = () => {
      const c = f.cur, leb = lebanese(), base = leb ? "USD" : c;
      return [
        { k: "cash-usd", name: leb ? "Cash (dollars)" : "Cash", currency: base, kind: "cash", hint: "Money in your pocket", on: true },
        leb ? { k: "cash-lbp", name: "Cash (lira)", currency: "LBP", kind: "cash", hint: "Lebanese pounds", on: true } : null,
        { k: "bank", name: "Bank account", currency: base, kind: "bank", hint: "Current or salary account", on: true },
        { k: "card", name: "Credit card", currency: base, kind: "card", hint: "What you spend on credit", on: false },
        { k: "whish", name: "E-wallet", currency: base, kind: "wallet", hint: "Money in a payment app", on: false },
        { k: "savings", name: "Savings", currency: base, kind: "savings", hint: "Money you put aside", on: true }
      ].filter(Boolean);
    };
    const applyAccounts = () => {
      const p = S.uid, list = templates(), items = [];
      const used = id => rows("transactions").some(x => x.account_id === id || x.to_account_id === id);
      list.forEach((t, i) => {
        const id = `${p}:acc:${t.k}`, cur = acc(id);
        if (f.picks[t.k]) items.push({ t: "accounts", r: { ...(cur || {}), id, name: t.name, currency: cur && used(id) ? cur.currency : t.currency, kind: t.kind, opening_balance: cur ? cur.opening_balance : 0, sort: i, archived: false } });
      });
      if (items.length) putMany(items);
      const keep = new Set(list.filter(t => f.picks[t.k]).map(t => `${p}:acc:${t.k}`));
      for (const a of rows("accounts")) if (String(a.id).startsWith(`${p}:acc:`) && !keep.has(a.id) && !used(a.id) && !Number(a.opening_balance)) removeRow("accounts", a);
    };
    const body = h("form", { class: "form onboard", id: "ob-form", novalidate: true });
    const err = h("p", { class: "form-err", role: "alert" });
    const next = h("button", { type: "submit", class: "btn", form: "ob-form" });
    const back = h("button", { type: "button", class: "btn alt", on: { click: () => { f.step--; draw(); } } }, "Back");
    const foot = h("div", { class: "onboard-foot" }, back, next);
    const finish = skipped => {
      S.onboarding = false;
      if (skipped) { saveSettings({ onboarded: true, homeStyle: "new" }); return closeSheet(); }
      if (f.cur !== mainCur()) setMainCurrency(f.cur);
      const income = parseAmt(f.income);
      const items = [];
      for (const a of rows("accounts")) {
        const v = f.bal[a.id] ? parseAmt(f.bal[a.id]) : 0;
        if (v) items.push({ t: "accounts", r: { ...a, opening_balance: roundCur(v, a.currency) } });
      }
      if (items.length) putMany(items);
      saveSettings({ onboarded: true, homeStyle: "new", ...(income ? { incomeMode: "fixed", incomeSteps: { [thisMonth()]: income } } : {}) });
      closeSheet();
      toast("You're all set.");
    };
    const draw = () => {
      err.textContent = "";
      const head = h("div", { class: "onboard-head" }, h("small", null, `Step ${f.step} of ${STEPS}`), h("div", { class: "bar" }, h("span", { style: { width: (f.step / STEPS * 100) + "%" } })));
      let kids;
      if (f.step === 1) kids = [h("h3", null, "Which currency do you think in?"), h("p", { class: "hint" }, "Totals and budgets are shown in it. You can still hold accounts in other currencies."),
        h("div", { class: "chips wrap" }, [...new Set([guessCur(), "USD", "EUR", "GBP", "AED", "SAR"])].map(c => h("button", { type: "button", class: "chip", "aria-pressed": String(f.cur === c), on: { click: () => { f.cur = c; draw(); } } }, `${c} · ${curInfo(c).name}`))),
        curSelect("ob-cur", f.cur, c => { f.cur = c; draw(); })];
      else if (f.step === 2) {
        if (!f.picks || f.picks.cur !== f.cur) f.picks = Object.fromEntries([["cur", f.cur], ...templates().map(t => [t.k, t.on])]);
        kids = [h("h3", null, "Which accounts do you use?"), h("p", { class: "hint" }, "Pick where you keep your money. You can add, rename or hide accounts later in Settings."),
          h("div", { class: "ob-accs" }, templates().map(t => h("button", { type: "button", class: "ob-acc" + (f.picks[t.k] ? " on" : ""), "aria-pressed": String(!!f.picks[t.k]), on: { click: () => { f.picks[t.k] = !f.picks[t.k]; draw(); } } },
            h("span", { class: "dot acc-dot k-" + t.kind }, icon(KIND_ICON[t.kind], "ico sm")),
            h("span", { class: "row-main" }, h("span", { class: "row-title" }, `${t.name} · ${curTag(t.currency)}`), h("span", { class: "row-sub" }, t.hint)),
            h("span", { class: "ob-check" }, f.picks[t.k] ? icon("check", "ico sm") : null))))];
      }
      else if (f.step === 3) kids = [h("h3", null, "What is your monthly income?"), h("p", { class: "hint" }, "Leave it empty if it changes every month. The plan will follow what you log."),
        h("input", { id: "ob-income", class: "input num", inputmode: "decimal", autocomplete: "off", placeholder: `${curSymbol(f.cur)} 1500`, value: f.income, "aria-label": "Monthly income", on: { input: e => { f.income = e.target.value; } } })];
      else kids = [h("h3", null, "How much do you have right now?"), h("p", { class: "hint" }, "Enter today's balance for the accounts you use. Skip the rest."),
        ...rows("accounts").filter(a => !a.archived).sort(bySort).map(a => h("label", { class: "field" }, h("span", null, `${tr(a.name)} (${a.currency})`),
          h("input", { class: "input num", inputmode: "decimal", autocomplete: "off", placeholder: "0", value: f.bal[a.id] || "", on: { input: e => { f.bal[a.id] = e.target.value; } } })))];
      body.replaceChildren(head, ...kids, err, h("button", { type: "button", class: "link-btn", on: { click: () => finish(true) } }, "Skip for now"));
      back.style.display = f.step === 1 ? "none" : "";
      next.textContent = tr(f.step === STEPS ? "Finish" : "Continue");
    };
    body.addEventListener("submit", ev => {
      ev.preventDefault();
      if (f.step === 2) {
        if (!templates().some(t => f.picks[t.k])) return fail(err, "Pick at least one account.");
        applyAccounts();
      }
      if (f.step === 3 && f.income.trim() && !parseAmt(f.income)) return fail(err, "Enter the amount as a number, like 1500.", document.getElementById("ob-income"));
      if (f.step === STEPS) {
        if (Object.values(f.bal).some(v => v.trim() && !parseAmt(v))) return fail(err, "Enter each balance as a number, like 250.");
        return finish(false);
      }
      f.step++; draw();
    });
    draw();
    toneSheet("#3b74d0", "Welcome", body, foot);
  }

  const TOURS = {
    home: [
      [".hero", "Total balance", "Everything you have across all your accounts, in your main currency. If you track investments, the card shows everything you own, split between your money and your investments."],
      [".eye-in, .eye-btn", "Hide amounts", "Tap the eye to hide every number, for example when someone is looking at your screen."],
      [".gear-btn", "Settings", "Tap your profile for notifications, settings and your other profiles."],
      [".tab-add", "Add anything", "Tap + to add what you spent. Press and hold it to add money you received, a transfer, a loan or a shared bill."],
      [".loans-card", "Money between you and others", "Who owes you and who you owe. Tap Remind to send a friendly WhatsApp message."],
      [".tiles", "Your day and month", "What you spent today and this month, and how much you can still spend per day to stay on plan."],
      [".month-card", "Month plan", "How much of this month's plan is used. Tap it to change your income or your groups."],
      [".quick", "Quick add", "Your most used categories. Tap one to add an expense already filed in that category."],
      [".remind-pill, .remind", "Daily reminder", "A notification every evening so no expense is forgotten."],
      [".dock .tabs", "Sections", "Home, Activity for every entry, Plan for your budgets, goals, bills and Insights, Shared for loans and shared expenses. Tap a tab or slide your finger along the bar."],
      [".help-btn", "Ask Gio anytime", "Tap Ask Gio to ask questions about your money, or to replay this tour."]
    ],
    activity: [
      [".search", "Search", "Find any entry by its note, category or amount."],
      ["main .chips", "Filters", "Show only expenses, income or transfers."],
      ["main .card.day", "Your entries", "Grouped by day. Tap an entry to edit it, change its category or delete it."]
    ],
    insights: [
      [".month", "Pick a month", "Use the arrows to look at another month."],
      ["main .tiles", "The month in numbers", "What you spent, what came in, and what is left."],
      [".pi-seg", "Plan and Insights", "Plan is what you mean to spend. Insights is where it went. Tap to switch."],
      ["main .bt-top", "Where it went", "Your spending by category, biggest first."]
    ],
    people: [
      ["#sc-rail", "One card each", "Swipe to see everyone. Record a payment or lend more right on the card. Tap the card for all its entries."],
      [".sc-add", "Add a person or a group", "One person for a loan, or a group to split a trip, the house or a dinner."]
    ]
  };
  const TOUR = { el: null, view: null, steps: [], i: 0, seq: 0 };
  const tourKey = (v, step) => `${v}:${step[1]}`;
  const tourDone = () => { const a = storedSettings().tourSeen; return new Set(Array.isArray(a) ? a.filter(x => typeof x === "string") : []); };
  const tourSeen = v => store.get("tour:" + v, 0) === 1 || (TOURS[v] || []).every(st => tourDone().has(tourKey(v, st)));
  const markTour = key => { const d = tourDone(); if (d.has(key)) return; d.add(key); saveSettings({ tourSeen: [...d].slice(-200) }); };

  function endTour() {
    if (TOUR.view && TOUR.steps.length && TOUR.steps.every(st => tourDone().has(tourKey(TOUR.view, st)))) store.set("tour:" + TOUR.view, 1);
    if (TOUR.el) TOUR.el.remove();
    TOUR.el = null; TOUR.view = null;
    window.removeEventListener("resize", placeTour);
  }

  function placeTour() {
    if (!TOUR.el) return;
    const [sel] = TOUR.steps[TOUR.i];
    const target = tourTarget(sel);
    const spot = TOUR.el.querySelector(".tour-spot"), tip = TOUR.el.querySelector(".tour-tip");
    if (!target) return;
    const r = target.getBoundingClientRect(), pad = 6;
    Object.assign(spot.style, { top: `${r.top - pad}px`, left: `${r.left - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    const vw = window.innerWidth, vh = window.innerHeight, w = Math.min(340, vw - 32);
    tip.style.width = `${w}px`;
    tip.style.left = `${Math.max(16, Math.min(vw - w - 16, r.left + r.width / 2 - w / 2))}px`;
    const th = tip.offsetHeight;
    const dock = document.querySelector(".dock");
    const inDock = !!target.closest(".dock");
    const floor = inDock || !dock || window.innerWidth >= 900 ? vh - 12 : dock.getBoundingClientRect().top - 12;
    const below = r.bottom + pad + 14, above = r.top - pad - 14 - th;
    tip.style.top = `${below + th <= floor ? below : above >= 12 ? above : Math.max(12, Math.min(floor - th, below))}px`;
  }

  const tourTarget = sel => [...document.querySelectorAll(sel)].find(x => x.getClientRects().length && x.getBoundingClientRect().width > 0);

  function settle(el, done) {
    let last = null, still = 0, frames = 0;
    const tick = () => {
      if (!TOUR.el) return;
      const r = el.getBoundingClientRect();
      const key = `${Math.round(r.top)}:${Math.round(r.left)}:${Math.round(r.width)}:${Math.round(r.height)}`;
      still = key === last ? still + 1 : 0;
      last = key;
      if (still >= 3 || ++frames > 60) return done();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function showTourStep() {
    const steps = TOUR.steps, i = TOUR.i;
    const [sel, title, text] = steps[i];
    const target = tourTarget(sel);
    if (!target) { steps.splice(i, 1); if (!steps.length || i >= steps.length) return endTour(); return showTourStep(); }
    markTour(tourKey(TOUR.view, steps[i]));
    const token = ++TOUR.seq;
    TOUR.el.classList.add("moving");
    const tip = TOUR.el.querySelector(".tour-tip");
    tip.replaceChildren(
      h("div", { class: "tour-count" }, `${i + 1} / ${steps.length}`),
      h("h3", null, title),
      h("p", null, text),
      h("div", { class: "tour-actions" },
        h("button", { type: "button", class: "link-btn", on: { click: endTour } }, i === steps.length - 1 ? "Close" : "Skip"),
        h("span", { class: "tour-gap" }),
        i > 0 ? h("button", { type: "button", class: "btn alt", on: { click: () => { TOUR.i--; showTourStep(); } } }, "Back") : null,
        h("button", { type: "button", class: "btn", on: { click: () => { if (TOUR.i >= steps.length - 1) return endTour(); TOUR.i++; showTourStep(); } } }, i === steps.length - 1 ? "Got it" : "Next")));
    if (!target.closest(".dock, .top")) {
      const r = target.getBoundingClientRect();
      const header = document.querySelector(".top");
      const topGap = (header ? header.getBoundingClientRect().bottom : 70) + 16;
      if (Math.abs(r.top - topGap) > 4) window.scrollBy({ top: r.top - topGap, behavior: "smooth" });
    }
    settle(target, () => {
      if (token !== TOUR.seq || !TOUR.el) return;
      placeTour();
      TOUR.el.classList.remove("moving");
    });
  }

  function startTour(view) {
    track("tour", view);
    const list = TOURS[view];
    if (!list || TOUR.el) return;
    const done = tourDone();
    const steps = list.filter(st => tourTarget(st[0]) && !done.has(tourKey(view, st)));
    if (!steps.length) return;
    TOUR.view = view; TOUR.steps = steps; TOUR.i = 0; TOUR.seq = 0;
    TOUR.el = h("div", { class: "tour moving", role: "dialog", "aria-modal": "true", "aria-label": "Guide" }, h("div", { class: "tour-spot" }), h("div", { class: "tour-tip" }));
    TOUR.el.addEventListener("click", e => { if (e.target === TOUR.el) e.stopPropagation(); });
    TOUR.el.addEventListener("touchmove", e => e.preventDefault(), { passive: false });
    TOUR.el.addEventListener("wheel", e => e.preventDefault(), { passive: false });
    document.body.append(TOUR.el);
    window.addEventListener("resize", placeTour);
    showTourStep();
  }

  const ADMIN_CHANGES = [
    { v: "3.141.0", items: [
      ["", "Portfolio redesigned", "Same look as Plan: hhead with the total and two pills (gain in green or red on white, today's move), a card with paid, worth, the split bar and fees, then one pl-tile per type with its share, gain and weight or count. Tapping a tile shows its investments under the tiles (PF.open); with one type it is open from the start. The ring is now only on the Home card."]
    ] },
    { v: "3.140.1", items: [
      ["", "Lebanese gold lira", "Locally made liras in the gold list: full 8 g, half 4 g and quarter 2 g at 21K, and the local Rashadi at 7.2 g 21K. Local is also a brand for bars and ounce bars."]
    ] },
    { v: "3.140.0", items: [
      ["", "Investments in detail", "Gold: Lira, Ounce, Bar, Jewelry or By weight; silver: Coin, Bar or By weight. Each piece comes from HOLD_MODELS with its weight and karat, both editable. qty and unit g are still what the value is worked out from, so older holdings need no change and open as By weight. New optional fields on a holding, all inside the encrypted settings: form, model, pcs, gw, brand, place, shop, serial, cond, kind, bought, spot, photo. spot is the metal price on the day it was added, for the amount paid over it. The receipt photo uses the receipts bucket. Crypto and stocks have where they are kept or the broker, and everything has the date bought, which also dates the entry taken from the account. The Claude snapshot gets pieces, brand and date bought, never the serial number, shop or place."]
    ] },
    { v: "3.139.3", items: [
      ["", "Investments back on Home", "Home never called loadPrices, so with no saved prices the portfolio value was 0 and the small invested button was hidden. viewHome now loads prices when there are investments, and homeWorth shows Balance and Investments as two boxes on the blue top. Assets without a price count at what was paid. Tapping opens the accounts or the portfolio."]
    ] },
    { v: "3.139.2", items: [
      ["", "Blur under the iPhone clock, real cause", "With apple-mobile-web-app-status-bar-style set to black-translucent, iOS 26 and later always blur the top of an installed app and no element can stop it. It is now default: the page starts below the clock and iPhone fills that strip with the color of the solid fixed or sticky element at the top (#edge or the header). iPhone may keep the old setting on icons added before this version, so removing and adding the icon again can be needed."],
      ["", "Colored top follows its content", "fitBand now also runs when the page content changes size (ResizeObserver), so the balance on Home no longer falls below the blue."]
    ] },
    { v: "3.139.1", items: [
      ["", "Pale strip under the iPhone clock", "iPhone puts a pale blur under the clock unless a real fixed element with a solid color touches the top of the page. The sticky header only counts after a scroll and body::before is not a real element, so the blur showed at launch and on the start screens. #edge in index.html is now that element, its color is --edge (theme.js before the app loads, then paintBar), and the page moves 1 px and back after the first render."]
    ] },
    { v: "3.139.0", items: [
      ["", "Start screens redesigned", "Language picker, sign in, create account, forgot password, new password, unlock and app lock share startPage, startField and ringMark in app.js and the .start rules in styles.css. The language of the phone is highlighted. The old .login styles are removed and the status bar is navy on these screens."],
      ["", "Emails in Outlook", "The area behind the white card uses the same color as the top when an email app does not show gradients (lead in supabase/functions/send-invite/mail.ts)."],
      ["", "App name in French and Arabic", "The lock screen, install message and version line now say BudgetSplit, not the old name."]
    ] },
    { v: "3.138.0", items: [
      ["", "New app icon", "A flat navy icon with one ring in two parts, white and gold (icons/icon.svg is the source). New file names end in -r so browsers and Android refresh it. Every older file name holds the same picture, so emails and the deployed functions show it without a deploy. Manifest colors are now navy."],
      ["", "Emails in the new design", "supabase/functions/send-invite/mail.ts holds one layout (mail, card, TONES) for the group invite, monthly summary and release emails. supabase/email-templates/build.mjs uses the same file to write the six sign-in templates, which are pasted in Supabase, Authentication, Emails. Invites now point to Shared, not Split."]
    ] },
    { v: "3.137.1", items: [
      ["", "Balance after readable again", "On the Add screen the .tx-after pill got a forced card background from the reduced blur rules while its text is white. It now has its own dark pill, and a white pill with red text when the balance goes below zero. The From and To cards of a transfer had the same clash (pale gold and mint on white) and now use the theme text colors."]
    ] },
    { v: "3.137.0", items: [
      ["", "One look for every sheet", "toneSheet(tone, title, body, footer, opts) wraps openSheet: it sets --g on the sheet, and .tone-sheet in styles.css derives the header, buttons, chips and focus colors from it. A tone can be [color, { sub, big, pill }] to add a big number. paintFields adds the icon to each .field from its input id and type. Use toneSheet for any new sheet."],
      ["", "Coming up counts every month", "upcomingAll used upcomingRules(90), which returns each rule once, so a monthly bill counted one time in 90 days. upcomingDates(90) repeats the rule on each due date; later dates have no Pay button."]
    ] },
    { v: "3.136.1", items: [
      ["", "Clearer loan buttons", "moneyWords(net) picks the two actions on the person card and sheet: Record payment and Lend more when they owe you, Pay back and Borrow more when you owe them, Lend and Borrow when settled. The amount sheet title and save button use the same words."]
    ] },
    { v: "3.136.0", items: [
      ["", "Shared as swipe cards", "viewPeople is a scroll-snap rail (#sc-rail) with a card per person and group, biggest balance first, and one All square card for settled people. S.shared holds the current card. moneySheet replaces Lend, Borrow and the two pay back buttons on the card: repayPlan matches the amount to the entry with the same open amount, or to the oldest open ones, and writes one loan entry with pays per match, the rest as a new loan. personSheet and groupSheet take a mode (share, edit, manage); the rest of the old sections moved to personMenu and groupMenu. newGroupSheet picks people and saves them as guests in the encrypted group meta. The galaxy (splitAura) and groupsCard were removed."],
      ["", "Selected tab is visible", "The bottom bar lens was white on white. It now uses the screen color (--h2) with a white icon and label, in light and dark."]
    ] },
    { v: "3.135.0", items: [
      ["", "Paycheck periods", "settings.pay = { on, day, ids, skip }. ids are the salary entries that start a period; dates are read live from those entries, so editing or deleting one moves the period. monthOf, thisMonth, daysInMonth, monthStart and monthEnd go through payPeriods(); keys stay YYYY-MM (the payday month nearest to the start) so incomeByMonth and incomeSteps keep working. The current period ends the day before the next payday, or today when the salary is late. asCalendar() keeps the year review, the monthly email, repeat detection and the year total for Gio on calendar months. periodSheet opens from the month label in Insights and Plan and from Settings > Money. periodCard on Home asks before a new salary starts a period."]
    ] },
    { v: "3.134.0", items: [
      ["", "Plan tab", "The fourth tab is now Plan. planTabs() at the top of viewPlan and viewInsights switches between the two; both keep their own view name, color and usage tracking, and the bar highlights Plan for both. billsCard() on Plan lists bills and repeating entries (salary excluded, it has its own card) with paused ones last. Settings > Money > Repeating and bills opens that card. The Plan tile under More on the new Home became Insights."]
    ] },
    { v: "3.133.0", items: [
      ["", "New Home, optional", "homeStyle in the synced settings: new or old. Users who are already set up are asked once per app open, at most 3 times per device, until they pick (homeAskSheet, after the first sync and before What's new). New users get the new Home when onboarding ends. The choice is in Settings > App. The new Home reuses the forecast, plan, bills and loans data, and opens Accounts, Forecast or Goals in place. Over plan on the new Home means the spending groups only, like Safe to spend and the + button line: money given to people and savings are not counted, so it can differ from the plan card on the classic Home."]
    ] },
    { v: "3.132.0", items: [
      ["", "Gio redesigned as a daily brief", "assistantSheet is a hold-sheet in the color of the screen it opens from. gioBrief() works out up to four lines on the phone (safe to spend, spent, people, next bill), so opening Gio sends nothing and uses no question. The keyboard no longer opens by itself. Expenses Gio understands can be added from the chat with Undo; anything that needs a check (income, loans, missing category or note, likely duplicates, unusual amounts) still opens Review and save. The dotted sphere and the bar orb are removed, and New chat now appears as soon as there is a message."]
    ] },
    { v: "3.131.0", items: [
      ["", "New top bar", "Phones only: profile button on the left (opens meSheet: Notifications, Settings, Hide amounts, Switch profile; a long press still opens Profiles), title with a short line under it, Gio as a white pill in the screen color. The eye (eyeButton) sits next to the main amount on Home and Shared, and stays in the top bar on Activity, Insights, Plan and when the balance is docked. The bell shows only with unread notifications. Desktop keeps its layout."],
      ["", "Shared recolored", "Same layout without the green: buttons, links and icons use the pink of the screen, tiles and orbit bubbles use each person's color, and people you owe have a dashed ring in the orbit."],
      ["", "+ button shadow on iPhone", "Safari ignores CSS blur on SVG paths, which left a hard dark band on the card. The shadow is now several faint strokes without a filter."]
    ] },
    { v: "3.130.0", items: [
      ["", "Plan in the Color hero design", "viewPlan is split into planHero, group tiles, salary, safe to spend and category budgets. The long form moved into three hold-sheets: incomeSheet (amount, starting month, history, one tap to use what was logged), planSplitSheet (percentages, colors, presets, saves live) and planGroupSheet (a group's categories and budgets). The amount is saved with a Save button instead of on blur. Stored data is unchanged."]
    ] },
    { v: "3.129.0", items: [
      ["", "Wallet + button with a budget line", "Replaces Lumi. The bottom bar has a curved notch that works as a wallet pocket (the glass moved to a masked ::before so the button is not clipped), and three cards in shades of the current screen color sit in it, clipped to the curve. The edge of the pocket fills with the share of the month's plan that is spent, or of the category budgets when there is no plan: blue on track, amber when spending fast, full red when over. The front card lifts on tap, the back cards fan out while the hold menu is open. No endless animation."]
    ] },
    { v: "3.128.0", items: [
      ["", "Person and Lend or Borrow screens in the Color hero design", "Both open as hold-sheet tinted with the person's color, slightly darkened so white text reads well. Person screen: avatar, balance, due pill and Lend / Borrow on the colored top; open loans grouped in To collect and To repay, settled loans as one row that opens to show, edit or change its entries. Amount screen (lend, borrow, pay back, savings goals in the goal color): amount and quick amounts on the colored top, accounts as one sideways row with balances, ending in Don't move money."],
      ["", "Top buttons match the colored band", "On phones Ask Gio, hide amounts and the bell are see-through white on the band, and the profile button is solid white with the letter in the band color. No more black circles or gold rings. Desktop is unchanged."],
      ["", "Plan card readable when over budget", "The Home plan card uses white text on a darker red when the plan is passed, and stronger text from 50% on. The percentage is no longer capped, so 4,724 of 2,200 shows 215% instead of 100%."],
      ["", "Bottom bar stuck in the middle", "On iPhone the bottom bar could stay where the top of the keyboard was. Closing or replacing a sheet removed a text field that still had focus, so the keyboard space was never given back. The field now loses focus first, and the page is nudged by 1 px once the keyboard is gone."]
    ] },
    { v: "3.127.0", items: [
      ["", "Subcategories", "Up to 20 per category, one level. The list is kept in the category (subs) and each entry or repeating rule keeps the chosen one (sub), both inside the encrypted part, so there is no database change. category_id stays the main category: budgets, Plan, alerts and all totals are unchanged. A removed subcategory simply stops showing and its entries stay in the category. Added in the add sheet (chips under the category, New), the category sheet, entry titles, Activity search, the month receipt and month sheets, CSV, backup and restore, Gio and the copy for Claude."]
    ] },
    { v: "3.126.1", items: [
      ["", "Brighter people galaxy", "On the pink band the orbit is drawn in a light style: twinkling stars, a soft white disc and white rings, people as glossy green (to collect) or rose (to repay) bubbles with a white ring, white trails and halo, and a pulsing warm sun in the middle. Desktop keeps the dark card style."]
    ] },
    { v: "3.126.0", items: [
      ["", "Lumi, the new + button", "Replaces the green and gold blob. Two CSS bars rest as a + and open into eyes for 4 seconds on a tab change, a mood change and every 25 seconds while the app is visible, with no endless animation. The balance that docks in the top bar on Home is now plain white text on the band with a small second line, instead of a green and gold pill. spendMood() compares this month's spending with the plan (without saving groups), or with category budgets when there is no plan. Holding the button keeps the eyes open while the quick menu shows. Still with reduced motion. The mood is also in the button's label for screen readers."]
    ] },
    { v: "3.125.0", items: [
      ["", "Settings rebuilt with tabs", "viewSettings is split into SET_DRAW (five tabs plus the Accounts, Categories, Repeating and Currency pages). SET_LINKS maps old page ids so existing links still open the right tab. Theme, language, alerts and note settings change in place, duplicates are merged, whole switch rows are tappable, going back restores the scroll position, and search also matches descriptions. Old card, tile and list styles removed, and missing French and Arabic strings added."]
    ] },
    { v: "3.124.4", items: [
      ["", "Page background back to normal", "3.124.2 set the html background to the band color; since body has no background of its own, the whole page below the band turned that color and made text hard to read. That line is removed; the solid header still tints the status bar."]
    ] },
    { v: "3.124.3", items: [
      ["", "Shared hero on the pink band", "On phones the dark Loans with people card is now see-through on the pink band like the Home hero: glass To collect and To repay boxes, white text, no border or shadow. The band ends halfway down the Split a bill, Lend or borrow and By item buttons, so Groups and People sit on the light background."]
    ] },
    { v: "3.124.2", items: [
      ["", "Header always solid band color", "iPhone tints the strip under the clock from the sticky header background and only re-reads it on scroll. The header on phones is now always a solid band color (--h1) instead of transparent until scrolled, the band gradient holds --h1 for the header height so there is no seam, html gets the band color, and after a screen change at the top of the page the app scrolls 1 px and back so iPhone re-reads the color at once."]
    ] },
    { v: "3.124.1", items: [
      ["", "Status bar drawn by the page", "apple-mobile-web-app-status-bar-style is now black-translucent, so on the installed iPhone app the page draws under the clock and the colored band of the current screen fills it directly, with no theme-color lag. Screens without a band (sign-in, unlock, language) get a dark green strip under the clock so the white status text stays readable."]
    ] },
    { v: "3.124.0", items: [
      ["", "Bento Insights", "Insights is rebuilt as a bento grid: Spent, Came in and Left over as glass chips on the orange top; a plan row; tiles for money flow (split bar by plan group plus kept), per day, biggest expense, last 6 months (mini bars), net worth and top 3 categories. Each tile opens the full chart in a sheet (money flow plus How you divided it, habits, 6 months, net worth, receipt). The spending calendar stays on the page and its day list uses floating rows with amount pills. Month summary and Year in review are tiles; Ask Gio and the repeat card stay. Insights tour steps point at the new tiles."],
      ["", "Status bar lag", "theme-color tags are swapped again 120 ms and 500 ms after each change, because iPhone kept showing the previous screen color."]
    ] },
    { v: "3.123.2", items: [
      ["", "Status bar no longer one screen behind", "iPhone applied a theme-color change only on the next change, so the strip showed the previous screen color. The theme-color tags are now replaced with fresh ones instead of having their content edited."]
    ] },
    { v: "3.123.1", items: [
      ["", "Status bar matches the colored top", "On phones the theme-color now follows the current screen band (--h1), set on every render and on resize, and theme.js already starts with the Home blue when signed in, so the strip above the header is no longer light at launch. The band glow sits lower so its top edge is the flat band color and meets the strip with no seam. Sign-in and unlock screens keep the old colors."]
    ] },
    { v: "3.123.0", items: [
      ["", "Floating rows in lists", "Activity days, Home Recent and Loans, Portfolio groups and Shared lists drop their outer card. Each row is its own rounded card with a soft shadow, round icons and the amount in a tinted pill. Settings menus keep their grouped look."]
    ] },
    { v: "3.122.3", items: [
      ["", "More room under the colored top", "The + button change from 3.122.2 is undone (back to 60 px with the original morph). Instead, when the block under the first one is not a card (Activity's filter chips), the colored band ends 30 px below it instead of right at its edge, so the chips have room on the color."]
    ] },
    { v: "3.122.2", items: [
      ["", "More room around the + button", "The living + blob in the bottom bar is 52 px instead of 60 px (glow 62 px), sits 2 px higher, and morphs between rounder shapes (blobMorphSoft), so it no longer reaches the Activity and Insights tabs or the bar edge while it moves."]
    ] },
    { v: "3.122.1", items: [
      ["", "Band no longer jumps; Activity chips on the color", "fitBand measured with getBoundingClientRect while the screen's rise animation was still moving it, so the band first covered the top card and then slid back. It now uses layout offsets (offsetTop chain), which ignore the animation, and the height transition is removed. Activity filter chips on the violet band are translucent white with white text, the active one solid white."]
    ] },
    { v: "3.122.0", items: [
      ["", "Home cards in the new design", "On phones every Home card below the band (tiles, budgets pill, accounts, plan, forecast, recent, reminder and teaser cards) is a plain white card with 22 px corners and the soft blue-grey shadow, with the mint and cream tints and glass removed. The three top tiles are tinted: Spent today coral, Spent this month violet, Safe to spend emerald, with bolder numbers. Cash account cards are orange instead of green (also in the accounts split bar). Light and dark checked."]
    ] },
    { v: "3.121.1", items: [
      ["", "Home balance card: no dark box left on the band", "The Home card's glow, dotted orb and sheen layers still drew a dark rounded box with dots under the 30-day ring on the blue band. They are hidden on the band, so the content sits cleanly on the color."]
    ] },
    { v: "3.121.0", items: [
      ["", "Color hero on every screen", "body gets data-view on each render; on phones a gradient band (body::before) in the screen color (Home blue, Activity violet, Insights orange, Plan gold, Shared pink, Settings slate) runs from the top to --band, measured by fitBand: to the bottom of the Home balance card, the Shared intro or the Settings profile card (now transparent so their content sits on the color), otherwise 44 px into the second block. The top bar is transparent with a white title on the band and turns solid in the screen color once scrolled; the month switcher is translucent white. Refit on render, after the enter animation and on resize. Light and dark checked."]
    ] },
    { v: "3.120.0", items: [
      ["", "Add screen in the Color hero design", "The entry sheet opens as hold-sheet tx-sheet with data-tk set to the kind on every draw: expense coral red, income emerald, transfer blue, loan violet. The type tabs, amount and account/date chips sit in a bleeding hhead with the gradient; tabs and chips turn translucent white with the active one solid white in the dark shade, the amount is bold white and the dotted orb is a soft white texture. Categories, note and number pad stay on the page background. Light and dark checked."]
    ] },
    { v: "3.119.1", items: [
      ["", "Readable navbar glass", "On phones the bottom bar glass was 34% to 14% white, so cards and text behind it showed through. It is now 82% to 66% white (dark: 86% to 78% dark green-grey), keeping the blur, and a soft fade in the page color sits behind the dock so content dissolves before reaching it."]
    ] },
    { v: "3.119.0", items: [
      ["", "Photos for people (encrypted)", "Look gets a camera button: the picked image is center-cropped to 192 px JPEG on the phone, sealed with the vault key (sealWith {d}) and uploaded as text to the private avatars bucket at <uid>/<uuid>.bin (64 KB, text/plain, select/insert/delete only in your own folder). The path is stored in the person's encrypted fields (SECRET.people.photo). Avatars in Shared and the loans list decrypt it once and cache the data URL locally. Picking a letter or emoji removes the photo; replacing or removing a person deletes the old file. Privacy policy updated. Account deletion does not yet remove avatars files (needs the account function update)."]
    ] },
    { v: "3.118.1", items: [
      ["", "New person in the Color hero design", "New person opens as hold-sheet tinted with the chosen person color (heroTint sets --h1..--hg with color-mix): avatar ring, name, big amount and status pill on the colored hero; They owe me / I owe them as the floating segmented control; Name, Amount owed now (short currency code) and What for as rows in one card (heroRow); Look in its own card; WhatsApp and email as a collapsible card with rows."]
    ] },
    { v: "3.118.0", items: [
      ["", "Color hero design for investments", "Add an investment and the screenshot review open as hold-sheet: the sheet header and a scrolling hero (types, title with live price, big value, pill with quantity and gain) use a gradient in the color of the type (blue stock, gold, silver, orange crypto, violet other; data-ht on the sheet). Fields are rows in one white card (colored icon, label, right-aligned input, currency as a short code select). Paid from is a grid of account tiles with balances plus None; the chosen tile takes the type color. Amount sent is its own row. openSheet takes opts.cls. Light, dark and Arabic checked."]
    ] },
    { v: "3.117.1", items: [
      ["", "Removing an investment removes its entries", "Remove now deletes the holding's Invested entries (ids inv-<holding>-*) and its fee entries when no other holding still shares them (holding.feeTx, recorded from now on by add and scan). When there are entries, the first tap arms the button (Tap again to remove it and its entries, with the total) and the second removes."]
    ] },
    { v: "3.117.0", items: [
      ["", "Amount sent and investment fees", "With an account picked in Paid from, Add an investment and the screenshot review show an optional Amount sent (account currency). Fee = amount sent minus what is paid now (the increase in cost, or the full cost the first time); with nothing new paid, the whole amount is the fee. The fee is saved as an expense in a Fees category (an existing fee/frais category is reused, else <uid>:cat:fees is created, bucket needs) with note Investment fee · tickers, and added to holding.fees (split by what each fund was paid, or by cost when nothing new was paid). Sent below paid is refused. The review shows a live Fee line; the Portfolio hero adds the gain after fees."]
    ] },
    { v: "3.116.1", items: [
      ["", "Claude snapshot: loan signs", "people[].owes_you now uses netMine, so it matches To collect and To repay for people added as I owe them; loan lines are you_gave (positive when you gave money)."]
    ] },
    { v: "3.116.0", items: [
      ["", "Let Claude read my data (admin only)", "Settings → Security: a switch shown only when is_admin() is true. When on (settings.claudeShare), after each sync and on admin check the phone upserts a readable snapshot to public.claude_snapshot (one row per user): accounts with balances, 12 months of totals by category, entries of the last 12 months (up to 6000), categories, plan, repeating rules, people with loans, investments with value and paid from. Skipped when unchanged. Turning it off deletes the row (retried on the next sync if offline). RLS: select, insert and update need auth.uid() = user_id and is_admin(); delete needs only the owner; anon revoked; cascade on account deletion."]
    ] },
    { v: "3.115.1", items: [
      ["", "Paid from on investments added before 3.115", "A holding with no from yet is charged its full cost the first time an account is picked (edit or scan), instead of only the increase, so funds saved earlier can be taken out of an account."]
    ] },
    { v: "3.115.0", items: [
      ["", "Paid from for investments", "Add an investment and the screenshot review get a Paid from select (accounts or Not from an account, last choice remembered as lastAcc:invest). Saving records a new transaction kind invest (id inv-<holding>-<time>, note is the ticker) for what was paid, or for the increase in what was paid when an existing holding or scanned fund is updated. invest lowers the account balance like an expense, is left out of Spent, and adds to the plan group marked as saving in monthStats (s.invested too). Rows show Invested with the stock icon; tapping or Edit opens the portfolio, Delete works as usual. Holdings keep from. DB: transactions_kind_check now allows invest (migration transactions_kind_invest)."]
    ] },
    { v: "3.114.1", items: [
      ["", "Share counts with up to 8 decimals", "The investment quantity field used parseAmt, which only accepts 2 decimals, so fractional shares like 0.74568991 failed with Enter how much you have. New parseQty accepts up to 8 decimals and a decimal comma."],
      ["", "Price loads queue instead of being skipped", "loadPrices returned early while another load was running, so the screenshot review asked for VT and QQQM prices and never got them. Calls now wait for the running load, then fetch what is still stale; a failed load pauses non-forced retries for 30 s."]
    ] },
    { v: "3.114.0", items: [
      ["", "Scan a broker screenshot", "Add an investment, Stock or ETF: a Scan a broker screenshot card. The image is grayscaled, inverted when dark, thresholded at 150 and read on the phone with the bundled Tesseract in sparse-text mode with word boxes. parseBroker groups words into lines, finds each Units/Shares/Qty line, takes the ticker from that line or the one or two above (uppercase, stop words skipped) and the Invested or Cost value from the column under that header. A review sheet lists each position with New or Update, value and a checkbox; Save sets qty and cost (USD) on existing tickers and adds new ones. Tested on Amana Positions screenshots, collapsed and expanded."],
      ["", "Amount invested mode", "Stocks and crypto get a Number of shares / Amount invested switch. In amount mode the cost field becomes How much you invested with a currency, and qty is cost in USD divided by the live price (8 decimals); save waits for a price. Switching back fills the shares field with the computed number."]
    ] },
    { v: "3.113.4", items: [
      ["", "Plan salary row shows the month's salary once received", "When an income entry from the salary rule exists in the viewed month, the row reads <Month>: salary received, with the real amount, the day and the next payday, instead of the rule's default amount."]
    ] },
    { v: "3.113.3", items: [
      ["", "Deleting this month's salary brings the card back", "removeRow on a salary entry (id rule@payday) moves the salary rule's next_on back to that payday when it was advanced by exactly one month, so the Home salary card or payday prompt shows again."]
    ] },
    { v: "3.113.2", items: [
      ["", "Fix: amounts with a decimal comma and the Home salary card", "parseAmt now reads 5021,89 (decimal comma from iPhone keyboards in some regions) as 5021.89 instead of 502189; 2,500 stays two thousand five hundred. Home re-renders no longer reset the salary card fields (draft kept per rule and payday)."]
    ] },
    { v: "3.113.1", items: [
      ["", "Home salary card: day and amount inline", "The Salary · due card has the day and amount fields right on Home (payForm), then Got paid calls confirmSalary with both."]
    ] },
    { v: "3.113.0", items: [
      ["", "Salary on Home and in Settings", "paydayCard: when no salary is due but earlySalary() finds one within 10 days, Home shows Salary · due <day> with Got paid (opens salaryOther: day + amount). Settings → Money has a Salary row (opens salarySheet; value shows the amount or Off)."]
    ] },
    { v: "3.112.0", items: [
      ["", "Salary sheet: day and amount", "salaryOther (Your salary) now has Day you got paid (early: 10 days before payday to today; late: payday to today) next to the editable amount and Use this amount every month. Paid early? opens it instead of the inline date field."]
    ] },
    { v: "3.111.0", items: [
      ["", "Paid early: pick the day", "Plan → Paid early? now has a date field (from 10 days before payday to today, default today) and Add salary; confirmSalary takes an optional date, validated against today and next_on. Button no longer stretches over the text."]
    ] },
    { v: "3.110.0", items: [
      ["", "Note on the first loan, look editable", "New person sheet has What for (optional), saved as the starting loan entry's note (falls back to Starting balance). Person sheet Details now has the color and emoji picker (lookPicker shared with the new person sheet); Save details writes color and emoji (encrypted)."]
    ] },
    { v: "3.109.2", items: [
      ["", "New person: Add button dock", "The sticky Add button now sits in a dock with a fade to the sheet color, so fields scroll under it cleanly instead of showing through. Color dot rings use the sheet color."]
    ] },
    { v: "3.109.1", items: [
      ["", "New person sheet polish", "Color dots in a 6-column grid (two even rows) and the Add button sticks to the bottom of the sheet while scrolling."]
    ] },
    { v: "3.109.0", items: [
      ["", "Split renamed Shared, settled shelf, live new-person card", "Tab, screen title, help, tour and toasts say Shared. People with a zero balance leave the grid for a Settled shelf (horizontal row of faded avatars with a gold check, tap opens the person); the People count shows open balances only. New person sheet rebuilt as a live card builder: a card on top (conic ring and tint in the picked color, emoji or first letter, name, amount and To collect / To repay) updates as you type; 12 color dots, 14 emojis plus first letter, direction, currency and amount on one row, WhatsApp and email folded under details. color (index) and emoji are new encrypted people fields (in enc only, no database change); pColor and pMark are used for tiles, orbit, loan rows and the add-screen people strip, falling back to the sort color and initial."]
    ] },
    { v: "3.108.0", items: [
      ["", "Change back uses the app's number pad", "Change back boxes are buttons now, not inputs, so the phone keyboard never opens. f.chgField picks what the pad types into (amount, same-currency change, other-currency change); the pad is rebuilt for that field's currency (LBP gets 000). Tapping the amount sends the pad back to it. While the panel is open, the category strip, note and suggestions are hidden so the pad stays on screen; closing the panel brings them back. Opening the coin with an amount typed starts on the USD change box."]
    ] },
    { v: "3.106.0", items: [
      ["", "Change back on expenses", "Add → Spent has a coin chip (new entries only). Its panel takes change back in the account's currency and in the other currency, plus which other-currency account gets it (cash first). The pad amount is what was handed over. Saves the expense as paid − same-currency change − other change converted at today's rate, plus a linked transfer id <expense>~chg from the paid account to the other account (amount = converted value, to_amount = change typed). Same-currency change just lowers the expense. Save label, Balance after and a You spent line show the net. Undo and deleting the expense also remove the linked transfer."]
    ] },
    { v: "3.105.0", items: [
      ["", "Salary paid early", "Salary rules only asked on or after payday. Now: Plan → income card shows Paid early? with Got it today when an active salary rule's next payday is 1-10 days away and not logged yet; it calls confirmSalary (dated today, id rule@payday, next_on moves a month), then shows “<Month> salary received · date”. Add entry: a new income whose date is before an upcoming payday (within 10 days) and whose category is Salary, or with no other income category and an amount within 15% of the salary, gets a green line “Is this your <Month> salary?” (Yes / No). Yes picks the Salary category if none, saves the entry with id rule@payday and rule_id, moves the rule to next month, and Undo on the save island restores the rule. Payday then never asks again for that month."]
    ] },
    { v: "3.104.0", items: [
      ["", "Orbit with Money / Investments / Both", "The trend line on the Home card is replaced by orbitView: a 270° ring from the 30-day low to the 30-day high with a marker at today, the percentage in the middle, and 30-day high / low boxes with their dates (static SVG, no animation). A three-way switch picks Money, Investments or Both. Investments history: pfHistRecord stores one value per day in local store pfHist (max 400 days, only when no holding is missing a price); pfSeries carries the last known value forward and the earliest one backward, with a note saying since when it is tracked. Both = money + investments per day. The switch finds its slot from the tapped button (Home is morphed in place). Mode kept in store nwMode. Without investments the card shows the same Orbit for money."],
    ] },
    { v: "3.103.0", items: [
      ["", "One card for everything you own", "The stacked wallet (Portfolio tab behind Total balance, swap, flip to the back) is gone. With investments the Home card shows Everything you own (money + pfStats().value) in thin type, the money/investments split bar, a Money box (scrub target: .hero-label/.hero-total live inside it, so scrubbing the trend shows that day's money there) that scrolls to Your accounts, an Investments box with all-time change that opens portfolioSheet, to collect / to repay pills, and the money trend. Without investments it is the plain Total balance card. Colour: emerald-sapphire aurora card, gold Portfolio, each account card in its own deep colour with a dotted glow, tinted glass panels; no chip or guilloche."],
      ["", "Speed", "The + button animation (border-radius morph, conic spin, blurred halo) ran forever on every screen and repainted each frame; it now plays once. Ask Gio sheen, Gio sparkle, trend dot pulse, live dot, aurora drift and nudges play 3 times then rest. Card sweeps removed. The Add screen orb no longer spins. backdrop-filter removed where it sat on a plain background (Home panels, Add screen controls)."]
    ] },
    { v: "3.102.0", items: [
      ["", "Add entry on one screen", "txnSheet no longer has two steps (amt/det). Amount, account, date, Monthly toggle, a category strip (8 most used in 90 days, stable order for the sheet, a picked category from All moves to the front), note and the pad are all on one screen. Tapping any category in the strip switches instantly, even while typing the note. All opens a full grid (search, More categories) in place of the pad. The save button names what is missing (Pick what it was for, Add a note to save) and tapping it opens the grid or focuses the note. Loans use the same strip for people with a New button; transfers keep From/To and get the note row. New look: no green card, thin floating amount over a dotted orb that takes the picked category's colour (@property --orb transition), glass chips with light rim and dark edge, gradient Save pill with a circled arrow."],
      ["", "Notes chosen in Categories", "The note list moved from Entries and defaults to Categories: a Notes group with the Ask for a note switch, and a Note switch on each category row (green = a note is asked). Same noteSkip setting underneath, only shown the right way round. Spending and income categories with the same name are no longer mixed in one chip list. Entries and defaults now links to it."]
    ] },
    { v: "3.101.3", items: [
      ["", "Investment prices cache works again", "The prices function could not read or write price_cache (permission denied, 42501) because service_role had no grants on the table, so every refresh went to the price providers and there was no last known price to fall back on. service_role now has select, insert and update on it. RLS stays on and app users still have no access."]
    ] },
    { v: "3.101.2", items: [
      ["", "Edit and Delete on the same side", "Swiping an entry left now opens Edit and Delete next to each other on the right. Swiping right no longer opens the edit screen; it only closes an open row. Both buttons share one width, measured from the longer label, so French and Arabic fit."]
    ] },
    { v: "3.101.1", items: [
      ["", "Docked balance crash fixed", "paintDockBal set has-bal and ran dockCheck before shell.dockTexts existed, so when Home first painted its total while already scrolled past the hero, fitDockBal read dockTexts[0] of undefined (iPhone crash on Home). The dock texts are now built before has-bal is set and before any fit runs."]
    ] },
    { v: "3.101.0", items: [
      ["", "Goal plans with bonus months", "Goals keep boost (month numbers 1 to 12) and bx (1.1 to 5, default 1.75) in settings. goalNeed weights each month from now to the target month (bx in boost months, 1 otherwise) and splits what is left as of the start of this month, so a bonus month asks for bx times a normal month. For a linked account it also reads this month's net flow into the account (goalFlow) for This month: done or what is still to put aside, and the average of the last 3 months for a pace line. The goal sheet has month chips and the multiplier, the plan line, the status and an SVG forecast (cumulative plan bars, bonus months stronger, dashed target, pace line; 2 to 36 months). After Yes on the salary card, when no card needs paying back, a sheet offers to move this month's remaining amount into each linked goal's account (capped at the salary), opening a prefilled transfer. Gio's summary lists bonus months."]
    ] },
    { v: "3.100.4", items: [
      ["", "Accounts block no longer flickers", "Every background re-render (sync, rates, live events) morphed the fan cards and wiped their inline transform and the front class; the fan only repainted on the next animation frame, so for one frame all cards snapped flat on top of each other. morph() now keeps a fan card's inline style, front class and tabindex. Also calmer for iPhone Safari: no masks, filters or blend modes on the moving cards (back cards darken with a plain overlay via --dim) and a softer shadow under the front card."]
    ] },
    { v: "3.100.3", items: [
      ["", "No currency watermark on cards", "The large currency symbol drawn behind each account card is removed (acard-art::after content and its data-sym attribute)."]
    ] },
    { v: "3.100.2", items: [
      ["", "Every card a little different", "Account cards get a variant class v0 to v3: a shade within their type's color family and one of four patterns (rosette, engraved arcs, sunburst, fine diagonal lines; dot grid for e-wallets), with its own sheen angle. The n-th card of a type gets (n + type offset) mod 4, so two cards of the same type never match and the first card of each type differs too."]
    ] },
    { v: "3.100.1", items: [
      ["", "New accounts got only 2 categories", "If accounts existed before the first ensureDefaults (for example created before the first sync finished), the shortcut branch only set seeded: true. The old migrations then added just Parking, Personal care and Family support. That branch now seeds every default category when there are none and sets all migration flags. One-time repair (v3100): an account whose categories are all built-in ids and number 5 or fewer gets the missing built-ins back."],
      ["", "Account cards solid and designed", "The fan faded back cards with opacity, so they showed through the front card (a dark shape on it, Add account text bleeding through the Bank card mid-swipe). Back cards now stay opaque and only darken (brightness and saturation). Each card gets artwork by type: banknote rosette (cash), engraved arcs (bank, card), gold sunburst (savings), dot grid (e-wallet), a holographic sheen, a large currency-symbol watermark and a contactless mark on bank, card and e-wallet."]
    ] },
    { v: "3.100.0", items: [
      ["", "Ready-made categories", "missingDefaultCats(kind): built-in categories (DEFAULT_CATS) whose default id is gone and whose name (or translation) isn't already used. They show as dashed tiles with a + under More categories in step 2 of the add sheet (filtered by the search) and as chips in Settings → Categories. Tapping one puts it back with its default id, so its icon and any old entries in it come back; in the add sheet it is selected at once."]
    ] },
    { v: "3.99.2", items: [
      ["", "Balance after on Edit entry", "Editing an expense or income showed an empty pill under the amount: the Balance after line was hidden with the hidden attribute, but .tx-after's display: inline-flex overrode it. It now shows the account balance after the change, and [hidden] really hides it for loans. Editing a transfer also counted it twice in the From and To balances (6,809 → 6,309 for an existing 500 move); both editors now take the old entry out first (baseBal)."]
    ] },
    { v: "3.99.1", items: [
      ["", "Swipe actions redesigned and fixed", "Swiping a row left opened the Delete panel too narrow (its label was measured while hidden, so the width fell back to the minimum) and clipped the icon. Actions are now always laid out but invisible until used, so the width fits the label. Edit and Delete are rounded inset pills (icon over label, gradient, soft glow) that grow with the swipe; the row gets rounded edges and a shadow while it slides; a light buzz when it snaps open."]
    ] },
    { v: "3.99.0", items: [
      ["", "Glass pickers", "Every <select> with class input uses appearance: base-select where supported (Safari 27, Chrome 135+): glass picker with blur, rounded options, emerald check, chevron that turns. Account options (salary, goal, bill, default account) carry a currency tag (data-cur, drawn with ::before) and the balance on the right; older browsers keep the native picker and read 'Name · balance'."],
      ["", "Second look on the add sheet", "New entries only (not edits or balance fixes), expense and income. Repeat: same kind, account, amount and date, created in the last 24 h (and same category once one is picked) → amber line with Show it (opens that entry) and Add again. Unusual: expense at least 3x the category median of the last 180 days (4+ entries, repeating entries ignored) and above its biggest one → '7x your usual' with It's right. Never blocks saving."],
      ["", "Money flow in Insights", "New card before the spending calendar when money came in that month: income categories (top 3 + Other, plus loans paid back) flow into one bar, then out to plan groups (actual bucket amounts, savings transfers included), Lent, and Kept (gold) or From your balance (coral) when spending was higher. Tap a stream or label to dim the others and list its categories or entries."],
      ["", "Hold to confirm", "holdify(): 0.8 s press with a gold (coral for deletes) fill sweep and haptic ticks; a short tap shakes the button and says to hold. Used for full pay-back (Hold to settle), transfers worth 1,000 USD or more, and deleting an entry (trash in the sheet header), a loan entry, goal, bill, repeating entry, account or category. Replaces the tap-twice buttons there. Keyboard activation still works."],
      ["", "Day pills in Activity", "Day headers are sticky glass pills under the top bar while their day is on screen (day cards use overflow: clip so sticky works). They show income in green and spending in coral, or a No spending ring when there was none; today's pill has a gold edge. Rows ease in with a short stagger using sibling-index() (no motion with Reduce Motion)."]
    ] },
    { v: "3.98.5", items: [
      ["", "Activity search really fixed", "Root cause: after any background re-render (sync, rates, profile check) morph moves the new handlers onto the live search box, but their closure points to the new detached list, so typing filtered a list nobody sees. Typing, clear, Show more and endless scroll now call render(), which always updates the live screen; endless scroll observes the live Show more button (#act-more), so it works after a re-render too."]
    ] },
    { v: "3.98.4", items: [
      ["", "Clear button in Activity search", "An × appears inside the search box as soon as there is text; one tap empties it and shows all entries again, keyboard stays open. The browser's own clear icon is hidden so there is only one."]
    ] },
    { v: "3.98.3", items: [
      ["", "Error log, admin Errors tab and Activity search fix", "Admin has a new Errors tab (open and fixed, grouped by message, with count, people, devices, screen, version, file and line, and Mark fixed; the App errors light counts open ones; the old Growth errors card is gone). New app_errors table (insert-only for users, 30 per hour each, kept 90 days): crashes, unhandled promise errors, failed sync up or down, and Gio errors are sent with kind, scrubbed message (digits, quoted text and emails removed), file and line, screen, device and version, at most 20 per session and each once. The old tracker into app_events was dropped (its detail check rejected most messages, so nothing was recorded). Activity search now always follows what is in the box: iPhone Safari can put back the last typed text after a reload without an input event, which showed everything under a filled box. It also listens to search and change events. Privacy policy lists error reports."]
    ] },
    { v: "3.98.2", items: [
      ["", "Transfer screen redesigned", "The Moved tab is now Transfer (tab, + menu, hold menu, button reads Transfer $X). Step one shows a From card and a To card (account, balance now and after) with a gold swap button between them; tapping a card opens the account list. Different currencies: a Receives field with the rate sits under the cards (prefilled, editable), so transfers save in one step; Date and a Note chip (opens step two for the note) sit below. Tighter keypad on short screens so everything fits on iPhone SE."]
    ] },
    { v: "3.98.1", items: [
      ["", "Calendar before the receipt", "Insights: the spending calendar now comes before the month receipt."]
    ] },
    { v: "3.98.0", items: [
      ["", "Balance docks into the top bar", "Home: once the balance card scrolls under the header, a small dark pill with the gold balance and safe-to-spend per day fades in where the title was (tap to scroll back up). It shortens itself (no decimals, then compact, then drops the per-day chip) so it never covers the keys. Toggled by one rAF-throttled check on scroll. Where the browser has scroll-driven animations (Safari 26+, Chrome), the balance card also shrinks and fades as it leaves, in pure CSS; older browsers keep the card as before."],
      ["", "Month-end forecast", "New Home card under the plan tank. Solid emerald line: total account balance at the end of each day this month. Dashed gold line: from tomorrow to month end (or to the end of next month when fewer than 6 days are left), today's balance minus the usual daily spend plus scheduled items: active repeating entries, bills (paid or not, late ones counted tomorrow), salary waiting to be confirmed, loans with a due date (what the person owes you or you owe them) and entries dated in the future. Usual daily spend: expenses of the last 90 days without a rule and not matching a bill or repeating entry of the same category within 25%, divided by the days covered (min 7). Shows lowest point and date (gold, coral when below zero with a warning), the end balance and the change from today; labels the two biggest scheduled items. Plain SVG, memoized per data version and day."],
      ["", "Spending calendar", "Insights, under the month receipt: a Monday-first month grid. Each day is tinted gold to coral by spending (square-root scale, top capped at 1.25 x the 85th percentile so one rent day doesn't flatten the rest), no-spend days get an emerald ring, future days are faint, today has a gold outline. Tap a day to list its entries below (up to 8). Header counts no-spend days."],
      ["", "Account cards open into their screen", "Tapping an account card on Home morphs it into the account header on Activity with the View Transitions API (Safari 18+, Chrome); the rest of the page fades. The X on that header morphs it back into its card and restores the Home scroll position. Header and dock keep their place during the morph. Without the API or with reduced motion it just switches like before."],
      ["", "Save island", "Saving a new expense or income (not edits or transfers) shows a black panel that grows out of the top: category, amount, account and day, Undo, a bar with the category budget (or the month plan) before and after, and safe-to-spend per day before and after. Budget or plan warnings show in coral and stay 6 s, otherwise 4.2 s; touch keeps it open, swipe up or tap closes it. Undo deletes the entry, the repeating rule it created and restores a paid bill's next date. Budget alert toasts are skipped while it shows."],
      ["", "Fix: inline styles after redraw", "Redrawing a screen copied inline styles with setAttribute, which the page's CSP blocks, so changed bar heights or colors (for example after switching months in Insights) kept old values. They are now copied through the style object."]
    ] },
    { v: "3.97.1", items: [
      ["", "No more \"no ads\" promise; Gio speaks Lebanese", "Removed \"no ads\" from the in-app privacy sheet, the privacy policy and the store texts (EN, FR, AR), keeping \"your data is never sold\", so ads can be added later. The Play Ads answer note says to change it, the privacy policy and Data safety before an ads release. Gio (assistant v8) answers Lebanese and Arabizi with Lebanese words (shu, meen, kif, baddak, fik, hayda, kamen, taba3, eza), avoids Egyptian and Syrian ones, and introduces itself in two short lines with an example question."]
    ] },
    { v: "3.97.0", items: [
      ["", "Gio sees more and knows the whole app", "The summary sent with each question now adds the past 12 months (spent, came in, top 6 categories), this year so far, open loans per person (note, date, amount left, part paid), savings goals, monthly budgets, a few settings, and every entry from all time whose note, category, account or person matches words in the question (up to 40, with the count and net total). Limit raised to about 16,000 characters on both sides. The assistant function (v7) has a full app guide with exact steps for every page and setting, understands Lebanese and Arabizi and answers in the user's language and script, and says when something isn't in its summary. Privacy policy updated."]
    ] },
    { v: "3.96.3", items: [
      ["", "Old logo files now show the new logo", "Emails (sign-up, password, invites, monthly summary, release) load icons/icon-192.png, which still had the first logo, and older cached copies of the app load the -b and -w files. All old icon names (icon-192, icon-512, apple-touch-icon, icon-maskable and their -b and -w versions) now hold the coin logo, and the email code points to icon-192-c.png for its next deploy."]
    ] },
    { v: "3.96.2", items: [
      ["", "Tour remembers each tip", "A tour tip now counts as seen the moment it shows, saved in the synced settings (tourSeen, view and step title, up to 200), so closing the app, a reload or another device or profile never repeats it. Only unseen tips show; a page's tour is done when all its tips were seen. Show the tour again clears it. The old per-device flag still counts."]
    ] },
    { v: "3.96.1", items: [
      ["", "Sync blocked by the paid back field", "Since 3.94.0, sealing a loan entry put the pays placeholder on the uploaded row, and the table has no pays column, so the server refused it (PGRST204) and, as that error has no 5-character code or status, the whole outbox kept retrying and nothing synced. Secret fields without a column are now kept only inside the encrypted blob, and pays is read from the full local entry (clean() drops it before sealing). Waiting changes upload on the next sync."]
    ] },
    { v: "3.96.0", items: [
      ["", "Coin budget logo", "New app icon replacing the wallet: a gold coin with an emerald slice lifted out, on the dark emerald background. New file names (-c) so browsers and Android refresh it; the -w files are removed. Store icons and feature graphic regenerated."]
    ] },
    { v: "3.95.3", items: [
      ["", "Loan and its repayments in one card", "Each loan is one card: a status line (To collect or To repay, a percent for part payments, or Paid back with the date), the loan line, then every linked repayment as its own line (tap to edit, Change to move it), a progress bar and the paid back button. Cards are ordered by their latest activity. Repayments not linked to a loan show as their own card."],    ] },
    { v: "3.95.2", items: [

      ["", "Move a repayment to another loan", "A repayment row has Change: pick the loan it pays back, or Not a repayment to unlink it. An entry recorded in the other direction after an open loan, and not linked yet, offers This is a repayment of an earlier entry to link it, besides its own paid back button."]
    ] },
    { v: "3.95.1", items: [
      ["", "Loan history shows every entry", "The automatic matching of older repayments to the oldest loans is removed, and nothing is folded away: the person screen lists every entry as its own card in date order (loans, repayments with a Repayment for line, paid back badges, part payment progress). Only repayments the user marks are linked (pays field). Marking a loan as paid back first offers repayments already recorded in the other direction that aren't linked yet, so one can be linked instead of recording a second payment; or a new payment can be recorded. Settle everything is removed."]
    ] },
    { v: "3.95.0", items: [
      ["", "New wallet logo", "New app icon: an emerald wallet with a card peeking out and a gold coin clasp on the dark emerald background. New file names (icon-192-w, icon-512-w, apple-touch-icon-w, icon-maskable-w) so browsers and Android pick it up; the old -b files are removed. Store icons and the feature graphic were regenerated. On iPhone, an app already on the Home Screen keeps its old icon until it is removed and added again."]
    ] },
    { v: "3.94.0", items: [
      ["", "Paid back per loan, clearer Split wording, amount fit", "Loan entries carry an encrypted pays field (the id of the loan a repayment settles; no database change, also sent on shared links). A ledger matches repayments to loans: linked repayments first, then the rest to the oldest open loans, so older data is matched too. The person screen now lists Open loans (each with a Paid me back or I paid it back button, a progress bar for part payments and its payments with Undo) and a folded Paid back list, right under the actions. Paying back uses the amount screen with the open amount filled in, can move money into or out of an account, and supports part payments. Settle everything appears when more than one loan is open. Actions read Lend to NAME and Borrow from NAME; the edit screen says Money to and Money from. Wording: to collect and to repay replace owed to you and you owe on Home, Split, people tiles and the orbit; the Split card leads with To collect and To repay, says money to collect is not in your balance, and shows the net position below. The person hero explains the same. Add screen: the amount shrinks to fit the card and is capped at 10 digits (13 for LBP)."]
    ] },
    { v: "3.93.3", items: [
      ["", "Status bar follows the phone's Light or Dark", "On iPhone the Home Screen app reads the status bar color only when the page loads, so changing Light or Dark in the phone's settings left the old color above the header. When Appearance is Automatic and the phone's mode no longer matches the one the app loaded with, the app now reloads once as it comes back on screen (or right away if it is open), keeping the current tab. It waits while a sheet is open or a field is in use."]
    ] },
    { v: "3.93.2", items: [
      ["", "Status bar color and Get started progress", "The status bar color (theme-color) is now written by theme.js before any other tag, with the user's choice already applied, instead of static light and dark tags that were replaced later; iPhone reads the first value it sees, so the strip above the header kept the old color after switching Light or Dark. Header buttons no longer fade their background. Get started now shows each step as done (green check, Done) or to do, the next step marked Next, a 3-part progress bar and a count (1/3). It shows until all three are done or it is hidden, for up to 30 entries, instead of only when there are no entries. Steps: an account has an opening balance, an expense exists, the month has a plan."]
    ] },
    { v: "3.93.1", items: [
      ["", "Quieter updates", "A new version used to reload the app as soon as the new service worker took over, which happened every time the app came back to the screen after a release, so on a day with many releases it refreshed often. Now the update applies right away only in the first 6 seconds after opening, before any tap. Otherwise it waits until the app was away for 10 minutes or more, or is opened again later. Update checks run only after the app was away for a minute. The Gio logo now uses stable gradient ids, so re-renders no longer rebuild it and restart its twinkle."]
    ] },
    { v: "3.93.0", items: [
      ["", "Settings and admin redesign", "Settings: the profile card is now a tilting member card with a holographic sheen that follows the finger, and a Profiles strip at its foot (tap an avatar to switch, + to add). The separate switch card is gone. Quick toggles are four equal tiles. Every section is one panel of equal rows (tinted icon, title, value pill, chevron) under a small-caps title with a gold rule; the uneven gradient tile grids are gone. The Admin section is a dark gold panel and Account shows in red. Admin: Mission control hero with a gauge ring (active today over all users, with a faint arc for this week, and tick marks), three side stats (active today, this week, new this week), the 14-day opens chart in its own glass panel, a faint gold grid behind, and the status lights. Tabs have a sliding highlight. KPI tiles are equal height with tinted icons."]
    ] },
    { v: "3.92.0", items: [
      ["", "Profiles: several logins on one phone", "Up to 5 logins per device (wallet:profiles: uid, email, name, oauth flag). Switching parks the current Supabase session (the wallet-auth value) under wallet:sess:<uid>, stops auto refresh, writes the target's session back, sets lastUser and reloads, so there is no sign-out or password. Each profile keeps its own cache, encryption key and app lock (all under wallet:v1:<uid>:), so a locked profile still asks for its lock. Add a profile parks the current one and opens sign-in with a Back to button (works through Google and Microsoft redirects too). Removing a profile from the phone wipes its local data and revokes its session through a temporary non-persistent client. Signing out removes that profile and opens the next one. The push device id is now per profile (the first profile keeps the old id). Entry points: a Switch profile card under the Settings profile card, and a long press on the avatar."]
    ] },
    { v: "3.91.3", items: [
      ["", "Sideways swipes inside sheets", "The drag-down-to-close gesture on sheets grabbed any touch that drifted down a little and called preventDefault, which blocked horizontal scrolling of the note suggestions (and any sideways row in a sheet). It now locks direction first: it starts only after 8px of mostly vertical movement, and gives up when the move is mostly sideways. Touches on note suggestions never start it."]
    ] },
    { v: "3.91.2", items: [
      ["", "Swiping note suggestions", "Quick-note chips filled the note on pointerdown, so starting a sideways swipe on a chip picked it. A chip now applies on pointerup only when the finger moved under 8px and the row did not scroll; pointercancel (the browser taking over to scroll) cancels it. Keyboard focus is still kept, and Enter or Space on a focused chip still works."]
    ] },
    { v: "3.91.1", items: [
      ["", "Accounts higher on Home", "The accounts fan now comes right after the today tiles and any action cards, above the plan, bills and quick add. Recent and accounts are full width on wide screens instead of side by side."]
    ] },
    { v: "3.91.0", items: [
      ["", "Account cards as a fan", "Home accounts are now a fanned hand of cards around a pivot below the deck (rotate 7deg and shift 34% per step, depth scale, dimming and z-order). Horizontal drag with direction lock (vertical still scrolls), inertia and snap, arrow keys, a short vibration on snap. Tapping a side card brings it forward; tapping the front card opens its entries. The distribution bar dims every account except the front one, and the caption shows its share of your money with View entries. Focus is kept across renders (S.accFocus); the fan has its own stacking context so it never covers sheets. See all still switches to the grid."]
    ] },
    { v: "3.90.0", items: [
      ["", "Home ordered by importance", "Home is now built from named blocks appended in one priority list: balance card, get started (no entries yet), today tiles; then things that need action (budget alerts, payday, month-end or cash check, entries without a category, inbox, last month's summary); then the month (plan, coming up, quick add); then details (recent and accounts side by side on wide screens, money with others, goals, portfolio); setup prompts and teasers last. The duplicate Split & loans card at the bottom was removed, since Money with others shows the same people with Remind buttons."]
    ] },
    { v: "3.89.0", items: [
      ["", "Orbit card on Split", "The aurora card is replaced by a dark emerald card with gold hairlines. A canvas orbit puts you at the center (a gold diamond) and up to 9 people on three perspective rings, emerald for owed to you and rose for you owe, bead size by amount, depth sorting and light trails. It turns slowly; a horizontal drag spins it with inertia; tapping a bead shows the name and amount at the center with a dotted gold line. Pauses off screen and when the tab is hidden; reduced motion keeps it still. The rainbow mesh, the owed bar and the card tilt are gone."]
    ] },
    { v: "3.88.1", items: [
      ["", "Rounded Split card on iPhone", "Safari drops the rounded clip when a 3D-transformed card has blurred and blended children, so the aurora card showed square corners. It now clips with clip-path inset round 30px plus a WebKit mask."]
    ] },
    { v: "3.88.0", items: [
      ["", "Aurora card on Split", "The balance scale is replaced by an aurora glass card: a slowly drifting mesh of emerald, teal, violet, coral and gold under a dark sheen, 3D tilt with a glare that follows the finger (the same tilt as the balance card, and the mesh highlights move with it), net balance in large white type, a glowing owed vs owe bar and two frosted glass amounts. Actions moved below the card as light tiles. CSS only, no animation frames; reduced motion stops the drift."]
    ] },
    { v: "3.87.1", items: [
      ["", "No more null in split by item", "Before any price was typed, the Who pays what card was null and replaceChildren printed it as the word null. Empty parts are now filtered out."]
    ] },
    { v: "3.87.0", items: [
      ["", "Split scale and item split", "The green Split hero is replaced by a light card with drifting color blobs (dark navy in dark mode) and an SVG balance scale: green coins for what you are owed on the left, coral for what you owe on the right, stacks sized to the amounts with a drop-in animation; the beam tilts toward the heavier side with a spring, can be dragged and swings back, tap to wobble; requestAnimationFrame runs only while it moves, reduced motion keeps it still. Split by item: big scan button, people as colored face bubbles, items on a paper receipt with dotted leaders and per-item faces, tip chips (none, 10, 15, 20%) plus a custom amount, a dark Who pays what card with a colored bar, and a compact category picker."]
    ] },
    { v: "3.86.1", items: [
      ["", "New admin dashboard", "Command center card on top: total users with new this week, a live pulse with active today and this week, a 14-day app opens sparkline and health lights for the reminder timer, the push server and app errors, plus a refresh button. Four sticky tabs split the rest: Overview (6 KPI tiles, Announce this version and Send a notification as big actions, newest users), People (search by email, users sorted by last activity with a green ring when active in the last day, Admin and Blocked badges), Growth (usage and all insight cards) and Messages (send and history). Nothing removed."]
    ] },
    { v: "3.86.0", items: [
      ["", "Split and Settings redesign", "Split: emerald hero card (net with people in gold foil, avatar stack of the top 5 balances with green or coral rings, owed vs owe beam, two balance buttons that jump to People, three actions: Split a bill, Lend or borrow, By item); groups as a horizontal rail of colored cards (color from the name, member avatars, your balance, approvals badge, invites with Accept and Decline); people as a 2-column tile grid with a ring showing each person's share and a late badge; fresh users still get the intro. Settings: profile as a member card (entries, accounts, member since, sync status), quick switches with a mini toggle, Money and App sections as gradient tiles, the rest as lists with glossy icons, and a footer with the logo, version and policy links."]
    ] },
    { v: "3.85.0", items: [
      ["", "Multiple daily reminders", "push_subs gets extra_times (up to 3 HH:MM, checked by a constraint) and sent_slots (today's sent times). The cron sends one push per run for any due time within 3 hours that wasn't sent today; bill reminders still go only with the first time. Settings → Notifications lists the extra times (Also at) with remove buttons and Add another reminder; they are saved per device. send-reminder version 18."]
    ] },
    { v: "3.84.0", items: [
      ["", "Receipt images and Gio bar", "Receipts are drawn on a 1080 px canvas (paper with torn edges, brand, dotted lines, bars, totals, barcode) and shared as a PNG file through the share sheet, or downloaded when file sharing isn't available. Share receipt under the monthly receipt in Insights and in Year in review (which used to share text only). Gio chat keeps a sticky bar with a live sphere and status once the conversation starts; the sphere spins fast while Gio is thinking and on tap."]
    ] },
    { v: "3.83.0", items: [
      ["", "Notifications and Gio sphere", "Inbox grouped into Today, This week and Earlier with an icon per kind (gold for everyone, blue for split invites, green for personal), relative times, an unread dot, a ✕ per item and Clear all (tap twice) in the sheet header, and a caught-up empty state with a link to notification settings. Deleting hides the notification for that user only: ids are kept in the synced, encrypted settings (inboxHidden, pruned to ids still on the server, max 300), so broadcasts stay for everyone else and admin history is unchanged. Gio's consent and hello screens use the particle sphere (drag to spin, tap to pop) with the Gio logo in the middle, and a small fast-spinning sphere while Gio is thinking. Consent text now says names are sent and that the app does not save the chat."]
    ] },
    { v: "3.82.0", items: [
      ["", "Six new features", "Gio actions: the assistant prompt now answers add requests with one line ADD {type, amount, currency, category, account, person, note, date}; the function validates it and returns {action}. The phone matches names to its own categories, accounts and people (context now lists their names) and opens the entry sheet on the details step for review; nothing is saved without a tap. Split by item: people chips (existing or new name), item rows with per-item people, tax/service/tip shared in proportion, receipt scan uses the existing OCR plus a line-item parser; saves my part as an expense and each other part as a loan (loan_out from the paying account, shared links respected). Budget alerts: checked once per data change, flag per category per month at 80 and 100, toast in app and a system notification only when the page is hidden and permission is granted. Weekly cash count: Sunday and Monday card when cash accounts moved in the last 7 days, done per week. Repeating payments: expenses with the same note and category in at least two months within 15% and 6 days, not already a bill, memoized per data version, Make it a bill pre-fills the bill sheet. Year in review: receipt for any year with totals, top 8 categories, biggest and lightest month, average and most frequent note, Share. New Settings group Checks and alerts with three switches. Function version 5."]
    ] },
    { v: "3.81.1", items: [
      ["", "Number pad fixed", "The header buttons' .key styles (3.76) were global and squeezed the add screen's number pad into small circles. They are now scoped to the header. Placeholders and examples use neutral names (Alex, Sam, Ski trip) instead of real ones."]
    ] },
    { v: "3.81.0", items: [
      ["", "Worldwide defaults", "New users start in the currency of their device region (USD if unknown) with Cash, Bank account and Savings; lira cash and generator bills only appear when LBP is picked as the main currency. No brand names in the app or store listing: the Whish default and the old auto-added Whish account are gone, the e-wallet hint is generic, Generator & electricity is now Electricity & water for new users, and phone hints use an international example. Existing users keep their accounts and categories. Public pages, manifest and store texts and images say any currency."]
    ] },
    { v: "3.80.0", items: [
      ["", "Store readiness", "Public pages privacy.html, terms.html, delete-account.html and support.html (own legal.css and CSP), linked from the sign-in screen and the Privacy sheet. Privacy sheet now mentions usage events and Gio instead of saying there is no tracking. The service worker no longer caches other .html pages as the app shell. Manifest gets id, lang, dir, theme color, finance categories, five screenshots and an Ask Gio shortcut (#gio opens Gio). store/ has the listing texts in EN, FR and AR, Play data safety and form answers, PWABuilder steps for Android, Apple notes, icons, feature graphic and framed screenshots for Play (1080x1920) and the App Store (1290x2796)."]
    ] },
    { v: "3.79.0", items: [
      ["", "Month-end check", "Home card from the second-to-last day of a month until the 7th of the next (instead of the payday card when that one shows): asks if the money is still right. Sheet lists every account with its balance and a Fix button (opens Change balance), offers Move to savings (transfer from the fullest non-savings account to the first savings account, amount = month left over capped at that balance, or the balance), Everything is right, and Don't ask me every month. Done per month in local storage, Later snoozes for the day. Setting monthCheckOff (synced) under Entries and defaults, Month end. Patterns added for the month texts."]
    ] },
    { v: "3.78.3", items: [
      ["", "Bell count clipped", "The header keys share the .key class with the keypad, which sets overflow: hidden for the ripple, so the red count on the bell was cut by the round button. Header keys now have overflow visible and no ripple (they already shrink on tap)."]
    ] },
    { v: "3.78.2", items: [
      ["", "Announce text", "Announce this version skipped the first item, so a release with one item gave an empty \"New: .\" text. It now uses all items, or the item's own sentence when there is only one."]
    ] },
    { v: "3.78.1", items: [
      ["", "One-row header", "Title and controls back on one row (smaller header): title 25px (22px Arabic) never truncated, then Ask Gio pill, eye, bell, avatar at 40px. The keys row is a size container: when it has under 250px the pill collapses to the Gio logo only (Home, Split), otherwise it shows Ask Gio (Insights). Desktop title 30px."]
    ] },
    { v: "3.78.0", items: [
      ["", "Gio", "The assistant is now called Gio: header pill, sheet title, consent, hello, Insights card, tour and error texts; the system prompt says it is Gio. New gioMark() SVG logo (emerald rounded tile, gold coin ring, gold four-point spark, small white spark) with a slow twinkle, faster while thinking; reduced motion off. Fix for busy answers: Groq retired llama-3.3-70b-versatile (logs showed 404 model_not_found), so models are now openai/gpt-oss-120b, then gpt-oss-20b, then llama-3.1-8b-instant, with reasoning_effort low and include_reasoning false; empty replies are logged. Function version 4."]
    ] },
    { v: "3.77.0", items: [
      ["", "No mirroring in Arabic", "The page is always dir=ltr, so in Arabic every button, tab, swipe and card keeps the same place as in English (right-hand reach). Arabic text from h() is wrapped in <bdi dir=rtl> so words, numbers and punctuation read in the right order; inputs use unicode-bidi: plaintext. Removed the tab, lens, segment and swipe mirroring in JS and all [dir=rtl] CSS; text-align start/end became left/right. Arabic font and zero letter-spacing now keyed on html[lang=ar]; receipt uses the UI font for Arabic words."]
    ] },
    { v: "3.76.1", items: [
      ["", "Avatar on the right", "Header order is now Ask AI, eye, bell, then the avatar (Settings) at the end; mirrored in Arabic."]
    ] },
    { v: "3.76.0", items: [
      ["", "New header", "Header is now two rows: big page title on top, then avatar (Settings), an Ask AI pill with a slow emerald-gold border sheen, eye and bell. The header sticks at top: -46px so the title scrolls away and the controls row stays, title fades when scrolled, solid background when scrolled. Replaces the 3.75 dock. Eye turns dark when amounts are hidden. Desktop: pill capped at 460px, avatar hidden. Sheen off with reduced motion."]
    ] },
    { v: "3.75.0", items: [
      ["", "Top bar dock", "3.74 keys replaced by one emerald and gold dock (user picked it from 3 mockups): AI is a chat bubble with an AI tag, eye toggle, bell with badge, initial for Settings, gold dividers, RTL-aware. Portfolio button removed from the bar; when the Portfolio teaser was dismissed and there are no holdings, Home now shows a slim Portfolio row instead of nothing. Hover only on hover devices; Settings key hidden on desktop like before. Removed orb, coin, switch track, cog badge and bell ring."]
    ] },
    { v: "3.74.0", items: [
      ["", "Top bar keys", "Top bar rebuilt as separate keys instead of one glass pill: glowing conic orb behind the AI star, gold coin for Portfolio, privacy switch with eye knob (role=switch, aria-checked), bell that rings when there are unread items, avatar with the first letter of the name (or email) plus a small cog badge for Settings. Title shrinks to fit and truncates instead of overlapping; keys shrink at 430 px and 380 px, coin hidden under 350 px. New cog icon. Animations off with reduced motion."]
    ] },
    { v: "3.73.0", items: [
      ["", "AI assistant (Groq)", "AI assistant: new edge function assistant (own auth via getUser, CORS to the app origin, 30 questions per user per day via assistant_usage + assistant_take, max 8 messages of 1,200 chars, 25 s timeout, no logging of content) calling Groq llama-3.3-70b-versatile with a system prompt limited to the user's summary, no investment advice and prompt-injection guard. The phone builds the summary only when a question is asked (month totals incl. loans, last month, plan, categories with budgets, account balances, people balances, next 30 days bills, investments, last 25 entries); nothing is stored. First use shows a consent card. Entry points: the top-bar star (replaces the ? button; How it works and the tour are linked inside) and an Ask AI card in Insights. Needs the GROQ_API_KEY secret on Supabase, until then users see that the assistant isn't switched on yet. On phones 350px or narrower the Portfolio gem hides instead of the AI button."]
    ] },
    { v: "3.72.3", items: [
      ["", "Person history titles", "History entries without a note now read You gave NAME or NAME gave you as the title, with You gave/You got, the account and the date underneath, the same layout as entries with a note."]
    ] },
    { v: "3.72.2", items: [
      ["", "Pick the account when editing a loan entry", "Edit entry for a person now has Taken from / Put into with every account plus Don't move money. Choosing an account creates or moves the matching account entry; choosing Don't move money removes it. Lets users turn a starting balance into real money that came in."]
    ] },
    { v: "3.72.1", items: [
      ["", "Starting balances of people not counted", "A person's starting balance (debt that existed before they were added) was counted as money that came in or went out this month since 3.70. It is now left out of Spent, Came in and Left over; only real loans given or received during the month count."]
    ] },
    { v: "3.72.0", items: [
      ["", "Coming up card", "Home Coming up card moved right under the balance card (and payday card): totals due this week and in the next 30 days, the next 4 bills and repeating entries with a date badge (amber within 3 days, red when due or late), status, account, and a Pay button for bills. See all opens a 90 day list with the total and Add a bill. upcomingRules now uses the requested window for bills too (was fixed 10 days) and includes active repeating entries due today. The Never miss a bill teaser stays lower on Home."]
    ] },
    { v: "3.71.0", items: [
      ["", "View only shared loans", "Shared loans are view only by default: new column loan_links.view_only (default true for new links, existing links keep editing), insert policy on shared_entries now requires not view_only so members cannot add entries server side, and new RPC set_loan_view_only(token, on) for the owner. Owner sees whether the other person can only see or can also add, with a button to switch. Member side reads view_only, hides the give/get buttons, shows a view only note and excludes that person from the add screen loan list. Private link text explains it."]
    ] },
    { v: "3.70.0", items: [
      ["", "Two-way loans, editable entries, simpler wording, Home order", "Loans reworked: each person keeps a net balance that can switch sides (someone who owed you can end up being owed, and back), shown everywhere by its real side (hero, lists, totals, chips, reminders, WhatsApp texts, shared page). Person screen: two buttons I gave NAME and NAME gave me with no maximum; the add screen loan choices use the same words; activity rows read You gave NAME or NAME gave you; history rows show You gave/You got with arrows. Tapping a history entry (not for linked shared people) opens Edit entry: switch gave/got, change amount, note and date, or delete; the matching account entry is updated or deleted too. Loans saved with Don't move money now also count in month Spent and Came in. Wording: Lend or borrow renamed Money with a person. Home: Money with others moved below the tiles and plan, and restyled as a neutral card with green and red accented totals so it no longer sits as a second green block under the balance card."]
    ] },
    { v: "3.69.1", items: [
      ["", "Loans flagged", "Loan amounts are marked: a blue LOAN tag on the loan lines in month sheets, on the receipt and on every loan entry row, and the Insights Spent and Came in tiles say incl. $X loans. Fixed the receipt getting wider than the paper when a line has a tag."]
    ] },
    { v: "3.69.0", items: [
      ["", "Loans in month totals", "Month totals now include loans: loan_out (lent, paid back to someone, paid for a shared group) adds to Spent under a virtual category Lent & paid for others (blue); loan_in (borrowed, paid back to you, received from a group) adds to Came in under Borrowed & paid back to you (teal). Affects Insights tiles and month sheets, the receipt (tapping the loan line opens Split), Home Spent tiles, the plan tank and reports. Loans are not added to plan buckets or category budgets, and transfers are still not counted."]
    ] },
    { v: "3.68.0", items: [
      ["", "Insights tile details", "Insights tiles Spent, Came in and Left over/Overspent are now buttons opening a month sheet: summary card with total and entry count, breakdown by category (spent) or by source (came in) with bars and shares, then every entry of that kind for the month (tap to edit). Left over shows a came in vs spent split (each half opens its own sheet) and all income and expense entries."]
    ] },
    { v: "3.67.0", items: [
      ["", "Receipt in Insights, Arabic fixes", "Insights: coin stacks removed; the Where it went list is replaced by a printed receipt card (printer slot, paper slides out in steps when it scrolls into view, zigzag tear edge, monospace lines with dotted leaders, per category amount, number of entries and share bar, total spent, came in, left over or overspent, barcode). Tapping a line opens Activity filtered to that category; the empty month shows a plain message. Arabic: total balance label no longer sits under the card chip; people rows now translate Owes you / You owe and since. The 3.66 What's new entry for coins was removed."]
    ] },
    { v: "3.66.1", items: [
      ["", "Accounts open as cards", "The accounts section always opens as swipeable cards. See all now lasts only until the app is closed or reloaded instead of being remembered on the device."]
    ] },
    { v: "3.66.0", items: [
      ["", "Coin stacks", "Insights: spending dial replaced by coin stacks (canvas): top 6 categories plus Everything else, each a stack of gold coins (up to 14, height scaled to the biggest) with a category-colored edge band; coins fall in with gravity and a small bounce when the card scrolls into view; slide a finger across to select a stack (glow and light haptic where supported), tap a stack to re-drop its coins; the line below shows category, amount and share. The 3.65 What's new entry for the dial was removed."]
    ] },
    { v: "3.65.0", items: [
      ["", "Spending dial and accounts grid", "Insights: spending bubbles replaced by a vault-style spending dial (canvas): category segments sized by spending (top 9 plus Everything else), gold tick ring and pointer, drag to turn with inertia, snaps to the segment under the pointer, tap a segment to spin to it; the center shows the category, amount and share. Accounts: See all / Show as cards toggle (remembered per device) switches the carousel to a 2-column grid (3 on wide screens)."]
    ] },
    { v: "3.64.0", items: [
      ["", "Accounts cards, liquid plan, spending bubbles", "Accounts section rebuilt: header with count and total, a distribution bar of positive balances by account kind, then a horizontal snap carousel of bank-card shaped account cards (kind materials: emerald cash, blue bank with chip, titanium card with chip, coral e-wallet, gold savings; balance, converted value, name and currency tag; side cards shrink, tilt and fade as you swipe), ending with a dashed Add account card. Home month plan card is now a liquid tank (canvas waves at the percent used, green, amber at 80%, red when over) that sloshes when you drag across it; a drag no longer opens the plan. Money planet removed from Home and Insights; Insights gets spending bubbles: up to 12 categories as physics circles sized by amount, draggable and flickable, tap one to show name, amount and share. Animations pause off screen and in the background."]
    ] },
    { v: "3.63.0", items: [
      ["", "Planet, portfolio cost, owe chip, Arabic title", "Money planet: interactive particle globe on Home (after the tiles) and Insights (after the summary button) with bands colored by this month's spending per category (up to 14), drag to spin with inertia, legend of the top 3 (Home) or 5 (Insights); tapping the Home card opens Insights, a swipe does not. Portfolio: total \"You paid\" on the gold card, a You paid → Worth now block in the Portfolio sheet (only holdings with a purchase price, with a note when some have none), and Paid → Now under each holding. Balance card: added a \"you owe\" chip next to \"owed to you\" (the total balance itself only counts money in accounts; lent and borrowed money moved through an account are already reflected there). Arabic: app title shows ميزانية وتقسيم on one line; total balance label no longer hides under the card chip. Fixed: canvas globes lost their size after a re-render."]
    ] },
    { v: "3.62.0", items: [
      ["", "Two-step add flow", "Add sheet rebuilt as two steps. Step 1: type tabs, money card with the amount, balance or balance after, account and date chips, and a large number pad at thumb height. The button reads Choose category (or Choose who for loans, Next for moves) in gold; it reads Save directly when everything is already set (preset category from Quick add, editing an entry, or a move between same-currency accounts). A chip on the card shows the picked category and opens step 2. Step 2: a summary bar with the amount, account and date (tap to go back), a search field when there are more than 9 categories, every category as a 4-column tile grid sorted by use (selected tile fills with its color and shows a check), then the note with quick-note chips, receipt camera and Every month. Picking a category that needs a note opens the keyboard on the note right away and the grid collapses to the chosen tile; otherwise the Save button pulses. Steps slide left and right. The 3.58 single-screen layout and the 3.61 note-mode hiding of the pad are replaced by this flow."]
    ] },
    { v: "3.61.1", items: [
      ["", "Category renamed", "\"Haircut & personal care\" renamed to \"Personal care\" for new users, and once for existing users whose category still has the old name (a name they changed themselves is kept). The 3.59 What's new note now says Personal care."]
    ] },
    { v: "3.61.0", items: [
      ["", "Note typing and keyboard fit", "Note typing on iPhone: the open sheet now resizes to the visible area above the keyboard (visualViewport height and offset), so the header stays in place, there is no empty gap and the Save button sits right above the keyboard. Removed the scroll-into-view jump; the sheet scrolls to the top instead. While typing, the note field glows and up to 8 most used notes for the chosen category (or the entry type if none is chosen) from the last 90 days show as tappable chips; tapping keeps the keyboard open. The same keyboard fit applies to every sheet with a text field."]
    ] },
    { v: "3.60.0", items: [
      ["", "Add screen fit fixes", "While the note field has focus, the number pad, balance line, account and date chips and the Every month chip hide and the amount shrinks to a slim bar, so the phone keyboard never covers anything; the note scrolls to the middle. Tapping the amount bar closes the keyboard. Number pad is no longer sticky, so it can not cover the note or categories. On short screens (iPhone SE size) the layout tightens so every field is fully visible without scrolling."]
    ] },
    { v: "3.59.0", items: [
      ["", "New category", "\"Haircut & personal care\" (wants, purple, scissors icon) added for new users and, once, for existing users after Health unless they already have a similar category (hair, barber, salon, beauty, personal care). No note required by default. Custom categories with those words also get the scissors icon."]
    ] },
    { v: "3.58.0", items: [
      ["", "Add screen redesign", "Amount, account and date now sit on an emerald money card with guilloche and a light sweep. The amount is larger and tinted by type (rose for spent with a minus, mint for received with a plus, gold for moves, blue for loans). New live line shows the account balance, then the balance after the entry while typing (red if it goes below zero); hidden when editing or for loans. Categories are one horizontal swipeable row of pills sorted by use; More still opens the full grid. Note field is a pill. Number pad keys have no boxes, bigger digits and a soft press highlight. Save button is dashed until an amount is typed. Sheet scrollbars hidden everywhere. Everything fits on one screen on a normal iPhone."]
    ] },
    { v: "3.57.0", items: [
      ["", "Morphing + and gold card revert", "Gold card put back to the 3.55 look (no hologram, no coin center, no brushed layer). The 3.56 What's new note was removed. + button is now a morphing blob: organic shape that changes every 6 seconds, rotating emerald and gold gradient with a glossy highlight, a blurred glow that morphs the other way behind it, a jelly squash and stretch on tap and the plus turns 90 degrees while pressed."]
    ] },
    { v: "3.56.0", items: [
      ["", "Gold card and + coin", "Gold card: richer multi-stop metal with two light bands, brushed texture layer, double beveled frame, engraved text (light and dark edge), recessed chips and legend, gold coin with a milled edge at the center of the ring, a rainbow hologram sticker that slowly shifts, stronger moving shine and a glare that follows the finger. + button: emerald coin face with a reeded gold rim that slowly turns, a rotating emerald-and-gold aura, a light glint every few seconds, an engraved gold plus, and a 3D coin flip on tap. The + no longer gets the tap ripple."]
    ] },
    { v: "3.55.0", items: [
      ["", "Wallet stack", "When the user has investments, Home shows the balance card and the Portfolio as a stacked wallet: the back card peeks above the front one with its total and change, and tapping it swaps them with a spring animation. Portfolio card, empty Portfolio teaser and the Portfolio sheet header restyled as brushed gold plate with dark text, darker ring and legend colors for contrast. The \"invested\" chip was removed from the balance card since the gold card shows it. Trend line now ends before the card corner so today's dot is never cut off."]
    ] },
    { v: "3.54.0", items: [
      ["", "Home balance card", "30-day balance trend on the total balance card, rebuilt backwards from today's total using every entry (income, spending, loans and transfers, converted to the main currency), drawn as a glowing emerald-to-gold line with a pulsing dot for today. Change over 30 days shown under the total. Scrub the line to see the date and balance of any day. Tap the card to flip it in 3D: the back has a magnetic stripe, this month's spent, received and safe to spend per day, and the user name. Hidden amounts disable scrubbing."]
    ] },
    { v: "3.53.0", items: [
      ["", "Interactive layer (inmind.ai style)", "Canvas particle globe in gold and emerald (drag to spin with inertia, gentle breathing wave) on the sign-in hero, the unlock screen behind the logo and the empty Portfolio card. It pauses off screen, in the background and with reduce motion. 3D tilt with a light glare that follows the finger on the balance card, Portfolio card, Portfolio sheet and sign-in card. Count-up animation on the total balance and Portfolio totals when the value changes. Cards below the fold rise in as you scroll. Light ripple on buttons, keypad keys, settings tiles and the + button. Sign-in card bars recolored to emerald and gold."]
    ] },
    { v: "3.52.0", items: [
      ["", "Money theme", "Palette moved from navy and violet to emerald vault green and gold in both themes. Gold card chip and guilloche banknote pattern on the balance card, gold-foil totals on the balance and Portfolio, gold Portfolio buttons and labels, gold ring around the + button, gold settings avatar and sheet handles, green-and-gold suggestion cards and background glow. Status bar colors updated to match."]
    ] },
    { v: "3.51.0", items: [
      ["", "Unified futuristic design", "New cool palette for both themes (ice-white and deep navy-black), aurora background, deep-space surface shared by the total balance, Portfolio, Split banner and login, mint-to-ice gradient for every main button and the + button, one style for all suggestion cards (salary, split, bills, payday, your part), luminous card edges, neon focus rings and switches, gradient amounts in the add screen."]
    ] },
    { v: "3.50.0", items: [
      ["", "Portfolio redesign", "Gem button in the top bar opens a full-height Portfolio screen: deep-space hero with grid, sweep light, live pulse, total in a gradient, all-time and today's change, allocation ring with asset count, legend per type, grouped holdings, refresh button and an Add button. Home shows the same style as a card under the total balance (or a teaser when empty). Top bar tightened so 5 buttons fit from 320 px."]
    ] },
    { v: "3.49.0", items: [
      ["", "Investments", "Holdings live inside the encrypted settings (up to 60): gold with karat and grams/ounces/kilos, silver, 20 top coins, any Yahoo ticker, or a manual value. New edge function prices (signed-in users only) pulls gold-api.com, CoinGecko and Yahoo Finance, cached 10 minutes in price_cache. Home card with total, gain since purchase and daily change; hero chip; + More and Settings → Money entry points."]
    ] },
    { v: "3.48.0", items: [
      ["", "New logo", "B mark (white bar, white and gold half-coins) on the green gradient for the Home Screen icon, Android adaptive icon, browser tab, login, side bar, notifications and emails. The header reads Budget in ink and Split in the brand color."]
    ] },
    { v: "3.47.3", items: [
      ["", "No more −$0", "Amounts that round to zero (tiny leftovers from exchange rates) show as $0 instead of −$0."]
    ] },
    { v: "3.47.2", items: [
      ["", "Blank icon on new entries", "Each entry row now has its own identity, so a new entry is drawn fresh instead of repainting the old top row (iPhone sometimes lost the color doing that)."],
      ["", "No note for salary", "Salary never asks for a note, and a balance change only asks where the money came from when the category doesn't already say it."]
    ] },
    { v: "3.47.1", items: [
      ["", "Lighter on the phone's graphics chip", "Removed blur effects from things that scroll (search, month picker, top bar shadow, buttons), sheets open in 0.3 s instead of 0.42 s, bar charts animate faster, and Activity only draws the day cards on screen."]
    ] },
    { v: "3.47.0", items: [
      ["", "Top bar follows the theme natively", "Same setup as Ishtirak: two theme colors (light and dark) so iPhone switches the top bar by itself with Match my phone. The chosen theme is applied before the first paint. Forcing Light or Dark only reloads when the look really changes."],
      ["", "Faster everywhere", "Dates and amounts reuse cached formatters, today's date is cached, Activity shows 50 entries first and loads more as you scroll, screen transitions are shorter. With 3,000 entries on a phone-speed CPU: boot about 60 ms, tab switches about 40% faster."]
    ] },
    { v: "3.46.2", items: [
      ["", "Top bar follows the theme", "The status bar area at the top now switches with Light or Dark right away."]
    ] },
    { v: "3.46.1", items: [
      ["", "Parking category", "New spending category Parking (Needs, no note needed), added for new and existing users."]
    ] },
    { v: "3.46.0", items: [
      ["", "Notes only where they help", "Note required now skips everyday categories (Groceries, Rent & home, Bills, Generator, Fuel, Subscriptions, Salary, Loan repayments). Users change the list in Settings → Entries and defaults."]
    ] },
    { v: "3.45.3", items: [
      ["", "Bill in the + screen", "Tap + → More → A bill to pay every month."]
    ] },
    { v: "3.45.2", items: [
      ["", "Add a bill from the + button", "Hold the + button and pick Bill. Useful after closing the Never miss a bill card."]
    ] },
    { v: "3.45.1", items: [
      ["", "Clear who pays whom", "Each member sees “Your part” at the top (You pay Alex $40 / Sam pays you $130) with an I paid button. The list reads in plain words and has a Share button to send it to the group chat."]
    ] },
    { v: "3.45.0", items: [
      ["", "Group totals", "Each group now shows a Totals card: what each person paid, their share, and whether they get money back or owe, plus the total spent together."]
    ] },
    { v: "3.44.2", items: [
      ["", "Any currency for split groups", "New groups could only use currencies you already had (USD and LBP). Now the picker shows your currencies first, then every supported currency."]
    ] },
    { v: "3.44.1", items: [
      ["", "Better salary suggestion", "The suggestion now uses your Plan income first and never picks a Savings account; the card says Suggested so it's clear it's a guess."]
    ] },
    { v: "3.44.0", items: [
      ["", "Salary in one tap", "New salary sheet with the amount, account and payday already filled (from your last salary, the Plan income, or your bank account). Reachable from a Home suggestion, the Plan income card, and Settings → Repeating and bills. It still asks on payday before adding."]
    ] },
    { v: "3.43.1", items: [
      ["", "Plan income list fixed", "The list of monthly income changes in Plan was squeezed into columns with overlapping text. It's one clean row per change again."]
    ] },
    { v: "3.43.0", items: [
      ["", "Settings redesign", "Profile card with sync status, search across every setting, 4 quick switches (App lock, Daily reminder, Hide amounts, Note required), colored sections: Money, App, Privacy and data, Help, Account."],
      ["", "Swipe back and back button", "Sub-pages slide in, swipe from the left edge (right in Arabic) to go back; Android back button and browser back work too."],
      ["", "New: Appearance, Defaults, Advanced", "Light/Dark/Automatic theme, start with amounts hidden, default pay-from account, check for updates, refresh the app, reload from server, diagnostics with copy (no amounts or notes)."]
    ] },
    { v: "3.41.0", items: [
      ["", "Hidden: salary confirmation on payday", "Picking Salary under Received turns on Every month by itself. On each payday, Home asks “Did your salary come in?” (Yes, Other amount, Not yet) and only adds it after a yes. Not shown in What's new."],
    ] },
    { v: "3.42.2", items: [
      ["", "Back Tap wording", "Setup texts no longer say double-tap; users pick Double or Triple Tap themselves."]
    ] },
    { v: "3.42.1", items: [
      ["", "Shortcut link opens in Safari", "From the installed app, the Shortcut link now opens in Safari instead of the in-app browser, which showed a white page."]
    ] },
    { v: "3.42.0", items: [
      ["", "Shortcut setup button works", "The blue Add Shortcut picture in the setup guide now opens the Shortcut too."],
      ["", "Hidden: pay back negative accounts", "After a salary is confirmed, if any account is below zero (cards first), the app asks to pay them back from the salary account. The user picks which ones; each is saved as a transfer."]
    ] }
  ];
  const CHANGES = [
    { v: "3.141.0", items: [
      ["gem", "A clearer Portfolio", "Each kind of investment has its own color, with what it's worth and what you gained. Tap one to see what's inside."]
    ] },
    { v: "3.140.0", items: [
      ["coin", "Your gold, piece by piece", "Choose a lira, an ounce, a bar or jewelry and the weight and karat fill in. Add the brand, how many you have, where you keep them and the receipt. Silver, crypto and stocks have more details too."]
    ] },
    { v: "3.139.0", items: [
      ["star", "A new start screen", "Choosing your language, signing in and unlocking the app now have a new look with your ring."]
    ] },
    { v: "3.138.0", items: [
      ["star", "A new app icon", "One ring in two parts, like your budget and what you split. On iPhone, remove the app from your Home Screen and add it again to see it."]
    ] },
    { v: "3.137.0", items: [
      ["star", "Every window redesigned", "Bills, goals, accounts, categories, salary, summaries and more now have a colored top, big numbers and cleaner forms. Coming up shows what you will pay each month."]
    ] },
    { v: "3.136.0", items: [
      ["people", "Shared, made simple", "Everyone now has a card: swipe between people and groups. Record a payment on the card, and the app works out which loan it pays back. Sharing, WhatsApp and editing are under the three dots."]
    ] },
    { v: "3.135.0", items: [
      ["cal", "Months that start on payday", "Count from paycheck to paycheck instead of from the 1st. Home, Insights, Plan and budgets all follow. Turn it on in Settings → Money → When your month starts."]
    ] },
    { v: "3.134.0", items: [
      ["plan", "Plan is now a tab", "Plan has its own tab, with your budgets, goals and bills in one place. Insights is right next to it: tap Insights at the top."]
    ] },
    { v: "3.133.0", items: [
      ["home", "A new Home", "Home can now start with an answer: how your month is going, where you'll end it and what's next. Pick New or Classic, and switch anytime in Settings → App."]
    ] },
    { v: "3.132.0", items: [
      ["star", "A new Gio", "Gio now opens with your money at a glance: what you can spend, what you spent, who owes you and your next bill. Tap a line to ask about it. Say “coffee 5 dollars” and add it right in the chat."]
    ] },
    { v: "3.131.0", items: [
      ["user", "A calmer top bar", "Only your profile and Gio stay at the top. The eye sits next to your balance, the bell appears when something is new, and your profile opens notifications, settings and your other profiles."]
    ] },
    { v: "3.130.0", items: [
      ["plan", "A new Plan screen", "Your plan now starts with the amount and your split, and each group is a colored tile that shows what's left. Tap the amount to change it, or a tile to see its categories."]
    ] },
    { v: "3.129.0", items: [
      ["plus", "A new + button", "The + is now a card in your wallet, in the color of the screen you're on. The edge of the pocket fills as you spend this month's budget: blue on track, amber when you spend fast, red when you are over."]
    ] },
    { v: "3.128.0", items: [
      ["people", "New look for people and loans", "Each person's screen now uses their own color, with Lend and Borrow at the top. Settled loans take one row: tap it to see or change the details."]
    ] },
    { v: "3.127.0", items: [
      ["tag", "Subcategories", "Split a category into smaller ones, like Groceries into Supermarket and Bakery. Pick a category when you add an entry, then tap + Subcategory. Insights shows how each category splits."]
    ] },
    { v: "3.126.0", items: [
      ["plus", "Meet Lumi", "The + button is now Lumi, a little glass friend. Its glowing + opens into eyes that look around, and its color follows your month: blue on track, amber when you spend fast, red when you are over."]
    ] },
    { v: "3.125.0", items: [
      ["gear", "Settings, rebuilt", "Settings now has five tabs: You, Money, App, Safety and Help. Change your theme, language and alerts right there, with fewer taps."]
    ] },
    { v: "3.124.0", items: [
      ["star", "A new Insights page", "Your month now fits on one screen in colorful tiles: money flow, per day, biggest expense, 6 months, net worth and top categories. Tap a tile to see the full chart."]
    ] },
    { v: "3.123.0", items: [
      ["star", "New look for lists", "Every transaction and loan is now its own card, with the amount in a colored pill, so lists are easier to scan."]
    ] },
    { v: "3.121.0", items: [
      ["star", "Every screen in color", "Each tab now has its own color at the top: blue Home, violet Activity, orange Insights, gold Plan, pink Shared and slate Settings."]
    ] },
    { v: "3.120.0", items: [
      ["plus", "Add entries in color", "The Add screen now takes the color of what you add: red when you spend, green when you receive, blue for moves, violet for loans."]
    ] },
    { v: "3.119.0", items: [
      ["people", "Photos for people", "Give anyone in Shared their photo: tap the camera in Look. It's encrypted on your phone before it syncs."]
    ] },
    { v: "3.118.0", items: [
      ["chart", "A new look for investments", "Adding an investment now shows its value big, in the color of what you add, with your accounts and their balances to pick from."]
    ] },
    { v: "3.117.0", items: [
      ["chart", "Investment fees, worked out for you", "When you add or scan an investment, type the amount that left your account. The fee is saved on its own, and your portfolio shows your gain after fees."]
    ] },
    { v: "3.115.0", items: [
      ["chart", "Say where the money came from", "When you add or scan an investment, pick the account you paid from. It comes out of that account, doesn't count as spending, and counts as saving in your Plan."]
    ] },
    { v: "3.114.0", items: [
      ["chart", "Add investments faster", "Scan a screenshot of your broker's positions and add them all in one tap, or type the amount you invested and we work out the shares."]
    ] },
    { v: "3.113.0", items: [
      ["work", "Salary, easier to reach", "In the days before payday, Home shows your salary with Got paid: pick the day and the amount, more or less than usual. Set it up in Settings → Salary."]
    ] },
    { v: "3.110.0", items: [
      ["people", "Notes and looks for people", "Add what a loan is for when you add someone. Change anyone's color and emoji in their Details."]
    ] },
    { v: "3.109.0", items: [
      ["people", "A new look for Shared", "Split is now called Shared. People you're even with move to a Settled row at the bottom. Adding someone shows their card as you type: pick a color and an emoji."]
    ] },
    { v: "3.108.0", items: [
      ["coin", "Change back with the number pad", "Tap a change box and type on the same number pad as the amount. Tap the amount to go back to it."]
    ] },
    { v: "3.106.0", items: [
      ["coin", "Change back, in dollars and lira", "Paid with a $100 and got dollars and lira back? Tap the coin next to the date, type what came back in each currency. Only the real cost counts as spent, and the change lands in your cash."]
    ] },
    { v: "3.105.0", items: [
      ["work", "Salary came early? One tap", "Got paid before payday? Tap Got it today in Plan, or just add it with +. The app asks if it's your salary, and payday won't add it twice."]
    ] },
    { v: "3.104.0", items: [
      ["chart", "Where you stand this month", "The line on your Home card is now a ring: it shows where you are today between your lowest and highest point of the last 30 days, with both next to it. Switch it between your money, your investments and both. Your investments' history builds up day by day from now on."],
    ] },
    { v: "3.103.0", items: [
      ["card", "One card for everything you own", "Home now shows all your money and investments on one card: the total, how it splits, and your money over the last 30 days. Tap Money to see your accounts or Investments to open your portfolio."],
      ["bolt", "Faster and smoother", "Animations that kept running in the background now play once and rest, so the app stays quicker and easier on your battery."]
    ] },
    { v: "3.102.0", items: [
      ["note", "A new way to add", "Everything is on one screen now. Your categories stay right above the number pad, so you can switch to another one with a single tap at any time. The amount floats over a glow that takes the color of the category you picked."],
      ["tag", "Notes, the clear way", "Choose which categories ask for a note right in Categories: a green Note switch on each one means a note is asked."]
    ] },
    { v: "3.101.0", items: [
      ["piggy", "Goals that know your bonus months", "Mark the months you get more pay, like a bonus, and a goal's plan asks you to save more in them. Each goal shows a forecast and whether you're on track this month, and after payday it offers to move this month's savings in one tap."]
    ] },
    { v: "3.100.1", items: [
      ["card", "New look for your account cards", "Each kind of account now has its own card design, and the cards behind no longer show through the one in front."]
    ] },
    { v: "3.100.0", items: [
      ["tag", "Pick from ready-made categories", "When you add an entry, built-in categories you don't have yet appear under More categories. Tap one to add it and use it right away. They're also in Settings → Categories."]
    ] },
    { v: "3.99.0", items: [
      ["chart", "Money flow", "Insights shows where this month's money went: from what came in to your needs, wants and savings, and what you kept. Tap a stream to see what's in it."],
      ["warn", "A second look before you save", "If an entry looks like one you just added, or is much bigger than usual for its category, a small note asks before you save it twice."],
      ["check", "Hold to confirm", "Settling up, deleting and big transfers now happen when you hold the button, so a stray tap never removes anything."],
      ["cal", "Cleaner lists", "In Activity each day's total stays at the top as you scroll, and pickers like Paid from show your accounts with their balance."]
    ] },
    { v: "3.98.2", items: [
      ["swap", "Clearer transfers", "Moving money between your accounts now looks like a bank transfer: From and To cards with both balances before and after, a button to swap them, and what the other account receives when the currency is different."]
    ] },
    { v: "3.98.0", items: [
      ["chart", "Forecast to month end", "A line on Home shows where your balance is heading until the end of the month, from your usual spending, bills, repeating entries and loans due. It marks your lowest point and warns you before you go below zero."],
      ["cal", "Spending calendar in Insights", "Each day glows from gold to coral by how much you spent, and days with no spending get a green ring. Tap a day to see its entries."],
      ["check", "See what each entry does", "After you save, a small panel at the top shows how much of the budget is now used and your new safe-to-spend for today, with Undo. Scroll down on Home and your balance stays in the top bar."]
    ] },
    { v: "3.97.0", items: [
      ["bubble", "Gio knows more", "Ask Gio about any month of the past year, any expense by name (like \"fuel\" or \"coffee\"), who still owes you what, or how to do anything in the app. Write in English, French, Arabic, or Lebanese in English letters."]
    ] },
    { v: "3.96.0", items: [
      ["coin", "A refreshed logo", "BudgetSplit's logo is now a coin with a slice set aside, like your budget. On iPhone, remove the app from your Home Screen and add it again to see it."]
    ] },
    { v: "3.95.0", items: [
      ["cash", "A new logo", "BudgetSplit has a new wallet logo. On iPhone, remove the app from your Home Screen and add it again to see the new icon."]
    ] },
    { v: "3.94.0", items: [
      ["check", "Mark loans as paid back", "Each loan now has its own Paid back button. Paid loans move to their own list, and part payments show how much is left."],
      ["people", "Clearer Split", "Split now shows what you have to collect and what you have to repay, and that money to collect isn't in your balance yet."]
    ] },
    { v: "3.93.0", items: [
      ["gear", "A new Settings page", "Settings is cleaner and easier to scan, with your profiles right on your card."]
    ] },
    { v: "3.92.0", items: [
      ["user", "Switch between logins", "Add a second login and switch between them without signing out. Find it under your profile in Settings, or press and hold your avatar."]
    ] },
    { v: "3.91.0", items: [
      ["card", "Your accounts as a hand of cards", "Swipe through your accounts like cards fanned in your hand. The front card shows how much of your money it holds."]
    ] },
    { v: "3.90.0", items: [
      ["home", "A clearer home page", "Home now goes from what matters most to what matters least: your balance and today first, then anything that needs you, then your month, then the details."]
    ] },
    { v: "3.89.0", items: [
      ["people", "Your people in orbit", "The Split card now shows everyone you share money with circling around you. Spin it with your finger and tap a person to see their balance."]
    ] },
    { v: "3.88.0", items: [
      ["people", "A colorful balance card", "Split now opens with a vivid card of shifting colors. Move your finger on it and the light follows."]
    ] },
    { v: "3.87.0", items: [
      ["note", "A better split by item", "Tap faces to pick who had what, choose a tip in one tap, and see who pays what on a colored bar."]
    ] },
    { v: "3.86.0", items: [
      ["people", "A new Split page", "Your balance with people on one card, a bar that shows who owes more, colorful group cards and a tile for each person."],
      ["gear", "A new Settings page", "Your profile card, quick switches, and big colorful tiles for everything you use most."]
    ] },
    { v: "3.85.0", items: [
      ["bell", "Several reminders a day", "Add up to 4 daily reminders, for example after lunch and before bed, in Settings → Notifications."]
    ] },
    { v: "3.84.0", items: [
      ["share", "Share your receipt", "Your monthly receipt and your year in review are now shared as a real receipt image, ready to send."]
    ] },
    { v: "3.83.0", items: [
      ["bell", "Cleaner notifications", "Notifications are grouped by day with clear icons. Delete one with ✕, or clear them all at once. And Gio now has its own sphere you can spin."]
    ] },
    { v: "3.82.0", items: [
      ["star", "Tell Gio to add it", "Type “coffee 5 dollars” or “I gave Alex 50” to Gio. It fills in the entry for you to check and save."],
      ["note", "Split a receipt by item", "In Split, scan or type a receipt, tap who had what, and tax and tip are shared fairly. Everyone's part is saved as a loan."],
      ["bell", "Budget alerts", "When a category reaches 80% or 100% of its budget, the app tells you."],
      ["cash", "Weekly cash count", "Every Sunday, a 10-second check that your cash in the app matches your pocket."],
      ["repeat", "Repeating payments", "Insights spots payments that come back every month and turns them into bills with reminders."],
      ["chart", "Year in review", "Your whole year as one receipt: totals, top categories, biggest and lightest month."]
    ] },
    { v: "3.79.0", items: [
      ["piggy", "Your month-end check", "At the end of each month the app asks if your money is still right. Fix an account in one tap, or move what's left to savings. You can turn it off in Settings."]
    ] },
    { v: "3.78.0", items: [
      ["star", "Meet Gio", "Your money assistant now has a name and its own logo. Tap Ask Gio at the top to ask about your spending, bills, loans or how the app works."]
    ] },
    { v: "3.77.0", items: [
      ["globe", "Same layout in Arabic", "In Arabic, buttons and menus now stay in the same place as in English, so they are just as easy to reach with your right hand. Only the words change."]
    ] },
    { v: "3.76.0", items: [
      ["bubble", "A new header", "Ask AI now has its own bar at the top so it is easy to find. Your initial opens settings, and the eye and bell sit next to it. Portfolio lives on your Home screen."]
    ] },
    { v: "3.73.0", items: [
      ["star", "Ask AI, for free", "Tap the gold star at the top to ask anything about your money: how much you spent, where you can save, who owes you, or how the app works. 30 free questions a day."]
    ] },
    { v: "3.72.0", items: [
      ["cal", "Coming up on Home", "Your next bills and scheduled payments now show near the top of Home, with how much is due this week and in the next 30 days. Tap See all for the next 3 months."]
    ] },
    { v: "3.71.0", items: [
      ["link", "Share a loan, view only", "Send someone their private link. They see the balance and every entry in their own app, but only you can change it. You can let them add entries if you want."]
    ] },
    { v: "3.70.0", items: [
      ["people", "Give and get, as often as you want", "With the same person you can now give and get money as many times as you like, and the app works out who owes who. Tap any entry in their history to change or delete it."]
    ] },
    { v: "3.69.0", items: [
      ["people", "Loans now count", "Money you lend now counts in what you spent, and money you borrow or get back counts in what came in. They are flagged as Loan everywhere so you can tell them apart."]
    ] },
    { v: "3.68.0", items: [
      ["chart", "Tap to see the details", "In Insights, tap Spent, Came in or Left over to see the month's entries and where the money went or came from."]
    ] },
    { v: "3.67.0", items: [
      ["note", "Your month as a receipt", "Insights prints your month like a shop receipt: every category with its amount and how many times you spent, then the total. Tap a line to see those entries."]
    ] },
    { v: "3.65.0", items: [
      ["card", "See all your accounts", "Tap See all next to your accounts to see every card at once."]
    ] },
    { v: "3.64.0", items: [
      ["card", "Your accounts, as real cards", "Swipe through your accounts like cards in a wallet, with a bar showing where your money sits."],
      ["chart", "Play with your money", "Your month plan fills like liquid you can shake."]
    ] },
    { v: "3.63.0", items: [
      ["coin", "What you paid, what it's worth", "The Portfolio now shows how much you paid next to what your investments are worth today, for each one and in total."]
    ] },
    { v: "3.62.0", items: [
      ["plus", "Adding is now two simple steps", "First type the amount on a big number pad. Then pick the category from a clear grid, add a note if you want, and save."]
    ] },
    { v: "3.61.0", items: [
      ["note", "Quicker notes", "When you write a note, the notes you use most for that category show up. Tap one to fill it in."]
    ] },
    { v: "3.59.0", items: [
      ["tag", "Personal care", "A new category for haircuts, the salon, nails and other personal care."]
    ] },
    { v: "3.58.0", items: [
      ["plus", "A new way to add", "The add screen is redesigned: a big amount on a money card, your balance after the entry before you save, categories in one swipeable row and a cleaner number pad."]
    ] },
    { v: "3.57.0", items: [
      ["plus", "A living + button", "The + button is now a soft liquid shape in emerald and gold that slowly moves and wobbles like jelly when you tap it."]
    ] },
    { v: "3.55.0", items: [
      ["gem", "Your wallet", "Your balance and your investments are now two cards in one wallet. Portfolio is a gold card: tap the card behind to bring it to the front."]
    ] },
    { v: "3.54.0", items: [
      ["chart", "A living balance card", "Your card now shows how your balance moved in the last 30 days. Slide your finger on the line to see any day. Tap the card to flip it and see this month at a glance."]
    ] },
    { v: "3.53.0", items: [
      ["gem", "Touch your money", "Your balance card and Portfolio tilt and shine as you touch them, totals count up, and the gold globe spins when you swipe it."]
    ] },
    { v: "3.52.0", items: [
      ["gem", "Made for money", "Emerald and gold colors, banknote-style patterns, and a total balance that looks like a premium bank card."]
    ] },
    { v: "3.51.0", items: [
      ["sun", "A whole new look", "BudgetSplit has a new futuristic design across every screen: deep-space cards, glowing buttons and one consistent style in light and dark mode."]
    ] },
    { v: "3.50.0", items: [
      ["gem", "Your portfolio, front and center", "A new Portfolio card on Home shows what your gold, crypto and stocks are worth live, your gain and today's move. Tap the gem at the top to open it, add or edit."]
    ] },
    { v: "3.49.0", items: [
      ["coin", "Gold, crypto and stocks", "Track gold (any karat), silver, crypto, stocks and ETFs with live prices, and see how much you've gained since you bought. Tap + → More → Gold, crypto or stocks."]
    ] },
    { v: "3.48.0", items: [
      ["star", "A fresh new look", "BudgetSplit has a new logo: a B made of a bar and a split coin. To see the new icon on your Home Screen, remove the app and add it again."]
    ] },
    { v: "3.46.0", items: [
      ["note", "Fewer notes to write", "Everyday things like groceries, fuel or bills no longer need a note. Pick which categories need one in Settings → Entries and defaults."]
    ] },
    { v: "3.44.0", items: [
      ["work", "Your salary, added on payday", "Set your salary once and on payday the app asks if it came in. Tap yes and it's added to your account."]
    ] },
    { v: "3.43.0", items: [
      ["gear", "A cleaner Settings", "Everything is grouped and easy to find, with a search box and quick switches at the top. Swipe from the edge to go back."],
      ["eye", "Light or dark, your choice", "Pick Light, Dark or Match my phone in Settings → Appearance. You can also start with amounts hidden."]
    ] },
    { v: "3.40.0", items: [
      ["phone", "Quick add sets itself up", "No more copying and pasting a key. Add the Shortcut, tap Connect, and it's linked to your account."]
    ] },
    { v: "3.39.0", items: [
      ["swap", "Smoother swipe on Android", "Swiping an entry to edit or delete now works the same on Android, iPhone and computers."],
      ["phone", "Fits every screen", "The number pad stays in view on small phones, and icons draw cleanly while you scroll."]
    ] },
    { v: "3.38.0", items: [
      ["phone", "Quick add asks what it was for", "The iPhone Shortcut now lets you pick the category, the account and add a note. Use it by double-tapping the back of your iPhone or by saying “Hey Siri, Add expense”."]
    ] },
    { v: "3.37.0", items: [
      ["phone", "Easier double-tap setup", "A simple 2-step guide: get the Shortcut (your key is copied for you), then turn on Back Tap. Find it on Home or in Settings."]
    ] },
    { v: "3.36.0", items: [
      ["phone", "Add by tapping the back of your iPhone", "Settings → Add without opening the app → Get the Shortcut. Your key is copied for you. Then turn on Back Tap and double-tap the back of your phone to add an expense."]
    ] },
    { v: "3.35.0", items: [
      ["phone", "Double-tap to add", "Double-tap the back of your iPhone, type the amount, and it's saved, without opening the app. Set it up in Settings → Add without opening the app."]
    ] },
    { v: "3.34.0", items: [
      ["star", "Split is easier to find", "The Share costs with friends card now sits right under your balance, so you see it as soon as you open the app."]
    ] },
    { v: "3.32.0", items: [
      ["plus", "A new + and loans up front", "+ now sits in the middle of the bar. Tap it to add an expense, or hold it for more. Home shows who owes you, with a Remind button, and the Split tab gets a badge when something needs you."]
    ] },
    { v: "3.31.0", items: [
      ["plus", "One simple screen to add", "Tap +, type the amount, tap what it was for, save. Spent or Received at the top, and More for transfers, loans and splitting a bill."]
    ] },
    { v: "3.29.0", items: [
      ["bell", "Bill reminders", "Add your rent, internet, phone or school fees. You get a notification before each one is due, and a Pay button on Home."],
      ["mail", "Monthly report by email", "On the 1st of each month, open the app and you get a summary of last month by email: what came in, what went out and where it went."],
      ["cam", "Scan a receipt", "When adding an expense, tap Scan a receipt. The total, date and shop are filled in for you. It's optional and works on your phone."],
      ["chart", "Today's spending in a Shortcut", "See what you spent today and what's left from a Home Screen Shortcut. Turn it on in Settings → Add from the Lock Screen."]
    ] },
    { v: "3.28.0", items: [
      ["users", "Split is one tap away", "Tap Split on Home to share a bill with friends or record a loan. The Split tab now shows how it works and where to start."],
      ["bank", "Pick your accounts when you start", "New users choose which accounts they use, with the right currency for where they live."]
    ] },
    { v: "3.27.0", items: [
      ["pencil", "Change an account's balance the right way", "Open an account and tap Change balance. Enter what it has now, then say where the extra money came from or what it was used for. It's saved as an entry, so your history adds up."],
      ["coin", "Starting balance stays simple", "The starting balance can still be changed any time without questions. Everything else is calculated from it."]
    ] },
    { v: "3.26.0", items: [
      ["card", "New look for your accounts", "Each account is now a card with its own icon and color, so cash, bank, card, e-wallet and savings are easy to tell apart."],
      ["phone", "E-wallet account added", "You now have an e-wallet account. Set its balance or hide it from Settings → Accounts if you don't use it."]
    ] },
    { v: "3.25.0", items: [
      ["bell", "Invites show up in the app", "When someone invites you to a group, you get a notification and a message in your inbox. No need to find the email: open Split and tap Accept."],
      ["swap", "Notifications open the right place", "Tapping a group or loan notification takes you straight to Split."]
    ] },
    { v: "3.24.0", items: [
      ["swap", "Swipe to edit or delete", "In your entries, swipe left to see Edit and Delete side by side. We ask before deleting anything."]
    ] },
    { v: "3.23.0", items: [
      ["coin", "Change a starting balance in one tap", "Open an account from Home and tap Starting balance at the bottom. Just the amount, no note or category."],
      ["globe", "Family support & remittances", "A new income category for money family or friends send you, from home or abroad."],
      ["users", "See who you invited", "Groups now show the email you sent each invite to."]
    ] },
    { v: "3.22.0", items: [
      ["users", "Groups of two can go back to a loan", "If you made a group and it's only you and one other person, open it and tap Turn back into a loan. The history and balance stay the same."]
    ] },
    { v: "3.21.1", items: [
      ["star", "Meet BudgetSplit", "My Wallet has a new name and icon. Same app, same data: track what you spend, plan your month, lend and borrow, and share with others."]
    ] },
    { v: "3.20.0", items: [
      ["swap", "Everything updates live", "Changes from your other devices and from the people you share with show up right away, without reopening the app."]
    ] },
    { v: "3.19.0", items: [
      ["mail", "Requests by email", "Add someone's email, even for people already on your list. They get an email and, if they use the app, a notification to accept."],
      ["people", "Their history follows them", "When they accept, everything you recorded for them counts for their account."]
    ] },
    { v: "3.18.0", items: [
      ["bank", "Groups move your money too", "When you pay or receive money in a shared group, pick the account. Only your own share counts as spending."],
      ["swap", "Loans become shared groups", "Open a person in People and tap Move to a shared group. The history comes with it."],
      ["people", "Link a name to an account", "If someone you added by name joins the app, tap their name to link them. Their history follows."]
    ] },
    { v: "3.17.0", items: [
      ["people", "Shared groups", "In People, make a group for a trip, the house or a loan to several people. Everyone sees the same history and who owes whom."],
      ["cart", "Expenses, loans and payments", "Add what someone paid and split it, a loan to one or more people, or a payment back. The app works out who owes whom."],
      ["mail", "Invite by email", "If they use BudgetSplit they get a notification to accept. If not, you send them a link by email."],
      ["trash", "Deleting needs everyone", "An entry is removed only when everyone in the group agrees."]
    ] },
    { v: "3.16.0", items: [
      ["link", "Shared loans", "If the person you lend to or borrow from uses BudgetSplit, they can open your private link while signed in and add the loan to their app."],
      ["people", "One history for both", "You both see the same entries. Either of you can add one, and it shows up for the other."],
      ["bell", "Notified on every change", "When one of you changes a shared loan, the other gets a notification."]
    ] },
    { v: "3.15.0", items: [
      ["star", "What's new", "After each update, this screen shows you what changed. You can open it again from Settings → General → Help."],
      ["note", "Notes and dates", "The note sits right under the amount, and every entry now shows its date. Transfers don't need a note."],
      ["swap", "Balances while moving money", "When you transfer, you see how much each account has. It turns red if you try to move more than you have."],
      ["chart", "Calmer budget alerts", "Budget warnings are grouped in one card on Home. Tap it to see each budget."],
      ["bank", "Goals follow your Savings", "Link a savings goal to an account and it follows that balance by itself."],
      ["bell", "Notifications inbox", "Tap the bell at the top to see every message sent to you."]
    ] }
  ];
  const cmpVer = (a, b) => { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };
  const WHATS = { timer: 0 };
  const changesSeen = () => { try { return localStorage.getItem("wallet:changesSeen") || ""; } catch { return VERSION; } };
  const markChangesSeen = () => { try { localStorage.setItem("wallet:changesSeen", VERSION); } catch { } };

  function whatsNewSheet(all) {
    const seen = changesSeen();
    const list = all ? CHANGES.slice(0, 4) : CHANGES.filter(c => !seen || cmpVer(c.v, seen) > 0);
    markChangesSeen();
    if (!list.length) return;
    track("whats_new", all ? "menu" : "auto");
    const body = h("div", { class: "help-list whats-new" },
      list.map((c, i) => [
        list.length > 1 || all ? h("p", { class: "wn-ver" }, `Version ${c.v}`) : null,
        c.items.map(([ic, title, text]) => h("div", { class: "help-row" }, h("span", { class: "dot " + (i ? "neutral" : "gold") }, icon(ic, "ico sm")), h("div", null, h("h3", null, title), h("p", null, text))))
      ]));
    toneSheet("#7a5cd2", all ? "What's new" : `What's new in ${VERSION}`, body, h("button", { type: "button", class: "btn", on: { click: closeSheet } }, "Got it"));
  }

  const REPORT = { busy: false, tried: null };
  async function maybeMonthlyReport() {
    if (REPORT.busy || !sb || !S.session || !navigator.onLine || !VAULT.key || !storedSettings().onboarded) return;
    const st = storedSettings();
    const prev = shiftMonth(calMonthOf(today()), -1);
    if (st.reportOff || st.reportSent === prev || REPORT.tried === prev) return;
    if (!S.last || !Object.keys(S.last).length) return;
    REPORT.busy = true; REPORT.tried = prev;
    try {
      const s = asCalendar(() => monthStats(prev));
      if (!s.count && !s.income) { saveSettings({ reportSent: prev }); return; }
      const before = asCalendar(() => monthStats(shiftMonth(prev, -1)));
      const round = v => Math.round(Number(v) || 0);
      const cats = [...s.byCat].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, v]) => { const c = cat(id); return { name: c ? c.name : "Uncategorized", amount: round(v), budget: c && Number(c.budget) ? round(Number(c.budget)) : 0, color: c && /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : "#5b7083" }; });
      const big = s.biggest ? { name: (cat(s.biggest.category_id) || {}).name || "Expense", note: s.biggest.note || "", amount: round(txMain(s.biggest)), date: s.biggest.occurred_on } : null;
      const { data } = await sb.functions.invoke("send-invite", { body: { action: "report", month: prev, cur: mainCur(), spent: round(s.spent), income: round(s.income), plan: round(asCalendar(() => planFor(prev)).base), prevSpent: round(before.spent), count: s.count, cats, big, name: settings().name || "" } });
      if (data && (data.emailed || data.already)) saveSettings({ reportSent: prev });
    } catch { } finally { REPORT.busy = false; }
  }

  function maybeWhatsNew() {
    const seen = changesSeen();
    if (WHATS.timer || !seen || cmpVer(CHANGES[0].v, seen) <= 0 || !S.session || !VAULT.key || S.onboarding || !storedSettings().onboarded) return;
    let tries = 0;
    const attempt = () => {
      WHATS.timer = 0;
      if (cmpVer(CHANGES[0].v, changesSeen()) <= 0) return;
      if (S.onboarding || TOUR.el || (S.view === "home" && homeAskDue()) || document.querySelector(".overlay, .lock, .viewer, .tour")) { if (++tries < 90) WHATS.timer = setTimeout(attempt, 800); return; }
      whatsNewSheet(false);
    };
    WHATS.timer = setTimeout(attempt, 1400);
  }

  function maybeTour() {
    const v = S.view;
    if (!TOURS[v] || tourSeen(v) || TOUR.el || S.onboarding || !S.session || !VAULT.key) return;
    if (!storedSettings().onboarded) return;
    clearTimeout(TOUR.timer);
    let tries = 0;
    const attempt = () => {
      if (S.view !== v || TOUR.el || tourSeen(v)) return;
      if (S.onboarding || document.querySelector(".overlay, .lock, .viewer")) { if (++tries < 40) TOUR.timer = setTimeout(attempt, 700); return; }
      startTour(v);
    };
    TOUR.timer = setTimeout(attempt, 900);
  }

  const AI = { msgs: [], busy: false };
  function aiContext(q) {
    const m = thisMonth(), s = monthStats(m), ps = monthStats(shiftMonth(m, -1));
    const M = v => fmt(v, mainCur(), { show: true });
    const L = [];
    L.push(`Main currency: ${mainCur()}. Today: ${today()}.`);
    if (payOn()) L.push(`Months here run from paycheck to paycheck: "this month" means the current period ${monthName(m)}, not the calendar month.`);
    L.push(`This month (${monthName(m)}): spent ${M(s.spent)}${s.loanOut ? ` (incl. ${M(s.loanOut)} given to people)` : ""}, came in ${M(s.income)}${s.loanIn ? ` (incl. ${M(s.loanIn)} from people)` : ""}, left over ${M(s.income - s.spent)}. Last month spent ${M(ps.spent)}, came in ${M(ps.income)}.`);
    const plan = planFor(m);
    if (plan.base > 0) L.push(`Month plan: ${M(plan.base)}, ${M(plan.base - s.spent)} left.`);
    const cats = [...s.byCat].filter(e => e[1] > 0).sort((p, q) => q[1] - p[1]).slice(0, 15);
    if (cats.length) L.push("Spending by category this month: " + cats.map(([id, v]) => { const c = cat(id); const b = c && Number(c.budget) > 0 ? ` of budget ${M(Number(c.budget))}` : ""; return `${c ? tr(c.name) : "Uncategorized"} ${M(v)}${b}`; }).join("; ") + ".");
    const bal = balances();
    const accs = rows("accounts").filter(a => !a.archived).sort(bySort);
    if (accs.length) L.push("Accounts now: " + accs.map(a => `${a.name} (${KIND_LABEL[a.kind] || a.kind}) ${fmt(bal.get(a.id) || 0, a.currency, { show: true })}`).join("; ") + ".");
    const t = owedTotals();
    const lb = loanBalances();
    const ppl = rows("people").map(p => [p, netMine(p, lb.get(p.id) || 0)]).filter(x => Math.abs(x[1]) > 0.004).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 10);
    if (t.owed > 0.5 || t.owe > 0.5) L.push(`People: owed to you ${M(t.owed)}, you owe ${M(t.owe)}. ` + ppl.map(([p, n]) => `${p.name} ${n > 0 ? "owes you" : "you owe"} ${fmt(Math.abs(n), p.currency, { show: true })}`).join("; ") + ".");
    const up = upcomingRules(30);
    if (up.length) L.push("Coming up in 30 days: " + up.slice(0, 10).map(r => `${r.note || (cat(r.category_id) ? tr(cat(r.category_id).name) : "payment")} ${r.kind === "income" ? "+" : "-"}${fmt(Number(r.amount), r.currency, { show: true })} on ${r.next_on}${isBill(r) ? " (bill)" : ""}`).join("; ") + ".");
    if (holdings().length) { const ht = holdTotals(); L.push(`Investments: worth ${M(ht.value)}${ht.cost ? `, paid ${M(ht.cost)}` : ""}.`); }
    const recent = [...rows("transactions"), ...loanOnlyTx(m)].filter(x => monthOf(x.occurred_on) === m && x.kind !== "transfer").sort(byRecent).slice(0, 25);
    if (recent.length) L.push("Latest entries this month: " + recent.map(x => { const c = cat(x.category_id); const what = x.kind === "loan_out" || x.kind === "loan_in" ? loanTitle(x) : c ? tr(c.name) : x.kind; return `${x.occurred_on} ${what} ${x.kind === "income" || x.kind === "loan_in" ? "+" : "-"}${fmt(Number(x.amount), x.currency, { show: true })}${x.note ? ` "${String(x.note).slice(0, 40)}"` : ""}`; }).join("; ") + ".");
    const hist = [];
    for (let k = 1; k <= 12; k++) {
      const mm = shiftMonth(m, -k), st = monthStats(mm);
      if (!st.spent && !st.income) continue;
      const top = [...st.byCat].filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, v]) => `${cat(id) ? tr(cat(id).name) : "Uncategorized"} ${M(v)}`).join(", ");
      hist.push(`${payOn() ? monthName(mm) : mm}: spent ${M(st.spent)}, came in ${M(st.income)}${top ? ` (${top})` : ""}`);
    }
    if (hist.length) L.push("Past months, newest first: " + hist.join(" | ") + ".");
    const words = String(q || "").toLowerCase().normalize("NFKD").split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 3 && !/^(the|and|how|much|did|spend|spent|what|when|for|with|this|that|last|month|year|money|from|have|many|times|kam|2adde|sarafet|sraft|chou|shou|fine|bade|baddi|was|were|are|you|your|mon|les|des|pour|une|combien)$/.test(w));
    if (words.length) {
      const all = [...rows("transactions"), ...loanOnlyTx()].filter(x => x.kind !== "transfer");
      const hit = all.filter(x => {
        const c = cat(x.category_id), a = acc(x.account_id);
        const hay = `${x.note || ""} ${c ? tr(c.name) + " " + c.name : ""} ${(subOf(x) || {}).name || ""} ${a ? a.name : ""} ${x.kind === "loan_out" || x.kind === "loan_in" ? loanTitle(x) : ""}`.toLowerCase();
        return words.some(w => hay.includes(w));
      }).sort(byRecent);
      if (hit.length) {
        const sum = hit.reduce((t, x) => t + (x.kind === "income" || x.kind === "loan_in" ? 1 : -1) * toMain(Number(x.amount), x.currency), 0);
        L.push(`Entries matching the question (all time, ${hit.length} found, net ${M(sum)}; newest first): ` + hit.slice(0, 40).map(x => { const c = cat(x.category_id); return `${x.occurred_on} ${c ? withSub(c.name, x) : x.kind}${x.note ? ` "${String(x.note).slice(0, 40)}"` : ""} ${x.kind === "income" || x.kind === "loan_in" ? "+" : "-"}${fmt(Number(x.amount), x.currency, { show: true })}`; }).join("; ") + ".");
      }
    }
    const yr = today().slice(0, 4);
    let ySpent = 0, yIn = 0;
    for (let k = 0; k < 12; k++) { const mm = `${yr}-${String(k + 1).padStart(2, "0")}`; if (mm > calMonthOf(today())) break; const st = asCalendar(() => monthStats(mm)); ySpent += st.spent; yIn += st.income; }
    L.push(`This year (${yr}) so far: spent ${M(ySpent)}, came in ${M(yIn)}.`);
    const openLoans = rows("people").map(p => {
      const Lg = loanLedger(loanRows().filter(e => e.person_id === p.id));
      const open = [...Lg.values()].filter(x => !x.of && x.open > 0.004).slice(0, 5);
      return open.length ? `${p.name}: ` + open.map(x => `${x.e.note || "loan"} ${x.e.occurred_on} ${netMine(p, x.sign) > 0 ? "to collect" : "to repay"} ${fmt(x.open, p.currency, { show: true })}${x.paid > 0.004 ? ` (${fmt(x.paid, p.currency, { show: true })} paid back)` : ""}`).join(", ") : null;
    }).filter(Boolean).slice(0, 12);
    if (openLoans.length) L.push("Open loans by person: " + openLoans.join(" | ") + ".");
    const goals = (settings().goals || []).slice(0, 8);
    if (goals.length) L.push("Savings goals: " + goals.map(g => `${g.name} ${M(goalSaved(g))} of ${M(g.target)}${g.by ? ` by ${g.by}` : ""}${g.boost.length ? ` (saves more in months ${g.boost.join(", ")}, pay ×${g.bx})` : ""}`).join("; ") + ".");
    const budgets = rows("categories").filter(c => Number(c.budget) > 0);
    if (budgets.length) L.push("Monthly budgets: " + budgets.map(c => `${tr(c.name)} ${M(Number(c.budget))}`).join("; ") + ".");
    L.push(`Settings: language ${LANG}, appearance ${themePref()}, app lock ${lockCfg() ? "on" : "off"}, daily reminder ${PUSH && PUSH.time ? PUSH.time : "off"}, add without opening the app ${store.get("quickToken", null) ? "on" : "off"}, profiles on this phone ${profiles().length || 1}.`);
    const names = k => rows("categories").filter(c => c.kind === k).sort(bySort).map(c => tr(c.name)).join(", ");
    L.push(`Expense categories: ${names("expense")}. Income categories: ${names("income")}.`);
    const withSubs = rows("categories").filter(c => subsOf(c).length).sort(bySort);
    if (withSubs.length) {
      L.push("Subcategories: " + withSubs.map(c => `${tr(c.name)} (${subsOf(c).map(o => o.name).join(", ")})`).join("; ") + ".");
      const parts = withSubs.map(c => { const sp = subSplit(m, c.id, c.kind); return sp ? `${tr(c.name)}: ${sp.map(o => `${o.name} ${M(o.v)}`).join(", ")}` : null; }).filter(Boolean);
      if (parts.length) L.push("This month by subcategory: " + parts.join("; ") + ".");
    }
    if (accs.length) L.push("Account names: " + accs.map(a => a.name).join(", ") + ".");
    if (rows("people").length) L.push("People: " + rows("people").map(p => p.name).join(", ") + ".");
    return L.join("\n").slice(0, 15800);
  }
  const byName = (list, name, label) => { const n = String(name || "").trim().toLowerCase(); if (!n) return null; return list.find(o => label(o).toLowerCase() === n) || list.find(o => label(o).toLowerCase().includes(n) || n.includes(label(o).toLowerCase())) || null; };
  function aiPreset(a) {
    const accounts = rows("accounts").filter(o => !o.archived).sort(bySort);
    const cur = a.currency || mainCur();
    let account = byName(accounts, a.account, o => o.name);
    if (!account || account.currency !== cur) account = (account && account.currency === cur ? account : null) || accounts.find(o => o.currency === cur && o.kind === "cash") || accounts.find(o => o.currency === cur) || account;
    const amount = String(roundCur(account && account.currency !== cur ? convert(a.amount, cur, account.currency) : a.amount, account ? account.currency : cur));
    const date = DATE_RE.test(a.date || "") && a.date <= today() ? a.date : today();
    if (a.type === "gave" || a.type === "got") {
      const p = byName(rows("people"), a.person, o => o.name);
      return { kind: "loan", amount, account: account ? account.id : null, person: p ? p.id : null, lmode: a.type === "got" ? "in" : "out", note: a.note || "", date, who: p ? p.name : a.person };
    }
    const kind = a.type === "income" ? "income" : "expense";
    const kinds = rows("categories").filter(o => o.kind === kind), want = subName(a.category), exact = kinds.find(o => sameName(tr(o.name), want) || sameName(o.name, want));
    const owner = exact || !want ? null : kinds.find(o => subsOf(o).some(k => sameName(k.name, want)));
    const c = exact || owner || byName(kinds, a.category, o => tr(o.name)) || byName(kinds, a.category, o => o.name);
    const said = ` ${String(a.note || "").toLowerCase()} `;
    const sub = c ? subsOf(c).find(k => owner ? sameName(k.name, want) : said.includes(` ${k.name.toLowerCase()} `)) : null;
    return { kind, amount, account: account ? account.id : null, category: c ? c.id : null, sub: sub ? sub.id : null, note: a.note || "", date };
  }
  const gioReady = pr => {
    const a = acc(pr.account), v = parseAmt(pr.amount);
    return pr.kind === "expense" && a && pr.category && v > 0 && !(noteNeeded(pr.category) && !pr.note.trim()) && !secondLook(pr, a, v);
  };
  function gioAdd(mm, pr) {
    const a = acc(pr.account);
    const row = { id: newId(), kind: "expense", amount: roundCur(parseAmt(pr.amount), a.currency), currency: a.currency, rate: rateOf(a.currency), account_id: a.id, to_account_id: null, to_amount: null, category_id: pr.category, sub: pr.sub || null, note: pr.note.trim().slice(0, 200) || null, occurred_on: pr.date, receipt: null, rule_id: null, created_at: new Date().toISOString() };
    const before = budgetState(pr.category);
    putMany([{ t: "transactions", r: row }]);
    mm.row = row;
    store.set("lastAcc:expense", a.id);
    track("add", "gio_add");
    const after = budgetState(pr.category);
    if (before && after && after.c && after.ratio >= 1 && before.ratio < 1) toast(`${after.c.name} is now over its ${money(after.budget, { whole: true, show: true })} budget.`, "error");
    else if (before && after && after.left < 0 && before.left >= 0) toast("You're now over this month's plan.", "error");
  }
  function aiActionCard(mm, redraw) {
    const a = mm.action, pr = aiPreset(a), row = mm.row;
    const ac = acc(row ? row.account_id : pr.account), c = pr.category ? cat(pr.category) : null;
    const what = pr.kind === "loan" ? (pr.lmode === "in" ? `${pr.who || tr("Someone")} ${tr("gave me")}` : `${tr("I gave")} ${pr.who || tr("someone")}`) : c ? withSub(c.name, { category_id: c.id, sub: pr.sub }) : tr(pr.kind === "income" ? "Income" : "Expense");
    const plus = pr.kind === "income" || (pr.kind === "loan" && pr.lmode === "in");
    const edit = () => { track("add", "gio_review"); closeSheet(); setTimeout(() => txnSheet(null, pr), 320); };
    const undo = () => { putMany([{ t: "transactions", r: { ...(S.data.transactions.get(row.id) || row), deleted_at: new Date().toISOString() } }]); mm.row = null; toast("Entry removed."); redraw(); };
    return h("div", { class: "ai-msg assistant ai-act" },
      h("div", { class: "ai-act-top" },
        h("span", { class: "dot", style: { background: c ? c.color : pr.kind === "loan" ? "#a82f60" : plus ? "#0e8257" : "#c23a3a" } }, c ? catGlyph(c, "ico sm") : icon(pr.kind === "loan" ? "people" : plus ? "up" : "down", "ico sm")),
        h("span", { class: "ai-act-main" }, h("strong", null, what), h("small", null, [pr.note, ac ? ac.name : null, pr.date === today() ? tr("Today") : dayLabel(pr.date)].filter(Boolean).join(" · "))),
        h("b", { class: "num" }, `${plus ? "+" : "−"}${fmt(Number(pr.amount), ac ? ac.currency : (a.currency || mainCur()), { show: true })}`)),
      row ? h("div", { class: "ai-act-btns" }, h("span", { class: "ai-done" }, icon("check", "ico sm"), h("span", null, "Added")), h("button", { type: "button", class: "ai-b", on: { click: undo } }, "Undo"))
        : gioReady(pr) ? h("div", { class: "ai-act-btns" }, h("button", { type: "button", class: "ai-b main", on: { click: () => { if (!mm.row) { gioAdd(mm, pr); redraw(); } } } }, "Add it"), h("button", { type: "button", class: "ai-b", on: { click: edit } }, "Edit"))
        : h("div", { class: "ai-act-btns" }, h("button", { type: "button", class: "ai-b main", on: { click: edit } }, "Review and save")));
  }
  function gioBrief() {
    const m = thisMonth(), s = monthStats(m), out = [];
    const safe = safeToSpend();
    if (safe) out.push(safe.left >= 0
      ? ["coin", "#0e8257", `${money(safe.perDay, { whole: true })} a day safe to spend`, `${money(safe.left, { whole: true })} left for the next ${safe.daysLeft} days`, "How much can I still spend this month?"]
      : ["coin", "#c23a3a", `You're ${money(-safe.left, { whole: true })} over plan this month`, "Tap to see where it went", "Why am I over my plan this month?"]);
    const own = new Set(rows("categories").map(c => c.id));
    const top = [...s.byCat].filter(e => e[1] > 0 && own.has(e[0])).sort((a, b) => b[1] - a[1])[0];
    if (s.spent > 0.5) out.push(["card", "#c2571a", `${money(s.spent, { whole: true })} spent this month`, top ? `Mostly on ${tr(cat(top[0]).name)}` : null, "How much did I spend this month?"]);
    const t = owedTotals();
    const lb = loanBalances(), who = sign => rows("people").filter(p => sign * netMine(p, lb.get(p.id) || 0) > 0.004);
    const from = list => list.length === 1 ? list[0].name : list.length ? `${list.length} ${tr("people")}` : tr("Shared groups");
    if (t.owed > 0.5) out.push(["people", "#a82f60", `${money(t.owed, { whole: true })} to collect`, from(who(1)), "Who owes me money?"]);
    if (t.owe > 0.5) out.push(["people", "#7a3b6b", `${money(t.owe, { whole: true })} to pay back`, from(who(-1)), "Who do I owe money to?"]);
    const bill = upcomingRules(30).find(r => r.kind !== "income");
    if (bill) out.push(["cal", "#5a3fb8", `${S.hidden ? "•••" : fmt(Number(bill.amount), bill.currency, { whole: true })} due on ${tr(dayLabel(bill.next_on))}`, bill.note || (cat(bill.category_id) ? tr(cat(bill.category_id).name) : tr("Your next bill")), "What bills are coming up?"]);
    return out.slice(0, 4);
  }

  function assistantSheet() {
    track("assistant");
    const list = h("div", { class: "ai-list", "aria-live": "polite" });
    const state = h("small", { class: "gio-state" });
    const fresh = h("button", { type: "button", class: "gio-new", hidden: true, on: { click: () => { AI.msgs = []; paint(); } } }, "New chat");
    const input = h("textarea", { id: "ai-q", class: "ai-input", rows: "1", maxlength: "500", placeholder: "Ask, or say “coffee 5 dollars”…", autocomplete: "off", "aria-label": "Your question" });
    const send = h("button", { type: "submit", class: "ai-send", "aria-label": "Send" }, icon("up", "ico sm"));
    const form = h("form", { class: "ai-form", novalidate: true }, input, send);
    const bubble = (role, text, cls = "") => h("div", { class: `ai-msg ${role} ${cls}` }, document.createTextNode(String(text).replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#+\s*/gm, "")));
    const chip = (label, fn) => h("button", { type: "button", class: "gio-chip", on: { click: fn } }, label);
    const guide = () => { closeSheet(); setTimeout(helpSheet, 300); };
    const paint = () => {
      const kids = [], ok = store.get("aiOk", false), chat = ok && (AI.msgs.length || AI.busy);
      if (!ok) kids.push(
        h("div", { class: "hhead" }, h("strong", { class: "gio-hi" }, "Meet Gio, your money assistant")),
        h("div", { class: "hcard gio-consent" },
          h("p", null, "Ask anything about your spending, bills, loans or how the app works, or tell Gio to add an entry. To answer, a short summary of your numbers (this month's totals, the names of your categories, accounts and people, balances and bills) is sent with your question to an AI service. The app doesn't save the chat, and Gio can make mistakes."),
          h("button", { type: "button", class: "ai-b main", on: { click: () => { store.set("aiOk", true); paint(); } } }, "Got it, let's start")));
      else if (!chat) {
        const hr = new Date().getHours(), name = String(settings().name || "").trim().split(/\s+/)[0];
        const brief = gioBrief();
        kids.push(
          h("div", { class: "hhead" }, h("strong", { class: "gio-hi" }, h("span", null, `${tr(hr < 5 || hr >= 18 ? "Good evening" : hr < 12 ? "Good morning" : "Good afternoon")}${name ? `${LANG === "ar" ? "،" : ","} ${name}` : ""}.`), h("span", null, brief.length ? "Here's your money today." : "What would you like to know?"))),
          h("div", { class: "gio-brief" }, brief.map(([ic, c, t, sub, q]) => h("button", { type: "button", class: "gio-line", on: { click: () => ask(tr(q)) } }, setIco(ic, c), setText(t, sub), icon("fwd", "ico sm")))),
          h("div", { class: "gio-chips" }, chip("Where can I save money?", () => ask(tr("Where can I save money?"))), chip("Add 5 dollars for coffee", () => ask(tr("Add 5 dollars for coffee"))), chip("How the app works", guide)),
          h("p", { class: "gio-free" }, "Free · 30 questions a day"));
      }
      for (const mm of AI.msgs) kids.push(mm.action ? aiActionCard(mm, paint) : bubble(mm.role, mm.content, mm.err ? "err" : ""));
      if (AI.busy) kids.push(h("div", { class: "ai-msg assistant typing" }, h("i"), h("i"), h("i")));
      list.replaceChildren(...kids);
      list.classList.toggle("chat", !!chat);
      fresh.hidden = !AI.msgs.length;
      state.textContent = AI.busy ? tr("Thinking…") : "";
      const sheet = list.closest(".sheet");
      if (sheet) sheet.classList.toggle("busy", !!AI.busy);
      form.hidden = !ok;
      requestAnimationFrame(() => { const sb2 = list.closest(".sheet-body"); if (sb2) sb2.scrollTop = chat ? sb2.scrollHeight : 0; });
    };
    const ERR = { not_configured: "Gio isn't switched on yet. Try again later.", limit: "You've used today's 30 free questions. Come back tomorrow.", busy: "Gio is busy right now. Try again in a minute.", auth: "Please sign in again.", offline: "You're offline. Connect to ask a question." };
    const ask = async q => {
      q = String(q || "").trim().slice(0, 500);
      if (!q || AI.busy) return;
      AI.msgs.push({ role: "user", content: q });
      AI.busy = true; input.value = ""; paint();
      let reply = null, err = null, action = null;
      if (!navigator.onLine || !sb) err = "offline";
      else {
        try {
          const { data, error } = await sb.functions.invoke("assistant", { body: { lang: LANG, context: aiContext([...AI.msgs].reverse().find(x => x.role === "user")?.content), messages: AI.msgs.filter(x => !x.err).slice(-8).map(x => ({ role: x.role, content: x.content })) } });
          if (error) {
            let code = "busy";
            try { const b = await error.context.json(); if (b && b.error) code = b.error; } catch { }
            err = code;
          } else if (data && data.action) action = data.action;
          else reply = data && data.reply;
        } catch { err = "busy"; }
      }
      if (err && err !== "limit" && navigator.onLine) reportError("gio", `assistant ${err}`);
      AI.busy = false;
      if (action) AI.msgs.push({ role: "assistant", content: `ADD ${JSON.stringify(action)}`, action });
      else if (reply) AI.msgs.push({ role: "assistant", content: reply });
      else AI.msgs.push({ role: "assistant", content: tr(ERR[err] || ERR.busy), err: true });
      if (AI.msgs.length > 40) AI.msgs.splice(0, AI.msgs.length - 40);
      paint();
    };
    form.addEventListener("submit", e => { e.preventDefault(); ask(input.value); });
    input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input.value); } });
    input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = Math.min(120, input.scrollHeight) + "px"; });
    const view = document.body.dataset.view || "home";
    openSheet("Gio", h("div", { class: "form hold-form ai-sheet" }, list), form, { fill: true, cls: "hold-sheet gio-sheet", headBtn: fresh });
    const sheet = list.closest(".sheet");
    sheet.dataset.gv = view;
    sheet.querySelector(".sheet-head h2").replaceChildren(gioStar(), h("span", null, h("span", null, "Gio"), state));
    paint();
  }

  function helpSheet() {
    track("help");
    const part = (ic, title, text) => h("div", { class: "help-row" }, h("span", { class: "dot neutral" }, icon(ic, "ico sm")), h("div", null, h("h3", null, title), h("p", null, text)));
    const cur = TOURS[S.view] ? S.view : "home";
    toneSheet("#3b74d0", "How it works", h("div", { class: "help-list" },
      part("home", "Home", "Your total balance, today's spending, your month plan and one-tap actions."),
      part("plus", "Add", "The + adds an expense, income or transfer. Type the amount, pick a category, save."),
      part("list", "Activity", "Every entry, by day. Search, filter, and tap any entry to edit or delete it."),
      part("plan", "Plan", "Your budgets, goals and bills, and Insights to see where your money went."),
      part("people", "Shared", "Loans with people and shared groups for trips, the house or any bill you split."),
      part("eye", "Eye", "Hides every amount on screen."),
      part("sync", "Sync", "Everything saves and updates by itself. This icon only shows up when you're offline or something is waiting to be saved."),
      part("gear", "Settings", "Accounts, categories, reminders, language, security and backups.")),
      h("div", { class: "help-foot" },
        h("button", { type: "button", class: "btn", on: { click: () => { closeSheet(); setTimeout(() => { if (S.view !== cur) go(cur); setTimeout(() => startTour(cur), 450); }, 350); } } }, cur === "home" ? "Start the tour" : "Tour of this screen"),
        cur !== "home" ? h("button", { type: "button", class: "btn alt", on: { click: () => { closeSheet(); setTimeout(() => { go("home"); setTimeout(() => startTour("home"), 500); }, 350); } } }, "Full tour from Home") : null));
  }

  const TRACK = { q: [], timer: 0, last: "" };
  const ERRLOG = { seen: new Set(), n: 0, q: [], t: 0 };
  const scrubErr = t => String(t == null ? "" : t).replace(/"[^"]*"|'[^']*'|“[^”]*”|«[^»]*»/g, '"…"').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "<email>").replace(/\d+(?:[.,]\d+)*/g, "#").replace(/\s+/g, " ").trim().slice(0, 300);
  function reportError(kind, msg, src) {
    const m = scrubErr(msg && msg.message ? msg.message : msg).replace(/^Uncaught\s+(\(in promise\)\s+)?/, "");
    if (!m || /ResizeObserver loop|Script error\.?$|AbortError|Load failed$|NetworkError|Failed to fetch/i.test(m)) return;
    const key = kind + "|" + m;
    if (ERRLOG.seen.has(key) || ERRLOG.n >= 20) return;
    ERRLOG.seen.add(key); ERRLOG.n++;
    ERRLOG.q.push({ kind: /^[a-z_]{2,20}$/.test(kind) ? kind : "error", message: m, source: src ? String(src).replace(/^[a-z]+:\/\/[^/]+/i, "").replace(/[?#].*?(:\d+:\d+)?$/, "$1").slice(0, 160) : null, view: /^[a-z_]{1,20}$/.test(S.view || "") ? S.view : null, device: deviceKind(), version: VERSION });
    clearTimeout(ERRLOG.t); ERRLOG.t = setTimeout(flushErrors, 2500);
  }
  async function flushErrors() {
    if (!ERRLOG.q.length || !sb || !S.session || !navigator.onLine) return;
    const batch = ERRLOG.q.splice(0, 10);
    try { await sb.from("app_errors").insert(batch); } catch { }
  }
  addEventListener("error", e => { if (e && e.message) reportError("crash", e.message, e.filename ? `${e.filename}:${e.lineno || 0}:${e.colno || 0}` : null); });
  addEventListener("unhandledrejection", e => { const r = e && e.reason; if (r) reportError("promise", r.message || r, r.stack ? String(r.stack).split("\n").find(l => /\.js/.test(l)) : null); });
  const deviceKind = () => {
    const u = navigator.userAgent;
    if (/iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return "ipad";
    if (/iPhone|iPod/.test(u)) return "iphone";
    if (/Android/.test(u)) return "android";
    if (/Mac/.test(u)) return "mac";
    if (/Windows/.test(u)) return "windows";
    if (/Linux/.test(u)) return "linux";
    return "other";
  };
  function track(event, detail) {
    if (!S.uid || TRACK.mute) return;
    const d = detail ? String(detail).toLowerCase().replace(/[^a-z0-9_:.-]/g, "_").slice(0, 40) : null;
    const key = event + ":" + d;
    if (event === "view" && TRACK.last === key) return;
    TRACK.last = key;
    TRACK.q.push({ event, detail: d });
    if (TRACK.q.length > 100) TRACK.q.splice(0, TRACK.q.length - 100);
    clearTimeout(TRACK.timer);
    TRACK.timer = setTimeout(flushTrack, event === "open" ? 1500 : 10000);
  }
  async function flushTrack() {
    if (!TRACK.q.length || !sb || !S.session || !navigator.onLine) return;
    const meta = { device: deviceKind(), standalone: isStandalone(), version: VERSION };
    const batch = TRACK.q.splice(0, 50).map(e => ({ ...e, ...meta }));
    try { await sb.from("app_events").insert(batch); } catch { }
    if (TRACK.q.length) TRACK.timer = setTimeout(flushTrack, 2000);
  }

  const INBOX = { items: [], loading: false, ok: true, at: 0 };
  const inboxSeen = () => store.get("inboxSeen", "");
  const inboxHidden = () => new Set(Array.isArray(storedSettings().inboxHidden) ? storedSettings().inboxHidden : []);
  const myInbox = () => { const hid = inboxHidden(); return INBOX.items.filter(x => (!x.target_user || x.target_user === S.uid) && !hid.has(x.id)); };
  const hideInbox = ids => { const keep = new Set(INBOX.items.map(x => x.id)); saveSettings({ inboxHidden: [...new Set([...inboxHidden(), ...ids])].filter(id => keep.has(id)).slice(-300) }); };
  const unreadCount = () => myInbox().filter(n => n.created_at > inboxSeen()).length;

  function loadInbox(force) {
    if (INBOX.loading) return INBOX.p;
    if (!sb || !S.session || !navigator.onLine) return Promise.resolve();
    if (!force && Date.now() - INBOX.at < 60000) return Promise.resolve();
    INBOX.loading = true;
    INBOX.p = fetchInbox();
    return INBOX.p;
  }

  async function fetchInbox() {
    try {
      const { data, error } = await sb.from("notifications").select("id, title, body, created_at, target_user, devices, sent, action").order("created_at", { ascending: false }).limit(60);
      if (error) { INBOX.ok = false; }
      else { INBOX.ok = true; INBOX.items = (data || []).filter(n => n && typeof n.title === "string"); }
      INBOX.at = Date.now();
    } catch { INBOX.ok = false; }
    INBOX.loading = false;
    paintBell();
    if (S.view === "home" || S.view === "admin") scheduleRender();
  }

  function paintBell() {
    if (!shell || !shell.bell) return;
    const n = unreadCount();
    shell.bell.querySelector(".bell-badge").textContent = n ? String(Math.min(n, 9)) + (n > 9 ? "+" : "") : "";
    shell.bell.setAttribute("aria-label", tr(n ? `Notifications, ${n} unread` : "Notifications"));
    shell.bell.classList.toggle("has-new", n > 0);
  }

  function inboxSheet() {
    track("inbox");
    const seen = inboxSeen();
    const box = h("div", { class: "inbox" });
    let armedAll = false, loading = navigator.onLine;
    const kindOf = n => n.action === "split" ? ["people", "split"] : n.target_user ? ["user", "you"] : ["bell", "all"];
    const dayKey = iso => { const d = iso.slice(0, 10), t = today(); return d === t ? "Today" : d >= ymd(new Date(Date.now() - 6 * 864e5)) ? "This week" : "Earlier"; };
    const clearAll = h("button", { type: "button", class: "link-btn inbox-clear", on: { click: () => {
      const mine = myInbox();
      if (!mine.length) return;
      if (!armedAll) { armedAll = true; clearAll.textContent = tr("Tap again to clear"); setTimeout(() => { armedAll = false; clearAll.textContent = tr("Clear all"); }, 3000); return; }
      hideInbox(mine.map(n => n.id)); track("inbox", "clear_all"); armedAll = false; clearAll.textContent = tr("Clear all"); draw();
    } } }, "Clear all");
    const draw = () => {
      const mine = myInbox();
      if (mine.length) store.set("inboxSeen", mine[0].created_at);
      paintBell();
      clearAll.hidden = !mine.length;
      if (!mine.length) {
        box.replaceChildren(h("div", { class: "inbox-empty" },
          h("span", { class: "inbox-empty-ico" }, icon("bell")),
          h("strong", null, loading ? "Loading…" : !INBOX.ok ? "Couldn't load notifications" : "You're all caught up"),
          h("small", null, !INBOX.ok && !loading ? "Check your connection and try again." : "New messages and invites will show up here."),
          h("button", { type: "button", class: "link-btn", on: { click: () => { closeSheet(); setTimeout(() => { go("settings"); settingsOpen("notifications"); }, 300); } } }, icon("gear", "ico sm"), "Notification settings")));
        return;
      }
      const groups = new Map();
      for (const n of mine) { const k = dayKey(n.created_at); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(n); }
      box.replaceChildren(...[...groups].map(([k, list]) => h("section", { class: "inbox-group" },
        h("h4", { class: "inbox-day" }, k),
        list.map(n => { const [ic, kind] = kindOf(n), fresh = n.created_at > seen; return h("article", { class: `inbox-item k-${kind}` + (fresh ? " new" : "") },
          h("span", { class: "inbox-ico" }, icon(ic, "ico sm")),
          h("div", { class: "inbox-main" },
            h("div", { class: "inbox-top" }, h("h3", null, n.title), h("time", { datetime: n.created_at, title: new Date(n.created_at).toLocaleString(dateLocale()) }, tr(ago(n.created_at)))),
            h("p", null, n.body),
            n.action === "split" ? h("button", { type: "button", class: "btn sm alt inbox-go", on: { click: () => { closeSheet(); go("people"); } } }, "Open the invite") : null),
          h("button", { type: "button", class: "icon-btn inbox-del", "aria-label": "Delete notification", on: { click: ev => {
            const el = ev.currentTarget.closest(".inbox-item");
            const done = () => { hideInbox([n.id]); track("inbox", "delete"); draw(); };
            if (RM.matches || !el.animate) return done();
            el.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(40px)" }], { duration: 180, easing: "ease-in" }).onfinish = done;
          } } }, icon("close", "ico sm"))); }))));
    };
    draw();
    toneSheet("#c9621d", "Notifications", box, null, { headBtn: clearAll });
    INBOX.at = 0;
    loadInbox(true).then(() => { loading = false; draw(); if (S.view === "home") scheduleRender(); });
  }

  function inboxCard() {
    const mine = myInbox().filter(x => x.created_at > inboxSeen());
    if (!mine.length) return null;
    const n = mine[0];
    return h("button", { type: "button", class: "card inbox-card", on: { click: inboxSheet } },
      h("span", { class: "dot gold" }, icon("bell", "ico sm")),
      h("span", { class: "row-main" }, h("span", { class: "row-title" }, n.title), h("span", { class: "row-sub" }, n.body)),
      mine.length > 1 ? h("span", { class: "inbox-more" }, `+${mine.length - 1}`) : icon("fwd"));
  }

  function sentCard() {
    if (!INBOX.ok) return h("section", { class: "card" }, h("div", { class: "card-head" }, h("h2", null, "Sent notifications")),
      h("p", { class: "hint" }, "The history isn't set up on the server yet. Run supabase/notifications.sql in the Supabase SQL editor once."));
    const users = new Map(((ADMIN.data && ADMIN.data.users) || []).map(u => [u.id, u.email]));
    const sent = INBOX.items.filter(n => !n.action);
    const card = h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, `Sent notifications (${sent.length})`)));
    if (!sent.length) { card.append(h("p", { class: "empty" }, "Nothing sent yet.")); return card; }
    for (const n of sent.slice(0, 30)) {
      const armed = ADMIN.armedNote === n.id;
      card.append(h("div", { class: "row sent-row" },
        h("span", { class: "dot " + (n.target_user ? "neutral" : "gold") }, icon(n.target_user ? "people" : "bell", "ico sm")),
        h("span", { class: "row-main" },
          h("span", { class: "row-title" }, n.title),
          h("span", { class: "row-sub wrap" }, n.body),
          h("span", { class: "row-sub wrap" }, [n.target_user ? (users.get(n.target_user) || "One user") : "Everyone", whenText(n.created_at), n.devices ? `delivered to ${n.sent} of ${n.devices} devices` : "inbox only"].join(" · "))),
        h("button", { type: "button", class: "icon-btn", "aria-label": armed ? "Confirm delete" : "Delete notification", style: armed ? { color: "var(--neg)" } : null, on: { click: async () => {
          if (!armed) { ADMIN.armedNote = n.id; return render(); }
          ADMIN.armedNote = null;
          const { error } = await sb.from("notifications").delete().eq("id", n.id);
          if (error) return toast("Couldn't delete it. Try again.", "error");
          INBOX.items = INBOX.items.filter(x => x.id !== n.id);
          toast("Deleted. Users no longer see it in their inbox.");
          render();
        } } }, icon(armed ? "warn" : "close"))));
    }
    return card;
  }

  const CARD = { back: false, front: "bal" };
  const trendMemo = { k: "", v: null };
  function balanceTrend(total) {
    const k = ver + ":" + today() + ":" + mainCur() + ":" + Math.round(total * 100);
    if (trendMemo.k === k) return trendMemo.v;
    const n = 30, now = new Date(today() + "T12:00:00");
    const dates = [];
    for (let i = n - 1; i >= 0; i--) dates.push(ymd(new Date(now.getTime() - i * 864e5)));
    const day = new Map(dates.map(d => [d, 0]));
    const accCur = id => { const a = S.data.accounts.get(id); return a ? a.currency : mainCur(); };
    for (const x of rows("transactions")) {
      if (x.occurred_on <= dates[0]) continue;
      const d = x.occurred_on > dates[n - 1] ? dates[n - 1] : x.occurred_on;
      const amt = Number(x.amount) || 0;
      let e = 0;
      if (x.kind === "income" || x.kind === "loan_in") e = toMain(amt, x.currency);
      else if (x.kind === "expense" || x.kind === "loan_out") e = -toMain(amt, x.currency);
      else e = -toMain(amt, accCur(x.account_id)) + (x.to_account_id ? toMain(Number(x.to_amount) || 0, accCur(x.to_account_id)) : 0);
      day.set(d, (day.get(d) || 0) + e);
    }
    const vals = new Array(n);
    vals[n - 1] = total;
    for (let i = n - 1; i > 0; i--) vals[i - 1] = vals[i] - (day.get(dates[i]) || 0);
    const v = { dates, vals, moved: vals.some(x => Math.abs(x - total) > 0.5) };
    trendMemo.k = k; trendMemo.v = v;
    return v;
  }
  // Portfolio value, one number per day, kept on this phone so the Home chart can show investments over time.
  function pfHistRecord(v) {
    if (!(v > 0)) return;
    const d = today(), h0 = store.get("pfHist", {}), was = h0 && typeof h0 === "object" ? h0 : {};
    const r = Math.round(v * 100) / 100;
    if (was[d] === r) return;
    const next = { ...was, [d]: r };
    const keys = Object.keys(next).filter(k => DATE_RE.test(k)).sort();
    for (const k of keys.slice(0, Math.max(0, keys.length - 400))) delete next[k];
    store.set("pfHist", next);
  }
  function pfSeries(dates, now) {
    const hist = store.get("pfHist", {}) || {};
    const keys = Object.keys(hist).filter(k => DATE_RE.test(k) && Number(hist[k]) > 0).sort();
    let j = -1, first = null;
    const vals = dates.map((d, i) => {
      if (i === dates.length - 1) return now;
      while (j + 1 < keys.length && keys[j + 1] <= d) j++;
      if (j >= 0) return Number(hist[keys[j]]);
      return null;
    });
    for (let i = 0; i < vals.length; i++) if (vals[i] != null) { first = i; break; }
    const firstVal = first == null ? now : vals[first];
    const filled = vals.map(v => v == null ? firstVal : v);
    return { dates, vals: filled, since: first == null || first === dates.length - 1 ? today() : dates[first], full: first === 0 };
  }
  // Orbit: where today sits between the lowest and highest point of the last 30 days (no chart).
  function orbitView(tr0, opt = {}) {
    const { dates, vals } = tr0, n = vals.length;
    let iLo = 0, iHi = 0;
    for (let i = 1; i < n; i++) { if (vals[i] < vals[iLo]) iLo = i; if (vals[i] >= vals[iHi]) iHi = i; }
    const lo = vals[iLo], hi = vals[iHi], now = vals[n - 1];
    const flat = hi - lo < 0.5;
    const pct = flat ? 1 : Math.max(0, Math.min(1, (now - lo) / (hi - lo)));
    const kind = opt.kind || "m";
    const R = 52, C = 2 * Math.PI * R, ARC = C * 0.75, SZ = 132, c = SZ / 2;
    const NS = "http://www.w3.org/2000/svg", mk = (t, a) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); return e; };
    const svg = mk("svg", { viewBox: `0 0 ${SZ} ${SZ}`, class: "ob-svg", "aria-hidden": "true" });
    const gid = "obG" + kind;
    const g = mk("linearGradient", { id: gid, x1: "0", y1: "1", x2: "1", y2: "0" });
    const [c0, c1] = kind === "p" ? ["#ffe3a0", "#d9a440"] : ["#3ee8a5", "#ffd36e"];
    g.append(mk("stop", { offset: "0", "stop-color": c0 }), mk("stop", { offset: "1", "stop-color": c1 }));
    const defs = mk("defs", {}); defs.append(g);
    const rot = `rotate(135 ${c} ${c})`;
    const len = Math.max(0.001, ARC * pct);
    const prog = mk("circle", { cx: String(c), cy: String(c), r: String(R), fill: "none", stroke: `url(#${gid})`, "stroke-width": "10", "stroke-linecap": "round", "stroke-dasharray": `${len.toFixed(1)} ${C.toFixed(1)}`, transform: rot, class: "ob-prog" });
    const ang = (135 + 270 * pct) * Math.PI / 180, mx = c + R * Math.cos(ang), my = c + R * Math.sin(ang);
    svg.append(defs,
      mk("circle", { cx: String(c), cy: String(c), r: String(R), fill: "none", class: "ob-track", "stroke-width": "10", "stroke-linecap": "round", "stroke-dasharray": `${ARC.toFixed(1)} ${C.toFixed(1)}`, transform: rot }),
      prog,
      mk("circle", { cx: mx.toFixed(1), cy: my.toFixed(1), r: "9", class: "ob-halo" }),
      mk("circle", { cx: mx.toFixed(1), cy: my.toFixed(1), r: "5.5", class: "ob-mark" }));
    const when = i => i === n - 1 ? tr("Today") : dayLabel(dates[i]);
    const box = (label, i, cls) => h("div", { class: "ob-box " + cls }, h("small", null, `${tr(label)} · ${when(i)}`), h("b", { class: "num" }, money(vals[i])));
    return h("div", { class: "orbit k-" + kind },
      h("div", { class: "ob-ring" }, svg,
        h("div", { class: "ob-mid" }, h("strong", { class: "num" }, flat ? "—" : `${Math.round(pct * 100)}%`), h("small", null, flat ? tr("Steady") : pct >= 0.995 ? tr("at your high") : pct <= 0.005 ? tr("at your low") : tr("up from your low")))),
      h("div", { class: "ob-side" }, box("30-day high", iHi, "hi"), box("30-day low", iLo, "lo")));
  }
  // Dot-matrix chart: one column of small dots per day. Older days fade, today glows, dragging lights up a day.
  // Stacked mode (opt.split) draws money (emerald) under investments (gold) in each column.
  function trendView(tr0, opt = {}) {
    const { dates, vals } = tr0, n = vals.length;
    const SEL = { lab: opt.lab || ".hero-label", tot: opt.tot || ".hero-total", dl: opt.dl || ".hero-delta" };
    const kind = opt.kind || "m";
    const W = 360, H = 70, STEP = 12, BW = 8, DOT = 4.2, TOPPAD = 6;
    const cols = Math.min(n, Math.floor(W / STEP));
    const off = n - cols;
    const v = vals.slice(off), dd = dates.slice(off);
    const x0 = W - cols * STEP + (STEP - BW) / 2;
    let lo = Math.min(...v), hi = Math.max(...v);
    if (hi - lo < 1e-6) { lo -= Math.max(1, Math.abs(hi) * .02); hi += Math.max(1, Math.abs(hi) * .02); }
    const base = lo - (hi - lo) * 0.7;
    const hOf = x => Math.max(DOT * 2, Math.round(((x - base) / (hi - base)) * (H - TOPPAD) / DOT) * DOT);
    const NS = "http://www.w3.org/2000/svg", mk = (t, a) => { const e = document.createElementNS(NS, t); for (const [k, val] of Object.entries(a)) e.setAttribute(k, val); return e; };
    const svg = mk("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMaxYMax meet", class: "ht-svg dots", "aria-hidden": "true" });
    const defs = mk("defs", {});
    const pat = (id, color) => { const p = mk("pattern", { id, patternUnits: "userSpaceOnUse", x: String(x0), y: String(H % DOT), width: String(STEP), height: String(DOT) }); p.append(mk("circle", { cx: String(BW / 2), cy: String(DOT / 2), r: "1.45", fill: color })); return p; };
    defs.append(pat("dmM", "#4ff0b0"), pat("dmP", "#ffd36e"));
    svg.append(defs);
    const colsG = mk("g", {});
    const bars = [];
    for (let i = 0; i < cols; i++) {
      const x = x0 + i * STEP, ht = hOf(v[i]);
      const g = mk("g", { class: "dm-col" + (i === cols - 1 ? " now" : ""), style: `opacity:${(0.28 + 0.6 * (i / Math.max(1, cols - 1))).toFixed(2)}` });
      if (opt.split) {
        const a = opt.split.a[off + i], b = opt.split.b[off + i];
        const share = a + b > 0 ? Math.max(0, Math.min(1, a / (a + b))) : 1;
        const hm = Math.round(ht * share / DOT) * DOT;
        g.append(mk("rect", { x: String(x), y: String(H - hm), width: String(BW), height: String(hm), fill: "url(#dmM)" }),
          mk("rect", { x: String(x), y: String(H - ht), width: String(BW), height: String(ht - hm), fill: "url(#dmP)" }));
      } else g.append(mk("rect", { x: String(x), y: String(H - ht), width: String(BW), height: String(ht), fill: kind === "p" ? "url(#dmP)" : "url(#dmM)" }));
      g.append(mk("rect", { x: String(x - 1), y: String(H - ht - 3), width: String(BW + 2), height: "2", rx: "1", class: "dm-cap", fill: kind === "p" ? "#ffe3a0" : opt.split ? "#ffe3a0" : "#b6ffe0" }));
      bars.push(g); colsG.append(g);
    }
    svg.append(colsG);
    let saved = null, hiCol = null;
    const at = (e, el) => {
      const r = el.getBoundingClientRect(), sc = Math.min(r.width / W, r.height / H), left = r.right - W * sc;
      const i = Math.max(0, Math.min(cols - 1, Math.floor(((e.clientX - left) / sc - (x0 - (STEP - BW) / 2)) / STEP)));
      const card = el.closest(".hero"), lab = card.querySelector(SEL.lab), tot = card.querySelector(SEL.tot), dl = card.querySelector(SEL.dl);
      if (!lab || !tot) return;
      if (!saved) saved = { lab: lab.textContent, tot: tot.textContent, dl: dl ? dl.style.visibility : "" };
      lab.textContent = i === cols - 1 ? tr("Today") : dayLabel(dd[i]);
      tot.textContent = money(v[i]);
      if (dl) dl.style.visibility = "hidden";
      if (hiCol !== i) { if (hiCol != null) bars[hiCol].classList.remove("hi"); bars[i].classList.add("hi"); hiCol = i; }
      el.classList.add("scrub");
    };
    const end = el => {
      if (!saved) return;
      const card = el.closest(".hero");
      if (card) { const lab = card.querySelector(SEL.lab), tot = card.querySelector(SEL.tot), dl = card.querySelector(SEL.dl); if (lab) lab.textContent = saved.lab; if (tot) tot.textContent = saved.tot; if (dl) dl.style.visibility = saved.dl; }
      saved = null;
      if (hiCol != null) { bars[hiCol].classList.remove("hi"); hiCol = null; }
      el.classList.remove("scrub");
    };
    return h("div", { class: "hero-trend dm k-" + (opt.split ? "b" : kind), on: {
      pointerdown(e) { if (S.hidden) return; this.__down = e.clientX; },
      pointermove(e) { if (S.hidden || this.__down == null) return; if (saved || Math.abs(e.clientX - this.__down) > 4) at(e, this); },
      pointerup(e) { if (this.__down != null && !saved && !S.hidden) { at(e, this); clearTimeout(this.__endT); this.__endT = setTimeout(() => end(this), 1400); } else end(this); this.__down = null; },
      pointercancel() { end(this); this.__down = null; },
      pointerleave() { end(this); this.__down = null; } } }, svg);
  }
  function flipCard(el) {
    if (!el || el.__flipping) return;
    if (RM.matches) { CARD.back = !CARD.back; render(); return; }
    el.__flipping = true;
    const dir = CARD.back ? -1 : 1;
    const a = el.animate([{ transform: "perspective(900px) rotateY(0deg)" }, { transform: `perspective(900px) rotateY(${90 * dir}deg)` }], { duration: 170, easing: "cubic-bezier(.5,0,.9,.5)" });
    a.onfinish = () => {
      el.__flipping = false;
      CARD.back = !CARD.back;
      render();
      const n = document.querySelector(".wallet > .hero");
      if (n) n.animate([{ transform: `perspective(900px) rotateY(${-90 * dir}deg)` }, { transform: "perspective(900px) rotateY(0deg)" }], { duration: 480, easing: "cubic-bezier(.2,1.5,.4,1)" });
    };
  }
  function swapWallet() {
    const w = document.querySelector(".wallet"), front = w && w.lastElementChild;
    CARD.front = CARD.front === "pf" ? "bal" : "pf";
    CARD.back = false;
    if (RM.matches || !front) { render(); return; }
    const a = front.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(30px) scale(.95)", opacity: 0 }], { duration: 160, easing: "ease-in" });
    a.onfinish = () => {
      render();
      const w2 = document.querySelector(".wallet");
      if (!w2) return;
      w2.lastElementChild.animate([{ transform: "translateY(-72px) scale(.93)", opacity: .2 }, { transform: "none", opacity: 1 }], { duration: 560, easing: "cubic-bezier(.2,1.25,.4,1)" });
      w2.firstElementChild.animate([{ transform: "translateY(44px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
    };
  }
  function walletPeek(kind, total, tDelta) {
    if (kind === "pf") {
      const st = pfStats();
      return h("button", { type: "button", id: "w-peek", class: "wallet-peek pf-peek", "aria-label": "Show portfolio", on: { click: swapWallet } },
        icon("gem", "ico sm"), h("span", { class: "wp-label" }, "Portfolio"),
        h("span", { class: "wp-val num" }, money(st.value, { whole: true })),
        st.gain != null && st.cost ? h("span", { class: "wp-delta num " + (st.gain >= 0 ? "up" : "down") }, `${st.gain >= 0 ? "▲" : "▼"} ${Math.abs(st.gain / st.cost * 100).toFixed(1)}%`) : null,
        icon("chev", "ico sm wp-chev"));
    }
    return h("button", { type: "button", id: "w-peek", class: "wallet-peek bal-peek", "aria-label": "Show total balance", on: { click: swapWallet } },
      h("i", { class: "wp-chip", "aria-hidden": "true" }), h("span", { class: "wp-label" }, "Total balance"),
      h("span", { class: "wp-val num" }, money(total, { whole: true })),
      Math.abs(tDelta) > 0.5 && !S.hidden ? h("span", { class: "wp-delta num " + (tDelta >= 0 ? "up" : "down") }, `${tDelta >= 0 ? "▲" : "▼"} ${money(Math.abs(tDelta), { whole: true })}`) : null,
      icon("chev", "ico sm wp-chev"));
  }
  function heroBack(st, m, s, safe) {
    const row = (label, val, cls) => h("div", { class: "hb-stat " + cls }, h("small", null, label), h("strong", { class: "num" }, val));
    return h("section", { id: "w-bal", class: "hero back", role: "button", tabindex: "0", "aria-label": "Flip card", on: { click(e) { if (!e.target.closest("button")) flipCard(this); }, keydown(e) { if (e.key === "Enter") flipCard(this); } } },
      h("span", { class: "fx-glare", "aria-hidden": "true" }),
      h("span", { class: "hb-stripe", "aria-hidden": "true" }),
      h("p", { class: "hero-label" }, monthName(m)),
      h("div", { class: "hb-grid" },
        row("Spent", money(s.spent, { whole: true }), "out"),
        row("Received", money(s.income, { whole: true }), "in"),
        row("Safe to spend", safe ? `${money(safe.perDay, { whole: true })}${tr("/day")}` : "—", "safe")),
      h("div", { class: "hb-foot" },
        h("span", { class: "hb-num num" }, `••••  ••••  ••••  ${today().slice(0, 4)}`),
        h("span", { class: "hb-name" }, String(st.name || "BudgetSplit").toUpperCase().slice(0, 26))),
      h("span", { class: "hb-hint" }, icon("sync", "ico sm"), "Tap to flip"));
  }

  const ANIM_DRAG = { at: 0 };
  function sizeCanvas(c, hgt) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, Math.round(c.clientWidth || c.parentNode.clientWidth));
    if (c.__w === w && c.width === Math.round(w * dpr)) return false;
    c.__w = w; c.width = Math.round(w * dpr); c.height = Math.round(hgt * dpr); c.__dpr = dpr;
    return true;
  }
  function animLoop(c, step) {
    let last = performance.now(), raf = 0, vis = true;
    const tick = now => {
      raf = 0;
      if (!c.isConnected) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!vis || document.hidden) return;
      step(dt);
      raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf && vis && !document.hidden && c.isConnected) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    if ("IntersectionObserver" in window) new IntersectionObserver(es => { for (const en of es) vis = en.isIntersecting; kick(); }).observe(c);
    document.addEventListener("visibilitychange", kick);
    kick();
    return kick;
  }
  function fanFx(f) {
    let pos = Math.min(S.accFocus || 0, f.children.length - 1), vel = 0, raf = 0, drag = null, last = 0, moved = false;
    const cards = () => [...f.children];
    const target = () => Math.max(0, Math.min(cards().length - 1, Math.round(pos)));
    const paint = () => {
      const cs = cards(), n = cs.length, fi = target(), share = (() => { try { return JSON.parse(f.dataset.share || "[]"); } catch { return []; } })();
      cs.forEach((el, i) => {
        const d = i - pos, ad = Math.abs(d);
        el.style.transform = `translateX(${(d * 34).toFixed(1)}%) rotate(${(d * 7).toFixed(2)}deg) translateY(${(Math.pow(ad, 1.4) * 9).toFixed(1)}px) scale(${(1 - Math.min(.3, ad * .1)).toFixed(3)})`;
        el.style.zIndex = String(100 - Math.round(ad * 10));
        el.style.opacity = ad > 2.6 ? "0" : "1";
        el.style.setProperty("--dim", Math.min(.45, ad * .22).toFixed(3));
        el.tabIndex = i === fi ? 0 : -1;
        el.classList.toggle("front", i === fi);
      });
      const card = f.closest(".accs-card");
      const cap = card?.querySelector(".fan-cap");
      if (cap) {
        const el = cs[fi], isAdd = el?.classList.contains("add");
        cap.querySelector(".fan-share").textContent = isAdd ? "" : share[fi] == null ? "" : `${el?.dataset.name || ""} · ${share[fi]}% ${tr("of your money")}`;
        cap.querySelector(".fan-go").hidden = !!isAdd;
        [...cap.querySelectorAll(".fan-dots i")].forEach((d, i) => d.classList.toggle("on", i === fi));
      }
      card?.querySelectorAll(".acc-dist span").forEach(sp => sp.classList.toggle("dim", Number(sp.dataset.i) !== fi && fi < n - 1));
    };
    const tick = now => {
      raf = 0;
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      if (!drag) {
        if (Math.abs(vel) > .4) { pos += vel * dt; vel *= Math.pow(.02, dt); pos = Math.max(-.4, Math.min(cards().length - .6, pos)); }
        else { vel = 0; const t = target(); pos += (t - pos) * Math.min(1, dt * 12); if (Math.abs(t - pos) < .002) pos = t; }
      }
      paint();
      if (drag || vel || pos !== target()) raf = requestAnimationFrame(tick);
      else if (S.accFocus !== target()) { S.accFocus = target(); if (navigator.vibrate) navigator.vibrate(5); }
    };
    const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
    const go2 = i => { pos = RM.matches ? i : pos; vel = 0; S.accFocus = i; if (RM.matches) { paint(); return; } const from = pos; pos = from; drag = null; f.__to = i; const t0 = performance.now(); const ease = now => { const k = Math.min(1, (now - t0) / 320), e = 1 - Math.pow(1 - k, 3); pos = from + (i - from) * e; paint(); if (k < 1) requestAnimationFrame(ease); }; requestAnimationFrame(ease); };
    f.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, t: performance.now(), lock: 0 }; moved = false; vel = 0; });
    f.addEventListener("pointermove", e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.lock) { if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return; drag.lock = Math.abs(dx) > Math.abs(dy) ? 1 : -1; if (drag.lock > 0) { moved = true; try { f.setPointerCapture(e.pointerId); } catch { } } }
      if (drag.lock < 0) return;
      const now = performance.now(), w = (f.firstElementChild?.offsetWidth || 260) * .5, dp = -dx / w;
      pos = Math.max(-.5, Math.min(cards().length - .5, pos + dp)); vel = vel * .4 + dp / Math.max(.008, (now - drag.t) / 1000) * .6;
      drag.x = e.clientX; drag.y = e.clientY; drag.t = now; run();
    });
    const end = () => { if (!drag) return; drag = null; vel = Math.max(-14, Math.min(14, vel)); if (Math.abs(vel) < 2) vel = 0; run(); };
    f.addEventListener("pointerup", end); f.addEventListener("pointercancel", end);
    f.addEventListener("click", e => {
      const el = e.target.closest(".acard"); if (!el) return;
      const i = cards().indexOf(el);
      if (moved || i !== target()) { e.preventDefault(); e.stopImmediatePropagation(); if (!moved) go2(i); moved = false; }
    }, true);
    f.addEventListener("keydown", e => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); const i = Math.max(0, Math.min(cards().length - 1, target() + (e.key === "ArrowRight" ? 1 : -1))); go2(i); cards()[i]?.focus({ preventScroll: true }); } });
    f.__fan = () => { pos = Math.min(S.accFocus || 0, cards().length - 1); paint(); };
    paint();
  }

  function railInit(r) {
    let raf = 0;
    const upd = () => {
      raf = 0;
      const rr = r.getBoundingClientRect(), mid = rr.left + rr.width / 2;
      for (const el of r.children) { const b = el.getBoundingClientRect(), d = Math.min(1, Math.abs(b.left + b.width / 2 - mid) / rr.width); el.style.setProperty("--d", d.toFixed(3)); }
    };
    r.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    r.__rail = upd;
    upd();
  }
  function tankInit(c) {
    const H = 132, o = { level: 0, slosh: 0, vs: 0, t: 0, drag: null };
    c.__tank = o;
    const card = c.closest(".tank-card");
    const read = () => { o.target = Math.max(0, Math.min(1, Number(c.dataset.pct) || 0)); o.color = c.dataset.c || "#2fd39a"; };
    read();
    o.read = read;
    if (RM.matches) o.level = o.target;
    const draw = () => {
      sizeCanvas(c, H);
      const ctx = c.getContext("2d"), dpr = c.__dpr || 1, W = c.width, Hh = c.height;
      ctx.clearRect(0, 0, W, Hh);
      const base = Hh * (1 - (0.06 + o.level * 0.86));
      const wave = (amp, k, sp, ph) => {
        ctx.beginPath(); ctx.moveTo(0, Hh);
        for (let x = 0; x <= W; x += 6 * dpr) { const u = x / W; ctx.lineTo(x, base + Math.sin(u * k + o.t * sp + ph) * amp * dpr * (1 + Math.abs(o.slosh) * 3) + o.slosh * (u - 0.5) * Hh * 0.5); }
        ctx.lineTo(W, Hh); ctx.closePath();
      };
      const g = ctx.createLinearGradient(0, base - 20 * dpr, 0, Hh);
      g.addColorStop(0, o.color + "cc"); g.addColorStop(1, o.color + "40");
      wave(5, 9, 1.4, 1.8); ctx.fillStyle = o.color + "44"; ctx.fill();
      wave(6, 7, 2, 0); ctx.fillStyle = g; ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.55)";
      for (let i = 0; i < 7; i++) { const bx = ((i * 97 + o.t * 18 * (1 + i % 3)) % (W / dpr)) * dpr, by = Hh - ((o.t * (14 + i * 5) + i * 40) % Math.max(1, (Hh - base) / dpr)) * dpr; if (by > base + 6 * dpr) { ctx.beginPath(); ctx.arc(bx, by, (1.2 + i % 3) * dpr, 0, 6.3); ctx.fill(); } }
    };
    const kick = animLoop(c, dt => {
      o.t += dt;
      o.level += (o.target - o.level) * Math.min(1, dt * 1.8);
      o.vs += (-o.slosh * 26 - o.vs * 3.2) * dt; o.slosh += o.vs * dt;
      draw();
    });
    const at = e => e.clientX;
    card.addEventListener("pointerdown", e => { o.drag = { x: at(e), moved: 0 }; });
    card.addEventListener("pointermove", e => { if (!o.drag) return; const dx = at(e) - o.drag.x; o.drag.x = at(e); o.drag.moved += Math.abs(dx); o.vs += dx * 0.06; o.vs = Math.max(-4, Math.min(4, o.vs)); kick(); });
    const up = () => { if (o.drag && o.drag.moved > 8) ANIM_DRAG.at = performance.now(); o.drag = null; };
    card.addEventListener("pointerup", up); card.addEventListener("pointercancel", up); card.addEventListener("pointerleave", up);
    card.style.touchAction = "pan-y";
    draw();
  }
  function spendReceipt(m, s) {
    const cats = [...s.byCat].filter(e => e[1] > 0).sort((p, q) => q[1] - p[1]);
    if (!cats.length) return null;
    const cnt = new Map();
    for (const x of [...rows("transactions"), ...loanOnlyTx(m)]) if ((x.kind === "expense" || x.kind === "loan_out") && monthOf(x.occurred_on) === m) { const k = x.kind === "loan_out" ? "__lent" : x.category_id; cnt.set(k, (cnt.get(k) || 0) + 1); }
    const left = s.income - s.spent;
    const stamp = new Date();
    const no = String(Math.abs(Math.round(s.spent * 100)) % 1000000).padStart(6, "0");
    return h("section", { class: "rcpt-card" },
      h("div", { class: "rcpt-slot", "aria-hidden": "true" }),
      h("div", { class: "rcpt-clip" },
        h("div", { class: "rcpt" },
          h("div", { class: "rcpt-head" }, h("strong", null, ...brandMark()), h("span", null, `${tr("Receipt")} · ${monthName(m)}`), h("small", { class: "num" }, `#${no} · ${dfmt({ day: "numeric", month: "short" }).format(stamp)} ${String(stamp.getHours()).padStart(2, "0")}:${String(stamp.getMinutes()).padStart(2, "0")}`)),
          h("div", { class: "rcpt-rule" }),
          h("ul", { class: "rcpt-items" }, cats.map(([id, v], i) => {
            const c = cat(id), pct = v / s.spent * 100, split = c && !c.virtual && subSplit(m, id, "expense");
            return h("li", { style: { "--c": c ? c.color : "#5b7083", "--p": pct.toFixed(1) + "%", "--i": String(i) } },
              h("button", { type: "button", on: { click: () => { if (c && c.virtual) return go("people"); if (split) return catMonthSheet(m, id, "expense"); S.filter = { q: c ? c.name : "", kind: "expense", account: null }; go("activity"); } } },
                h("span", { class: "rcpt-line" + (c && c.virtual ? " is-loan" : "") }, h("span", { class: "rcpt-name" }, c ? c.name : "Uncategorized"), c && c.virtual ? h("em", { class: "loan-tag" }, "Loan") : null, h("i", { class: "rcpt-dots" }), h("b", { class: "num" }, money(v))),
                h("span", { class: "rcpt-meta num" }, h("span", { class: "rcpt-bar" }), `${cnt.get(id) || 0} × · ${Math.round(pct)}%`, split ? h("span", { class: "rcpt-more" }, "By subcategory", icon("fwd", "ico sm")) : null)));
          })),
          h("div", { class: "rcpt-rule" }),
          h("div", { class: "rcpt-total" }, h("span", null, "Total spent"), h("b", { class: "num" }, money(s.spent))),
          h("div", { class: "rcpt-sub" }, h("span", null, "Came in"), h("span", { class: "num" }, money(s.income))),
          h("div", { class: "rcpt-sub" }, h("span", null, left >= 0 ? "Left over" : "Overspent"), h("span", { class: "num" + (left < 0 ? " neg" : "") }, money(Math.abs(left)))),
          h("div", { class: "rcpt-rule" }),
          h("div", { class: "rcpt-code", "aria-hidden": "true" }),
          h("p", { class: "rcpt-thanks" }, "Thank you for tracking your money"))),
      h("button", { type: "button", class: "link-btn rcpt-share", on: { click: () => shareReceipt({ brand: brandPair(), title: `${tr("Receipt")} · ${monthName(m)}`, sub: `#${no}`, lines: cats.map(([id, v]) => { const c = cat(id); return { name: c ? tr(c.name) : tr("Uncategorized"), val: money(v, { show: true }), pct: s.spent ? v / s.spent * 100 : 0, color: c ? c.color : "#5b7083" }; }), subs: [[tr("Came in"), money(s.income, { show: true })], [tr(left >= 0 ? "Left over" : "Overspent"), money(Math.abs(left), { show: true })]], total: [tr("Total spent"), money(s.spent, { show: true })], thanks: tr("Thank you for tracking your money") }, `budgetsplit-${m}.png`, `${tr("Receipt")} · ${monthName(m)}`) } }, icon("share", "ico sm"), "Share receipt"));
  }

  function txEffect(x) {
    const amt = Number(x.amount) || 0;
    if (x.kind === "income" || x.kind === "loan_in") return toMain(amt, x.currency);
    if (x.kind === "expense" || x.kind === "loan_out") return -toMain(amt, x.currency);
    const to = acc(x.to_account_id);
    return -toMain(amt, x.currency) + (to ? toMain(Number(x.to_amount) || 0, to.currency) : 0);
  }
  function forecastData() {
    const k = "fc:" + ver + ":" + today();
    if (memo.has(k)) return memo.get(k);
    const t = today(), m = thisMonth();
    const endM = daysInMonth(m) - dayNo() < 6 ? shiftMonth(m, 1) : m;
    const start = monthStart(m), end = monthEnd(endM);
    const txns = rows("transactions").filter(x => x.account_id && DATE_RE.test(x.occurred_on));
    let res = null;
    if (txns.length >= 5 && rows("accounts").length) {
      const bal = balances();
      let now = 0;
      for (const a of rows("accounts")) now += toMain(bal.get(a.id) || 0, a.currency);
      const delta = new Map(), events = [];
      for (const x of txns) {
        if (x.occurred_on > t) { now -= txEffect(x); if (x.occurred_on <= end) events.push({ d: x.occurred_on, v: txEffect(x), name: x.note || (cat(x.category_id) || {}).name || "" }); }
        else if (x.occurred_on >= start) delta.set(x.occurred_on, (delta.get(x.occurred_on) || 0) + txEffect(x));
      }
      const sched = rows("rules").filter(r => acc(r.account_id) && DATE_RE.test(r.next_on) && (r.active || isBill(r)) && r.kind !== "transfer");
      const tomorrow = addDays(t, 1);
      for (const r of sched) {
        let next = r.next_on, n = 0;
        const v = toMain(Number(r.amount) || 0, r.currency) * (r.kind === "income" ? 1 : -1);
        while (next <= end && n++ < 8) {
          const late = next <= t;
          if (!late || isBill(r) || isSalaryRule(r)) { const d = late ? tomorrow : next; if (d <= end) events.push({ d, v, name: r.note || (cat(r.category_id) || {}).name || "", rule: r }); }
          next = nextMonthDay(next, r.day);
        }
      }
      const lb = loanBalances(), due = settings().loanDue;
      for (const p of rows("people")) {
        const d = due[p.id];
        if (!d || d <= t || d > end) continue;
        const v = toMain(netMine(p, lb.get(p.id) || 0), p.currency);
        if (Math.abs(v) > 0.5) events.push({ d, v, name: p.name, loan: true });
      }
      const from = addDays(t, -90);
      let sum = 0, first = t;
      for (const x of txns) {
        if (x.kind !== "expense" || x.rule_id || x.occurred_on <= from || x.occurred_on > t) continue;
        const a = Number(x.amount) || 0;
        if (sched.some(r => r.kind === "expense" && r.category_id === x.category_id && Math.abs(a - Number(r.amount)) <= Number(r.amount) * 0.25)) continue;
        sum += toMain(a, x.currency);
        if (x.occurred_on < first) first = x.occurred_on;
      }
      const span = Math.max(7, Math.min(90, -daysTo(first) + 1));
      const daily = sum / span;
      const pts = [];
      let v = now;
      const past = [];
      for (let d = t; d >= start; d = addDays(d, -1)) { past.push({ d, v }); v -= delta.get(d) || 0; }
      past.push({ d: addDays(start, -1), v });
      pts.push(...past.reverse());
      const byDay = new Map();
      for (const e of events) byDay.set(e.d, (byDay.get(e.d) || 0) + e.v);
      v = now;
      for (let d = tomorrow; d <= end; d = addDays(d, 1)) { v += (byDay.get(d) || 0) - daily; pts.push({ d, v, future: true }); }
      const ahead = pts.filter(p => p.d >= t);
      const low = ahead.reduce((a, b) => b.v < a.v ? b : a, ahead[0]);
      const firstNeg = ahead.find(p => p.v < 0) || null;
      res = { firstNeg, pts, events: events.filter(e => e.d > t || e.d === tomorrow).sort((a, b) => a.d.localeCompare(b.d)), now, daily, low, last: pts[pts.length - 1], t, end };
    }
    memo.set(k, res);
    return res;
  }
  function forecastCard() {
    const f = forecastData();
    if (!f || f.pts.length < 3) return null;
    const W = 340, H = 150, pX = 6, pT = 22, pB = 12;
    const vals = f.pts.map(p => p.v);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    if (lo < 0 && hi < 0) hi = 0;
    const span = hi - lo || Math.max(1, Math.abs(hi));
    lo -= span * 0.06; hi += span * 0.06;
    const n = f.pts.length;
    const X = i => pX + i * (W - 2 * pX) / (n - 1), Y = v => pT + (hi - v) / (hi - lo) * (H - pT - pB);
    const ti = f.pts.findIndex(p => p.d === f.t);
    const el = (tag, attrs) => { const e = document.createElementNS(SVGNS, tag); for (const [a, b] of Object.entries(attrs)) e.setAttribute(a, b); return e; };
    const line = list => list.map((p, i) => `${i ? "L" : "M"}${X(p.i).toFixed(1)},${Y(p.v).toFixed(1)}`).join(" ");
    const idx = f.pts.map((p, i) => ({ ...p, i }));
    const past = idx.slice(0, ti + 1), fut = idx.slice(ti);
    const gid = "fc-fill";
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "fc-chart", "aria-hidden": "true" });
    const defs = el("defs", {});
    const lg = el("linearGradient", { id: gid, x1: "0", y1: "0", x2: "0", y2: "1" });
    lg.append(el("stop", { offset: "0", class: "fc-stop-a" }), el("stop", { offset: "1", class: "fc-stop-b" }));
    defs.append(lg);
    svg.append(defs);
    for (const g of [0.25, 0.5, 0.75]) svg.append(el("line", { x1: "0", x2: String(W), y1: (pT + g * (H - pT - pB)).toFixed(1), y2: (pT + g * (H - pT - pB)).toFixed(1), class: "fc-grid" }));
    if (lo < 0 && hi > 0) svg.append(el("line", { x1: "0", x2: String(W), y1: Y(0).toFixed(1), y2: Y(0).toFixed(1), class: "fc-zero" }));
    if (past.length > 1) svg.append(el("path", { d: `${line(past)} L${X(ti).toFixed(1)},${H} L${X(0).toFixed(1)},${H} Z`, fill: `url(#${gid})` }), el("path", { d: line(past), class: "fc-past" }));
    if (fut.length > 1) svg.append(el("path", { d: line(fut), class: "fc-glow" }), el("path", { d: line(fut), class: "fc-future" }));
    svg.append(el("line", { x1: X(ti).toFixed(1), x2: X(ti).toFixed(1), y1: "12", y2: String(H), class: "fc-today" }));
    const byDay = new Map();
    for (const e of f.events) byDay.set(e.d, (byDay.get(e.d) || 0) + e.v);
    for (const [d, v] of byDay) { const p = idx.find(q => q.d === d); if (p) svg.append(el("circle", { cx: X(p.i).toFixed(1), cy: Y(p.v).toFixed(1), r: "3.6", class: v >= 0 ? "fc-in" : "fc-out" })); }
    const lowP = idx.find(q => q.d === f.low.d);
    if (lowP && lowP.i > ti) svg.append(el("circle", { cx: X(lowP.i).toFixed(1), cy: Y(lowP.v).toFixed(1), r: "7", class: "fc-low-ring" }), el("circle", { cx: X(lowP.i).toFixed(1), cy: Y(lowP.v).toFixed(1), r: "3", class: "fc-low" }));
    svg.append(el("circle", { cx: X(ti).toFixed(1), cy: Y(f.now).toFixed(1), r: "5.5", class: "fc-now" }));
    const pctX = i => X(i) / W * 100, pctY = v => Y(v) / H * 100;
    const tag = (i, v, text, cls) => { const x = pctX(i); return h("span", { class: "fc-tag " + cls + (x > 78 ? " end" : x < 22 ? " start" : ""), style: { left: x.toFixed(1) + "%", top: pctY(v).toFixed(1) + "%" } }, text); };
    const tags = [h("span", { class: "fc-tag today" + (pctX(ti) > 78 ? " end" : pctX(ti) < 22 ? " start" : ""), style: { left: pctX(ti).toFixed(1) + "%", top: "0%" } }, "Today")];
    const big = [...f.events].filter(e => !e.loan || Math.abs(e.v) > 0).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 2);
    const amt = (text, cls = "num") => h("span", { class: cls, dir: "ltr" }, text);
    for (const e of big) { const p = idx.find(q => q.d === e.d); if (p && e.name) tags.push(tag(p.i, p.v, [e.name, " ", amt(`${e.v >= 0 ? "+" : "−"}${money(Math.abs(e.v), { whole: true, compact: true })}`)], e.v >= 0 ? "in" : "out")); }
    const dd = d => dfmt({ day: "numeric", month: "short" }).format(new Date(d + "T12:00:00"));
    const lowFuture = f.low.d > f.t;
    const below = f.low.v < 0;
    const head = !payOn() && f.end.slice(0, 7) === thisMonth() ? "Month-end forecast" : "Forecast";
    return h("section", { class: "card fc-card" + (below ? " warn" : "") },
      h("div", { class: "card-head" }, h("h2", null, head)),
      h("div", { class: "fc-plot", role: "img", "aria-label": `${tr("Lowest point")} ${money(f.low.v, { whole: true, show: true })}, ${dd(f.low.d)}. ${tr(`On ${dd(f.end)}`)}: ${money(f.last.v, { whole: true, show: true })}.` }, svg, tags),
      h("div", { class: "fc-legend" },
        h("div", null, h("small", null, "Lowest point"), h("b", { class: "num" + (below ? " neg" : " gold") }, money(f.low.v, { whole: true })), h("span", null, lowFuture ? dd(f.low.d) : tr("Today"))),
        h("div", { class: "fc-end" }, h("small", null, `On ${dd(f.end)}`), h("b", { class: "num" + (f.last.v < 0 ? " neg" : "") }, money(f.last.v, { whole: true })), h("span", null, amt(`${f.last.v >= f.now ? "+" : "−"}${money(Math.abs(f.last.v - f.now), { whole: true })}`), " ", tr("from today")))),
      h("p", { class: "fc-note" + (below ? " warn" : "") }, below
        ? (f.now < 0 ? `Your accounts are below zero today. The lowest point is around ${dd(f.low.d)}.` : `You could go below zero around ${dd(f.firstNeg ? f.firstNeg.d : f.low.d)}. Move money in or spend less before then.`)
        : `Your usual ${money(f.daily, { whole: true })} a day, plus bills, repeating entries and loans due.`));
  }

  const homeStyle = () => storedSettings().homeStyle === "new" ? "new" : "old";
  const homeAskDue = () => !!(S.session && VAULT.key && storedSettings().onboarded && !storedSettings().homeStyle && !S.homeAsked && store.get("homeAskN", 0) < 3);
  function maybeAskHome() {
    if (S.view !== "home" || !homeAskDue() || maybeAskHome.t) return;
    let tries = 0;
    const attempt = () => {
      maybeAskHome.t = 0;
      if (S.view !== "home" || !homeAskDue()) return;
      if (S.onboarding || S.syncing || TOUR.el || (!S.syncedAt && navigator.onLine && tries < 15) || document.querySelector(".overlay, .lock, .viewer, .tour")) { if (++tries < 80) maybeAskHome.t = setTimeout(attempt, 700); return; }
      S.homeAsked = true;
      store.set("homeAskN", store.get("homeAskN", 0) + 1);
      homeAskSheet();
    };
    maybeAskHome.t = setTimeout(attempt, 900);
  }
  function homeAskSheet() {
    const pick = k => { saveSettings({ homeStyle: k }); closeSheet(); track("home", k); render(); window.scrollTo(0, 0); toast("Saved. You can switch anytime in Settings → App."); };
    const card = (k, title, text, art) => h("button", { type: "button", class: "ha-card", on: { click: () => pick(k) } }, h("span", { class: "ha-art ha-" + k, "aria-hidden": "true" }, art), h("strong", null, title), h("small", null, text));
    const bars = n => Array.from({ length: n }, () => h("i"));
    toneSheet("#3b74d0", "Which Home do you want?", h("div", { class: "form" },
      h("div", { class: "ha-pair" },
        card("new", "New", "Starts with an answer: how your month is going and how it will end.", [h("b", null, h("u"), h("u"), icon("chart", "ico sm")), ...bars(3)]),
        card("old", "Classic", "Starts with your total balance, then everything on one page.", [h("b", null, h("u", { class: "thin" }), h("em")), h("span", { class: "ha-tiles" }, bars(3)), ...bars(2)])),
      h("p", { class: "hint" }, "Your entries and settings stay the same. You can switch anytime in Settings → App.")));
  }

  function homeChart(f) {
    const W = innerWidth >= 900 ? 860 : 340, H = innerWidth >= 900 ? 130 : 84, P = 7, n = f.pts.length, vals = f.pts.map(p => p.v), hi = Math.max(...vals), lo = Math.min(...vals), span = hi - lo || 1;
    const X = i => P + i * (W - 2 * P) / (n - 1), Y = v => P + (hi - v) / span * (H - 2 * P);
    const el = (tag, at) => { const e = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); return e; };
    const ti = Math.max(0, f.pts.findIndex(p => p.d === f.t));
    const path = (a, b) => f.pts.slice(a, b).map((p, i) => `${i ? "L" : "M"}${X(a + i).toFixed(1)},${Y(p.v).toFixed(1)}`).join(" ");
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "nh-chart", "aria-hidden": "true" });
    svg.append(el("path", { d: path(0, ti + 1), class: "nh-past" }), el("path", { d: path(ti, n), class: "nh-next" }), el("circle", { cx: X(n - 1).toFixed(1), cy: Y(f.last.v).toFixed(1), r: "5.5", class: "nh-end" }));
    const day = d => dfmt({ day: "numeric", month: "short" }).format(new Date(d + "T12:00:00"));
    const x = X(ti) / W * 100;
    return h("div", { class: "nh-fc" }, svg, h("div", { class: "nh-days" }, x > 20 ? h("span", null, day(monthStart(thisMonth()))) : null, h("span", { class: "nh-today", style: { left: `${Math.max(7, Math.min(innerWidth < 360 ? 68 : 74, x)).toFixed(1)}%` } }, "Today"), h("span", { class: "nh-last" }, day(f.end))));
  }

  function homeWorth(total, pf) {
    const n = rows("accounts").filter(a => !a.archived).length;
    const paid = holdings().reduce((t, x) => t + (holdMain(x) == null ? costMain(x) || 0 : 0), 0);
    const pct = pf.cost ? pf.gain / pf.cost * 100 : null;
    const sub = pf.missing ? (pf.missing === holdings().length ? "What you paid" : "Some at what you paid") : pct == null ? `${holdings().length} ${tr(holdings().length === 1 ? "asset" : "assets")}` : `${pct >= 0 ? "+" : "−"}${Math.abs(pct).toFixed(1)}% ${tr("all time")}`;
    return h("div", { class: "nh-own" },
      h("div", { class: "nh-box" },
        h("button", { type: "button", on: { click: () => { store.set("homeOpen", "acc"); render(); const el = document.querySelector(".nh-more"); if (el) el.scrollIntoView({ behavior: RM.matches ? "auto" : "smooth", block: "center" }); } } },
          h("span", null, "Balance"), h("b", { class: "num" }, money(total)), h("small", null, `${n} ${tr(n === 1 ? "account" : "accounts")}`)),
        eyeButton()),
      h("div", { class: "nh-box" },
        h("button", { type: "button", on: { click: () => portfolioSheet() } },
          h("span", null, "Investments"), h("b", { class: "num" }, money(pf.value + paid, { whole: true })), h("small", { class: "num" + (pf.missing || pct == null ? "" : pct >= 0 ? " up" : " down") }, sub))));
  }

  function homeHero(m, safe, total, pf) {
    const p = planFor(m), over = safe ? -safe.left : 0, { mood } = spendState(), f = forecastData();
    const W = v => money(v, { whole: true });
    const bad = !!safe && safe.left < 0.5, tone = bad ? "over" : mood === "fast" ? "fast" : "calm";
    const title = !(p.base > 0) ? `You have ${W(total)}` : over > 0.5 ? `You're ${W(over)} over plan` : bad ? `Your spending money for ${monthName(m)} is used up` : mood === "fast" ? `You're spending fast. ${W(safe.perDay)} a day is left` : `You're on track. You can spend ${W(safe.perDay)} a day`;
    const line = !f ? "Add a few more entries to see where your month is heading." : f.firstNeg ? `At this pace, you'll go below zero on ${dayLabel(f.firstNeg.d)}.` : payOn() ? `At this pace, you'll have ${W(f.last.v)} on ${dayMonth(f.end)}.` : `At this pace, you'll end ${monthName(monthOf(f.end))} with ${W(f.last.v)}.`;
    const toPlan = () => { S.month = m; go("plan"); };
    return h("section", { class: "nh-hero" },
      p.base > 0 ? h("span", { class: "nh-tag " + tone }, h("i"), monthName(m)) : null,
      h("h2", null, title),
      h("p", { class: "nh-line" }, line),
      f && f.pts.length > 2 ? homeChart(f) : null,
      h("button", { type: "button", class: "nh-go", on: { click: !(p.base > 0) || !bad ? toPlan : () => overSheet(m) } }, !(p.base > 0) ? "Set up your monthly plan" : bad ? "See what pushed you over" : "See your plan"),
      pf ? homeWorth(total, pf) : h("div", { class: "nh-bal" }, h("span", null, "Balance"), h("b", { class: "num" }, money(total)), eyeButton()));
  }

  function overSheet(m) {
    const p = planFor(m), s = p.s, W = v => money(v, { whole: true }), spend = p.buckets.filter(b => !b.g.save), sum = k => spend.reduce((t, b) => t + b[k], 0);
    const groups = spend.filter(b => b.actual > b.planned + 0.5).sort((a, b) => (b.actual - b.planned) - (a.actual - a.planned));
    const cats = [...s.byCat].filter(([id, v]) => { const c = cat(id); return v > 0 && c && !c.virtual && spend.some(b => b.k === groupOf(c)); }).sort((a, b) => b[1] - a[1]).slice(0, 6), top = cats.length ? cats[0][1] : 1;
    toneSheet("#c94a48", "What pushed you over", h("div", { class: "form hold-form" },
      h("div", { class: "hhead" }, h("div", { class: "hhero" }, h("span", { class: "hhero-sub" }, spentIn(m)), h("strong", { class: "hhero-big num" }, W(sum("actual"))), h("span", { class: "hhero-pill num" }, `Your plan was ${W(sum("planned"))}`))),
      groups.length ? h("section", { class: "hcard" }, groups.map(b => h("div", { class: "ov-row", style: { "--c": b.g.color } }, h("i"), h("span", null, h("strong", null, b.g.name), h("small", { class: "num" }, `${W(b.actual)} of ${W(b.planned)}`)), h("b", { class: "num" }, `${W(b.actual - b.planned)} over`)))) : null,
      cats.length ? h("div", null, h("span", { class: "hlabel" }, "Biggest this month"), h("section", { class: "hcard" }, cats.map(([id, v]) => {
        const c = cat(id);
        return h("button", { type: "button", class: "ov-row tap", style: { "--c": c.color }, on: { click: () => { closeSheet(); S.filter = { q: c.name, kind: "expense", account: null }; go("activity"); } } },
          h("i"), h("span", null, h("strong", null, c.name), h("span", { class: "ov-bar" }, h("i", { style: { width: (v / top * 100).toFixed(1) + "%" } }))), h("b", { class: "num" }, W(v)));
      }))) : null,
      s.loanOut > 0.5 ? h("p", { class: "hint hcard-note" }, `The ${W(s.loanOut)} you gave to people isn't counted in your plan.`) : null), h("button", { type: "button", class: "btn", on: { click: () => { closeSheet(); S.month = m; go("plan"); } } }, "Open my plan"), { cls: "hold-sheet ov-sheet" });
  }

  function homeRows(m, safe, spentToday) {
    const W = v => money(v, { whole: true });
    const row = (ic, c, title, sub, val, fn) => h("button", { type: "button", class: "nh-row", on: { click: fn } }, h("span", { class: "nh-ic", style: { "--c": c } }, icon(ic, "ico")), h("strong", null, title), h("small", null, sub), h("b", { class: "num" }, val));
    const out = [];
    out.push(safe
      ? row("coin", safe.left < 0 ? "#c23a3a" : "#0e8257", safe.left > 0 ? "Safe to spend a day" : "Nothing left to spend", `${tr("Spent today")}: ${W(spentToday)}`, W(safe.perDay), () => { S.month = m; go("plan"); })
      : row("coin", "#0e8257", "Spent today", `${tr("This month")}: ${W(monthStats(m).spent)}`, W(spentToday), () => { S.filter = { q: "", kind: "all", account: null }; go("activity"); }));
    const next = upcomingRules(30).find(x => x.kind !== "income");
    if (next) { const c = cat(next.category_id), a = acc(next.account_id); out.push(row("cal", "#d97a1c", next.note || (c ? c.name : "Bill"), [dayLabel(next.next_on), a ? a.name : null].filter(Boolean).join(" · "), fmt(Number(next.amount), next.currency, { compact: true }), upcomingAll)); }
    const lb = loanBalances(), t = owedTotals();
    const who = [...rows("people").map(p => [p.name, toMain(netMine(p, lb.get(p.id) || 0), p.currency)]), ...[...GROUPS.list.values()].filter(g => g.joined).map(g => [g.meta.name, toMain(myGroupBalance(g), g.meta.currency)])];
    const mine = t.owed > 0.5, list = who.filter(x => mine ? x[1] > 0.5 : x[1] < -0.5).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    if (list.length) out.push(row("people", "#a82f60", mine ? "To collect" : "To repay", document.createTextNode(list.slice(0, 2).map(x => x[0]).join(", ") + (list.length > 2 ? ` +${list.length - 2}` : "")), W(mine ? t.owed : t.owe), () => go("people")));
    return out;
  }

  function homeMore(open) {
    const tile = (k, ic, label, fn) => h("button", { type: "button", class: "nh-tile" + (open === k ? " on" : ""), "aria-expanded": fn ? null : String(open === k), on: { click: fn || (() => { store.set("homeOpen", open === k ? null : k); render(); }) } }, icon(ic, "ico"), h("span", null, label));
    return h("section", { class: "nh-more" }, h("h2", null, "More"), h("div", { class: "nh-tiles" }, tile("acc", "bank", "Accounts"), tile("fc", "chart", "Forecast"), tile("goals", "piggy", "Goals"), tile("ins", "grid", "Insights", () => { S.month = thisMonth(); go("insights"); })));
  }

  function viewHome() {
    const st = settings();
    const bal = balances();
    const m = thisMonth();
    const s = monthStats(m);
    const safe = safeToSpend();
    let total = 0;
    const holds = new Map();
    for (const a of rows("accounts")) {
      const v = bal.get(a.id) || 0;
      holds.set(a.currency, (holds.get(a.currency) || 0) + v);
      total += toMain(v, a.currency);
    }
    const txns = rows("transactions").sort(byRecent);
    const accounts = rows("accounts").filter(a => !a.archived).sort(bySort);
    const out = h("div", { class: "stack home-grid" });
    S.homeTotal = total; S.homeSafe = safe;

    const trend = balanceTrend(total);
    const tDelta = total - trend.vals[0];
    const hasPf = holdings().length > 0;
    if (hasPf) loadPrices(false);
    CARD.back = false; CARD.front = "bal";
    // One card for everything you own: money + investments, the split, and the money trend. Nothing stacked or flipped.
    const pf = hasPf ? pfStats() : null;
    const pfVal = pf ? pf.value : 0;
    const worth = total + pfVal;
    const owed = owedTotals();
    const holdChips = [...holds].sort((p, q) => (q[0] === mainCur()) - (p[0] === mainCur()) || toMain(q[1], q[0]) - toMain(p[1], p[0]));
    const owedPills = [owed.owed > 0.5 ? h("button", { type: "button", class: "num hero-owed", on: { click: () => go("people") } }, `${money(owed.owed, { whole: true })} ${tr("to collect")}`) : null,
      owed.owe > 0.5 ? h("button", { type: "button", class: "num hero-owed hero-owe", on: { click: () => go("people") } }, `${money(owed.owe, { whole: true })} ${tr("to repay")}`) : null];
    const deltaEl = trend.moved && !S.hidden ? h("p", { class: "hero-delta num " + (tDelta >= 0 ? "up" : "down") }, `${tDelta >= 0 ? "▲" : "▼"} ${money(Math.abs(tDelta), { whole: true })}`, h("small", null, tr(hasPf ? "money, last 30 days" : "last 30 days"))) : null;
    let balCard;
    if (!hasPf) {
      balCard = h("section", { id: "w-bal", class: "hero one" },
        h("span", { class: "fx-glare", "aria-hidden": "true" }),
        h("span", { class: "hero-orb", "aria-hidden": "true" }),
        h("div", { class: "eye-line" }, h("p", { class: "hero-label" }, "Total balance"), eyeButton()),
        h("p", { class: "hero-total num" }, money(total)),
        deltaEl,
        h("div", { class: "hero-hold" }, holdChips.map(([c, v]) => h("span", { class: "num", title: curInfo(c).name }, fmt(v, c, { compact: true }))), owedPills),
        orbitView(trend));
    } else {
      const share = worth > 0 ? Math.max(0, Math.min(1, total / worth)) : 0.5;
      const pct = pf.cost ? pf.gain / pf.cost * 100 : null;
      const toAccounts = () => { const el = document.querySelector(".accs-card"); if (el) el.scrollIntoView({ behavior: RM.matches ? "auto" : "smooth", block: "start" }); };
      balCard = h("section", { id: "w-bal", class: "hero one worth" },
        h("span", { class: "fx-glare", "aria-hidden": "true" }),
        h("span", { class: "hero-orb", "aria-hidden": "true" }),
        h("div", { class: "eye-line" }, h("p", { class: "nw-label" }, "Everything you own"), eyeButton()),
        h("p", { class: "nw-total num" }, money(worth, { whole: true })),
        deltaEl,
        total > 0 || pfVal > 0 ? h("div", { class: "nw-split", "aria-hidden": "true" }, h("span", { class: "nw-m", style: { flex: String(share) } }), h("span", { class: "nw-p", style: { flex: String(1 - share) } })) : null,
        h("div", { class: "nw-legend" },
          h("button", { type: "button", class: "nw-box m", on: { click: toAccounts } },
            h("small", null, h("i", { class: "nw-dot m" }), h("span", { class: "hero-label" }, "Money")),
            h("b", { class: "hero-total num" }, money(total)),
            h("small", { class: "nw-sub num" }, holdChips.length > 1 ? holdChips.map(([c, v]) => fmt(v, c, { compact: true })).join(" · ") : `${rows("accounts").filter(a => !a.archived).length} ${tr("accounts")}`)),
          h("button", { type: "button", class: "nw-box p", on: { click: () => portfolioSheet() } },
            h("small", null, h("i", { class: "nw-dot p" }), h("span", { class: "nw-l" }, "Investments")),
            h("b", { class: "num nw-v" }, money(pfVal, { whole: true })),
            h("small", { class: "nw-sub num " + (pct == null ? "" : pct >= 0 ? "up" : "down") }, pct == null ? `${holdings().length} ${tr(holdings().length === 1 ? "asset" : "assets")}` : `${pct >= 0 ? "▲" : "▼"} ${Math.abs(pct).toFixed(1)}% ${tr("all time")}`))),
        owedPills.some(Boolean) ? h("div", { class: "hero-hold" }, owedPills) : null,
        (() => {
          if (!pf.missing) pfHistRecord(pfVal);
          const inv = pfSeries(trend.dates, pfVal);
          const both = { dates: trend.dates, vals: trend.vals.map((v, i) => v + inv.vals[i]) };
          const MODES = {
            m: { t: "Money", series: trend, opt: { lab: ".nw-box.m .hero-label", tot: ".nw-box.m .hero-total" } },
            p: { t: "Investments", series: inv, opt: { lab: ".nw-box.p .nw-l", tot: ".nw-box.p .nw-v", kind: "p" } },
            b: { t: "Both", series: both, opt: { lab: ".nw-label", tot: ".nw-total", split: { a: trend.vals, b: inv.vals } } }
          };
          let mode = store.get("nwMode", "m"); if (!MODES[mode]) mode = "m";
          // Home is patched in place on re-render, so the switch always works on the elements that are on screen (found from the tapped button), never on captured ones.
          const noteFor = k => k !== "m" && !inv.full ? (inv.since === today() ? tr("Your investments' history starts today and fills in day by day.") : `${tr("Investments tracked since")} ${dayLabel(inv.since)}.`) : "";
          const paint = (card, k) => {
            const seg = card.querySelector(".nw-seg"), slot = card.querySelector(".nw-chart"), note = card.querySelector(".nw-note");
            if (!seg || !slot || !note) return;
            for (const b of seg.children) { const on = b.dataset.m === k; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); }
            slot.replaceChildren(orbitView(MODES[k].series, MODES[k].opt));
            note.textContent = noteFor(k); note.hidden = !note.textContent;
          };
          const segBtns = ["m", "p", "b"].map(k => h("button", { type: "button", class: "nw-seg-b" + (k === mode ? " on" : ""), role: "tab", "aria-selected": String(k === mode), "data-m": k, on: { click: e => {
            const card = e.currentTarget.closest(".hero"); if (!card || e.currentTarget.classList.contains("on")) return;
            store.set("nwMode", k); paint(card, k);
          } } }, MODES[k].t));
          const nt = noteFor(mode);
          return [h("div", { class: "nw-head" }, h("div", { class: "nw-seg", role: "tablist" }, segBtns), h("small", { class: "nw-days" }, "30 days")),
            h("div", { class: "nw-chart", "data-m": mode }, orbitView(MODES[mode].series, MODES[mode].opt)),
            h("p", { class: "nw-note", hidden: !nt }, nt)];
        })());
    }
    const wallet = h("div", { class: "wallet" }, balCard);

    const pay = paydayCard() || periodCard();
    const mEnd = pay ? null : monthEndCard() || cashCheckCard();
    const coming = upcomingCard();
    const billTeaser = coming && coming.classList.contains("bill-teaser") ? coming : null;
    const bills = billTeaser ? null : coming;
    const sug = bills ? null : salarySuggest();
    const inv = hasPf ? null : portfolioCard();
    let splitTeaser = null;
    if (!rows("people").length && !GROUPS.list.size && !store.get("splitTeaserOff", false)) {
      splitTeaser = (h("section", { class: "split-teaser" },
        h("button", { type: "button", class: "split-teaser-x", "aria-label": "Hide", on: { click: () => { store.set("splitTeaserOff", true); render(); } } }, icon("close", "ico sm")),
        h("span", { class: "split-badge" }, icon("people", "ico sm")),
        h("div", null, h("strong", null, "Share costs with friends"), h("small", null, "Split a dinner, the rent or a trip, or track money you lent. Everyone sees who owes whom.")),
        h("button", { type: "button", class: "btn sm", on: { click: splitChooser } }, "Open Shared")));
    }

    const spentToday = s.days.get(today()) || 0;
    const tiles = (h("div", { class: "tiles" },
      h("button", { type: "button", class: "tile", on: { click: () => { S.filter = { q: "", kind: "all", account: null }; go("activity"); } } }, h("small", null, "Spent today"), h("strong", null, money(spentToday, { whole: true }))),
      h("button", { type: "button", class: "tile", on: { click: () => { S.month = m; go("insights"); } } }, h("small", null, payOn() ? `Since ${dayMonth(monthStart(m))}` : `Spent in ${monthShort(m)}`), h("strong", null, money(s.spent, { whole: true }))),
      safe
        ? h("button", { type: "button", class: "tile " + (safe.left >= 0 ? "good" : "bad"), on: { click: () => { S.month = m; go("plan"); } } }, h("small", null, "Safe to spend"), h("strong", null, money(safe.perDay, { whole: true })), h("span", null, "per day"))
        : h("button", { type: "button", class: "tile", on: { click: () => go("plan") } }, h("small", null, "Safe to spend"), h("strong", null, "—"), h("span", null, "Set a plan"))));

    const plan = planFor(m);
    let tank = null;
    if (plan.base > 0) {
      const left = plan.base - s.spent;
      const pct = Math.round(s.spent / plan.base * 100);
      const tone = left < 0 ? "#ff6b6b" : pct >= 80 ? "#f5a524" : "#2fd39a";
      tank = (h("section", { class: "card month-card tank-card" + (left < 0 ? " over" : pct >= 50 ? " wet" : ""), role: "button", tabindex: "0", on: { click: () => { if (performance.now() - ANIM_DRAG.at < 500) return; S.month = m; go("plan"); } } },
        h("canvas", { class: "tank", "data-pct": String(Math.min(1, s.spent / plan.base)), "data-c": tone, "aria-hidden": "true" }),
        h("span", { class: "tank-text" },
          h("span", { class: "tank-kicker" }, `${monthName(m)} plan`),
          h("strong", { class: "tank-pct num" }, `${pct}%`),
          h("span", { class: "tank-sub" }, `${money(s.spent, { whole: true })} of ${money(plan.base, { whole: true })} used`)),
        h("span", { class: "tank-side" },
          h("b", { class: "num" + (left < 0 ? " neg" : "") }, left >= 0 ? money(left, { whole: true }) : `−${money(-left, { whole: true })}`),
          h("small", null, left >= 0 ? "left" : "over"),
          h("small", { class: "tank-days" }, `${safe ? safe.daysLeft : 0} ${tr("days left")}`)),
        h("span", { class: "tank-hint" }, "Shake it")));
    }

    const loans = loansCard();

    const usage = new Map();
    const cutoff = ymd(new Date(Date.now() - 90 * 864e5));
    for (const t of txns) if (t.kind === "expense" && t.category_id && t.occurred_on >= cutoff) usage.set(t.category_id, (usage.get(t.category_id) || 0) + 1);
    const favs = rows("categories").filter(c => c.kind === "expense").sort((p, q) => (usage.get(q.id) || 0) - (usage.get(p.id) || 0) || bySort(p, q)).slice(0, 6);
    let quick = null;
    if (favs.length && accounts.length) {
      quick = (h("section", { class: "quick" },
        h("h2", null, "Quick add"),
        h("div", { class: "chips" }, favs.map(c => h("button", { type: "button", class: "chip fav", on: { click: () => txnSheet(null, { kind: "expense", category: c.id }) } },
          h("span", { class: "fav-dot", style: { background: c.color } }, catGlyph(c, "ico sm")), c.name)))));
    }

    const news = inboxCard();
    const remind = reminderCard() || reminderPill();
    const loose = txns.filter(t => (t.kind === "expense" || t.kind === "income") && !t.category_id && t.occurred_on >= ymd(new Date(Date.now() - 45 * 864e5))).sort(byRecent);
    let needsCat = null;
    if (loose.length) {
      const card = needsCat = h("section", { class: "card flush needs-cat" }, h("div", { class: "card-head" }, h("h2", null, "Needs a category"), h("span", { class: "hint num" }, String(loose.length))));
      for (const t of loose.slice(0, 3)) {
        const a = acc(t.account_id);
        card.append(h("button", { type: "button", class: "row", on: { click: () => txnSheet(t) } },
          h("span", { class: "dot gold" }, icon("plus", "ico sm")),
          h("span", { class: "row-main" }, h("span", { class: "row-title" }, t.note || "Tap to choose a category"), h("span", { class: "row-sub" }, [dayLabel(t.occurred_on), a ? a.name : null].filter(Boolean).join(" · "))),
          h("span", { class: "row-end " + (t.kind === "income" ? "pos" : "neg") }, (t.kind === "income" ? "+" : "−") + fmt(Number(t.amount), t.currency))));
      }
      if (loose.length > 3) card.append(h("button", { type: "button", class: "row-btn", on: { click: () => go("activity") } }, `See all ${loose.length}`));
    }
    const recap = recapCard();
    let tapTeaser = null;
    if (/iPhone/.test(navigator.userAgent) && store.get("qwiz", 0) < 3 && !store.get("tapTeaserOff", false)) {
      tapTeaser = (h("section", { class: "bill-teaser tap-teaser" },
        h("button", { type: "button", class: "split-teaser-x", "aria-label": "Hide", on: { click: () => { store.set("tapTeaserOff", true); render(); } } }, icon("close", "ico sm")),
        h("span", { class: "bill-badge" }, icon("phone", "ico sm")),
        h("div", null, h("strong", null, "Add without opening the app"), h("small", null, "Tap the back of your iPhone or say “Hey Siri, Add expense”. Takes about a minute to set up.")),
        h("button", { type: "button", class: "btn sm", on: { click: () => quickSheet() } }, "Set it up")));
    }

    const alerts = rows("categories").filter(c => c.kind === "expense" && Number(c.budget) > 0)
      .map(c => ({ c, spent: s.byCat.get(c.id) || 0, budget: Number(c.budget) }))
      .filter(a => a.spent >= a.budget * 0.8)
      .sort((a, b) => b.spent / b.budget - a.spent / a.budget);
    let budgets = null;
    if (alerts.length) {
      const nOver = alerts.filter(a => a.spent > a.budget).length;
      const nNear = alerts.length - nOver;
      budgets = (h("button", { type: "button", class: "remind-pill budget-pill", on: { click: () => budgetSheet(alerts) } },
        h("span", { class: "dot neutral bud-dot" }, icon("chart", "ico sm"), h("span", { class: "bud-count" }, String(alerts.length))),
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, "Budgets to check"),
          h("span", { class: "row-sub" }, [nOver ? `${nOver} over budget` : null, nNear ? `${nNear} almost used` : null].filter(Boolean).join(" · "))),
        icon("fwd")));
    }

    let start = null;
    const steps = [
      ["Set your opening balances", "Enter what each account holds today.", () => go("settings"), rows("accounts").some(a => Math.abs(Number(a.opening_balance) || 0) > 0.004)],
      ["Record your first expense", "It takes a few seconds.", () => txnSheet(null, { kind: "expense" }), txns.some(t => t.kind === "expense")],
      ["Set up your monthly plan", "Decide how your income is divided.", () => { S.month = m; go("plan"); }, planFor(m).base > 0]
    ];
    const doneN = steps.filter(x => x[3]).length;
    if (doneN < steps.length && txns.length < 30 && !store.get("startOff", false)) {
      start = h("section", { class: "card flush start-card" },
        h("div", { class: "card-head" }, h("h2", null, "Get started"),
          h("span", { class: "start-count num" }, `${doneN}/${steps.length}`),
          h("button", { type: "button", class: "split-teaser-x start-x", "aria-label": "Hide", on: { click: () => { store.set("startOff", true); render(); } } }, icon("close", "ico sm"))),
        h("div", { class: "start-bar", "aria-hidden": "true" }, steps.map(x => h("i", { class: x[3] ? "on" : "" }))),
        ...steps.map(([t, d, fn, done], i) => h("button", { type: "button", class: "row step" + (done ? " done" : ""), on: { click: fn } },
          h("span", { class: "dot " + (done ? "pos-dot" : "neutral") }, done ? icon("check", "ico sm") : String(i + 1)),
          h("span", { class: "row-main" }, h("span", { class: "row-title" }, t), h("span", { class: "row-sub" }, done ? tr("Done") : d)),
          done ? null : steps.findIndex(x => !x[3]) === i ? h("span", { class: "start-next nx" }, tr("Next")) : h("span", { class: "start-next" }, tr("To do")),
          icon("fwd"))));
    }

    const accTotal = accounts.reduce((t, a) => t + toMain(bal.get(a.id) || 0, a.currency), 0);
    const accPos = accounts.map(a => Math.max(0, toMain(bal.get(a.id) || 0, a.currency)));
    const accPosTot = accPos.reduce((p, q) => p + q, 0);
    const accCard = h("section", { class: "card accs-card" },
      h("div", { class: "accs-head" },
        h("div", null, h("h2", null, "Your accounts"), h("small", null, `${accounts.length} ${tr(accounts.length === 1 ? "account" : "accounts")}`)),
        h("div", { class: "accs-right" },
          h("strong", { class: "accs-total num" + (accTotal < 0 ? " neg" : "") }, money(accTotal, { whole: true })),
          h("button", { type: "button", class: "link-btn accs-toggle", on: { click: () => { S.accGrid = !S.accGrid; render(); } } }, icon(S.accGrid ? "card" : "plan", "ico sm"), S.accGrid ? "Show as cards" : "See all"))),
      accPosTot > 0 ? h("div", { class: "acc-dist", "aria-hidden": "true" }, accounts.map((a, i) => accPos[i] > 0 ? h("span", { class: "k-" + (KIND_ICON[a.kind] ? a.kind : "cash"), "data-i": String(i), style: { flex: String(accPos[i] / accPosTot) } }) : null)) : null,
      h("div", { class: (S.accGrid ? "acc-rail grid" : "acc-fan"), tabindex: S.accGrid ? null : "0", "aria-label": S.accGrid ? null : tr("Your accounts"), "data-share": S.accGrid ? null : JSON.stringify(accPos.map(v => accPosTot > 0 ? Math.round(v / accPosTot * 100) : 0)) },
        (() => { const seen = {}, off = { cash: 0, bank: 1, card: 2, savings: 3, wallet: 1 }; return accounts.map(a => { const k = KIND_ICON[a.kind] ? a.kind : "cash"; const n = seen[k] || 0; seen[k] = n + 1; return [a, (n + (off[k] || 0)) % 4]; }); })().map(([a, vi]) => {
          const v = bal.get(a.id) || 0, k = KIND_ICON[a.kind] ? a.kind : "cash";
          return h("button", { type: "button", class: "acard k-" + k + " v" + vi, "data-name": a.name, "data-acc": a.id, "aria-label": `${a.name}, ${KIND_LABEL[a.kind] || ""}, ${fmt(v, a.currency)}`, on: { click: e => openAccount(a.id, e.currentTarget) } },
            h("i", { class: "acard-art", "aria-hidden": "true" }),
            h("span", { class: "acard-top" }, h("span", { class: "acard-ico" }, icon(KIND_ICON[a.kind] || "cash", "ico sm")), h("span", { class: "acard-kind" }, KIND_LABEL[a.kind] || ""), k === "bank" || k === "card" || k === "wallet" ? h("i", { class: "acard-nfc", "aria-hidden": "true" }) : null, k === "bank" || k === "card" ? h("i", { class: "acard-chip" }) : null),
            h("span", { class: "acard-bal num" + (v < 0 ? " neg" : "") }, fmt(v, a.currency)),
            a.currency !== mainCur() ? h("span", { class: "acard-alt num" }, "≈ " + money(toMain(v, a.currency), { whole: true })) : h("span", { class: "acard-alt" }, "\u00a0"),
            h("span", { class: "acard-foot" }, h("span", { class: "acard-name" }, a.name), h("span", { class: "acard-cur" }, curTag(a.currency))));
        }),
        h("button", { type: "button", class: "acard add", "data-name": "", on: { click: () => accountSheet(null) } }, h("span", { class: "acard-ico" }, icon("plus", "ico sm")), h("strong", null, "Add account"), h("small", null, "Cash, bank, card, e-wallet…"))),
      S.accGrid ? null : h("div", { class: "fan-cap" }, h("span", { class: "fan-share num" }), h("button", { type: "button", class: "link-btn fan-go", on: { click: e => e.currentTarget.closest(".accs-card")?.querySelector(".acc-fan .acard.front")?.click() } }, "View entries", icon("fwd", "ico sm")), h("span", { class: "fan-dots", "aria-hidden": "true" }, [...accounts, null].map(() => h("i")))));
    let recent = null;
    if (txns.length) {
      recent = h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, "Recent"), h("button", { type: "button", class: "link-btn", on: { click: () => { S.filter = { q: "", kind: "all", account: null }; go("activity"); } } }, "See all")));
      txns.slice(0, 5).forEach(x => recent.append(txnRow(x)));
    }

    const goals = goalsCard(false);

    if (homeStyle() === "new") {
      out.classList.add("nh");
      const open = store.get("homeOpen", null);
      out.append(...[
        homeHero(m, safe, total, pf), start, pay, mEnd, needsCat, news, recap,
        ...homeRows(m, safe, spentToday), homeMore(open),
        open === "acc" ? accCard : open === "fc" ? forecastCard() || h("section", { class: "card" }, h("p", { class: "empty" }, "Add a few more entries to see where your month is heading.")) : open === "goals" ? goalsCard(true) : null
      ].filter(Boolean));
      return out;
    }
    out.append(...[
      wallet, start, tiles,
      budgets, pay, mEnd, needsCat, news, recap,
      accCard, tank, forecastCard(), bills, quick, recent,
      loans, goals, inv,
      remind, sug, billTeaser, splitTeaser, tapTeaser
    ].filter(Boolean));
    return out;
  }

  const canMorph = () => typeof document.startViewTransition === "function" && !RM.matches;
  function morphView(fromEl, update, findTo) {
    if (!canMorph() || !fromEl || !fromEl.isConnected) { update(); return; }
    const NAME = "bs-morph";
    let to = null;
    fromEl.style.viewTransitionName = NAME;
    S.vt = true;
    let t;
    try {
      t = document.startViewTransition(() => {
        fromEl.style.viewTransitionName = "";
        update();
        to = findTo();
        if (to) to.style.viewTransitionName = NAME;
      });
    } catch { fromEl.style.viewTransitionName = ""; S.vt = false; update(); return; }
    t.finished.catch(() => { }).finally(() => { S.vt = false; if (to) to.style.viewTransitionName = ""; fromEl.style.viewTransitionName = ""; });
  }
  function openAccount(id, el) {
    const y = window.scrollY;
    morphView(el, () => { S.filter = { q: "", kind: "all", account: id }; go("activity"); S.accFrom = { id, y }; }, () => document.querySelector(".acc-head"));
  }
  function closeAccount(e) {
    const from = S.accFrom;
    if (!from || from.id !== S.filter.account || S.view !== "activity") { S.filter.account = null; render(); return; }
    const head = e && e.currentTarget && e.currentTarget.closest(".acc-head");
    morphView(head, () => {
      S.filter.account = null; S.accFrom = null; S.view = "home"; track("view", "home");
      render();
      window.scrollTo(0, from.y);
    }, () => document.querySelector(`.acard[data-acc="${CSS.escape(from.id)}"]`));
  }

  function accountFilterSheet() {
    const bal = balances();
    const pick = id => { closeSheet(); S.filter.account = id; S.limit = 50; render(); window.scrollTo(0, 0); };
    const list = h("section", { class: "card flush" },
      h("button", { type: "button", class: "row", on: { click: () => pick(null) } }, h("span", { class: "dot neutral" }, icon("list", "ico sm")), h("span", { class: "row-main" }, h("span", { class: "row-title" }, "All accounts")), !S.filter.account ? icon("check", "ico sm") : null),
      ...rows("accounts").filter(a => !a.archived).sort(bySort).map(a => h("button", { type: "button", class: "row", on: { click: () => pick(a.id) } },
        h("span", { class: "dot acc-dot k-" + (KIND_ICON[a.kind] ? a.kind : "cash") }, icon(KIND_ICON[a.kind] || "cash", "ico sm")),
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, a.name), h("span", { class: "row-sub" }, KIND_LABEL[a.kind] || "")),
        h("span", { class: "row-end num" }, fmt(bal.get(a.id) || 0, a.currency)))));
    toneSheet("#7a5cd2", "Show entries from", list);
  }

  function viewActivity() {
    const out = h("div", { class: "stack" });
    const list = h("div", { class: "stack" });
    const setQ = e => { if (e.target.value === S.filter.q) return; S.filter.q = e.target.value; S.limit = 50; render(); };
    const search = h("input", { id: "q", type: "search", placeholder: "Search notes, categories, amounts", autocomplete: "off", enterkeyhint: "search", value: S.filter.q, "aria-label": "Search entries",
      on: { input: setQ, search: setQ, change: setQ } });
    setTimeout(() => { const live = document.getElementById("q"); if (live && live.value !== S.filter.q) { S.filter.q = live.value; S.limit = 50; render(); } }, 400);
    const kinds = [["all", "All"], ["expense", "Expenses"], ["income", "Income"], ["transfer", "Transfers"], ["loan", "Loans"]];
    const picked = S.filter.account && acc(S.filter.account);
    const chips = h("div", { class: "chips" },
      picked
        ? h("button", { type: "button", class: "chip acc-chip on k-" + (KIND_ICON[picked.kind] ? picked.kind : "cash"), "aria-label": `Showing ${picked.name} only. Tap to show all accounts.`, on: { click: () => { S.filter.account = null; render(); } } }, icon(KIND_ICON[picked.kind] || "cash", "ico sm"), picked.name, icon("close", "ico sm"))
        : h("button", { type: "button", class: "chip acc-chip", on: { click: accountFilterSheet } }, icon("bank", "ico sm"), "All accounts", icon("down", "ico sm")),
      kinds.map(([k, l]) => h("button", { type: "button", class: "chip", "aria-pressed": String(S.filter.kind === k), on: { click: () => { S.filter.kind = k; S.limit = 50; render(); } } }, l)));

    function fill() {
      const q = S.filter.q.trim().toLowerCase();
      const matches = rows("transactions").filter(x => {
        if (S.filter.kind !== "all" && x.kind !== S.filter.kind && !(S.filter.kind === "loan" && isLoanTx(x))) return false;
        if (S.filter.account && x.account_id !== S.filter.account && x.to_account_id !== S.filter.account) return false;
        if (!q) return true;
        const c = cat(x.category_id), a = acc(x.account_id), b = acc(x.to_account_id);
        return [x.note, c && c.name, (subOf(x) || {}).name, a && a.name, b && b.name, String(x.amount), isLoanTx(x) ? loanTitle(x) : null].some(v => v && String(v).toLowerCase().includes(q));
      }).sort(byRecent);
      const fa = S.filter.account && !q && S.filter.kind === "all" ? acc(S.filter.account) : null;
      const sel = S.filter.account ? acc(S.filter.account) : null;
      const head = sel ? (() => {
        const v = balances().get(sel.id) || 0;
        return h("section", { class: "acc acc-head k-" + (KIND_ICON[sel.kind] ? sel.kind : "cash") },
          h("span", { class: "acc-top" }, h("span", { class: "acc-ico" }, icon(KIND_ICON[sel.kind] || "cash", "ico sm")), h("span", { class: "acc-kind" }, `${KIND_LABEL[sel.kind] || ""} · ${curTag(sel.currency)}`),
            h("button", { type: "button", class: "acc-x", "aria-label": "Show all accounts", on: { click: closeAccount } }, icon("close", "ico sm"))),
          h("span", { class: "acc-name" }, sel.name),
          h("span", { class: "acc-bal num" + (v < 0 ? " neg" : "") }, fmt(v, sel.currency)),
          sel.currency !== mainCur() ? h("small", { class: "acc-alt num" }, "≈ " + money(toMain(v, sel.currency), { whole: true })) : null,
          h("span", { class: "acc-btns" },
            h("button", { type: "button", class: "acc-btn", on: { click: () => balanceSheet(sel) } }, icon("pencil", "ico sm"), "Change balance"),
            h("button", { type: "button", class: "acc-btn", on: { click: () => accountSheet(sel) } }, icon("gear", "ico sm"), "Edit account")));
      })() : null;
      const startCard = fa ? h("section", { class: "card flush" }, h("button", { type: "button", class: "row", on: { click: () => openingSheet(fa) } },
        h("span", { class: "dot neutral" }, icon("coin", "ico sm")),
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, "Starting balance"), h("span", { class: "row-sub" }, "What the account had when you added it. Tap to change")),
        h("span", { class: "row-end num" }, fmt(Number(fa.opening_balance) || 0, fa.currency)))) : null;
      if (!matches.length) {
        list.replaceChildren(...[head, h("p", { class: "empty" }, q || S.filter.kind !== "all" ? "No entries match your search." : S.filter.account ? "No entries in this account yet." : "No entries yet. Tap + to add one."), startCard].filter(Boolean));
        return;
      }
      const shown = matches.slice(0, S.limit);
      const groups = new Map();
      for (const x of shown) { if (!groups.has(x.occurred_on)) groups.set(x.occurred_on, []); groups.get(x.occurred_on).push(x); }
      const cards = [...groups].map(([d, xs]) => {
        const spent = xs.filter(x => x.kind === "expense").reduce((a, x) => a + txMain(x), 0);
        const got = xs.filter(x => x.kind === "income").reduce((a, x) => a + txMain(x), 0);
        const sums = [got ? h("span", { class: "num pos-text" }, "+" + money(got)) : null, spent ? h("span", { class: "num neg-text" }, "−" + money(spent)) : null].filter(Boolean);
        return h("section", { class: "card flush day" + (d === today() ? " is-today" : "") },
          h("div", { class: "day-head" }, h("span", { class: "day-name" }, dayLabel(d)),
            h("span", { class: "day-sums" }, sums.length ? sums : S.filter.kind === "all" && !S.filter.q.trim() ? h("span", { class: "day-zero" }, icon("check", "ico sm"), "No spending") : null)),
          xs.map(txnRow));
      });
      let more = null;
      if (matches.length > shown.length) cards.push(more = h("button", { type: "button", id: "act-more", class: "btn alt", on: { click: () => { S.limit += 100; render(); } } }, `Show more (${matches.length - shown.length})`));
      else if (startCard) cards.push(startCard);
      list.replaceChildren(...[head, ...cards].filter(Boolean));
      if (more && "IntersectionObserver" in window) {
        const io = new IntersectionObserver(es => { if (es.some(en => en.isIntersecting)) { io.disconnect(); S.limit += 100; render(); } }, { rootMargin: "600px 0px" });
        requestAnimationFrame(() => { const el = document.getElementById("act-more"); if (el) io.observe(el); });
      }
    }
    fill();
    const clearQ = h("button", { type: "button", class: "search-x", "aria-label": "Clear search", on: { pointerdown: e => e.preventDefault(), click: e => { e.preventDefault(); const live = document.getElementById("q"); if (live) { live.value = ""; live.focus(); } S.filter.q = ""; S.limit = 50; render(); } } }, icon("close", "ico sm"));
    out.append(h("label", { class: "search" }, icon("search"), search, clearQ), chips, list);
    return out;
  }

  function planTabs() {
    return h("div", { class: "pl-seg pi-seg", role: "group", "aria-label": tr("Plan and Insights") },
      [["plan", "Plan"], ["insights", "Insights"]].map(([k, t]) => h("button", { type: "button", "aria-pressed": String(S.view === k), on: { click: () => { if (S.view !== k) go(k); } } }, t)));
  }

  function monthSwitcher(ahead = 0) {
    const m = S.month || thisMonth();
    const last = shiftMonth(thisMonth(), ahead);
    const step = k => { const p = payPeriods(); let x = shiftMonth(m, k); while (p && p.gap(x)) x = shiftMonth(x, k); S.month = x; render(); };
    return h("div", { class: "month" },
      h("button", { type: "button", class: "icon-btn", "aria-label": "Previous month", on: { click: () => step(-1) } }, icon("back")),
      h("button", { type: "button", class: "month-pick", "aria-label": `${monthLabel(m)}. ${tr("When your month starts")}`, on: { click: periodSheet } }, h("strong", null, monthLabel(m)), icon("chev", "ico sm")),
      h("button", { type: "button", class: "icon-btn", "aria-label": "Next month", disabled: m >= last, on: { click: () => step(1) } }, icon("fwd")));
  }

  function subSplit(m, id, kind) {
    const c = cat(id), sums = new Map();
    if (!subsOf(c).length) return null;
    for (const x of rows("transactions")) {
      if (x.kind !== kind || x.category_id !== id || monthOf(x.occurred_on) !== m) continue;
      const o = subOf(x), k = o ? o.id : "";
      sums.set(k, (sums.get(k) || 0) + txMain(x));
    }
    if (![...sums.keys()].some(Boolean)) return null;
    return [...sums].sort((p, q) => !p[0] - !q[0] || q[1] - p[1]).map(([k, v]) => ({ name: k ? subsOf(c).find(o => o.id === k).name : tr("No subcategory"), none: !k, v }));
  }

  function catMonthSheet(m, id, kind, back) {
    const c = cat(id), split = subSplit(m, id, kind);
    if (!c || !split) return;
    const list = rows("transactions").filter(x => x.kind === kind && x.category_id === id && monthOf(x.occurred_on) === m).sort(byRecent);
    const total = split.reduce((t, o) => t + o.v, 0), top = Math.max(...split.map(o => o.v)) || 1;
    toneSheet(c.color, `${tr(c.name)} · ${monthName(m)}`, h("div", { class: "mk-sheet" },
      back ? h("button", { type: "button", class: "link-btn mk-back", on: { click: back } }, icon("back", "ico sm"), "Back") : null,
      h("div", { class: "mk-hero k-" + kind }, h("small", null, kind === "income" ? "Came in" : "Spent"), h("strong", { class: "num" }, money(total)), h("span", null, `${list.length} ${tr(list.length === 1 ? "entry" : "entries")}`)),
      h("section", { class: "card flush mk-cats" }, h("div", { class: "card-head" }, h("h2", null, "By subcategory")),
        split.map(o => h("div", { class: "mk-cat" + (o.none ? " none" : "") }, h("span", { class: "mk-cat-top" }, h("i", { style: { background: c.color } }), h("span", null, o.name), h("b", { class: "num" }, money(o.v, { whole: true })), h("small", { class: "num" }, `${Math.round(o.v / (total || 1) * 100)}%`)), h("span", { class: "bar" }, h("span", { style: { width: (o.v / top * 100) + "%", background: c.color } }))))),
      h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, "Entries")), list.map(txnRow))), null, { fill: true });
  }

  function monthKindSheet(m, kind) {
    const s = monthStats(m);
    const kinds = kind === "expense" ? ["expense", "loan_out"] : kind === "income" ? ["income", "loan_in"] : ["expense", "loan_out", "income", "loan_in"];
    const list = [...rows("transactions"), ...loanOnlyTx(m)].filter(x => monthOf(x.occurred_on) === m && kinds.includes(x.kind)).sort(byRecent);
    const title = kind === "expense" ? tr(spentIn(m)) : kind === "income" ? `${tr("Came in")} · ${monthName(m)}` : `${monthName(m)} · ${tr("in and out")}`;
    const sums = new Map();
    for (const x of list) { const k = x.kind === "loan_out" ? "e:__lent" : x.kind === "loan_in" ? "i:__borrowed" : (x.kind === "income" ? "i:" : "e:") + (x.category_id || ""); sums.set(k, (sums.get(k) || 0) + txMain(x)); }
    const total = kind === "expense" ? s.spent : kind === "income" ? s.income : s.income - s.spent;
    const breakdown = [...sums].filter(([k]) => kind === "both" || k.startsWith(kind === "income" ? "i:" : "e:")).sort((p, q) => q[1] - p[1]);
    const bigK = kind === "both" ? null : (breakdown[0] || [0, 1])[1];
    const body = h("div", { class: "mk-sheet" },
      h("div", { class: "mk-hero k-" + kind },
        h("small", null, kind === "both" ? (total >= 0 ? "Left over" : "Overspent") : kind === "income" ? "Came in" : "Spent"),
        h("strong", { class: "num" }, money(Math.abs(total))),
        h("span", null, kind === "both" ? `${money(s.income, { whole: true })} ${tr("in")} · ${money(s.spent, { whole: true })} ${tr("out")}` : `${list.length} ${tr(list.length === 1 ? "entry" : "entries")}`)),
      kind === "both" ? h("div", { class: "mk-split" },
        h("button", { type: "button", class: "mk-half in", on: { click: () => monthKindSheet(m, "income") } }, h("small", null, "Came in"), h("b", { class: "num" }, money(s.income, { whole: true })), h("i", { style: { width: (s.income + s.spent ? s.income / Math.max(s.income, s.spent) * 100 : 0) + "%" } })),
        h("button", { type: "button", class: "mk-half out", on: { click: () => monthKindSheet(m, "expense") } }, h("small", null, "Spent"), h("b", { class: "num" }, money(s.spent, { whole: true })), h("i", { style: { width: (s.income + s.spent ? s.spent / Math.max(s.income, s.spent) * 100 : 0) + "%" } }))) : null,
      kind !== "both" && breakdown.length ? h("section", { class: "card flush mk-cats" }, h("div", { class: "card-head" }, h("h2", null, kind === "income" ? "Where it came from" : "By category")),
        breakdown.map(([k, v]) => { const c = cat(k.slice(2)); const color = c ? c.color : "#5b7083"; const split = c && !c.virtual && subSplit(m, c.id, kind); return h(split ? "button" : "div", split ? { type: "button", class: "mk-cat has-subs", on: { click: () => catMonthSheet(m, c.id, kind, () => monthKindSheet(m, kind)) } } : { class: "mk-cat" }, h("span", { class: "mk-cat-top" }, h("i", { style: { background: color } }), h("span", null, c ? c.name : kind === "income" ? "Other income" : "Uncategorized"), c && c.virtual ? h("em", { class: "loan-tag" }, "Loan") : null, h("b", { class: "num" }, money(v, { whole: true })), h("small", { class: "num" }, `${Math.round(v / (total || 1) * 100)}%`), split ? icon("fwd", "ico sm") : null), h("span", { class: "bar" }, h("span", { style: { width: (v / bigK * 100) + "%", background: color } }))); })) : null,
      list.length ? h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, "Entries")), list.map(txnRow)) : h("p", { class: "empty" }, kind === "income" ? `Nothing came in during ${monthName(m)}.` : `No spending in ${monthName(m)}.`));
    toneSheet(kind === "income" ? "#17936a" : kind === "left" ? "#3b74d0" : "#c9621d", title, body, null, { fill: true });
  }

  let repMemo = { ver: -1, value: [] };
  const findRepeating = () => asCalendar(findRepeatingRaw);
  function findRepeatingRaw() {
    if (repMemo.ver === ver) return repMemo.value;
    const since = ymd(new Date(Date.now() - 125 * 864e5));
    const ruleNotes = new Set(rows("rules").map(r => String(r.note || "").trim().toLowerCase()).filter(Boolean));
    const groups = new Map();
    for (const x of rows("transactions")) {
      if (x.kind !== "expense" || x.rule_id || x.occurred_on < since) continue;
      const note = String(x.note || "").trim().toLowerCase();
      if (note.length < 2 || ruleNotes.has(note)) continue;
      const k = note + "|" + (x.category_id || "");
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(x);
    }
    const out = [];
    for (const list of groups.values()) {
      const months = new Map();
      for (const x of list) { const m = monthOf(x.occurred_on); if (!months.has(m)) months.set(m, x); }
      if (months.size < 2 || list.length > months.size + 1) continue;
      const pick = [...months.values()].sort((p, q) => p.occurred_on < q.occurred_on ? -1 : 1);
      const vals = pick.map(x => txMain(x)).sort((p, q) => p - q), mid = vals[Math.floor(vals.length / 2)];
      if (!(mid > 0) || vals.some(v => Math.abs(v - mid) > mid * 0.15)) continue;
      const days = pick.map(x => Number(x.occurred_on.slice(8)));
      if (Math.max(...days) - Math.min(...days) > 6) continue;
      const last = pick[pick.length - 1];
      out.push({ note: String(last.note).trim(), category_id: last.category_id, account_id: last.account_id, amount: Number(last.amount), currency: last.currency, day: Math.min(28, days[days.length - 1]), monthly: mid, count: months.size });
    }
    out.sort((p, q) => q.monthly - p.monthly);
    repMemo = { ver, value: out };
    return out;
  }
  function repeatCard() {
    const list = findRepeating().filter(r => !store.get("repSkip:" + r.note.toLowerCase(), false));
    if (!list.length) return null;
    const yearly = list.reduce((t, r) => t + r.monthly * 12, 0);
    return h("section", { class: "card rep-card" },
      h("div", { class: "card-head" }, h("h2", null, "Repeating payments"), h("span", { class: "hint num" }, `${money(yearly, { whole: true })} ${tr("a year")}`)),
      h("p", { class: "hint" }, "These look like they come back every month. Make them bills to get a reminder before each one."),
      list.slice(0, 5).map(r => { const c = cat(r.category_id); return h("div", { class: "row" },
        h("span", { class: "dot", style: { background: c ? c.color : "#5b7083" } }, icon(c ? catIconName(c) || "repeat" : "repeat", "ico sm")),
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, r.note), h("span", { class: "row-sub wrap num" }, `${fmt(r.amount, r.currency, { show: true })} ${tr("a month, around the")} ${r.day}`)),
        h("button", { type: "button", class: "btn sm alt mcheck-fix", on: { click: () => billSheet(null, r) } }, "Make it a bill"),
        h("button", { type: "button", class: "icon-btn", "aria-label": "Not repeating", on: { click: () => { store.set("repSkip:" + r.note.toLowerCase(), true); render(); } } }, icon("close", "ico sm"))); }));
  }

  async function receiptImage(d) {
    const W = 1080, P = 72, mono = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace', sans = '-apple-system, "Segoe UI", Roboto, "Noto Sans Arabic", sans-serif';
    const lineH = 92, H = 520 + d.lines.length * lineH + d.subs.length * 56 + 330;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d");
    x.fillStyle = "#0b3a2d"; x.fillRect(0, 0, W, H);
    const top = 40, bottom = H - 40, L = 40, Rr = W - 40;
    x.fillStyle = "#fbf8ef";
    x.beginPath(); x.moveTo(L, top);
    for (let i = L; i < Rr; i += 24) { x.lineTo(i + 12, top + 12); x.lineTo(i + 24, top); }
    x.lineTo(Rr, bottom);
    for (let i = Rr; i > L; i -= 24) { x.lineTo(i - 12, bottom - 12); x.lineTo(i - 24, bottom); }
    x.closePath(); x.fill();
    const ink = "#2b2a24", mut = "#77735f";
    x.textAlign = "center"; x.fillStyle = "#0d1a14"; x.font = `800 64px ${sans}`;
    const b1 = d.brand[0], b2 = d.brand[1], w1 = x.measureText(b1).width, w2 = x.measureText(b2).width;
    x.textAlign = "left"; x.fillText(b1, W / 2 - (w1 + w2) / 2, top + 130); x.fillStyle = "#b8862a"; x.fillText(b2, W / 2 - (w1 + w2) / 2 + w1, top + 130);
    x.textAlign = "center"; x.fillStyle = ink; x.font = `500 30px ${mono}`; x.fillText(d.title.toUpperCase().split("").join(" ").replace(/ {3}/g, "  "), W / 2, top + 190);
    x.fillStyle = mut; x.font = `400 26px ${mono}`; x.fillText(d.sub, W / 2, top + 234);
    const rule = y => { x.strokeStyle = "#c9c3ad"; x.setLineDash([10, 8]); x.lineWidth = 2; x.beginPath(); x.moveTo(L + P - 20, y); x.lineTo(Rr - P + 20, y); x.stroke(); x.setLineDash([]); };
    let y = top + 290; rule(y); y += 70;
    const dots = (fromX, toX, yy) => { x.fillStyle = "#b9b39c"; for (let i = fromX; i < toX; i += 14) x.fillRect(i, yy - 6, 4, 4); };
    for (const ln of d.lines) {
      x.font = `600 34px ${mono}`; x.fillStyle = ink; x.textAlign = "left";
      let name = ln.name; while (x.measureText(name).width > 560 && name.length > 4) name = name.slice(0, -2);
      if (name !== ln.name) name += "…";
      x.fillText(name, L + P - 20, y);
      const nw = x.measureText(name).width;
      x.textAlign = "right"; x.font = `800 36px ${mono}`; x.fillText(ln.val, Rr - P + 20, y);
      const vw = x.measureText(ln.val).width;
      dots(L + P - 20 + nw + 16, Rr - P + 20 - vw - 16, y);
      const bw = (Rr - L - 2 * P) * 0.62;
      x.fillStyle = "#e7e2cf"; x.fillRect(L + P - 20, y + 20, bw, 8);
      x.fillStyle = ln.color || "#2e9e6b"; x.fillRect(L + P - 20, y + 20, Math.max(8, bw * Math.min(1, ln.pct / 100)), 8);
      x.textAlign = "right"; x.fillStyle = mut; x.font = `400 24px ${mono}`; x.fillText(`${Math.round(ln.pct)}%`, Rr - P + 20, y + 32);
      y += lineH;
    }
    y -= 20; rule(y); y += 60;
    for (const [k, v] of d.subs) { x.textAlign = "left"; x.fillStyle = mut; x.font = `400 28px ${mono}`; x.fillText(k, L + P - 20, y); x.textAlign = "right"; x.fillText(v, Rr - P + 20, y); y += 56; }
    y -= 10; rule(y); y += 80;
    x.textAlign = "left"; x.fillStyle = ink; x.font = `700 32px ${mono}`; x.fillText(d.total[0].toUpperCase(), L + P - 20, y);
    x.textAlign = "right"; x.font = `800 56px ${sans}`; x.fillText(d.total[1], Rr - P + 20, y + 6);
    y += 50;
    let bx = L + P + 10, seed = 7;
    x.fillStyle = ink;
    while (bx < Rr - P - 10) { seed = (seed * 9301 + 49297) % 233280; const wv = 2 + (seed % 5); x.fillRect(bx, y, wv, 90); bx += wv + 3 + (seed % 4); }
    y += 140; x.textAlign = "center"; x.fillStyle = mut; x.font = `500 24px ${mono}`; x.fillText(d.thanks.toUpperCase(), W / 2, y);
    return await new Promise(res => c.toBlob(res, "image/png"));
  }
  async function shareReceipt(d, name, text) {
    try {
      const blob = await receiptImage(d);
      if (!blob) throw 0;
      const file = new File([blob], name, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); track("view", "share_receipt"); return; }
      const url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast("Receipt saved as an image.");
    } catch (e) { if (!e || e.name !== "AbortError") toast("Couldn't share the receipt. Try again.", "error"); }
  }
  const brandPair = () => LANG === "ar" ? ["ميزانية ", "وتقسيم"] : ["Budget", "Split"];

  const yearSheet = y => asCalendar(() => yearSheetRaw(y));
  function yearSheetRaw(y) {
    track("view", "year_review");
    const last = Math.min(12, y < Number(today().slice(0, 4)) ? 12 : Number(today().slice(5, 7)));
    const months = Array.from({ length: last }, (_, i) => `${y}-${String(i + 1).padStart(2, "0")}`);
    const by = new Map(), per = [];
    let spent = 0, income = 0, count = 0;
    for (const m of months) {
      const st = monthStats(m);
      spent += st.spent; income += st.income; count += st.count;
      per.push([m, st.spent]);
      for (const [id, v] of st.byCat) if (v > 0) by.set(id, (by.get(id) || 0) + v);
    }
    const notes = new Map();
    for (const x of rows("transactions")) if (x.kind === "expense" && x.occurred_on.slice(0, 4) === String(y) && x.note) { const k = x.note.trim(); notes.set(k, (notes.get(k) || 0) + 1); }
    const fav = [...notes].sort((p, q) => q[1] - p[1])[0];
    const used = per.filter(e => e[1] > 0);
    const hi = used.slice().sort((p, q) => q[1] - p[1])[0], lo = used.slice().sort((p, q) => p[1] - q[1])[0];
    const cats = [...by].sort((p, q) => q[1] - p[1]).slice(0, 8);
    const saved = income - spent;
    const body = h("div", { class: "form yir" });
    if (!count) {
      body.append(h("p", { class: "empty" }, `${tr("No entries in")} ${y}.`));
    } else {
      body.append(
        h("div", { class: "yir-hero" },
          h("div", null, h("small", null, "Spent"), h("strong", { class: "num" }, money(spent, { whole: true, show: true }))),
          h("div", null, h("small", null, "Came in"), h("strong", { class: "num" }, money(income, { whole: true, show: true }))),
          h("div", null, h("small", null, saved >= 0 ? "Saved" : "Overspent"), h("strong", { class: "num" + (saved < 0 ? " neg" : " pos") }, money(Math.abs(saved), { whole: true, show: true })))),
        h("section", { class: "rcpt-card printed" }, h("div", { class: "rcpt-clip" }, h("div", { class: "rcpt" },
          h("div", { class: "rcpt-head" }, h("strong", null, ...brandMark()), h("span", null, `${tr("Year in review")} · ${y}`), h("small", { class: "num" }, `${count} ${tr("entries")}`)),
          h("div", { class: "rcpt-rule" }),
          h("ul", { class: "rcpt-items" }, cats.map(([id, v], i) => { const c = cat(id), pct = spent ? v / spent * 100 : 0; return h("li", { style: { "--c": c ? c.color : "#5b7083", "--p": pct.toFixed(1) + "%", "--i": String(i) } }, h("div", null,
            h("span", { class: "rcpt-line" }, h("span", { class: "rcpt-name" }, c ? tr(c.name) : tr("Uncategorized")), h("i", { class: "rcpt-dots" }), h("b", { class: "num" }, money(v, { whole: true, show: true }))),
            h("span", { class: "rcpt-meta num" }, h("span", { class: "rcpt-bar" }), `${Math.round(pct)}%`))); })),
          h("div", { class: "rcpt-rule" }),
          hi ? h("div", { class: "rcpt-sub" }, h("span", null, "Biggest month"), h("span", { class: "num" }, `${monthName(hi[0])} · ${money(hi[1], { whole: true, show: true })}`)) : null,
          lo && lo !== hi ? h("div", { class: "rcpt-sub" }, h("span", null, "Lightest month"), h("span", { class: "num" }, `${monthName(lo[0])} · ${money(lo[1], { whole: true, show: true })}`)) : null,
          h("div", { class: "rcpt-sub" }, h("span", null, "Monthly average"), h("span", { class: "num" }, money(spent / Math.max(1, used.length), { whole: true, show: true }))),
          fav && fav[1] > 2 ? h("div", { class: "rcpt-sub" }, h("span", null, "Most often"), h("span", null, `${fav[0]} · ${fav[1]}×`)) : null,
          h("div", { class: "rcpt-rule" }),
          h("div", { class: "rcpt-total" }, h("span", null, "Total spent"), h("b", { class: "num" }, money(spent, { show: true }))),
          h("div", { class: "rcpt-code", "aria-hidden": "true" }),
          h("p", { class: "rcpt-thanks" }, "Thank you for tracking your money")))));
    }
    const yrs = [...new Set(rows("transactions").map(x => Number(String(x.occurred_on).slice(0, 4))).filter(Boolean))].sort();
    const nav = yrs.length > 1 ? h("div", { class: "chips wrap yir-years" }, yrs.map(v => h("button", { type: "button", class: "chip", "aria-pressed": String(v === y), on: { click: () => { closeSheet(); setTimeout(() => yearSheet(v), 300); } } }, String(v)))) : null;
    if (nav) body.prepend(nav);
    const text = `${tr("My year with BudgetSplit")} ${y}: ${tr("spent")} ${money(spent, { whole: true, show: true })}, ${tr("came in")} ${money(income, { whole: true, show: true })}${cats[0] ? `. ${tr("Top")}: ${tr((cat(cats[0][0]) || {}).name || "")}` : ""}.`;
    const shareData = () => ({ brand: brandPair(), title: `${tr("Year in review")} · ${y}`, sub: `${count} ${tr("entries")}`, lines: cats.map(([id, v]) => { const c = cat(id); return { name: c ? tr(c.name) : tr("Uncategorized"), val: money(v, { whole: true, show: true }), pct: spent ? v / spent * 100 : 0, color: c ? c.color : "#5b7083" }; }),
      subs: [hi ? [tr("Biggest month"), `${monthName(hi[0])} · ${money(hi[1], { whole: true, show: true })}`] : null, lo && lo !== hi ? [tr("Lightest month"), `${monthName(lo[0])} · ${money(lo[1], { whole: true, show: true })}`] : null, [tr("Came in"), money(income, { whole: true, show: true })], [tr(saved >= 0 ? "Saved" : "Overspent"), money(Math.abs(saved), { whole: true, show: true })]].filter(Boolean),
      total: [tr("Total spent"), money(spent, { show: true })], thanks: tr("Thank you for tracking your money") });
    const btn = count ? h("button", { type: "button", class: "btn", on: { click: () => shareReceipt(shareData(), `budgetsplit-${y}.png`, text) } }, icon("share", "ico sm"), "Share receipt") : null;
    toneSheet("#d39a1c", `${tr("Year in review")} ${y}`, body, btn, { fill: true });
  }

  function spendCalendar(m, s) {
    const t = today(), n = daysInMonth(m), isCur = m === thisMonth();
    if (m > thisMonth()) return null;
    const last = isCur ? dayNo() : n;
    let max = 0, zero = 0;
    for (let d = 1; d <= last; d++) { const v = s.days.get(dayAt(m, d)) || 0; if (v > max) max = v; if (!v) zero++; }
    if (!max) return null;
    { const vs = [...s.days.values()].filter(v => v > 0).sort((a, b) => a - b); if (vs.length >= 6) max = Math.min(max, vs[Math.floor(vs.length * 0.85)] * 1.25); }
    if (!S.calDay || monthOf(S.calDay) !== m || S.calDay > t) S.calDay = isCur ? t : [...s.days].sort((a, b) => b[1] - a[1])[0][0];
    const lead = (new Date(monthStart(m) + "T12:00:00").getDay() + 6) % 7;
    const wd = dfmt({ weekday: "narrow" });
    const heat = v => { const r = Math.min(1, Math.sqrt(v / max)), hot = r > .6 ? Math.round((r - .6) / .4 * 100) : 0; return `color-mix(in srgb, color-mix(in srgb, var(--neg) ${hot}%, var(--gold)) ${Math.round(16 + r * 64)}%, transparent)`; };
    const dd = d => dfmt({ day: "numeric", month: "short" }).format(new Date(d + "T12:00:00"));
    const cells = [];
    for (let i = 0; i < 7; i++) cells.push(h("span", { class: "cal-h", "aria-hidden": "true" }, wd.format(new Date(2024, 0, 1 + i, 12))));
    for (let i = 0; i < lead; i++) cells.push(h("span", { class: "cal-pad", "aria-hidden": "true" }));
    for (let d = 1; d <= n; d++) {
      const key = dayAt(m, d), num = String(Number(key.slice(8))), v = s.days.get(key) || 0, future = d > last;
      const cls = "cal-d num" + (future ? " later" : v ? "" : " zero") + (key === t ? " today" : "") + (key === S.calDay ? " sel" : "");
      cells.push(future ? h("span", { class: cls, "aria-hidden": "true" }, num)
        : h("button", { type: "button", class: cls, style: v ? { background: heat(v) } : null, "aria-pressed": String(key === S.calDay), "aria-label": `${dd(key)}, ${v ? money(v, { whole: true, show: true }) : tr("No spending")}`, on: { click: () => { S.calDay = key; render(); } } }, num));
    }
    const sel = S.calDay;
    const list = rows("transactions").filter(x => x.occurred_on === sel).sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
    const spent = s.days.get(sel) || 0;
    return h("section", { class: "card cal-card" },
      h("div", { class: "card-head" }, h("h2", null, "Spending calendar"), h("span", { class: "hint num" }, `${zero} ${tr(zero === 1 ? "no-spend day" : "no-spend days")}`)),
      h("div", { class: "cal" }, cells),
      h("div", { class: "cal-key", "aria-hidden": "true" }, h("span", null, "Less"), [.05, .3, .6, 1].map(r => h("i", { style: { background: heat(r * max) } })), h("span", null, "More"), h("i", { class: "cal-ring" }), h("span", null, "No spending")),
      h("div", { class: "cal-day" },
        h("div", { class: "cal-day-head" }, h("strong", null, dayLabel(sel)), h("span", { class: "num" + (spent ? " neg-text" : "") }, spent ? "−" + money(spent) : tr("No spending"))),
        list.length ? list.slice(0, 8).map(txnRow) : h("p", { class: "cal-empty" }, "Nothing logged on this day."),
        list.length > 8 ? h("button", { type: "button", class: "row-btn", on: { click: () => { S.filter = { q: "", kind: "all", account: null }; go("activity"); } } }, `${tr("See all")} ${list.length}`) : null));
  }

  function moneyFlow(m, s) {
    if (!(s.income > 0)) return null;
    const inBy = new Map(), inTx = new Map();
    for (const x of rows("transactions")) {
      if (x.kind !== "income" || monthOf(x.occurred_on) !== m) continue;
      const k = x.category_id || "__none";
      inBy.set(k, (inBy.get(k) || 0) + txMain(x));
      if (!inTx.has(k)) inTx.set(k, []);
      inTx.get(k).push(x);
    }
    let left = [...inBy].sort((a, b) => b[1] - a[1]).map(([k, v]) => { const c = cat(k); return { k: "in:" + k, name: c ? c.name : "Income", v, color: c ? c.color : "#5b7083", txs: inTx.get(k) }; });
    if (left.length > 3) { const rest = left.slice(3); left = left.slice(0, 3); left.push({ k: "in:__rest", name: "Other", v: rest.reduce((a, x) => a + x.v, 0), color: "#5b7083", txs: rest.flatMap(x => x.txs) }); }
    if (s.loanIn > 0) left.push({ k: "in:__loan", name: "Loans paid back", v: s.loanIn, color: "#0f8a6c" });
    const right = planGroups().filter(g => (s.buckets[g.id] || 0) > 0).map(g => ({ k: "g:" + g.id, name: g.name, v: s.buckets[g.id], color: g.color, g }));
    if (s.loanOut > 0) right.push({ k: "out:__lent", name: "Lent", v: s.loanOut, color: "#8a97a6" });
    const inSum = left.reduce((a, x) => a + x.v, 0), outSum = right.reduce((a, x) => a + x.v, 0);
    if (inSum - outSum > 0.5) right.push({ k: "out:__kept", name: "Kept", v: inSum - outSum, color: "#e2b955", kept: true });
    else if (outSum - inSum > 0.5) left.push({ k: "in:__bal", name: "From your balance", v: outSum - inSum, color: "#c03e2d", bal: true });
    const total = Math.max(inSum, outSum);
    const W = 340, GAP = 10, NODE = 6, n = Math.max(left.length, right.length), H = Math.max(200, n * 46);
    const k = (H - GAP * (n - 1)) / total;
    const stack = list => { const used = list.reduce((a, x) => a + x.v * k, 0) + GAP * (list.length - 1); let y = (H - used) / 2; for (const x of list) { x.y = y; x.h = Math.max(2, x.v * k); y += x.v * k + GAP; } };
    stack(left); stack(right);
    const midH = total * k, midY = (H - midH) / 2, MX = W / 2 - NODE / 2;
    const sel = S.flowSel && S.flowSel.m === m ? S.flowSel.k : null;
    const NS = SVGNS, el = (tag, at) => { const e = document.createElementNS(NS, tag); for (const [a, b] of Object.entries(at)) e.setAttribute(a, b); return e; };
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "none", class: "mf-svg", "aria-hidden": "true" });
    const defs = el("defs", {});
    svg.append(defs);
    const ribbon = (x1, y1, x2, y2, hh, id, c1, c2, node) => {
      const g = el("linearGradient", { id, x1: "0", x2: "1", y1: "0", y2: "0" });
      g.append(el("stop", { offset: "0", "stop-color": c1, "stop-opacity": ".55" }), el("stop", { offset: "1", "stop-color": c2, "stop-opacity": ".55" }));
      defs.append(g);
      const cx = (x1 + x2) / 2;
      return el("path", { d: `M${x1},${y1.toFixed(1)} C${cx},${y1.toFixed(1)} ${cx},${y2.toFixed(1)} ${x2},${y2.toFixed(1)} L${x2},${(y2 + hh).toFixed(1)} C${cx},${(y2 + hh).toFixed(1)} ${cx},${(y1 + hh).toFixed(1)} ${x1},${(y1 + hh).toFixed(1)} Z`, fill: `url(#${id})`, class: "mf-rib" + (sel ? (sel === node.k ? " on" : " dim") : "") + (node.kept ? " kept" : ""), "data-k": node.k });
    };
    let my = midY;
    left.forEach((x, i) => { const hh = x.v * k; svg.append(ribbon(NODE, x.y, MX, my, hh, `mf-l${i}`, x.bal ? "#c03e2d" : "#34d399", "#34d399", x)); my += hh; });
    my = midY;
    right.forEach((x, i) => { const hh = x.v * k; svg.append(ribbon(MX + NODE, my, W - NODE, x.y, hh, `mf-r${i}`, "#34d399", x.color, x)); my += hh; });
    for (const x of left) svg.append(el("rect", { x: 0, y: x.y.toFixed(1), width: NODE, height: x.h.toFixed(1), rx: 2, fill: x.bal ? "#c03e2d" : "#34d399", class: "mf-node" }));
    for (const x of right) svg.append(el("rect", { x: W - NODE, y: x.y.toFixed(1), width: NODE, height: x.h.toFixed(1), rx: 2, fill: x.color, class: "mf-node" }));
    svg.append(el("rect", { x: MX, y: midY.toFixed(1), width: NODE, height: midH.toFixed(1), rx: 3, class: "mf-mid" }));
    const place = list => { let last = -99; for (const x of list) { let c = x.y + x.h / 2; if (c - last < 34) c = last + 34; x.ly = c; last = c; } const over = list.length ? list[list.length - 1].ly - (H - 16) : 0; if (over > 0) for (const x of list) x.ly -= over; };
    place(left); place(right);
    const pick = key => { S.flowSel = sel === key ? null : { m, k: key }; render(); };
    const label = (x, side) => h("button", { type: "button", class: `mf-lab ${side}` + (sel ? (sel === x.k ? " on" : " dim") : ""), style: { top: (x.ly / H * 100).toFixed(2) + "%", "--c": x.color }, "aria-pressed": String(sel === x.k), on: { click: () => pick(x.k) } },
      h("span", { class: "mf-name" }, x.name), h("b", { class: "num" }, money(x.v, { whole: true })));
    const kept = right.find(x => x.kept), bal = left.find(x => x.bal);
    const pct = Math.round((kept ? kept.v : 0) / s.income * 100);
    let detail = null;
    const cur = sel && [...left, ...right].find(x => x.k === sel);
    if (cur && cur.g) {
      const cats = [...s.byCat].filter(([id, v]) => v > 0 && id !== "__lent" && groupOf(cat(id)) === cur.g.id).sort((a, b) => b[1] - a[1]);
      const sv = cur.g.save ? cur.v - cats.reduce((a, [, v]) => a + v, 0) : 0;
      detail = h("div", { class: "mf-detail" }, cats.slice(0, 6).map(([id, v]) => { const c = cat(id); return h("div", { class: "cat-line" }, h("span", { class: "swatch", style: { background: c ? c.color : "#5b7083" } }), h("span", { class: "name" }, c ? c.name : "Uncategorized"), h("span", { class: "val" }, money(v, { whole: true })), h("span", { class: "pct" }, `${Math.round(v / cur.v * 100)}%`)); }),
        sv > 0.5 ? h("div", { class: "cat-line" }, h("span", { class: "swatch", style: { background: cur.color } }), h("span", { class: "name" }, "Moved to savings accounts"), h("span", { class: "val" }, money(sv, { whole: true })), h("span", { class: "pct" }, `${Math.round(sv / cur.v * 100)}%`)) : null);
    } else if (cur && cur.txs) detail = h("div", { class: "mf-detail rows" }, cur.txs.slice().sort(byRecent).slice(0, 5).map(txnRow));
    else if (cur) detail = h("p", { class: "hint mf-detail" }, cur.kept ? "Came in this month and not spent, saved or lent." : cur.bal ? "You spent more than came in. The difference came from your accounts." : cur.k === "out:__lent" ? "Money you gave to people this month. It comes back when they pay you." : "Money people paid back to you this month.");
    return h("section", { class: "card mf-card" },
      h("div", { class: "card-head" }, h("h2", null, "Money flow"), h("span", { class: "hint num" }, `${money(s.income, { whole: true })} `, h("span", null, "came in"))),
      h("div", { class: "mf", style: { height: H + "px" }, on: { click: e => { const t = e.target.closest && e.target.closest("[data-k]"); if (t) pick(t.getAttribute("data-k")); } } }, svg, h("div", { class: "mf-labs" }, left.map(x => label(x, "l")), right.map(x => label(x, "r")))),
      h("div", { class: "mf-sum" + (bal ? " bad" : "") }, bal
        ? [h("span", null, "You spent more than came in"), h("b", { class: "num" }, "−" + money(bal.v, { whole: true }))]
        : [h("span", null, h("span", null, "You kept"), ` ${pct}% `, h("span", null, "of what came in")), h("b", { class: "num" }, money(kept ? kept.v : 0, { whole: true }))]),
      detail,
      h("p", { class: "hint mf-tip" }, "Tap a stream to see what's in it."));
  }

  function viewInsights() {
    const m = S.month || thisMonth();
    const s = monthStats(m);
    const prevM = shiftMonth(m, -1);
    const prev = monthStats(prevM);
    const left = s.income - s.spent;
    let changeText = null;
    if (prev.spent > 0 && s.spent > 0) {
      const pct = Math.round((s.spent - prev.spent) / prev.spent * 100);
      changeText = pct === 0 ? `Same as ${monthName(prevM)}` : `${Math.abs(pct)}% ${pct > 0 ? "more" : "less"} than ${monthName(prevM)}`;
    }
    const out = h("div", { class: "stack bento-page" }, planTabs(), monthSwitcher(), h("div", { class: "tiles ins-sum" },
      h("button", { type: "button", class: "tile tap", on: { click: () => monthKindSheet(m, "expense") } }, h("small", null, "Spent"), h("strong", null, money(s.spent, { whole: true })), s.loanOut ? h("span", { class: "loan-flag" }, `${tr("incl.")} ${money(s.loanOut, { whole: true })} ${tr("loans")}`) : changeText ? h("span", null, changeText) : null),
      h("button", { type: "button", class: "tile tap", on: { click: () => monthKindSheet(m, "income") } }, h("small", null, "Came in"), h("strong", null, money(s.income, { whole: true })), s.loanIn ? h("span", { class: "loan-flag" }, `${tr("incl.")} ${money(s.loanIn, { whole: true })} ${tr("loans")}`) : null),
      h("button", { type: "button", class: "tile tap " + (left >= 0 ? "good" : "bad"), on: { click: () => monthKindSheet(m, "both") } }, h("small", null, left >= 0 ? "Left over" : "Overspent"), h("strong", null, money(Math.abs(left), { whole: true })))));
    const bt = (cls, label, main, sub, onTap, extra) => h("button", { type: "button", class: "bt " + cls, on: { click: onTap } }, h("small", null, label), main != null ? h("strong", { class: "num" }, main) : null, extra || null, sub ? h("span", null, sub) : null);
    const grid = h("div", { class: "bento" });

    const groups = planGroups();
    const total = groups.reduce((t, g) => t + (s.buckets[g.id] || 0), 0);
    const divided = total > 0 ? h("section", { class: "card" },
      h("div", { class: "card-head" }, h("h2", null, "How you divided it")),
      h("div", { class: "split", "aria-hidden": "true" }, groups.filter(g => s.buckets[g.id] > 0).map(g => h("span", { style: { flex: `${s.buckets[g.id]} 1 0`, background: g.color } }))),
      groups.map(g => h("div", { class: "cat-line" },
        h("span", { class: "swatch", style: { background: g.color } }),
        h("span", { class: "name" }, g.name),
        h("span", { class: "val" }, money(s.buckets[g.id] || 0, { whole: true })),
        h("span", { class: "pct" }, `${Math.round((s.buckets[g.id] || 0) / total * 100)}%`),
        h("span", { class: "pct" }, `plan ${g.pct}%`)))) : null;
    const flow = moneyFlow(m, s);
    if (flow || divided) {
      const base = Math.max(s.income, total, 1);
      const parts = groups.filter(g => s.buckets[g.id] > 0).map(g => ({ name: g.name, v: s.buckets[g.id], color: g.color }));
      if (s.income > total) parts.push({ name: tr("Kept"), v: s.income - total, color: "var(--pos)" });
      grid.append(bt("wide bt-flow", s.income > 0 ? "Money flow" : "How you divided it", null, parts.map(x => `${tr(x.name)} ${Math.round(x.v / base * 100)}%`).join(" · "),
        () => toneSheet("#c9621d", tr(s.income > 0 ? "Money flow" : "How you divided it"), h("div", { class: "stack" }, flow, divided), null, { fill: true }),
        h("span", { class: "bt-split", "aria-hidden": "true" }, parts.map(x => h("i", { style: { flex: `${x.v} 1 0`, background: x.color } })))));
    }

    const isCur = m === thisMonth();
    const daysSoFar = isCur ? dayNo() : daysInMonth(m);
    let noSpend = 0;
    for (let d = 1; d <= daysSoFar; d++) if (!s.days.has(dayAt(m, d))) noSpend++;
    const big = s.biggest;
    const bigCat = big ? cat(big.category_id) : null;
    const habits = () => toneSheet("#c9621d", tr("Habits"), h("section", { class: "card" },
      h("div", { class: "facts" },
        h("div", { class: "fact" }, h("small", null, "Per day"), h("strong", null, money(s.spent / daysSoFar, { whole: true })), h("span", null, isCur ? "so far this month" : "on average")),
        h("div", { class: "fact" }, h("small", null, "Days with no spending"), h("strong", { class: "num" }, String(noSpend)), h("span", null, `of ${daysSoFar}`)),
        h("div", { class: "fact" }, h("small", null, "Biggest expense"), h("strong", null, big ? money(txMain(big), { whole: true }) : "—"), big ? h("span", null, [bigCat ? bigCat.name : "Uncategorized", big.note].filter(Boolean).join(" · ")) : null),
        h("div", { class: "fact" }, h("small", null, "Expenses logged"), h("strong", { class: "num" }, String(s.count)), h("span", null, s.count ? `avg ${money(s.spent / s.count, { whole: true })}` : "")))));
    grid.append(bt("t-warm", "Per day", money(s.spent / daysSoFar, { whole: true }), `${noSpend} ${tr(noSpend === 1 ? "no-spend day" : "no-spend days")}`, habits));
    grid.append(bt("t-rose", "Biggest expense", big ? money(txMain(big), { whole: true }) : "—", big ? (bigCat ? bigCat.name : tr("Uncategorized")) : `${s.count} ${tr("logged")}`, habits));

    const months = [5, 4, 3, 2, 1, 0].map(k => shiftMonth(m, -k));
    const stats = months.map(mm => [mm, monthStats(mm)]);
    const max = Math.max(1, ...stats.flatMap(([, x]) => [x.spent, x.income]));
    const withData = stats.filter(([, x]) => x.spent > 0);
    const avg = withData.length ? withData.reduce((a, [, x]) => a + x.spent, 0) / withData.length : 0;
    const sixCard = () => h("section", { class: "card" },
      h("div", { class: "card-head" }, h("h2", null, "Last 6 months"), avg ? h("span", { class: "hint num" }, `Avg spent ${money(avg, { whole: true })}`) : null),
      h("div", { class: "cols", role: "img", "aria-label": stats.map(([mm, x]) => `${monthName(mm)}: spent ${money(x.spent, { whole: true, show: true })}, came in ${money(x.income, { whole: true, show: true })}`).join(". ") },
        stats.map(([mm, x]) => h("div", { class: "col" + (mm === m ? " cur" : "") },
          h("div", { class: "col-bars" }, h("span", { class: "b-in", style: { height: (x.income / max * 100) + "%" } }), h("span", { class: "b-out", style: { height: (x.spent / max * 100) + "%" } })),
          h("span", { class: "col-label" }, monthShort(mm))))),
      h("div", { class: "legend" }, h("span", null, h("i", { class: "swatch b-out" }), "Spent"), h("span", null, h("i", { class: "swatch b-in" }), "Came in")));
    const smax = Math.max(1, ...stats.map(([, x]) => x.spent));
    grid.append(bt("t-lilac", "Last 6 months", null, avg ? `${tr("Avg")} ${money(avg, { whole: true })}` : null, () => toneSheet("#c9621d", tr("Last 6 months"), sixCard()),
      h("span", { class: "bt-bars", "aria-hidden": "true" }, stats.map(([mm, x]) => h("i", { class: mm === m ? "cur" : "", style: { height: Math.max(6, x.spent / smax * 100) + "%" } })))));

    const nw = netWorthCard(m);
    if (nw) {
      const series = netWorthSeries(m, 6);
      const diff = series[series.length - 1].total - series[0].total;
      grid.append(bt("t-mint", "Net worth", money(series[series.length - 1].total, { whole: true }), diff === 0 ? null : `${diff > 0 ? "▲" : "▼"} ${money(Math.abs(diff), { whole: true })}`, () => toneSheet("#c9621d", tr("Net worth"), netWorthCard(m))));
    } else grid.append(bt("t-mint", "Expenses logged", String(s.count), s.count ? `avg ${money(s.spent / s.count, { whole: true })}` : null, habits));

    const rc = spendReceipt(m, s);
    if (rc) {
      const cats = [...s.byCat].filter(e => e[1] > 0).sort((p, q) => q[1] - p[1]).slice(0, 3);
      const top = cats[0][1];
      grid.append(h("button", { type: "button", class: "bt wide bt-top", on: { click: () => {
        const r = spendReceipt(m, s);
        r.addEventListener("click", e => { if (e.target.closest(".rcpt-items button")) closeSheet(); }, true);
        r.__seen = r.__done = true;
        toneSheet("#c9621d", `${monthName(m)} · ${tr("Receipt")}`, r, null, { fill: true });
        requestAnimationFrame(() => { r.classList.add("printing"); setTimeout(() => r.classList.add("printed"), 1700); });
      } } },
        h("span", { class: "bt-head" }, h("small", null, "Top categories"), h("em", null, tr("Receipt")), icon("fwd", "ico sm")),
        cats.map(([id, v]) => { const c = cat(id); return h("span", { class: "bt-cat" }, h("span", { class: "bt-cat-name" }, c ? c.name : tr("Uncategorized")), h("b", { class: "num" }, money(v, { whole: true })), h("span", { class: "bt-cat-bar" }, h("i", { style: { width: (v / top * 100) + "%", background: c ? c.color : "#5b7083" } }))); })));
    }
    out.append(grid);

    const cal = spendCalendar(m, s);
    if (cal) out.append(cal);
    if (!rc) out.append(h("section", { class: "card" }, h("p", { class: "empty" }, `No spending in ${monthName(m)}.`)));

    const more = h("div", { class: "bento" });
    if (s.count) more.append(bt("t-sky", `${monthName(m)} summary`, null, tr("Your month in one look"), () => recapSheet(m), h("span", { class: "bt-ico" }, icon("plan", "ico sm"))));
    more.append(bt("t-gold" + (s.count ? "" : " wide"), "Year in review", null, tr("Your year as one receipt"), () => yearSheet(Number(today().slice(0, 4)) - (today().slice(5, 7) === "01" ? 1 : 0)), h("span", { class: "bt-ico" }, icon("star", "ico sm"))));
    out.append(more);
    out.append(h("button", { type: "button", class: "ai-cta", on: { click: assistantSheet } }, h("span", { class: "gio-tile" }, gioStar()), h("span", null, h("strong", null, "Ask Gio about your money"), h("small", null, "\"Where can I save?\" · \"Who owes me?\"")), icon("fwd", "ico sm")));
    const rep = repeatCard();
    if (rep) out.append(rep);
    return out;
  }

  function viewPlan() {
    const m = S.month || thisMonth();
    const p = planFor(m);
    const groups = planGroups();
    const out = h("div", { class: "stack pl" }, planTabs(), monthSwitcher(12), planHero(m, p));

    out.append(h("section", { class: "card pl-salary" }, ...salaryBits(m)));

    const odd = p.buckets.length % 2 === 1;
    out.append(h("div", { class: "pl-tiles" }, p.buckets.map((b, i) => {
      const left = b.planned - b.actual, pct = b.planned > 0 ? b.actual / b.planned * 100 : 0;
      const big = !(p.base > 0) ? money(b.actual, { whole: true }) : b.g.save ? money(b.actual, { whole: true }) : `${money(Math.abs(left), { whole: true })} ${left >= 0 ? "left" : "over"}`;
      return h("button", { type: "button", class: "pl-tile" + (odd && i === 0 ? " wide" : ""), style: { "--g": b.g.color }, on: { click: () => planGroupSheet(b.k, m) } },
        h("span", { class: "pl-tile-h" }, h("b", null, b.g.name), h("em", { class: "num" }, `${b.g.pct}%`)),
        h("strong", { class: "num" }, big),
        h("small", null, !(p.base > 0) ? tr(b.g.save ? "Saved" : "Spent") : b.g.save && left <= 0 && b.planned > 0 ? "Goal reached" : `of ${money(b.planned, { whole: true })}`),
        h("span", { class: "pl-bar" + (!b.g.save && pct > 100 ? " over" : "") }, h("i", { style: { width: Math.min(100, Math.max(0, pct)) + "%" } })));
    })));

    const safe = m === thisMonth() ? safeToSpend() : null;
    const steps = Object.entries(settings().incomeSteps).sort();
    out.append(h("section", { class: "card flush pl-nav" },
      safe ? h("div", { class: "row" }, setIco("coin", safe.left >= 0 ? "#0e8257" : "#c23a3a"),
        setText("Safe to spend", safe.left >= 0 ? `${money(safe.left, { whole: true })} left for the next ${safe.daysLeft} days` : `You're ${money(-safe.left, { whole: true })} over plan this month`),
        h("span", { class: "sx-val pl-safe" + (safe.left >= 0 ? "" : " bad") }, `${money(safe.perDay, { whole: true })} a day`)) : null,
      steps.length ? setNav("chart", "#8a640f", "Income history", steps.length > 1 ? `${steps.slice(-3).map(x => money(x[1], { whole: true })).join(" → ")}` : `From ${monthLabel(steps[0][0])}`, () => incomeSheet(m, "fixed")) : null,
      setNav("plan", "#5a3fb8", "Change the split", groups.map(g => `${g.name} ${g.pct}%`).join(" · "), planSplitSheet)));

    out.append(goalsCard(true), billsCard());

    const budgets = h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, "Category budgets")));
    const expenseCats = rows("categories").filter(c => c.kind === "expense").sort(bySort);
    for (const g of groups) for (const c of expenseCats.filter(c => groupOf(c) === g.id)) budgets.append(budgetRow(c, p.s));
    const armed = S.armed === "suggest";
    budgets.append(h("button", { type: "button", class: "row-btn", on: { click: () => { if (armed) { S.armed = null; suggestBudgets(); } else { S.armed = "suggest"; render(); } } } },
      armed ? "Tap again to replace your budgets" : "Suggest budgets from my last 3 months"));
    out.append(budgets);
    return out;
  }

  function budgetRow(c, s) {
    const spent = s.byCat.get(c.id) || 0, budget = Number(c.budget) || 0;
    return h("button", { type: "button", class: "cat-row pl-cat", on: { click: () => categorySheet(c) } },
      h("span", { class: "dot", style: { background: c.color } }, catGlyph(c, "ico sm")),
      h("span", { class: "pl-cat-main" },
        h("span", { class: "cat-line" }, h("span", { class: "name" }, c.name), h("span", { class: "val" }, budget ? `${money(spent, { whole: true })} / ${money(budget, { whole: true })}` : money(spent, { whole: true }))),
        budget ? h("span", { class: "bar" }, h("span", { class: spent > budget ? "over" : "", style: { width: Math.min(100, spent / budget * 100) + "%", background: c.color } })) : h("small", null, "No budget · tap to set one")));
  }

  function allocBar(groups, sum) {
    return h("div", { class: "alloc", "aria-hidden": "true" },
      groups.filter(g => g.pct > 0).map(g => h("span", { style: { flex: `${g.pct} 1 0`, "--g": g.color } }, g.pct >= 28 ? `${g.name} ${g.pct}%` : g.pct >= 9 ? `${g.pct}%` : "")),
      sum < 100 ? h("span", { class: "free", style: { flex: `${100 - sum} 1 0` } }, 100 - sum >= 8 ? `${100 - sum}%` : "") : null);
  }

  const incomeOwn = (m, v) => {
    const next = Object.fromEntries(Object.entries(settings().incomeByMonth).filter(([k]) => k !== m));
    if (v) next[m] = v;
    return Object.fromEntries(Object.entries(next).sort().slice(-36));
  };
  const incomeTab = m => { const st = settings(); return st.incomeByMonth[m] > 0 ? "month" : st.incomeMode === "fixed" && fixedIncome(m) > 0 ? "fixed" : "auto"; };
  const incomeTabs = (m, cur, pick) => h("div", { class: "pl-seg", role: "group", "aria-label": tr("Where the amount comes from") },
    [["auto", "As received"], ["fixed", "Every month"], ["month", payOn() ? "This period" : `Only ${monthShort(m)}`]].map(([k, t]) => h("button", { type: "button", "aria-pressed": String(k === cur), on: { click: () => { if (k !== cur) pick(k); } } }, t)));

  function planHero(m, p) {
    const groups = planGroups();
    const tab = incomeTab(m);
    const pick = k => {
      if (k === "auto") { saveSettings({ incomeMode: "auto", incomeByMonth: incomeOwn(m) }); return toast("The plan now follows the income you log."); }
      if (k === "fixed" && fixedIncome(m) > 0) return saveSettings({ incomeMode: "fixed", incomeByMonth: incomeOwn(m) });
      incomeSheet(m, k);
    };
    const note = p.source === "actual" ? "From the income you logged" : p.source === "estimate" ? "Average of your last 3 months" : p.source === "none" ? "Tap to set your income" : p.s.income > 0 && Math.round(p.s.income) !== Math.round(p.base) ? payOn() ? `Income logged: ${money(p.s.income, { whole: true })}` : `You logged ${money(p.s.income, { whole: true })} in ${monthName(m)}` : null;
    return h("section", { class: "pl-hero" },
      h("button", { type: "button", class: "pl-amt", "aria-label": `${tr("Change the amount")}: ${p.base > 0 ? money(p.base, { whole: true }) : "—"}`, on: { click: () => incomeSheet(m) } },
        h("span", null, h("small", null, payOn() ? "Money to divide" : `Money to divide in ${monthName(m)}`), h("strong", { class: "num" }, p.base > 0 ? money(p.base, { whole: true }) : "—"), note ? h("em", null, note) : null),
        h("i", { "aria-hidden": "true" }, icon("pencil", "ico sm"))),
      incomeTabs(m, tab, pick),
      h("button", { type: "button", class: "pl-split", "aria-label": tr("Change the split"), on: { click: planSplitSheet } }, allocBar(groups, groups.reduce((t, g) => t + g.pct, 0))));
  }

  function incomeSheet(m, start) {
    const cur = mainCur(), name = monthName(m);
    let tab = start || incomeTab(m), from = m;
    const stored = () => tab === "month" ? settings().incomeByMonth[m] : tab === "fixed" ? fixedIncome(from) : 0;
    const body = h("form", { class: "form hold-form pl-form", novalidate: true, on: { submit: e => { e.preventDefault(); save(); } } });
    const err = h("p", { class: "form-err", role: "alert" });
    const logged = monthStats(m).income;
    let input = null;
    const draw = () => {
      const v = stored();
      input = tab === "auto" ? null : h("input", { id: "p-income", class: "pl-in num", inputmode: "decimal", autocomplete: "off", placeholder: "0", "aria-label": tab === "month" ? `Income for ${name} (${curSymbol(cur)})` : `Monthly income (${curSymbol(cur)})`, value: v ? String(v) : "" });
      err.textContent = "";
      const auto = tab === "auto";
      const kids = [h("div", { class: "hhead" },
        h("div", { class: "hhero" }, h("span", { class: "hhero-sub" }, auto ? `Income logged in ${name}` : tab === "month" ? `Income for ${name}` : "Income every month"),
          auto ? h("strong", { class: "hhero-big num" }, money(logged, { whole: true })) : h("label", { class: "pl-inwrap" }, h("span", { class: "num" }, curSymbol(cur)), input),
          !auto && logged > 0 ? h("button", { type: "button", class: "hhero-pill pl-use num", on: { click: () => { input.value = String(roundCur(logged, cur)); input.focus(); } } }, `Use what I logged: ${money(logged, { whole: true })}`) : null),
        incomeTabs(m, tab, k => { tab = k; draw(); }))];
      if (tab === "fixed") {
        const first = [shiftMonth(thisMonth(), -12), m].sort()[0], options = [];
        for (let k = first; k <= shiftMonth(thisMonth(), 24); k = shiftMonth(k, 1)) options.push(k);
        kids.push(h("div", { class: "hcard" }, h("label", { class: "hrow" }, h("i", { class: "hrow-ic", style: { background: "#8a640f" } }, icon("cal", "ico sm")), h("span", { class: "hrow-main" }, h("span", { class: "hrow-l" }, "Starting from")),
          h("select", { id: "p-from", class: "hrow-in", on: { change: e => { from = e.target.value; draw(); } } }, options.map(k => h("option", { value: k, selected: k === from }, monthLabel(k)))))));
      } else kids.push(h("div", { class: "hcard pl-say" }, icon(auto ? "sync" : "cal", "ico"), h("p", null, auto ? "The plan follows the income you log, month by month. Before the first income of a month, it uses the average of your last 3 months." : `Only ${name} uses this amount. Other months keep their usual setting.`)));
      if (tab === "fixed") kids.push(h("p", { class: "hint hcard-note" }, "It applies from that month until your next change. Earlier months stay the same."));
      const changes = Object.entries(settings().incomeSteps).sort().reverse();
      if (tab === "fixed" && changes.length) kids.push(h("div", null, h("span", { class: "hlabel" }, "Income history"), h("div", { class: "hcard" }, changes.map(([k, x]) => h("div", { class: "hrow" },
        h("i", { class: "hrow-ic", style: { background: "#0e8257" } }, icon("coin", "ico sm")),
        h("span", { class: "hrow-main" }, h("strong", { class: "num" }, money(x, { whole: true })), h("small", null, `From ${monthLabel(k)}`)),
        h("button", { type: "button", class: "icon-btn", "aria-label": `Remove the change from ${monthLabel(k)}`, on: { click: () => {
          saveSettings({ incomeSteps: Object.fromEntries(Object.entries(settings().incomeSteps).filter(([y]) => y !== k)) });
          toast(`Change from ${monthLabel(k)} removed.`);
          draw();
        } } }, icon("trash", "ico sm")))))));
      kids.push(err);
      body.replaceChildren(...kids);
    };
    const save = () => {
      const st = settings();
      if (tab === "auto") { saveSettings({ incomeMode: "auto", incomeByMonth: incomeOwn(m) }); closeSheet(); return toast("The plan now follows the income you log."); }
      const raw = input.value.trim(), v = raw ? parseAmt(raw) : 0;
      if (raw && !v) return fail(err, "Enter the amount as a number, like 1500.", input);
      if (!v && !stored()) return fail(err, "Enter an amount above zero.", input);
      if (tab === "month") {
        saveSettings({ incomeByMonth: incomeOwn(m, v) });
        toast(v ? `${name} now uses ${money(v, { show: true })}.` : `${name} is back to its usual setting.`);
      } else {
        const steps = Object.fromEntries(Object.entries(st.incomeSteps).filter(([k]) => k !== from));
        if (v) steps[from] = v;
        const any = Object.keys(steps).length || st.income;
        const later = Object.keys(steps).filter(k => k > from).sort()[0];
        saveSettings({ incomeSteps: steps, incomeMode: any ? "fixed" : "auto", incomeByMonth: from === m ? incomeOwn(m) : st.incomeByMonth });
        toast(v ? `${money(v, { show: true })} a month from ${monthLabel(from)}${later ? ` until ${monthLabel(shiftMonth(later, -1))}` : ""}. Earlier months are unchanged.` : any ? `Change from ${monthLabel(from)} removed.` : "The plan now follows the income you log.");
      }
      track("plan", "income_" + tab);
      closeSheet();
    };
    draw();
    openSheet("Money to divide", body, h("button", { type: "button", class: "btn", on: { click: save } }, "Save"), { cls: "hold-sheet plan-sheet" });
  }

  function salaryBits(m) {
    const kids = [];
    const sr = rows("rules").find(r => r.active && isSalaryRule(r));
    const sa = sr && acc(sr.account_id);
    const paid = sr && rows("transactions").filter(t => t.rule_id === sr.id && t.kind === "income" && monthOf(t.occurred_on) === m).sort(byRecent)[0];
    kids.push(h("button", { type: "button", class: "sal-row" + (paid ? " done" : ""), on: { click: salarySheet } },
      h("span", { class: "payday-ico sm" }, icon(paid ? "check" : "work", "ico sm")),
      h("span", { class: "row-main" }, h("span", { class: "row-title" }, paid ? `${tr(monthName(m))}: ${tr("salary received")}` : sr ? "Salary added on payday" : "Add my salary to my account every month"),
        h("span", { class: "row-sub wrap" }, paid ? `${fmt(Number(paid.amount), paid.currency, { show: true })} ${tr("on")} ${tr(dayLabel(paid.occurred_on))} · ${tr("Next")}: ${tr(dayLabel(sr.next_on))}` : sr && sa ? `${fmt(Number(sr.amount), sr.currency, { show: true })} → ${sa.name} · ${tr("day")} ${sr.day}` : "We ask you on payday, then add it")),
      h("span", { class: "sal-go" }, tr(sr ? "Change" : "Set up"))));
    const early = sr && earlySalary();
    const got = sr && !early && salaryGotEarly(sr);
    if (early && early.id === sr.id) kids.push(h("div", { class: "sal-early" },
      h("span", { class: "sal-early-txt" }, h("strong", null, "Paid early?"), h("small", null, `Payday is ${tr(dayLabel(sr.next_on))}`)),
      h("button", { type: "button", class: "btn sm", on: { click: () => { track("add", "salary_early"); salaryOther(sr); } } }, icon("check", "ico sm"), h("span", null, "Add salary"))));
    else if (got) kids.push(h("p", { class: "sal-got" }, icon("check", "ico sm"), h("span", null, `${calName(calMonthOf(sr.next_on > today() ? shiftMonth(calMonthOf(sr.next_on), -1) : sr.next_on))} salary received · ${tr(dayLabel(got.occurred_on))}`)));
    return kids;
  }

  function planGroupSheet(id, m) {
    const p = planFor(m), b = p.buckets.find(x => x.k === id);
    if (!b) return;
    const left = b.planned - b.actual, pct = b.planned > 0 ? b.actual / b.planned * 100 : 0, has = p.base > 0;
    const cats = rows("categories").filter(c => c.kind === "expense" && groupOf(c) === id).sort((x, y) => (p.s.byCat.get(y.id) || 0) - (p.s.byCat.get(x.id) || 0));
    const body = h("div", { class: "form hold-form" },
      h("div", { class: "hhead" }, h("div", { class: "hhero" },
        h("span", { class: "hhero-sub" }, `${monthLabel(m)} · ${b.g.pct}%`),
        h("strong", { class: "hhero-big num" }, !has || b.g.save ? money(b.actual, { whole: true }) : `${money(Math.abs(left), { whole: true })} ${left >= 0 ? "left" : "over"}`),
        has ? h("span", { class: "hhero-pill num" }, b.g.save ? (left > 0 ? `Put aside ${money(left, { whole: true })} more to hit your goal` : "Goal reached") : `${money(b.actual, { whole: true })} of ${money(b.planned, { whole: true })}`) : null),
        h("span", { class: "pl-bar" + (!b.g.save && pct > 100 ? " over" : "") }, h("i", { style: { width: Math.min(100, Math.max(0, pct)) + "%" } }))),
      h("div", { class: "hcard" }, cats.length ? cats.map(c => budgetRow(c, p.s)) : h("p", { class: "empty" }, "No categories yet")),
      h("p", { class: "hint hcard-note" }, b.g.save ? "Money moved to savings accounts counts here too. Tap a category to change its group or budget." : "Tap a category to change its group or budget."));
    openSheet(b.g.name, body, h("button", { type: "button", class: "btn alt", on: { click: planSplitSheet } }, "Change the split"), { cls: "hold-sheet plan-sheet" });
    [...document.querySelectorAll(".plan-sheet")].pop().style.setProperty("--g", b.g.color);
  }

  function planSplitSheet() {
    const body = h("div", { class: "form hold-form", id: "split-form" });
    let armed = null;
    const draw = () => {
      const groups = planGroups(), sum = groups.reduce((t, g) => t + g.pct, 0), base = planFor(S.month || thisMonth()).base;
      const saveGroups = next => { saveSettings({ buckets: next, plan: null }); draw(); };
      const update = (id, patch) => saveGroups(planGroups().map(g => g.id === id ? { ...g, ...patch } : g));
      const step = (id, d) => update(id, { pct: Math.max(0, Math.min(100, planGroups().find(g => g.id === id).pct + d)) });
      const row = g => h("div", { class: "pl-grp", id: `grp-${g.id}` },
        h("div", { class: "grp-top" },
          h("button", { type: "button", class: "grp-color", style: { background: g.color }, "aria-label": `Change ${g.name} color`, on: { click: () => { const c = planGroups().find(x => x.id === g.id).color; update(g.id, { color: BUCKET_COLORS[(BUCKET_COLORS.indexOf(c) + 1) % BUCKET_COLORS.length] }); } } }),
          h("span", { class: "pl-grp-n" },
            h("input", { id: `g-name-${g.id}`, class: "grp-name", maxlength: "24", value: g.name, autocomplete: "off", "aria-label": "Group name", on: { change: e => { const v = e.target.value.trim().replace(/\s+/g, " ").slice(0, 24); if (!v) { e.target.value = g.name; return; } update(g.id, { name: v }); } } }),
            base > 0 ? h("small", { class: "num" }, money(base * g.pct / 100, { whole: true })) : null),
          h("div", { class: "stepper" },
            h("button", { type: "button", "aria-label": `Lower ${g.name}`, on: { click: () => step(g.id, -5) } }, icon("minus", "ico sm")),
            h("input", { id: `g-pct-${g.id}`, class: "grp-pct num", inputmode: "numeric", value: String(g.pct), autocomplete: "off", "aria-label": `${g.name} percent`, on: { change: e => { const v = Number(e.target.value); if (!Number.isInteger(v) || v < 0 || v > 100) { toast("Use a whole number from 0 to 100.", "error"); e.target.value = String(g.pct); return; } update(g.id, { pct: v }); } } }), h("span", { class: "pct-sign" }, "%"),
            h("button", { type: "button", "aria-label": `Raise ${g.name}`, on: { click: () => step(g.id, 5) } }, icon("plus", "ico sm")))),
        h("div", { class: "grp-bottom" },
          h("button", { type: "button", class: "chip mini", "aria-pressed": String(!!g.save), on: { click: () => update(g.id, { save: !planGroups().find(x => x.id === g.id).save }) } }, icon("bank", "ico sm"), "Counts as saving"),
          groups.length > 1 ? h("button", { type: "button", class: "chip mini danger" + (armed === g.id ? " sure" : ""), on: { click: () => {
            if (armed !== g.id) { armed = g.id; return draw(); }
            armed = null;
            const rest = planGroups().filter(x => x.id !== g.id);
            const fallback = (rest.find(x => !x.save) || rest[0]).id;
            putMany([
              ...rows("categories").filter(c => c.bucket === g.id).map(c => ({ t: "categories", r: { ...c, bucket: fallback } })),
              { t: "settings", r: { id: settingsId(), data: { ...storedSettings(), buckets: rest, plan: null } } }
            ]);
            draw();
            toast(`${g.name} removed. Its categories moved to ${groupInfo(fallback).name}.`);
          } } }, icon("trash", "ico sm"), armed === g.id ? "Tap again" : "Remove") : null));
      const presets = [["50 / 30 / 20", [50, 30, 20]], ["60 / 20 / 20", [60, 20, 20]], ["70 / 20 / 10", [70, 20, 10]]];
      const next = h("div", { class: "form hold-form", id: "split-form" },
        h("div", { class: "hhead" },
          h("div", { class: "hhero" }, h("span", { class: "hhero-sub" }, base > 0 ? `${money(base, { whole: true })} · ${tr(monthName(S.month || thisMonth()))}` : tr("How to divide it")),
            h("strong", { class: "hhero-big num" }, `${sum}%`),
            h("span", { class: "hhero-pill" }, sum === 100 ? "All 100% assigned." : sum < 100 ? `${100 - sum}% not assigned yet.` : `${sum - 100}% too much. Lower a group.`)),
          allocBar(groups, sum),
          h("div", { class: "pl-presets" },
            sum !== 100 ? h("button", { type: "button", class: "on", on: { click: () => { const all = planGroups(), t = all.reduce((x, g) => x + g.pct, 0), last = all[all.length - 1]; update(last.id, { pct: Math.max(0, Math.min(100, last.pct + 100 - t)) }); } } }, "Fix to 100%") : null,
            presets.map(([label, v]) => h("button", { type: "button", on: { click: () => {
              const all = planGroups(), ids = DEFAULT_BUCKETS.map(b => b.id);
              saveGroups([...DEFAULT_BUCKETS.map((b, i) => ({ ...(all.find(g => g.id === b.id) || b), pct: v[i] })), ...all.filter(g => !ids.includes(g.id)).map(g => ({ ...g, pct: 0 }))]);
            } } }, label)),
            groups.length > 1 ? h("button", { type: "button", on: { click: () => {
              const all = planGroups(), each = Math.floor(100 / all.length);
              saveGroups(all.map((g, i) => ({ ...g, pct: each + (i < 100 - each * all.length ? 1 : 0) })));
            } } }, "Split evenly") : null)),
        h("div", { class: "hcard" }, groups.map(row)),
        groups.length < 8 ? h("button", { type: "button", class: "btn alt pl-add", on: { click: () => {
          const all = planGroups(), id = "g" + newId().replace(/[^a-z0-9]/gi, "").slice(0, 10).toLowerCase();
          saveGroups([...all, { id, name: tr("New group"), pct: Math.max(0, 100 - all.reduce((t, g) => t + g.pct, 0)), color: BUCKET_COLORS[all.length % BUCKET_COLORS.length], save: false }]);
          const el = document.getElementById(`g-name-${id}`);
          if (el) { el.scrollIntoView({ block: "center", behavior: "smooth" }); el.focus({ preventScroll: true }); el.select(); }
        } } }, icon("plus", "ico sm"), h("span", null, "Add a group")) : null,
        h("p", { class: "hint hcard-note" }, "Changes save by themselves. To move a category to another group, tap it in Category budgets."));
      morph(body, next);
    };
    openSheet("Change the split", body, h("button", { type: "button", class: "btn", on: { click: closeSheet } }, "Done"), { cls: "hold-sheet plan-sheet" });
    draw();
  }

  function suggestBudgets() {
    const m = thisMonth();
    const base = planFor(m).base;
    if (!(base > 0)) return toast("Enter your monthly income first.");
    const avg = new Map();
    for (const mm of [1, 2, 3].map(k => shiftMonth(m, -k))) for (const [id, v] of monthStats(mm).byCat) avg.set(id, (avg.get(id) || 0) + v / 3);
    const items = [];
    for (const g of planGroups()) {
      const cs = rows("categories").filter(c => c.kind === "expense" && groupOf(c) === g.id);
      if (!cs.length) continue;
      const planned = base * g.pct / 100;
      const total = cs.reduce((a, c) => a + (avg.get(c.id) || 0), 0);
      for (const c of cs) {
        const share = total > 0 ? (avg.get(c.id) || 0) / total : 1 / cs.length;
        items.push({ t: "categories", r: { ...c, budget: Math.round(planned * share / 5) * 5 } });
      }
    }
    putMany(items);
    toast("Budgets set from your plan and recent spending.");
  }

  const SET_TABS = [["you", "You"], ["money", "Money"], ["app", "App"], ["safety", "Safety"], ["help", "Help"]];
  const SET_PAGES = { accounts: ["Accounts", "money"], categories: ["Categories", "money"], repeat: ["Repeating and bills", "money"], currency: ["Currency and rates", "money"] };
  const SET_LINKS = { profile: ["you"], account: ["you"], appearance: ["app", "Look"], language: ["app", "Look"], notifications: ["app", "Daily reminder"], entries: ["app", "Checks and alerts"], security: ["safety"], data: ["safety", "Backup"], privacy: ["safety"], help: ["help"], advanced: ["help", "App updates"] };

  const setGroup = (title, ...kids) => h("section", { class: "group", "data-key": title }, h("h2", { class: "group-title" }, title), h("div", { class: "card flush" }, ...kids));
  const setIco = (ic, c) => h("span", { class: "sx-ico", style: { "--c": c || "#5b7083" } }, icon(ic, "ico sm"));
  const setText = (title, sub) => h("span", { class: "row-main" }, h("span", { class: "row-title" }, title), sub ? h("span", { class: "row-sub wrap" }, sub) : null);
  const setNav = (ic, c, title, sub, fn, val) => h("button", { type: "button", class: "row sx-nav", on: { click: fn } }, setIco(ic, c), setText(title, sub), val ? h("span", { class: "sx-val" }, val) : null, icon("fwd", "ico sm"));
  const setSwitch = (ic, c, title, sub, on, fn, disabled) => h("button", { type: "button", class: "row sx-switch", role: "switch", "aria-checked": String(!!on), disabled: !!disabled, on: { click: fn } }, setIco(ic, c), setText(title, sub), h("span", { class: "sx-sw", "aria-hidden": "true" }, h("i")));
  const setChoice = (ic, c, title, list, cur, pick) => h("div", { class: "sx-choice", role: "group", "aria-label": title },
    h("div", { class: "sx-choice-h" }, setIco(ic, c), h("span", { class: "row-title" }, title)),
    h("div", { class: "sx-seg" }, list.map(([k, t, i]) => h("button", { type: "button", "aria-pressed": String(k === cur), on: { click: () => { if (k !== cur) pick(k); } } }, i ? icon(i, "ico sm") : null, h("span", null, t)))));

  async function reloadAll() {
    if (!navigator.onLine) return toast("Connect to the internet to reload your data.", "error");
    if (S.outbox.length) await flush().catch(() => { });
    S.fullPull = true;
    await sync();
    toast("Reloaded from the server. This device now matches your other devices.");
  }
  async function toggleEmailReset() {
    if (!navigator.onLine) return toast("Connect to the internet to change this.", "error");
    if (settings().strictVault) { saveSettings({ strictVault: false }); store.set("escrow", 0); await ensureEscrow(); return toast("A forgotten password can now be reset by email."); }
    const res = await escrow("escrow-clear");
    if (!res || !res.ok) return toast("Couldn't change this. Try again.", "error");
    store.set("escrow", 0);
    saveSettings({ strictVault: true });
    toast("Done. Keep your recovery key safe: it is now the only way back in.");
  }

  const SET_DRAW = {
    you() {
      const pending = S.outbox.length;
      const armed = S.armed === "signout";
      const profs = profiles();
      if (ADMIN.allowed === null) checkAdmin();
      const nameIn = h("input", { id: "s-name", class: "input", maxlength: "40", autocomplete: "name", placeholder: "e.g. Alex", value: settings().name, "aria-label": "Your name",
        on: { change: e => { const v = e.target.value.trim().replace(/\s+/g, " ").slice(0, 40); saveSettings({ name: v }); toast("Name saved."); } } });
      return [
        setGroup("Profile",
          h("div", { class: "sx-field" }, h("label", { for: "s-name", class: "row-title" }, "Your name"), nameIn, h("span", { class: "row-sub wrap" }, "Shown on the private pages you share")),
          h("div", { class: "row" }, setIco("mail", "#3b74d0"), setText(S.email || "Signed in", "Your data syncs to every device you sign in on")),
          setNav("people", "#7a5cd6", "Profiles", "Use more than one login on this phone", profilesSheet, profs.length > 1 ? String(profs.length) : "")),
        setGroup("Sync",
          h("button", { type: "button", class: "row sx-nav", on: { click: () => sync() } }, setIco("sync", "#0d7a59"),
            setText(!navigator.onLine ? "Offline" : S.syncError ? "Couldn't sync" : pending ? `${pending} changes waiting` : "Up to date", S.syncedAt ? `Last synced ${ago(S.syncedAt)}` : "Not synced yet"),
            h("span", { class: "sx-val" }, "Sync now"))),
        ADMIN.allowed ? setGroup("Admin", setNav("shield", "#b8892a", "Admin dashboard", "Users, activity and server health", () => go("admin"))) : null,
        setGroup("Account",
          h("button", { type: "button", class: "row-btn danger", on: { click: () => { if (armed) signOut(); else { S.armed = "signout"; render(); } } } },
            armed ? (pending ? `Sign out and lose ${pending} unsynced changes?` : "Tap again to sign out") : "Sign out"),
          h("button", { type: "button", class: "row-btn danger", on: { click: deleteAccountSheet } }, "Delete account"))
      ];
    },
    money() {
      const st = settings(), ss = storedSettings();
      const count = n => n ? String(n) : "";
      const live = rows("accounts").filter(o => !o.archived).sort(bySort);
      const sal = rows("rules").find(x => x.active && isSalaryRule(x));
      const quickOn = !!store.get("quickToken", null);
      return [
        setGroup("Your money",
          setNav("bank", "#3b74d0", "Accounts", null, () => settingsOpen("accounts"), count(live.length)),
          setNav("tag", "#c14a87", "Categories", null, () => settingsOpen("categories"), count(rows("categories").length)),
          setNav("work", "#2e9e6b", "Salary", null, salarySheet, sal && acc(sal.account_id) ? fmt(Number(sal.amount), sal.currency || acc(sal.account_id).currency, { whole: true }) : "Off"),
          setNav("cal", "#0d7a59", "When your month starts", null, periodSheet, tr(payOn() ? "Payday" : "The 1st")),
          setNav("repeat", "#7a5cd6", "Repeating and bills", null, openBills, count(rows("rules").length)),
          setNav("coin", "#b07d12", "Investments", null, portfolioSheet, count(holdings().length)),
          setNav("globe", "#c2571a", "Currency and rates", null, () => settingsOpen("currency"), mainCur())),
        setGroup("When you add an entry",
          h("label", { class: "row" }, setIco("cash", "#0d7a59"), setText("Pay from by default", "The account picked first when you add an expense"),
            h("select", { id: "s-defacc", class: "input mini-select", "aria-label": "Pay from by default", on: { change: e => saveSettings({ defAcc: e.target.value || "" }) } },
              h("option", { value: "", selected: !ss.defAcc }, tr("Last used")),
              ...live.map(o => accOpt(o, ss.defAcc === o.id, false)))),
          setSwitch("note", "#5b7083", "Ask for a note", st.noteRequired ? "On. Choose which categories ask for a note in Categories" : "Off. Notes are always optional", st.noteRequired, () => saveSettings({ noteRequired: !settings().noteRequired })),
          setNav("phone", "#3b74d0", "Add without opening the app", quickOn ? "On. Tap to see the setup or turn it off" : "Tap the back of your iPhone or say “Hey Siri, Add expense”", () => quickSheet()))
      ];
    },
    app() {
      const ss = storedSettings();
      const flip = k => () => saveSettings({ [k]: !storedSettings()[k] });
      return [
        setGroup("Look",
          setChoice("sun", "#7a5cd6", "Theme", [["system", "Automatic", "phone"], ["light", "Light", "sun"], ["dark", "Dark", "moon"]], themePref(), setTheme),
          setChoice("globe", "#0d7a59", "Language", Object.entries(LANGS), LANG, setLang),
          setChoice("home", "#3b74d0", "Home screen", [["new", "New", "chart"], ["old", "Classic", "list"]], homeStyle(), k => { saveSettings({ homeStyle: k }); render(); }),
          setSwitch("eyeOff", "#5b7083", "Start with amounts hidden", "Handy in public. Tap the eye at the top to show them.", ss.hideOnStart, flip("hideOnStart"))),
        reminderGroup(setGroup),
        setGroup("Checks and alerts",
          setSwitch("bell", "#c03e2d", "Budget alerts", "Tell me when a category reaches 80% and 100% of its budget", !ss.budgetAlertsOff, flip("budgetAlertsOff")),
          setSwitch("cash", "#0d7a59", "Weekly cash count", "Every Sunday, a quick check that the cash in the app matches your pocket", !ss.cashCheckOff, flip("cashCheckOff")),
          setSwitch("piggy", "#c14a87", "Month-end check", "At the end of each month, ask if your money is still right and offer to move what's left to savings", !ss.monthCheckOff, flip("monthCheckOff")),
          setSwitch("mail", "#3b74d0", "Monthly report by email", "A summary of last month, sent when you open the app on or after the 1st", !ss.reportOff, flip("reportOff")))
      ];
    },
    safety() {
      const st = settings();
      const locked = !!lockCfg();
      const fileInput = h("input", { id: "s-restore", type: "file", accept: "application/json,.json", class: "vh", tabindex: "-1", "aria-hidden": "true", on: { change: onRestoreFile } });
      const importInput = h("input", { id: "s-import", type: "file", accept: ".csv,text/csv", class: "vh", tabindex: "-1", "aria-hidden": "true", on: { change: onImportFile } });
      return [
        setGroup("Security",
          setSwitch("lock", "#0d7a59", "App lock", lockSupported() ? "Ask for Face ID or your passcode when the app opens" : "Not available in this browser", locked, () => (locked ? disableLock() : enableLock()), !lockSupported()),
          isOAuth() ? null : setNav("lock", "#5b7083", "Change password", null, passwordSheet),
          setSwitch("mail", "#3b74d0", "Reset password by email", st.strictVault ? "Off: only your recovery key can restore your data" : "On: a forgotten password can be reset without losing data", !st.strictVault, toggleEmailReset),
          setNav("shield", "#b07d12", "Recovery key", "Create a new key if you lost the old one", newRecoveryKey),
          setNav("eye", "#7a5cd6", "Privacy and your data", "What is stored and who can see it", privacySheet),
          ADMIN.allowed ? setSwitch("chat", "#c2571a", "Let Claude read my data", st.claudeShare ? "On: a readable copy of your data is kept for Claude, only on your account" : "Off: your data stays encrypted on your phone", st.claudeShare, () => setClaudeShare(!settings().claudeShare)) : null),
        setGroup("Backup",
          S.restore ? h("div", { class: "row" }, h("span", { class: "row-main" }, h("span", { class: "row-title" }, `Restore ${S.restore.length} records?`), h("span", { class: "row-sub" }, "Records with the same ID are replaced."))) : null,
          S.restore ? h("button", { type: "button", class: "row-btn", on: { click: () => { const items = S.restore; S.restore = null; putMany(items); toast("Backup restored."); } } }, "Restore now") : null,
          S.restore ? h("button", { type: "button", class: "row-btn danger", on: { click: () => { S.restore = null; render(); } } }, "Cancel") : null,
          setNav("down", "#0d7a59", "Download a backup", null, exportBackup),
          setNav("sync", "#3b74d0", "Restore from a backup", null, () => (document.getElementById("s-restore") || fileInput).click()),
          setNav("list", "#7a5cd6", "Export spending (CSV)", null, exportCsv),
          setNav("plus", "#c14a87", "Import entries from a CSV file", null, () => (document.getElementById("s-import") || importInput).click()),
          fileInput, importInput)
      ];
    },
    help() {
      return [
        setGroup("Learn the app",
          setNav("help", "#3b74d0", "How each screen works", null, helpSheet),
          setNav("star", "#b07d12", "What's new", null, () => whatsNewSheet(true)),
          setNav("home", "#7a5cd6", "Show the tour again", null, () => { for (const v of Object.keys(TOURS)) store.set("tour:" + v, 0); saveSettings({ tourSeen: [] }); go("home"); setTimeout(() => startTour("home"), 500); })),
        setGroup("App updates",
          h("div", { class: "row" }, setIco("chip", "#5b7083"), setText(`Version ${VERSION}`, "Updates install by themselves when you open the app")),
          h("button", { type: "button", class: "row-btn", on: { click: checkUpdate } }, "Check for updates now"),
          h("button", { type: "button", class: "row-btn", on: { click: refreshApp } }, "Refresh the app"),
          h("button", { type: "button", class: "row-btn", on: { click: reloadAll } }, "Reload everything from the server"),
          h("p", { class: "hint group-note" }, "Refresh the app clears saved app files on this device and loads the newest ones. Your data stays.")),
        setGroup("Diagnostics",
          h("button", { type: "button", class: "row sx-nav sx-fold" + (S.setDiag ? " open" : ""), "aria-expanded": String(!!S.setDiag), on: { click: () => { S.setDiag = !S.setDiag; render(); } } }, setIco("chip", "#334155"), setText("Details for support", "Never includes your amounts, notes or names"), icon("fwd", "ico sm")),
          S.setDiag ? diagRows().map(([k, v]) => h("div", { class: "row diag-row" }, h("span", { class: "row-main" }, h("span", { class: "row-title" }, k)), h("span", { class: "row-end" }, v))) : null,
          h("button", { type: "button", class: "row-btn", on: { click: copyDiag } }, "Copy diagnostics")),
        h("p", { class: "hint sx-note" }, "To improve the app, it counts when you open it and which screens and buttons you use. It never sends your amounts, notes, names or accounts."),
        h("div", { class: "set-foot" }, h("img", { src: "icons/icon-192-r.png", alt: "" }), h("strong", null, ...brandMark()), legalLinks("set-legal"))
      ];
    },
    accounts() {
      const bal = balances();
      const list = rows("accounts").sort((a, b) => (a.archived - b.archived) || bySort(a, b)).map(a => h("button", { type: "button", class: "row", on: { click: () => accountSheet(a) } },
        h("span", { class: "dot acc-dot k-" + (KIND_ICON[a.kind] ? a.kind : "cash") }, icon(KIND_ICON[a.kind] || "cash", "ico sm")),
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, a.name), h("span", { class: "row-sub" }, [KIND_LABEL[a.kind], a.currency, a.archived ? "Hidden" : null].filter(Boolean).join(" · "))),
        h("span", { class: "row-end" }, fmt(bal.get(a.id) || 0, a.currency))));
      return [setGroup("Accounts", ...list, h("button", { type: "button", class: "row-btn", on: { click: () => accountSheet(null) } }, "Add account"))];
    },
    categories() {
      const notePill = c => {
        if (!settings().noteRequired || isSalaryCat(c)) return null;
        const asks = !noteSkipSet().has(c.id);
        return h("button", { type: "button", class: "note-pill" + (asks ? " on" : ""), role: "switch", "aria-checked": String(asks), "aria-label": `${tr("Ask for a note")}: ${tr(c.name)}`, on: { click: () => { const set = noteSkipSet(); if (asks) set.add(c.id); else set.delete(c.id); saveSettings({ noteSkip: [...set] }); } } },
          icon(asks ? "check" : "note", "ico sm"), h("span", null, "Note"));
      };
      const catRows = kind => rows("categories").filter(c => c.kind === kind).sort(bySort).map(c => h("div", { class: "cat-line" }, h("button", { type: "button", class: "row", on: { click: () => categorySheet(c) } },
        h("span", { class: "dot", style: { background: c.color } }, catGlyph(c, "ico sm")),
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, c.name), h("span", { class: "row-sub" }, kind === "expense" ? [groupInfo(groupOf(c)).name, Number(c.budget) ? `${money(Number(c.budget), { whole: true })} a month` : null, subCount(c)].filter(Boolean).join(" · ") : ["Income", subCount(c)].filter(Boolean).join(" · ")))), notePill(c)));
      const catSugs = kind => { const list = missingDefaultCats(kind); return list.length ? h("div", { class: "cat-sugs" }, h("span", { class: "cat-sugs-h" }, "Ready-made categories you can add"), h("div", { class: "chips wrap" }, list.map(d => h("button", { type: "button", class: "chip cat-sug", style: { "--c": d.color }, on: { click: () => { addDefaultCat(d); toast(`${tr(d.name)} ${tr("added to your categories.")}`); } } }, icon("plus", "ico sm"), h("span", null, d.name))))) : null; };
      return [
        setGroup("Spending categories", ...catRows("expense"), catSugs("expense"), h("button", { type: "button", class: "row-btn", on: { click: () => categorySheet(null, "expense") } }, "Add category")),
        setGroup("Income categories", ...catRows("income"), catSugs("income"), h("button", { type: "button", class: "row-btn", on: { click: () => categorySheet(null, "income") } }, "Add category"))
      ];
    },
    repeat() {
      const rules = rows("rules").sort((a, b) => a.day - b.day);
      return [setGroup("Every month",
        rules.length ? rules.map(r => {
          const c = cat(r.category_id);
          return h("button", { type: "button", class: "row", on: { click: () => isBill(r) ? billSheet(r) : ruleSheet(r) } },
            h("span", { class: "dot", style: { background: c ? c.color : "#5b7083" } }, String(r.day)),
            h("span", { class: "row-main" }, h("span", { class: "row-title" }, [c ? c.name : "Entry", r.note].filter(Boolean).join(" · ")), h("span", { class: "row-sub" }, r.active ? `Next on ${dayLabel(r.next_on)}` : "Paused")),
            h("span", { class: "row-end" + (r.kind === "income" ? " pos" : "") }, (r.kind === "income" ? "+" : "−") + fmt(Number(r.amount), r.currency)));
        }) : h("p", { class: "empty" }, "Nothing repeats yet. Turn on “Repeat every month” when you add rent, salary or a subscription."),
        h("button", { type: "button", class: "row-btn", on: { click: () => billSheet(null) } }, "Add a bill with a reminder"),
        h("button", { type: "button", class: "row-btn", on: { click: salarySheet } }, salaryOn() ? "Change my salary" : "Add my salary every month"))];
    },
    currency() { return [currencyGroup(setGroup)]; }
  };

  function settingsHits(q) {
    const hits = [], seen = new Set();
    for (const id of Object.keys(SET_DRAW)) {
      const pg = SET_PAGES[id];
      const where = pg ? pg[0] : SET_TABS.find(t => t[0] === id)[1];
      for (const g of SET_DRAW[id]().filter(el => el && el.dataset.key)) {
        for (const el of g.querySelectorAll(".row, .row-btn, .sx-choice, .sx-field")) {
          const title = (el.querySelector(".row-title") || el).textContent.trim();
          const key = where + ":" + title;
          if (!title || seen.has(key) || !el.textContent.toLowerCase().includes(q)) continue;
          seen.add(key);
          hits.push({ title, where, go: () => { S.setFind = false; S.setQuery = ""; S.setFocus = g.dataset.key; settingsOpen(id); } });
        }
      }
    }
    return hits;
  }
  function settingsTab(id) {
    if (id === S.setTab) return;
    const at = k => SET_TABS.findIndex(t => t[0] === k);
    S.setDir = at(id) < at(S.setTab || "money") ? "prev" : "next";
    S.setTab = id;
    S.armed = null;
    track("set", "tab_" + id);
    render();
    toTop();
  }

  function viewSettings() {
    const page = SET_PAGES[S.setPage];
    if (S.setFocus) {
      const k = S.setFocus;
      S.setFocus = null;
      requestAnimationFrame(() => {
        const el = [...document.querySelectorAll("main .group")].find(g => g.dataset.key === k);
        if (!el) return;
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        el.classList.add("flash");
        setTimeout(() => el.classList.remove("flash"), 1600);
      });
    }
    if (page) {
      shell.title.textContent = tr(page[0]);
      return h("div", { class: "stack sx sx-page", id: "sx-page-" + S.setPage },
        h("button", { type: "button", class: "back-row", on: { click: settingsBack } }, icon("back", "ico"), h("span", null, "Settings")),
        ...SET_DRAW[S.setPage]());
    }
    const tab = S.setTab = S.setTab || "money";
    const name = settings().name;
    const bad = S.syncError || !navigator.onLine;
    const syncTxt = !navigator.onLine ? "Offline" : S.syncError ? "Couldn't sync" : S.outbox.length ? `${S.outbox.length} ${tr("waiting")}` : "Up to date";
    const closeFind = () => { S.setFind = false; S.setQuery = ""; render(); };
    const head = h("section", { class: "sx-head" },
      S.setFind
        ? h("div", { class: "sx-find", id: "sx-find" }, icon("search", "ico sm"),
          h("input", { id: "set-q", type: "search", class: "set-q", placeholder: tr("Search settings"), autocomplete: "off", value: S.setQuery || "", "aria-label": "Search settings", on: { input: e => { S.setQuery = e.target.value; render(); }, keydown: e => { if (e.key === "Escape") closeFind(); } } }),
          h("button", { type: "button", class: "sx-round", "aria-label": "Close", on: { click: closeFind } }, icon("close", "ico sm")))
        : h("div", { class: "sx-me", id: "sx-me" },
          h("button", { type: "button", class: "sx-id", on: { click: () => settingsTab("you") } },
            h("span", { class: "set-avatar" }, (name || S.email || "?").trim().charAt(0).toUpperCase()),
            h("span", { class: "sx-who" }, h("strong", null, name || tr("Add your name")), h("small", { class: bad ? "bad" : S.outbox.length ? "wait" : "" }, h("i", { "aria-hidden": "true" }), syncTxt))),
          h("button", { type: "button", class: "sx-round", "aria-label": "Search settings", on: { click: () => { S.setFind = true; render(); const el = document.getElementById("set-q"); if (el) el.focus(); } } }, icon("search", "ico sm"))));
    const move = e => {
      const i = SET_TABS.findIndex(t => t[0] === S.setTab), n = SET_TABS.length;
      const to = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i + n - 1) % n : -1;
      if (to < 0) return;
      e.preventDefault();
      settingsTab(SET_TABS[to][0]);
      document.getElementById("sx-tab-" + SET_TABS[to][0])?.focus();
    };
    const out = h("div", { class: "stack sx", id: "sx-main" }, head);
    if (S.setFind) {
      const q = (S.setQuery || "").trim().toLowerCase();
      const hits = q ? settingsHits(q) : [];
      out.append(h("section", { class: "card flush sx-hits", id: "sx-hits", "aria-live": "polite" },
        !q ? h("p", { class: "empty" }, "Type what you want to change, like dark, backup or salary.")
          : hits.length ? hits.slice(0, 30).map(x => h("button", { type: "button", class: "row sx-nav", on: { click: x.go } }, setText(x.title, x.where), icon("fwd", "ico sm")))
          : h("p", { class: "empty" }, "No setting matches that.")));
      return out;
    }
    out.append(
      h("div", { class: "sx-tabs", id: "sx-tabs", role: "tablist", "aria-label": "Settings", on: { keydown: move } },
        SET_TABS.map(([id, t]) => h("button", { type: "button", role: "tab", id: "sx-tab-" + id, "aria-selected": String(id === tab), "aria-controls": "sx-panel-" + id, tabindex: id === tab ? "0" : "-1", on: { click: () => settingsTab(id) } }, t))),
      h("div", { class: "sx-panel " + (S.setDir || ""), id: "sx-panel-" + tab, role: "tabpanel", "aria-labelledby": "sx-tab-" + tab }, ...SET_DRAW[tab]()));
    return out;
  }

  function themePref() { try { const v = localStorage.getItem("wallet:theme"); return v === "light" || v === "dark" ? v : "system"; } catch { return "system"; } }
  const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;
  const themeIsDark = v => v === "dark" || (v === "system" && systemDark());
  function applyTheme() {
    const v = themePref();
    const root = document.documentElement;
    if (v === "system") { root.removeAttribute("data-theme"); root.style.colorScheme = ""; } else { root.setAttribute("data-theme", v); root.style.colorScheme = v; }
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.remove());
    const add = (content, media) => { const m = document.createElement("meta"); m.name = "theme-color"; m.content = content; m.dataset.base = content; if (media) m.media = media; document.head.append(m); };
    if (v === "system") { add("#f1f5f0", "(prefers-color-scheme: light)"); add("#040b08", "(prefers-color-scheme: dark)"); }
    else add(v === "dark" ? "#040b08" : "#f1f5f0");
    paintBar();
  }
  function nudgeBar() {
    if (innerWidth < 900 && window.scrollY === 0) requestAnimationFrame(() => { window.scrollTo(0, 1); requestAnimationFrame(() => window.scrollTo(0, 0)); });
  }
  function paintBar() {
    const band = innerWidth >= 900 ? "" : document.querySelector(".start") ? "#11182e" : document.body.dataset.view ? getComputedStyle(document.body).getPropertyValue("--h1").trim() : "";
    const edge = band || "#11182e";
    const root = document.documentElement;
    const first = !paintBar.done;
    if (document.body.dataset.view) paintBar.done = true;
    if (first || root.style.getPropertyValue("--edge") !== edge) {
      root.style.setProperty("--edge", edge);
      nudgeBar();
    }
    const swap = () => document.querySelectorAll('meta[name="theme-color"]').forEach(m => { const n = m.cloneNode(); n.content = band || m.dataset.base || m.content; m.replaceWith(n); });
    const metas = [...document.querySelectorAll('meta[name="theme-color"]')];
    if (metas.every(m => m.content === (band || m.dataset.base || m.content))) return;
    swap();
    clearTimeout(paintBar.t1); clearTimeout(paintBar.t2);
    paintBar.t1 = setTimeout(swap, 120);
    paintBar.t2 = setTimeout(swap, 500);
  }
  function setTheme(v) {
    const before = themeIsDark(themePref());
    try { if (v === "system") localStorage.removeItem("wallet:theme"); else localStorage.setItem("wallet:theme", v); } catch { }
    applyTheme();
    track("set", "theme_" + v);
    const iosApp = navigator.standalone === true && /iPhone|iPad|iPod/.test(navigator.userAgent);
    if (iosApp && before !== themeIsDark(v)) {
      try { sessionStorage.setItem("wallet:reopen", "appearance"); } catch { }
      clearTimeout(persistTimer);
      persist();
      location.reload();
      return;
    }
    render();
  }

  function settingsOpen(id) {
    if (!SET_PAGES[id]) {
      const [tab, focus] = SET_LINKS[id] || [SET_DRAW[id] ? id : "money"];
      S.setPage = null;
      S.setTab = tab;
      if (focus && !S.setFocus) S.setFocus = focus;
      render();
      toTop();
      return;
    }
    S.setTab = SET_PAGES[id][1];
    S.setY = window.scrollY;
    S.setPage = id;
    try { history.pushState({ sp: id }, ""); } catch { }
    if (shell) { shell.main.classList.remove("set-back"); shell.main.classList.add("set-in"); setTimeout(() => shell && shell.main.classList.remove("set-in"), 320); }
    render();
    toTop();
  }
  function settingsBack() {
    if (history.state && history.state.sp) { history.back(); return; }
    settingsClose();
  }
  function settingsClose() {
    if (!S.setPage) return;
    S.setPage = null;
    if (shell) { shell.main.style.transform = ""; shell.main.classList.remove("set-in"); shell.main.classList.add("set-back"); setTimeout(() => shell && shell.main.classList.remove("set-back"), 320); }
    render();
    window.scrollTo(0, S.setY || 0);
  }
  window.addEventListener("popstate", () => { if (S.view === "settings" && S.setPage) settingsClose(); });
  function initSettingsSwipe() {
    const SWB = { on: false, x0: 0, y0: 0, dx: 0, live: false, t0: 0 };
    document.addEventListener("touchstart", e => {
      SWB.on = false;
      if (S.view !== "settings" || !S.setPage || e.touches.length > 1 || document.querySelector(".overlay.open")) return;
      const t = e.touches[0], rtl = document.dir === "rtl";
      const edge = rtl ? innerWidth - t.clientX : t.clientX;
      if (edge > 32) return;
      Object.assign(SWB, { on: true, x0: t.clientX, y0: t.clientY, dx: 0, live: false, t0: Date.now() });
    }, { passive: true });
    document.addEventListener("touchmove", e => {
      if (!SWB.on) return;
      const t = e.touches[0], rtl = document.dir === "rtl" ? -1 : 1;
      const dx = (t.clientX - SWB.x0) * rtl, dy = t.clientY - SWB.y0;
      if (!SWB.live) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { SWB.on = false; return; }
        if (dx < 8) return;
        SWB.live = true;
        shell.main.classList.add("set-drag");
      }
      if (e.cancelable) e.preventDefault();
      SWB.dx = Math.max(0, dx);
      shell.main.style.transform = `translateX(${SWB.dx * rtl}px)`;
    }, { passive: false });
    const end = () => {
      if (!SWB.on) return;
      SWB.on = false;
      if (!SWB.live) return;
      shell.main.classList.remove("set-drag");
      const fast = SWB.dx > 60 && Date.now() - SWB.t0 < 300;
      if (SWB.dx > innerWidth * 0.33 || fast) { shell.main.style.transform = ""; settingsBack(); }
      else { shell.main.classList.add("set-snap"); shell.main.style.transform = ""; setTimeout(() => shell.main.classList.remove("set-snap"), 260); }
    };
    document.addEventListener("touchend", end, true);
    document.addEventListener("touchcancel", end, true);
  }
  function diagRows() {
    const n = t => rows(t).length;
    let bytes = 0;
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("wallet:")) bytes += (localStorage.getItem(k) || "").length * 2; } } catch { }
    const standalone = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
    return [
      ["Entries", String(n("transactions"))],
      ["Accounts", String(n("accounts"))],
      ["Categories", String(n("categories"))],
      ["Repeating", String(n("rules"))],
      ["People", String(n("people"))],
      ["Groups", String(GROUPS.list.size)],
      ["Waiting to sync", String(S.outbox.length)],
      ["Last synced", S.syncedAt ? ago(S.syncedAt) : tr("Never")],
      ["Saved on this device", bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`],
      ["Installed on Home Screen", tr(standalone ? "Yes" : "No")],
      ["Notifications", tr(PUSH.state === "on" ? "On" : PUSH.state === "denied" ? "Blocked" : "Off")],
      ["Online", tr(navigator.onLine ? "Yes" : "No")]
    ];
  }
  async function copyDiag() {
    const text = [`BudgetSplit ${VERSION}`, `${navigator.userAgent}`, `Language: ${LANG} · Theme: ${themePref()}`, ...diagRows().map(([k, v]) => `${k}: ${v}`)].join("\n");
    try { await navigator.clipboard.writeText(text); toast("Diagnostics copied."); } catch { toast("Couldn't copy. Try again.", "error"); }
  }
  async function checkUpdate() {
    if (!navigator.onLine) return toast("Connect to the internet to check for updates.", "error");
    if (!("serviceWorker" in navigator)) return toast("You're on the latest version.");
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) return toast("You're on the latest version.");
      await reg.update();
      if (reg.installing || reg.waiting) { toast("Updating… the app will restart in a moment."); return; }
      toast("You're on the latest version.");
    } catch { toast("Couldn't check right now. Try again.", "error"); }
  }
  async function refreshApp() {
    if (!navigator.onLine) return toast("Connect to the internet first.", "error");
    try { if (S.outbox.length) await flush(); } catch { }
    try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch { }
    location.reload();
  }

  const LINK_RE = /^[A-Za-z0-9_-]{32,64}\.[A-Za-z0-9_-]{43}$/;
  const linkOf = p => p && typeof p.link === "string" && LINK_RE.test(p.link) ? { token: p.link.split(".")[0], skey: p.link.split(".")[1] } : null;
  const LINKED = new Map();
  const LINKS = { owned: new Map(), pings: new Set(), timer: 0 };
  const sharedOut = () => { const q = store.get("sharedOut", []); return Array.isArray(q) ? q : []; };
  function linkedEntries(p) {
    const l = LINKED.get(p.id) || {};
    const list = (l.entries || []).slice();
    const have = new Set(list.map(e => e.id));
    for (const e of [...(l.pending || []), ...sharedOut().filter(q => q.person_id === p.id)]) {
      if (have.has(e.id)) continue;
      have.add(e.id);
      list.push({ id: e.id, person_id: p.id, amount: e.amount, note: e.note, pays: e.pays || null, occurred_on: e.date || e.occurred_on, created_at: e.created_at, remote: "pending" });
    }
    return list;
  }
  const loanRows = () => {
    const list = rows("loan_entries");
    for (const p of rows("people")) if (linkOf(p)) list.push(...linkedEntries(p));
    return list;
  };
  const virtualEntry = id => { for (const p of rows("people")) if (linkOf(p)) { const e = linkedEntries(p).find(x => x.id === id); if (e) return e; } return null; };
  const loanBalances = () => {
    const b = new Map();
    for (const e of loanRows()) b.set(e.person_id, (b.get(e.person_id) || 0) + Number(e.amount));
    return b;
  };
  const sharedId = () => "se-" + newToken().slice(0, 32);
  const shortHash = async str => toUrl(b64u8(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str))))).slice(0, 24);

  function saveLoan(p, entry, extra = []) {
    const link = linkOf(p);
    if (!link) return putMany([{ t: "loan_entries", r: entry }, ...extra]);
    if (extra.length) putMany(extra);
    queueShared(p, link, entry);
  }
  function queueShared(p, link, entry) {
    store.set("sharedOut", [...sharedOut(), { id: entry.id, token: link.token, person_id: p.id, amount: entry.amount, note: entry.note, date: entry.occurred_on, created_at: entry.created_at }]);
    track("add", "shared_loan");
    scheduleRender();
    flushSharedOut();
  }
  async function flushSharedOut() {
    const q = sharedOut();
    if (!q.length || !sb || !S.session || !navigator.onLine || LINKS.flushing) return;
    LINKS.flushing = true;
    const left = [], sent = new Set();
    for (const item of q) {
      const p = S.data.people.get(item.person_id);
      const link = linkOf(p);
      if (!link || link.token !== item.token) continue;
      let res;
      try {
        const senc = await sealWith(await shareKey(link.skey), { id: item.id, amount: item.amount, note: item.note, date: item.date });
        res = await sb.from("shared_entries").insert({ id: item.id, token: item.token, senc });
      } catch { res = { error: {} }; }
      if (!res.error || res.error.code === "23505") {
        sent.add(item.token);
        const l = LINKED.get(item.person_id);
        if (l) l.pending = [...(l.pending || []).filter(e => e.id !== item.id), { id: item.id, amount: item.amount, note: item.note, date: item.date, created_at: item.created_at }];
      } else if (!res.error.code) left.push(item);
    }
    store.set("sharedOut", left);
    LINKS.flushing = false;
    for (const t of sent) pingLoan(t);
    scheduleRender();
  }
  function pingLoan(token) {
    if (!sb || !S.session || !navigator.onLine) return;
    sb.functions.invoke("send-reminder", { body: { action: "loan_ping", token, name: settings().name || "" } }).catch(() => { });
  }
  function schedulePing(token) {
    LINKS.pings.add(token);
    clearTimeout(LINKS.timer);
    LINKS.timer = setTimeout(async () => {
      try { await flush(); } catch { }
      for (const t of LINKS.pings) pingLoan(t);
      LINKS.pings.clear();
    }, 500);
  }
  async function loadLinked() {
    if (!sb || !S.session || !navigator.onLine || LINKS.loading) return;
    const linked = rows("people").filter(linkOf);
    if (!linked.length) return;
    LINKS.loading = true;
    let changed = false;
    for (const p of linked) {
      const { token, skey } = linkOf(p);
      try {
        const key = await shareKey(skey);
        const res = await sb.rpc("shared_ledger", { p_token: token });
        if (res.error) continue;
        const prev = LINKED.get(p.id);
        if (!res.data || !res.data.person) {
          if (!prev || !prev.off) { LINKED.set(p.id, { ...(prev || { entries: [] }), off: true, pending: [] }); changed = true; }
          continue;
        }
        const info = await openWith(key, res.data.person);
        const entries = [];
        for (const sealed of Array.isArray(res.data.history) ? res.data.history : []) {
          try {
            const e = await openWith(key, sealed);
            const amount = Number(e.amount);
            if (!isFinite(amount) || !amount) continue;
            entries.push({ id: typeof e.id === "string" && e.id.length <= 120 ? e.id : "x-" + await shortHash(sealed), person_id: p.id, amount, note: typeof e.note === "string" ? e.note.slice(0, 200) : null, pays: typeof e.pays === "string" && e.pays.length <= 120 ? e.pays : null, occurred_on: DATE_RE.test(String(e.date)) ? e.date : today(), created_at: typeof e.at === "string" ? e.at.slice(0, 40) : "", remote: true });
          } catch { }
        }
        const pending = [];
        const mine = await sb.from("shared_entries").select("id, senc, created_at").eq("token", token).is("consumed_at", null);
        for (const r of mine.data || []) {
          if (entries.some(e => e.id === r.id)) continue;
          try { const e = await openWith(key, r.senc); pending.push({ id: r.id, amount: Number(e.amount), note: e.note || null, date: e.date, created_at: r.created_at }); } catch { }
        }
        const from = typeof info.from === "string" ? info.from.trim().slice(0, 40) : "";
        let viewOnly = prev ? !!prev.viewOnly : false;
        try { const vo = await sb.from("loan_links").select("view_only").eq("token", token).maybeSingle(); if (!vo.error && vo.data) viewOnly = !!vo.data.view_only; } catch { }
        const sig = JSON.stringify([entries, pending, from, viewOnly]);
        if (!prev || prev.sig !== sig) {
          LINKED.set(p.id, { entries, pending, from, off: false, sig, viewOnly });
          changed = true;
        }
      } catch { }
    }
    LINKS.loading = false;
    if (changed) {
      store.set("linked", [...LINKED.entries()]);
      ver++;
      scheduleRender();
    }
  }
  async function importShared() {
    if (!sb || !S.session || !navigator.onLine || LINKS.importing) return;
    const owned = rows("people").filter(p => p.share_token && p.skey);
    if (!owned.length) { LINKS.owned = new Map(); return; }
    LINKS.importing = true;
    try {
      const { data: links, error } = await sb.from("loan_links").select("token, member, view_only").eq("owner", S.uid);
      if (error) return;
      LINKS.owned = new Map((links || []).map(l => [l.token, l.member]));
      LINKS.view = new Map((links || []).map(l => [l.token, !!l.view_only]));
      const tokens = owned.map(p => p.share_token).filter(t => LINKS.owned.has(t));
      if (!tokens.length) return;
      const { data } = await sb.from("shared_entries").select("id, token, senc").in("token", tokens).is("consumed_at", null).limit(200);
      const items = [], done = [], who = new Map();
      for (const r of data || []) {
        const p = owned.find(x => x.share_token === r.token);
        done.push(r.id);
        if (!p || !/^se-[A-Za-z0-9_-]{20,40}$/.test(r.id) || S.data.loan_entries.has(r.id)) continue;
        try {
          const e = await openWith(await shareKey(p.skey), r.senc);
          const amount = roundCur(Number(e.amount), p.currency);
          if (!isFinite(amount) || !amount || Math.abs(amount) > 1e12) continue;
          items.push({ t: "loan_entries", r: { id: r.id, person_id: p.id, amount, note: typeof e.note === "string" ? e.note.trim().slice(0, 200) || null : null, pays: typeof e.pays === "string" && e.pays.length <= 120 ? e.pays : null, occurred_on: DATE_RE.test(String(e.date)) ? e.date : today(), created_at: new Date().toISOString() } });
          who.set(p.name, (who.get(p.name) || 0) + 1);
        } catch { }
      }
      if (items.length) { TRACK.mute = true; putMany(items); TRACK.mute = false; await flush(); }
      if (done.length) await sb.from("shared_entries").update({ consumed_at: new Date().toISOString() }).in("id", done);
      for (const [name, n] of who) toast(n === 1 ? `${name} added an entry to your shared loan.` : `${name} added ${n} entries to your shared loan.`);
    } catch { } finally { LINKS.importing = false; }
  }
  async function processPendingJoin() {
    let pend = null;
    try { pend = JSON.parse(localStorage.getItem("wallet:joinLink") || "null"); } catch { pend = null; }
    if (!pend || !LINK_RE.test(String(pend.link)) || !sb || !S.session || !VAULT.key || !navigator.onLine) return;
    if (busyUi()) { if (!LINKS.waitJoin) { LINKS.waitJoin = true; whenIdle(() => { LINKS.waitJoin = false; processPendingJoin(); }); } return; }
    try { localStorage.removeItem("wallet:joinLink"); } catch { }
    const [token, skey] = pend.link.split(".");
    const existing = rows("people").find(p => linkOf(p) && linkOf(p).token === token);
    if (existing) { go("people"); setTimeout(() => personSheet(existing), 300); return; }
    try {
      const j = await sb.rpc("join_loan", { p_token: token });
      if (j.error || !j.data || !j.data.ok) {
        const why = j.data && j.data.reason;
        return toast(why === "own" ? "That's your own link. Send it to the other person." : why === "taken" ? "Someone else already added this loan to their app." : "This link doesn't work anymore. Ask for a new one.", "error");
      }
      const res = await sb.rpc("shared_ledger", { p_token: token });
      const info = await openWith(await shareKey(skey), res.data.person);
      const cur = CUR_RE.test(String(info.currency)) ? info.currency : mainCur();
      const from = typeof info.from === "string" && info.from.trim() ? info.from.trim().slice(0, 40) : "Shared loan";
      const person = { id: newId(), name: from, direction: info.direction === "owes_me" ? "i_owe" : "owes_me", currency: cur, phone: null, share_token: null, link: pend.link, sort: Math.max(-1, ...rows("people").map(r => r.sort || 0)) + 1 };
      put("people", person);
      track("add", "linked_loan");
      await loadLinked();
      go("people");
      setTimeout(() => personSheet(S.data.people.get(person.id) || person), 350);
      toast(`Your loan with ${from} is now in Shared.`);
    } catch { toast("Couldn't add the loan. Open the link again.", "error"); }
  }
  function unlinkMember(p) {
    const l = linkOf(p);
    if (l && sb) sb.from("loan_links").delete().eq("token", l.token).then(() => { }, () => { });
    LINKED.delete(p.id);
    store.set("linked", [...LINKED.entries()]);
  }
  const cleanPhone = raw => {
    const s = String(raw || "").trim().replace(/[\s().-]/g, "").replace(/^00/, "+");
    if (/^0\d{6,7}$/.test(s)) return "+961" + s.slice(1);
    return /^\d{7,8}$/.test(s) ? "+961" + s : s;
  };
  const PHONE_RE = /^\+[1-9]\d{7,14}$/;
  const TOKEN_RE = /^[A-Za-z0-9_-]{32,64}$/;
  const newToken = () => {
    const b = new Uint8Array(24);
    crypto.getRandomValues(b);
    return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  const shareUrl = p => `${location.origin}${location.pathname}#share=${p.share_token}.${p.skey}`;
  const waUrl = (phone, text) => `https://wa.me/${phone.slice(1)}?text=${encodeURIComponent(text)}`;
  const waButton = (phone, text, label, cls = "") => h("a", { class: "btn " + cls, href: waUrl(phone, text), target: "_blank", rel: "noopener noreferrer", on: { click: () => track("whatsapp") } }, icon("chat"), label);
  const owesMe = p => p.direction === "owes_me";
  const netMine = (p, v) => owesMe(p) ? v : -v;
  const theyOwe = (p, v) => netMine(p, v) > 0;
  const statusText = (p, v) => Math.abs(v) < 0.005 ? "Settled" : theyOwe(p, v) ? "To collect" : "To repay";

  const loanMessage = (p, delta, balance, note) => {
    const m = v => fmt(v, p.currency, { show: true });
    const why = note ? ` (${note})` : "";
    const after = Math.abs(balance) < 0.005 ? "We're all settled now." : theyOwe(p, balance) ? `You now owe me ${m(Math.abs(balance))}.` : `I now owe you ${m(Math.abs(balance))}.`;
    const d = netMine(p, delta);
    return d > 0 ? `Hi ${p.name}, I gave you ${m(d)}${why}. ${after}` : `Hi ${p.name}, I got ${m(-d)} from you${why}, thanks. ${after}`;
  };
  const balanceMessage = (p, balance) => {
    const m = fmt(balance, p.currency, { show: true });
    if (Math.abs(balance) < 0.005) return `Hi ${p.name}, we're all settled. Nothing owed either way.`;
    const mm = fmt(Math.abs(balance), p.currency, { show: true });
    return theyOwe(p, balance) ? `Hi ${p.name}, just so you know, you owe me ${mm} so far.` : `Hi ${p.name}, just so you know, I owe you ${mm} so far.`;
  };
  const linkMessage = (p, token) => `Hi ${p.name}, here's a private page with your balance and history. It updates whenever something changes: ${shareUrl(p)}`;

  async function copyText(text, fallbackId) {
    try { await navigator.clipboard.writeText(text); toast("Copied."); return; } catch { }
    const el = document.getElementById(fallbackId);
    if (el) { el.hidden = false; el.focus(); el.select(); toast("Copy the selected link."); }
  }

  const KP = { priv: null, pub: null, published: false, busy: null };
  const ECDH = { name: "ECDH", namedCurve: "P-256" };
  const fromB64u = s => unb64(fromUrl(s));
  async function myKeys() {
    if (KP.priv) return KP;
    if (KP.busy) return KP.busy;
    KP.busy = (async () => {
      const st = storedSettings();
      if (st.kp && st.kp.d && typeof st.kpPub === "string") {
        KP.priv = await crypto.subtle.importKey("jwk", st.kp, ECDH, false, ["deriveBits"]);
        KP.pub = st.kpPub;
      } else {
        const pair = await crypto.subtle.generateKey(ECDH, true, ["deriveBits"]);
        const { kty, crv, x, y, d } = await crypto.subtle.exportKey("jwk", pair.privateKey);
        KP.pub = toUrl(b64u8(new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey))));
        KP.priv = pair.privateKey;
        saveSettings({ kp: { kty, crv, x, y, d }, kpPub: KP.pub });
      }
      KP.busy = null;
      return KP;
    })();
    return KP.busy;
  }
  async function publishKey() {
    if (KP.published || !sb || !S.session || !navigator.onLine || !VAULT.key || !S.syncedAt) return;
    const k = await myKeys();
    const { error } = await sb.from("user_keys").upsert({ user_id: S.uid, pub: k.pub, updated_at: new Date().toISOString() });
    if (!error) KP.published = true;
  }
  const sharedSecret = async (priv, pubRaw) => crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", pubRaw, ECDH, false, []) }, priv, 256)), "AES-GCM", false, ["encrypt", "decrypt"]);
  async function sealTo(pubB64, bytes) {
    const eph = await crypto.subtle.generateKey(ECDH, true, ["deriveBits"]);
    const key = await sharedSecret(eph.privateKey, fromB64u(pubB64));
    const iv = rand(12);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes));
    const epk = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
    const out = new Uint8Array(65 + 12 + ct.length);
    out.set(epk, 0); out.set(iv, 65); out.set(ct, 77);
    return toUrl(b64u8(out));
  }
  async function openSealed(str) {
    const k = await myKeys();
    const all = fromB64u(str);
    const key = await sharedSecret(k.priv, all.slice(0, 65));
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(65, 77) }, key, all.slice(77)));
  }

  const GROUPS = { list: new Map(), loading: false, at: 0, keys: new Map() };
  const gid8 = () => newToken().slice(0, 32);
  const memberKey = uid => "u:" + uid;
  function cacheGroups() {
    store.set("groups", [...GROUPS.list.values()].map(g => ({ ...g, key: undefined })));
    store.set("groupKeys", [...GROUPS.keys.entries()].map(([id, raw]) => [id, b64u8(raw)]));
  }
  function loadGroupCache() {
    GROUPS.list.clear(); GROUPS.keys.clear();
    const keys = store.get("groupKeys", []);
    if (Array.isArray(keys)) for (const [id, b] of keys) { try { GROUPS.keys.set(id, unb64(b)); } catch { } }
    const list = store.get("groups", []);
    if (Array.isArray(list)) for (const g of list) if (g && g.id && g.meta) GROUPS.list.set(g.id, g);
  }
  const groupKey = async id => { const raw = GROUPS.keys.get(id); return raw ? aesKey(raw) : null; };

  async function loadGroups(quiet) {
    if (GROUPS.loading) { GROUPS.again = true; return; }
    if (!sb || !S.session || !navigator.onLine || !VAULT.key) return;
    GROUPS.loading = true;
    try {
      await myKeys();
      const mine = await sb.from("group_members").select("group_id, sealed_key, joined").eq("user_id", S.uid);
      if (mine.error) return;
      const ids = (mine.data || []).map(m => m.group_id);
      const next = new Map();
      if (ids.length) {
        const [gs, ms, es] = await Promise.all([
          sb.from("groups").select("id, enc, created_by, updated_at").in("id", ids),
          sb.from("group_members").select("group_id, user_id, joined, profile, invited_by").in("group_id", ids),
          sb.from("group_entries").select("id, group_id, author, enc, created_at").in("group_id", ids).is("deleted_at", null)
        ]);
        const entryIds = (es.data || []).map(e => e.id);
        const vs = entryIds.length ? await sb.from("group_votes").select("entry_id, user_id").in("entry_id", entryIds) : { data: [] };
        for (const row of mine.data || []) {
          let raw = GROUPS.keys.get(row.group_id);
          if (!raw && row.sealed_key) { try { raw = await openSealed(row.sealed_key); GROUPS.keys.set(row.group_id, raw); } catch { raw = null; } }
          const g = (gs.data || []).find(x => x.id === row.group_id);
          if (!raw || !g) continue;
          const key = await aesKey(raw);
          let meta;
          try { meta = await openWith(key, g.enc); } catch { continue; }
          const members = [];
          for (const m of (ms.data || []).filter(x => x.group_id === g.id)) {
            let name = "";
            if (m.profile) { try { name = String((await openWith(key, m.profile)).name || "").slice(0, 40); } catch { } }
            members.push({ id: memberKey(m.user_id), user_id: m.user_id, joined: m.joined, name: name || (m.user_id === S.uid ? settings().name || "You" : m.joined ? "Member" : "Invited") });
          }
          const entries = [];
          if (row.joined) for (const e of (es.data || []).filter(x => x.group_id === g.id)) {
            try {
              const d = await openWith(key, e.enc);
              const amount = Number(d.amount);
              if (!isFinite(amount) || amount <= 0 || !d.shares || typeof d.shares !== "object") continue;
              entries.push({ id: e.id, author: e.author, created_at: e.created_at, kind: ["expense", "loan", "payment"].includes(d.kind) ? d.kind : "expense", payer: String(d.payer), amount, shares: d.shares, note: typeof d.note === "string" ? d.note.slice(0, 200) : "", date: DATE_RE.test(String(d.date)) ? d.date : e.created_at.slice(0, 10), votes: (vs.data || []).filter(v => v.entry_id === e.id).map(v => v.user_id) });
            } catch { }
          }
          entries.sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));
          next.set(g.id, { id: g.id, created_by: g.created_by, joined: row.joined, invited_by: ((ms.data || []).find(x => x.group_id === g.id && x.user_id === S.uid) || {}).invited_by, meta: { name: String(meta.name || "Group").slice(0, 40), currency: CUR_RE.test(String(meta.currency)) ? meta.currency : "USD", guests: Array.isArray(meta.guests) ? meta.guests.filter(x => x && typeof x.id === "string" && typeof x.name === "string").slice(0, 30) : [], claims: meta.claims && typeof meta.claims === "object" ? Object.fromEntries(Object.entries(meta.claims).filter(([k, v]) => typeof k === "string" && /^[0-9a-f-]{36}$/i.test(String(v)))) : {}, emails: meta.emails && typeof meta.emails === "object" ? Object.fromEntries(Object.entries(meta.emails).filter(([k, v]) => /^[gue]:/.test(k) && typeof v === "string" && /^[^@\s<>]{1,64}@[^@\s<>]{1,190}$/.test(v)).slice(0, 60)) : {} }, members, entries });
        }
      }
      const before = GROUPS.list;
      let news = 0;
      for (const [id, g] of next) { const old = before.get(id); if (old && old.joined) news += g.entries.filter(e => !old.entries.some(o => o.id === e.id) && e.author !== S.uid).length; }
      const invites = [...next.values()].filter(g => !g.joined && !before.has(g.id)).length;
      GROUPS.list = next;
      for (const id of [...GROUPS.keys.keys()]) if (!next.has(id)) GROUPS.keys.delete(id);
      GROUPS.at = Date.now();
      cacheGroups();
      for (const g of next.values()) {
        const me = g.members.find(m => m.user_id === S.uid);
        if (g.joined && me && (me.name === "You" || me.name === "Member") && settings().name) setGroupProfile(g.id);
      }
      if (!quiet && news) toast(news === 1 ? "There's a new entry in a shared group." : `There are ${news} new entries in your shared groups.`);
      if (!quiet && invites) toast("You've been invited to a shared group. Open Shared to answer.");
      ver++;
      scheduleRender();
      cleanGroupMoney();
      if (!GROUPS.resolving) { GROUPS.resolving = true; resolveEmailInvites().finally(() => { GROUPS.resolving = false; }); }
      if (GROUPS.open) GROUPS.open();
    } catch { } finally {
      GROUPS.loading = false;
      if (GROUPS.again) { GROUPS.again = false; setTimeout(() => loadGroups(true), 50); }
    }
  }
  async function setGroupProfile(id, name) {
    const key = await groupKey(id);
    if (!key) return;
    const fallback = String(S.email || "").split("@")[0].replace(/[._-]+/g, " ").trim().replace(/\b\w/g, c => c.toUpperCase());
    await sb.rpc("set_group_profile", { p_group: id, p_profile: await sealWith(key, { name: (name || settings().name || fallback || "Member").slice(0, 40) }) });
  }
  function groupPing(id, invitee) {
    if (!sb || !S.session || !navigator.onLine) return;
    sb.functions.invoke("send-reminder", { body: { action: "group_ping", group_id: id, name: settings().name || "", invitee: invitee || null } }).catch(() => { });
  }

  const claimOf = (g, gid) => { const u = (g.meta.claims || {})[gid]; return u && g.members.some(m => m.user_id === u && m.joined) ? u : null; };
  const canon = (g, k) => { if (k.startsWith("g:")) { const u = claimOf(g, k.slice(2)); if (u) return memberKey(u); } return k; };
  const isMe = (g, k) => canon(g, k) === memberKey(S.uid);
  const gName = (g, k0) => { const k = canon(g, k0); if (k.startsWith("g:")) { const x = g.meta.guests.find(q => "g:" + q.id === k); return x ? x.name : "Someone"; } const m = g.members.find(q => q.id === k); return m ? (m.user_id === S.uid ? "You" : m.name) : "Former member"; };
  const gParties = g => [...g.members.filter(m => m.joined || m.user_id === S.uid).map(m => ({ id: m.id, name: m.user_id === S.uid ? "You" : m.name, me: m.user_id === S.uid })), ...g.meta.guests.filter(x => !claimOf(g, x.id)).map(x => ({ id: "g:" + x.id, name: x.name, guest: true }))];
  function gBalances(g) {
    const b = new Map(gParties(g).map(p => [p.id, 0]));
    for (const e of g.entries) {
      const payer = canon(g, e.payer);
      b.set(payer, (b.get(payer) || 0) + e.amount);
      for (const [k0, v] of Object.entries(e.shares)) { const k = canon(g, k0); b.set(k, (b.get(k) || 0) - (Number(v) || 0)); }
    }
    return b;
  }
  function gSettle(g) {
    const b = gBalances(g);
    const cred = [...b].filter(([, v]) => v > 0.005).map(([k, v]) => [k, v]).sort((x, y) => y[1] - x[1]);
    const debt = [...b].filter(([, v]) => v < -0.005).map(([k, v]) => [k, -v]).sort((x, y) => y[1] - x[1]);
    const out = [];
    let i = 0, j = 0;
    while (i < debt.length && j < cred.length) {
      const amt = Math.min(debt[i][1], cred[j][1]);
      out.push({ from: debt[i][0], to: cred[j][0], amount: roundCur(amt, g.meta.currency) });
      debt[i][1] -= amt; cred[j][1] -= amt;
      if (debt[i][1] < 0.005) i++;
      if (cred[j][1] < 0.005) j++;
    }
    return out.filter(x => x.amount > 0);
  }
  const inviteEmail = (g, key) => {
    const em = g.meta.emails || {};
    const u = key.startsWith("g:") ? (g.meta.claims || {})[key.slice(2)] : null;
    const e = em[key] || (u ? em["u:" + u] : null);
    return typeof e === "string" && e.length <= 254 ? e : null;
  };
  async function fillInviteEmails(g) {
    if (!g.joined || !g.members.some(m => m.user_id !== S.uid && !inviteEmail(g, m.id))) return false;
    const { data, error } = await sb.rpc("my_invite_emails", { p_group: g.id });
    if (error || !data || !data.length) return false;
    const emails = { ...(g.meta.emails || {}) };
    for (const r of data) if (r.user_id && typeof r.email === "string") emails["u:" + r.user_id] = r.email;
    if (JSON.stringify(emails) === JSON.stringify(g.meta.emails || {})) return false;
    try { await saveGroupMeta(g, { emails }); } catch { g.meta.emails = emails; }
    return true;
  }
  const myGroupBalance = g => gBalances(g).get(memberKey(S.uid)) || 0;
  function groupTotals() {
    let owed = 0, owe = 0;
    for (const g of GROUPS.list.values()) {
      if (!g.joined) continue;
      const v = toMain(myGroupBalance(g), g.meta.currency);
      if (v > 0.005) owed += v; else if (v < -0.005) owe -= v;
    }
    return { owed, owe };
  }

  function owedTotals() {
    const bal = loanBalances();
    let { owed, owe } = groupTotals();
    for (const p of rows("people")) { const v = netMine(p, toMain(bal.get(p.id) || 0, p.currency)); if (v > 0) owed += v; else owe -= v; }
    return { owed, owe };
  }

  function remindText(p, v) {
    const due = dueOf(p);
    return `Hi ${p.name}, hope you're well! Just a friendly reminder about the ${fmt(v, p.currency, { show: true })}${due ? ` (due ${dayLabel(due)})` : ""}. No rush, thanks! 🙏`;
  }

  function loansCard() {
    const bal = loanBalances();
    const people = rows("people").map(p => ({ p, v: bal.get(p.id) || 0 })).filter(x => Math.abs(x.v) > 0.004);
    const groups = [...GROUPS.list.values()].filter(g => g.joined).map(g => ({ g, v: myGroupBalance(g) })).filter(x => Math.abs(x.v) > 0.005);
    if (!people.length && !groups.length) return null;
    const t = owedTotals();
    const lastDate = p => rows("loan_entries").filter(e => e.person_id === p.id).map(e => e.occurred_on).sort().pop();
    const items = [
      ...people.map(({ p, v }) => ({ w: Math.abs(toMain(v, p.currency)), el: (() => {
        const mine = theyOwe(p, v), due = mine ? dueInfo(p) : null;
        const since = lastDate(p);
        return h("div", { class: "loan-row" },
          h("button", { type: "button", class: "loan-hit", "aria-label": p.name, on: { click: () => personSheet(p) } }),
          withPhoto(h("span", { class: "dot", style: { background: pColor(p) } }, pMark(p)), p),
          h("span", { class: "row-main" }, h("span", { class: "row-title" }, p.name),
            h("span", { class: "row-sub" + (due && due.late ? " late" : "") }, document.createTextNode([tr(mine ? "To collect" : "To repay"), due ? tr(due.text) : since ? `${tr("since")} ${LANG === "en" ? dayLabel(since).toLowerCase() : dayLabel(since)}` : null].filter(Boolean).join(" · ")))),
          h("span", { class: "row-end " + (mine ? "pos" : "neg") }, fmt(Math.abs(v), p.currency, { whole: true })),
          mine ? h("a", { class: "chip remind-chip", href: p.phone ? waUrl(p.phone, remindText(p, v)) : `https://wa.me/?text=${encodeURIComponent(remindText(p, v))}`, target: "_blank", rel: "noopener noreferrer", on: { click: () => track("whatsapp", "remind") } }, "Remind") : null);
      })() })),
      ...groups.map(({ g, v }) => ({ w: Math.abs(toMain(v, g.meta.currency)), el: h("div", { class: "loan-row" },
        h("button", { type: "button", class: "loan-hit", "aria-label": g.meta.name, on: { click: () => groupSheet(g.id) } }),
        h("span", { class: "dot neutral" }, icon("people", "ico sm")),
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, g.meta.name), h("span", { class: "row-sub" }, v > 0 ? "Group · you're owed" : "Group · you owe")),
        h("span", { class: "row-end " + (v > 0 ? "pos" : "neg") }, fmt(Math.abs(v), g.meta.currency, { whole: true }))) }))
    ].sort((a, b) => b.w - a.w).slice(0, 4);
    return h("section", { class: "card flush loans-card" },
      h("div", { class: "card-head" }, h("h2", null, "Loans with people"), h("button", { type: "button", class: "link-btn", on: { click: () => go("people") } }, "See all")),
      h("div", { class: "loans-sum" },
        h("div", { class: "pos" }, h("small", null, "To collect"), h("strong", { class: "num" }, money(t.owed, { whole: true }))),
        h("div", { class: t.owe > 0.5 ? "neg" : "" }, h("small", null, "To repay"), h("strong", { class: "num" }, money(t.owe, { whole: true })))),
      ...items.map(x => x.el));
  }

  const ITEM_SKIP = /total|subtotal|sub-total|tax|vat|tva|tip|service|change|cash|card|visa|master|amount|balance|paid|due|rounding|discount/i;
  function parseItems(text) {
    const out = [];
    for (const raw of String(text || "").split(/\r?\n/)) {
      const line = raw.replace(/\s+/g, " ").trim();
      const m = line.match(/^(?:\d+\s*[x×]\s*)?(.*?[A-Za-z؀-ۿ].*?)\s+[$€£]?\s?(\d{1,6}[.,]\d{2})\s*[A-Z]?$/);
      if (!m || ITEM_SKIP.test(m[1])) continue;
      const price = Number(m[2].replace(",", "."));
      if (price > 0) out.push({ name: m[1].replace(/[.:\-]+$/, "").trim().slice(0, 40), price: String(price) });
    }
    return out.slice(0, 40);
  }
  function itemSplitSheet() {
    track("view", "item_split");
    const accounts = rows("accounts").filter(a => !a.archived).sort(bySort);
    if (!accounts.length) { toast("Add an account first."); return; }
    const ME = "me";
    const f = { who: new Set([ME]), items: [{ name: "", price: "", who: null }], extra: "", account: store.get("lastAcc:expense", null) || accounts[0].id, category: `${S.uid}:cat:eating`, note: "", newName: "" };
    if (!acc(f.account)) f.account = accounts[0].id;
    if (!cat(f.category)) f.category = (rows("categories").find(c => c.kind === "expense") || {}).id || null;
    const fresh = [];
    const people = () => [...rows("people").sort(bySort), ...fresh];
    const label = id => id === ME ? tr("Me") : (people().find(p => p.id === id) || {}).name || "?";
    const body = h("div", { class: "form isplit" });
    const err = h("p", { class: "form-err", role: "alert" });
    let scanning = false;
    const cur = () => (acc(f.account) || accounts[0]).currency;
    const num = v => { const n = parseAmt(v); return n > 0 ? n : 0; };
    const shares = () => {
      const t = new Map([...f.who].map(id => [id, 0]));
      let base = 0;
      for (const it of f.items) {
        const pr = num(it.price), who = [...(it.who || f.who)].filter(id => f.who.has(id));
        if (!pr || !who.length) continue;
        base += pr;
        for (const id of who) t.set(id, t.get(id) + pr / who.length);
      }
      const extra = num(f.extra), k = base ? (base + extra) / base : 1;
      for (const [id, v] of t) t.set(id, roundCur(v * k, cur()));
      return { t, total: roundCur(base + extra, cur()) };
    };
    const scanInput = h("input", { type: "file", accept: "image/*", hidden: true, on: { change: async e => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file || scanning) return;
      scanning = true; draw();
      try {
        const T = await loadOcr();
        const worker = await T.createWorker("eng", 1, { workerPath: "vendor/ocr/worker.min.js", corePath: "vendor/ocr", langPath: "vendor/ocr", gzip: true, workerBlobURL: false });
        let text = "";
        try { text = ((await worker.recognize(file)).data || {}).text || ""; } finally { worker.terminate().catch(() => { }); }
        const found = parseItems(text);
        const shop = parseReceipt(text).shop;
        if (shop && !f.note) f.note = shop;
        if (found.length) { f.items = found.map(x => ({ ...x, who: null })); toast(`${found.length} items found. Check them before saving.`); }
        else toast("Couldn't find items on the receipt. Type them in.", "error");
      } catch { toast("Couldn't read the receipt. Type the items in.", "error"); }
      scanning = false; draw();
    } } });
    const order = () => [ME, ...people().map(p => p.id)];
    const colorOf = id => id === ME ? "#12b886" : COLORS[(order().indexOf(id) + 2) % COLORS.length];
    const initial = id => id === ME ? tr("Me").charAt(0).toUpperCase() : label(id).trim().charAt(0).toUpperCase();
    const bubble = (id, on, click, size = "") => h("button", { type: "button", class: `is-bub ${size}` + (on ? " on" : ""), style: { "--c": colorOf(id) }, "aria-pressed": String(on), "aria-label": label(id), on: { click } }, h("span", { class: "is-bub-in" }, initial(id)), size ? null : h("small", null, label(id)));
    let showCats = false;
    const draw = () => {
      const { t, total } = shares();
      const sel = order().filter(id => f.who.has(id));
      const base = f.items.reduce((a, it) => a + num(it.price), 0);
      const extraPct = base ? Math.round(num(f.extra) / base * 100) : 0;
      const c = cat(f.category);
      keepFocus(() => body.replaceChildren(...[
        h("button", { type: "button", class: "is-scan" + (scanning ? " busy" : ""), disabled: scanning, on: { click: () => scanInput.click() } },
          h("span", { class: "is-scan-ico" }, icon("cam")),
          h("span", null, h("strong", null, scanning ? "Reading the receipt…" : "Scan the receipt"), h("small", null, scanning ? "This takes a few seconds" : "Items and prices are filled in for you. Or type them below.")),
          scanning ? h("span", { class: "is-spin" }) : icon("fwd", "ico sm")),
        h("div", { class: "is-sec" }, h("span", { class: "is-label" }, "Who was there?"),
          h("div", { class: "is-people" },
            order().map(id => bubble(id, f.who.has(id), () => { if (id === ME) return; f.who.has(id) ? f.who.delete(id) : f.who.add(id); draw(); })),
            h("label", { class: "is-add" }, h("span", { class: "is-bub-in plus" }, icon("plus", "ico sm")),
              h("input", { id: "is-new", class: "is-new-in", maxlength: "40", autocomplete: "off", placeholder: tr("Add a name"), value: f.newName, on: { input: e => { f.newName = e.target.value; }, keydown: e => { if (e.key === "Enter") { e.preventDefault(); addName(); } }, blur: () => { if (f.newName.trim()) addName(); } } })))),
        h("div", { class: "is-sec" }, h("span", { class: "is-label" }, `${tr("Items")}${base ? ` · ${fmt(base, cur(), { show: true })}` : ""}`),
          h("div", { class: "is-receipt" }, f.items.map((it, i) => h("div", { class: "is-item" },
            h("div", { class: "is-row" },
              h("input", { class: "is-name", maxlength: "40", autocomplete: "off", placeholder: `${tr("Item")} ${i + 1}`, value: it.name, "aria-label": "Item", on: { input: e => { it.name = e.target.value; } } }),
              h("i", { class: "is-dots", "aria-hidden": "true" }),
              h("input", { class: "is-price num isplit-price", inputmode: "decimal", autocomplete: "off", placeholder: "0.00", value: it.price, "aria-label": "Price", on: { input: e => { it.price = e.target.value; }, change: draw } }),
              h("button", { type: "button", class: "is-x", "aria-label": "Remove", on: { click: () => { f.items.splice(i, 1); if (!f.items.length) f.items.push({ name: "", price: "", who: null }); draw(); } } }, icon("close", "ico sm"))),
            sel.length > 1 ? h("div", { class: "is-who" }, sel.map(id => bubble(id, (it.who || f.who).has(id), () => { const w = new Set(it.who || f.who); w.has(id) ? w.delete(id) : w.add(id); it.who = w; draw(); }, "xs")),
              h("small", null, (() => { const n = [...(it.who || f.who)].filter(id => f.who.has(id)).length; return n === sel.length ? tr("Everyone") : n ? `${n} ${tr(n === 1 ? "person" : "people")}` : tr("Nobody"); })())) : null)),
            h("button", { type: "button", class: "is-additem", on: { click: () => { f.items.push({ name: "", price: "", who: null }); draw(); const ins = body.querySelectorAll(".is-name"); if (ins.length) ins[ins.length - 1].focus(); } } }, icon("plus", "ico sm"), "Add item"))),
        h("div", { class: "is-sec" }, h("span", { class: "is-label" }, "Tax, service and tip"),
          h("div", { class: "is-tips" }, [0, 10, 15, 20].map(pc => h("button", { type: "button", class: "is-tip" + (extraPct === pc && (pc || !num(f.extra)) ? " on" : ""), on: { click: () => { f.extra = pc ? String(roundCur(base * pc / 100, cur())) : ""; draw(); } } }, pc ? `${pc}%` : tr("None"))),
            h("input", { id: "is-extra", class: "is-tip-in num", inputmode: "decimal", autocomplete: "off", placeholder: curSymbol(cur()), value: f.extra, "aria-label": "Tax, service and tip", on: { input: e => { f.extra = e.target.value; }, change: draw } }))),
        total > 0 ? h("div", { class: "is-sum" },
          h("div", { class: "is-sum-top" }, h("span", null, "Who pays what"), h("b", { class: "num" }, fmt(total, cur(), { show: true }))),
          h("div", { class: "is-bar" }, sel.map(id => h("span", { style: { "--c": colorOf(id), width: ((t.get(id) || 0) / total * 100).toFixed(2) + "%" } }))),
          sel.map(id => h("div", { class: "is-line" }, h("span", { class: "is-bub-in sm", style: { "--c": colorOf(id) } }, initial(id)), h("span", { class: "is-line-name" }, label(id), h("small", null, id === ME ? tr("Your part") : tr("Owes you"))), h("b", { class: "num" }, fmt(t.get(id) || 0, cur(), { show: true }))))) : null,
        h("div", { class: "is-sec" }, h("span", { class: "is-label" }, "Paid from"), h("div", { class: "chips wrap" }, accounts.map(a => h("button", { type: "button", class: "chip", "aria-pressed": String(f.account === a.id), on: { click: () => { f.account = a.id; draw(); } } }, h("span", { class: "chip-cur" }, curTag(a.currency)), a.name)))),
        h("div", { class: "is-sec" }, h("span", { class: "is-label" }, "Your part goes to"),
          showCats ? h("div", { class: "chips wrap" }, rows("categories").filter(x => x.kind === "expense").sort(bySort).map(x => h("button", { type: "button", class: "chip", "aria-pressed": String(f.category === x.id), on: { click: () => { f.category = x.id; showCats = false; draw(); } } }, tr(x.name))))
            : h("button", { type: "button", class: "is-cat", style: { "--c": c ? c.color : "#5b7083" }, on: { click: () => { showCats = true; draw(); } } }, h("span", { class: "is-cat-ico" }, icon(c ? catIconName(c) || "tag" : "tag", "ico sm")), h("span", null, c ? tr(c.name) : tr("Pick a category")), h("small", null, "Change"))),
        h("label", { class: "note-line" }, h("span", { class: "ftile-ico" }, icon("note", "ico sm")), h("input", { id: "is-note", class: "note-input", maxlength: "200", autocomplete: "off", placeholder: tr("e.g. Dinner with friends"), value: f.note, on: { input: e => { f.note = e.target.value; } } })),
        err, scanInput].filter(Boolean)));
      btn.textContent = total > 0 ? `${tr("Save split")} · ${fmt(total, cur(), { show: true })}` : tr("Save split");
    };
    function addName() {
      const name = f.newName.trim().replace(/\s+/g, " ").slice(0, 40);
      if (!name) return;
      const ex = people().find(p => p.name.toLowerCase() === name.toLowerCase());
      if (ex) f.who.add(ex.id);
      else { const now = new Date().toISOString(); const p = { id: newId(), name, direction: "owes_me", currency: cur(), phone: null, share_token: null, sort: rows("people").length + fresh.length, created_at: now, updated_at: now, fresh: true }; fresh.push(p); f.who.add(p.id); }
      f.newName = ""; draw();
      const n = document.getElementById("is-new"); if (n) n.focus();
    }
    const btn = h("button", { type: "button", class: "btn", on: { click: () => {
      const { t, total } = shares();
      if (!(total > 0)) return fail(err, "Add at least one item with a price.");
      if (f.who.size < 2) return fail(err, "Pick who was there with you.");
      if (f.items.some(it => num(it.price) && ![...(it.who || f.who)].some(id => f.who.has(id)))) return fail(err, "Every item needs at least one person.");
      const a = acc(f.account), now = new Date().toISOString(), day = today();
      const note = f.note.trim().slice(0, 200) || null;
      const newPeople = fresh.filter(p => f.who.has(p.id) && (t.get(p.id) || 0) > 0).map(({ fresh: _, ...p }) => ({ t: "people", r: p }));
      if (newPeople.length) putMany(newPeople);
      const mine = t.get(ME) || 0;
      if (mine > 0) put("transactions", { id: newId(), kind: "expense", amount: mine, currency: a.currency, rate: rateOf(a.currency), account_id: a.id, to_account_id: null, to_amount: null, category_id: f.category, note, occurred_on: day, rule_id: null, receipt: null, created_at: now });
      let n = 0;
      for (const [id, v] of t) {
        if (id === ME || !(v > 0)) continue;
        const p = S.data.people.get(id);
        if (!p) continue;
        const loanAmt = roundCur(convert(v, a.currency, p.currency), p.currency);
        const eid = linkOf(p) ? sharedId() : newId();
        saveLoan(p, { id: eid, person_id: p.id, amount: loanAmt * (owesMe(p) ? 1 : -1), note, occurred_on: day, created_at: now }, [
          { t: "transactions", r: { id: `ln-${eid}`, kind: "loan_out", amount: v, currency: a.currency, rate: rateOf(a.currency), account_id: a.id, to_account_id: null, to_amount: null, category_id: null, note, occurred_on: day, rule_id: null, receipt: null, created_at: now } }]);
        n++;
      }
      store.set("lastAcc:expense", a.id);
      track("add", "item_split");
      closeSheet();
      toast(`Saved. ${n} ${n === 1 ? tr("person owes you") : tr("people owe you")} ${fmt(total - mine, a.currency, { show: true })}.`);
    } } }, "Save split");
    draw();
    toneSheet("#a2446f", "Split by item", body, btn, { fill: true });
  }

  function splitChooser() {
    const opt = (ic, title, sub, fn) => h("button", { type: "button", class: "split-opt", on: { click: () => { closeSheet(); setTimeout(fn, 330); } } },
      h("span", { class: "split-opt-ico" }, icon(ic)), h("span", { class: "row-main" }, h("span", { class: "row-title" }, title), h("span", { class: "row-sub wrap" }, sub)), icon("chev", "ico sm"));
    toneSheet("#a2446f", "Split", h("div", { class: "form" },
      opt("people", "Split a bill or a trip", "Rent, dinner, a trip… Add everyone, then each expense is split and the app tells who owes whom.", () => { go("people"); newGroupSheet(); }),
      opt("up", "Loan with a person", "Money you lent someone or borrowed from someone. Mark each one as paid back when it is.", () => { go("people"); personSheet(null); }),
      opt("note", "Split a receipt by item", "Each person pays for what they had. Tax and tip are shared fairly.", itemSplitSheet),
      h("button", { type: "button", class: "btn alt", on: { click: () => { closeSheet(); go("people"); } } }, "Open Split")));
  }

  async function answerGroup(g, yes) {
    const { error } = await sb.rpc("answer_group", { p_group: g.id, p_accept: yes });
    if (error) return toast("Couldn't answer. Try again.", "error");
    if (yes) { await setGroupProfile(g.id); groupPing(g.id); toast(`You joined ${g.meta.name}.`); }
    else toast("Invite declined.");
    await loadGroups(true);
    if (yes) groupSheet(g.id);
  }

  function newGroupSheet() {
    const f = { name: "", currency: mainCur(), me: settings().name || "", in: new Set(), extra: [] };
    const askMe = !f.me;
    const err = h("p", { class: "form-err", role: "alert" });
    const picks = h("div", { class: "ng-people", role: "group", "aria-label": tr("Who is in it?") });
    const label = () => f.in.size ? `Create group of ${f.in.size + 1}` : "Create group";
    const newName = h("input", { id: "g-new", class: "ng-new", maxlength: "40", autocomplete: "off", enterkeyhint: "done", placeholder: tr("Add a new name"), "aria-label": tr("Add a new name"), on: { keydown: e => { if (e.key === "Enter") { e.preventDefault(); addName(); } } } });
    const all = () => [...rows("people").sort(bySort).map((p, i) => ({ id: p.id, name: p.name, p, c: pColor(p, i) })), ...f.extra];
    function addName() {
      const name = newName.value.trim().replace(/\s+/g, " ");
      if (!name) return;
      const had = all().find(x => x.name.toLowerCase() === name.toLowerCase());
      if (had) f.in.add(had.id);
      else { const x = { id: "n:" + gid8(), name, c: COLORS[all().length % COLORS.length] }; f.extra.push(x); f.in.add(x.id); }
      newName.value = "";
      drawPicks();
    }
    function drawPicks() {
      picks.replaceChildren(...all().map(x => h("button", { type: "button", class: "ng-p", "aria-pressed": String(f.in.has(x.id)), on: { click: () => { if (f.in.has(x.id)) f.in.delete(x.id); else f.in.add(x.id); drawPicks(); } } },
        withPhoto(h("span", { class: "sp-ava", style: { "--c": x.c } }, x.p ? pMark(x.p) : x.name.charAt(0).toUpperCase()), x.p), h("span", null, document.createTextNode(x.name)))));
      btn.textContent = tr(label());
    }
    const body = h("form", { class: "form hold-form ng", id: "group-form", novalidate: true },
      h("div", { class: "hhead ng-head" }, h("label", { for: "g-gname" }, "Name"), h("input", { id: "g-gname", class: "ng-name", maxlength: "40", autocomplete: "off", placeholder: tr("Trip, house, dinner…"), on: { input: e => { f.name = e.target.value; } } }),
        h("span", { class: "ng-l" }, "Who is in it?"), picks,
        h("div", { class: "ng-add" }, newName, h("button", { type: "button", class: "hq", on: { click: addName } }, "Add"))),
      h("div", { class: "field" }, h("span", { class: "label" }, "Currency"), curSelect("g-gcur", f.currency, k => { f.currency = k; })),
      askMe ? h("label", { class: "field" }, h("span", null, "Your name in the group"), h("input", { id: "g-gme", class: "input", maxlength: "40", autocomplete: "off", value: f.me, on: { input: e => { f.me = e.target.value; } } })) : null,
      h("p", { class: "hint" }, "They don't need the app. You can invite them later from the group."),
      err);
    const btn = h("button", { type: "submit", class: "btn", form: "group-form" }, "Create group");
    body.addEventListener("submit", async ev => {
      ev.preventDefault();
      if (newName.value.trim()) addName();
      const name = f.name.trim(), me = f.me.trim();
      if (!name) return fail(err, "Give the group a name.", document.getElementById("g-gname"));
      if (!me) return fail(err, "Write your name so others know it's you.", document.getElementById("g-gme"));
      if (!navigator.onLine) return fail(err, "Connect to the internet to create a group.");
      btn.disabled = true;
      try {
        const k = await myKeys();
        const raw = rand(32);
        const key = await aesKey(raw);
        const id = crypto.randomUUID();
        const enc = await sealWith(key, { name, currency: f.currency, guests: all().filter(x => f.in.has(x.id)).map(x => ({ id: gid8().slice(0, 12), name: x.name.slice(0, 40) })) });
        const { error } = await sb.rpc("create_group", { p_id: id, p_enc: enc, p_sealed: await sealTo(k.pub, raw) });
        if (error) throw error;
        await publishKey();
        GROUPS.keys.set(id, raw);
        await setGroupProfile(id, me);
        if (!settings().name) saveSettings({ name: me });
        track("add", "group");
        closeSheet();
        S.shared = "g:" + id; S.sharedOrder = "";
        await loadGroups(true);
        render();
        toast(`${name} is ready. Add the first expense.`);
      } catch { btn.disabled = false; fail(err, "Couldn't create the group. Try again."); }
    });
    drawPicks();
    openSheet("New group", body, btn, { cls: "hold-sheet ng-sheet" });
    softTint(body, "#a2446f");
  }

  function groupSheet(id, mode) {
    const body = h("div", { class: "form hold-form person-form" });
    let armed = null;
    let shown = false;
    const draw = () => {
      if (shown && !body.isConnected) { if (GROUPS.open === draw) GROUPS.open = null; return; }
      const g = GROUPS.list.get(id);
      if (!g) { if (shown) closeSheet(); return; }
      const cur = g.meta.currency;
      const bal = gBalances(g);
      const mine = bal.get(memberKey(S.uid)) || 0;
      const kids = [];
      const manage = mode === "manage";
      if (!manage) kids.push(h("div", { class: "hhead person-head" }, faceRow(gParties(g), 6),
        h("p", { class: "hhero-sub" }, `Group of ${gParties(g).length}`, " · ", tr(Math.abs(mine) < 0.005 ? "You're settled" : mine > 0 ? "You're owed" : "You owe")),
        h("p", { class: "hhero-big num" }, fmt(Math.abs(mine), cur, { show: true })),
        h("div", { class: "person-acts" },
          h("button", { type: "button", class: "hq solid", on: { click: () => groupEntrySheet(g.id, "expense") } }, "Add an expense"),
          h("button", { type: "button", class: "hq", on: { click: () => groupEntrySheet(g.id, "payment") } }, "Settle up"))));
      if (g.entries.some(e => e.kind === "expense")) {
        const paid = new Map(), share = new Map();
        for (const e of g.entries) {
          if (e.kind !== "expense") continue;
          const payer = canon(g, e.payer);
          paid.set(payer, (paid.get(payer) || 0) + e.amount);
          for (const [k0, v] of Object.entries(e.shares)) { const k = canon(g, k0); share.set(k, (share.get(k) || 0) + (Number(v) || 0)); }
        }
        const total = [...paid.values()].reduce((t, v) => t + v, 0);
        const tot = h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, "Totals"), h("span", { class: "card-sub num" }, `${tr("Spent together")}: ${fmt(total, cur, { show: true })}`)));
        for (const p of gParties(g)) {
          const v = bal.get(p.id) || 0;
          tot.append(h("div", { class: "row" + (p.me ? " me" : "") },
            h("span", { class: "dot neutral" }, p.name.charAt(0).toUpperCase()),
            h("span", { class: "row-main" }, h("span", { class: "row-title" }, p.me ? tr("You") : p.name), h("span", { class: "row-sub" }, `${tr("Paid")} ${fmt(paid.get(p.id) || 0, cur)} · ${tr("Share")} ${fmt(share.get(p.id) || 0, cur)}`)),
            h("span", { class: "row-end num" + (v > 0.005 ? " pos" : v < -0.005 ? " neg" : "") }, Math.abs(v) < 0.005 ? tr("Even") : (v > 0 ? `${tr("Gets")} ` : `${tr("Owes")} `) + fmt(Math.abs(v), cur))));
        }
        if (manage) kids.push(tot);
      }
      const settle = gSettle(g);
      const meKey = memberKey(S.uid);
      const plainName = k => { const p = gParties(g).find(x => x.id === k); return p ? p.name : gName(g, k); };
      const shareSettle = async () => {
        const lines = settle.map(x => `• ${plainName(x.from)} → ${plainName(x.to)}: ${fmt(x.amount, cur, { show: true })}`);
        const text = `${g.meta.name}\n${tr("Who pays whom")}:\n${lines.join("\n")}`;
        try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
        try { await navigator.clipboard.writeText(text); toast("Copied. Paste it in your group chat."); } catch { toast("Couldn't share. Try again.", "error"); }
      };
      const who = h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, "Who pays whom"), settle.length ? h("button", { type: "button", class: "link-btn", on: { click: shareSettle } }, "Share") : null));
      for (const s of settle) who.append(h("div", { class: "row" + (s.from === meKey || s.to === meKey ? " me" : "") },
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, s.from === meKey ? `${tr("You pay")} ${plainName(s.to)}` : s.to === meKey ? `${plainName(s.from)} ${tr("pays you")}` : `${plainName(s.from)} ${tr("pays")} ${plainName(s.to)}`)),
        h("span", { class: "row-end num" + (s.from === meKey ? " neg" : s.to === meKey ? " pos" : "") }, fmt(s.amount, cur))));
      if (settle.length) who.append(h("p", { class: "hint group-note" }, "Everyone in the group sees this list in their app. Tap Share to send it to people who don't use BudgetSplit."));
      if (!settle.length) who.append(h("p", { class: "empty" }, "Everyone is settled."));
      if (!manage) kids.push(who);
      const pending = g.entries.filter(e => e.votes.length);
      if (pending.length) {
        const pc = h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, "Waiting for approval")));
        const need = g.members.filter(m => m.joined).length;
        for (const e of pending) pc.append(h("button", { type: "button", class: "row", on: { click: () => groupEntryInfo(g.id, e.id) } },
          h("span", { class: "dot gold" }, icon("trash", "ico sm")),
          h("span", { class: "row-main" }, h("span", { class: "row-title" }, e.note || kindLabel(e.kind)), h("span", { class: "row-sub" }, `Delete · ${e.votes.length} of ${need} agreed${e.votes.includes(S.uid) ? "" : " · tap to answer"}`)),
          h("span", { class: "row-end num" }, fmt(e.amount, cur))));
        if (!manage) kids.push(pc);
      }
      const hist = h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, `History (${g.entries.length})`)));
      for (const e of g.entries) {
        const n = Object.keys(e.shares).length;
        const sub = e.kind === "payment" ? `${gName(g, e.payer)} paid ${gName(g, Object.keys(e.shares)[0] || "")}` : e.kind === "loan" ? `${gName(g, e.payer)} lent · ${n} ${n === 1 ? "person" : "people"}` : `${gName(g, e.payer)} paid · split ${n} ${n === 1 ? "way" : "ways"}`;
        hist.append(h("button", { type: "button", class: "row" + (e.votes.length ? " pending" : ""), on: { click: () => groupEntryInfo(g.id, e.id) } },
          h("span", { class: "dot neutral" }, icon(e.kind === "payment" ? "swap" : e.kind === "loan" ? "up" : "cart", "ico sm")),
          h("span", { class: "row-main" }, h("span", { class: "row-title" }, e.note || kindLabel(e.kind)), h("span", { class: "row-sub" }, `${rowDate(e.date)} · ${sub}`)),
          h("span", { class: "row-end num" }, fmt(e.amount, cur))));
      }
      if (!g.entries.length) hist.append(h("p", { class: "empty" }, "No entries yet. Add an expense, a loan or a payment."));
      if (!manage) { kids.push(hist); keepFocus(() => body.replaceChildren(...kids)); return; }
      const mem = h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, "People"), h("button", { type: "button", class: "link-btn", on: { click: () => groupInviteSheet(g.id) } }, "Add")));
      for (const p of gParties(g)) {
        const v = bal.get(p.id) || 0;
        mem.append(h(p.guest ? "button" : "div", { class: "row", type: p.guest ? "button" : null, on: p.guest ? { click: () => guestSheet(g.id, p.id.slice(2)) } : null }, h("span", { class: "dot neutral" }, p.name.charAt(0).toUpperCase()),
          h("span", { class: "row-main" }, h("span", { class: "row-title" }, p.name), h("span", { class: "row-sub" }, p.me ? "You" : inviteEmail(g, p.id) ? (p.guest ? `Invited · ${inviteEmail(g, p.id)}` : inviteEmail(g, p.id)) : p.guest ? "Name only, no app" : "Uses BudgetSplit")),
          h("span", { class: "row-end num" + (v > 0.005 ? " pos" : v < -0.005 ? " neg" : "") }, Math.abs(v) < 0.005 ? "0" : (v > 0 ? "+" : "−") + fmt(Math.abs(v), cur))));
      }
      for (const m of g.members.filter(x => !x.joined)) mem.append(h("div", { class: "row pending" }, h("span", { class: "dot neutral" }, "?"), h("span", { class: "row-main" }, h("span", { class: "row-title" }, inviteEmail(g, m.id) || "Invited"), h("span", { class: "row-sub" }, "Has the app · hasn't answered yet"))));
      for (const [k, addr] of Object.entries(g.meta.emails || {})) if (k.startsWith("e:")) mem.append(h("div", { class: "row pending" }, h("span", { class: "dot neutral" }, "@"), h("span", { class: "row-main" }, h("span", { class: "row-title" }, addr), h("span", { class: "row-sub" }, "Invited by email · waiting for them to sign up"))));
      kids.push(mem);
      const parties = gParties(g);
      if (g.created_by === S.uid && parties.length === 2 && g.members.length <= 2) {
        const other = parties.find(p => !p.me);
        kids.push(h("button", { type: "button", class: "btn alt" + (armed === "toloan" ? " sure" : ""), on: { click: () => {
          if (armed !== "toloan") { armed = "toloan"; draw(); return; }
          armed = null;
          groupToLoan(g);
        } } }, armed === "toloan" ? `Tap again to turn it into a loan with ${other.name}` : "Turn back into a loan"),
          armed === "toloan" ? h("p", { class: "hint" }, other.guest ? `${other.name} goes back to Your loans with the same history and balance.` : `${other.name} goes back to Your loans with the same history and balance, and stops seeing this group in their app.`) : null);
        if (kids[kids.length - 1] === null) kids.pop();
      }
      const alone = g.members.filter(m => m.joined).length === 1;
      kids.push(h("button", { type: "button", class: "btn danger" + (armed === "leave" ? " sure" : ""), on: { click: async () => {
        if (armed !== "leave") { armed = "leave"; draw(); return; }
        if (!alone && Math.abs(mine) > 0.005) { armed = null; draw(); return toast("Settle your balance before leaving the group.", "error"); }
        const { error } = await sb.rpc("leave_group", { p_group: g.id });
        if (error) return toast("Couldn't do that. Try again.", "error");
        if (alone) {
          const map = store.get("gxGroup", {}) || {};
          const ids = new Set(g.entries.map(e => e.id));
          const gone = rows("transactions").filter(x => { const m = String(x.id).match(/^gx-(ge-[A-Za-z0-9_-]+?)(-o)?$/); return m && (ids.has(m[1]) || map[x.id] === g.id); }).map(x => ({ t: "transactions", r: { ...x, deleted_at: new Date().toISOString() } }));
          if (gone.length) putMany(gone);
        }
        GROUPS.list.delete(g.id); GROUPS.keys.delete(g.id); cacheGroups(); closeSheet(); toast(alone ? `${g.meta.name} was deleted.` : `You left ${g.meta.name}.`); scheduleRender();
      } } }, armed === "leave" ? (alone ? "Tap again to delete the group and its entries" : "Tap again to leave the group") : (alone ? "Delete group" : "Leave group")));
      keepFocus(() => body.replaceChildren(...kids));
    };
    GROUPS.open = draw;
    draw();
    openSheet((GROUPS.list.get(id) || { meta: { name: "Group" } }).meta.name, body, null, { cls: "hold-sheet person-sheet", headBtn: mode ? null : h("button", { type: "button", class: "icon-btn close", "aria-label": "More", on: { click: () => groupMenu(id) } }, icon("more")) });
    softTint(body, "#a2446f");
    shown = true;
    loadGroups(true);
    const g0 = GROUPS.list.get(id);
    if (g0) fillInviteEmails(g0).then(ch => { if (ch && body.isConnected) draw(); }, () => { });
  }
  const kindLabel = k => k === "payment" ? "Payment" : k === "loan" ? "Loan" : "Expense";

  function groupEntrySheet(id, kind) {
    const g = GROUPS.list.get(id);
    if (!g) return;
    const parties = gParties(g);
    const me = memberKey(S.uid);
    const f = { kind, amount: "", payer: me, split: new Set(kind === "loan" ? parties.filter(p => p.id !== me).map(p => p.id) : parties.map(p => p.id)), to: (parties.find(p => p.id !== me) || {}).id || "", note: "", date: today(), account: groupAccount(g), category: groupCategory() };
    const err = h("p", { class: "form-err", role: "alert" });
    const body = h("form", { class: "form", id: "gentry-form", novalidate: true });
    const draw = () => {
      const v = parseAmt(f.amount);
      const list = [...f.split];
      const each = list.length && v ? v / list.length : 0;
      const kids = [
        h("div", { class: "seg", role: "group" }, [["expense", "Expense"], ["loan", "Loan"], ["payment", "Payment"]].map(([k, l]) => h("button", { type: "button", "aria-pressed": String(f.kind === k), on: { click: () => { f.kind = k; if (k === "loan") f.split = new Set(parties.filter(p => p.id !== f.payer).map(p => p.id)); if (k === "expense") f.split = new Set(parties.map(p => p.id)); draw(); } } }, l))),
        h("label", { class: "field" }, h("span", null, `Amount (${curSymbol(g.meta.currency)})`), h("input", { id: "ge-amt", class: "input num big-amt", inputmode: "decimal", autocomplete: "off", placeholder: "0", value: f.amount, on: { input: e => { f.amount = e.target.value; const p = body.querySelector(".split-each"); if (p) p.textContent = tr(splitText()); } } })),
        h("label", { class: "field" }, h("span", null, f.kind === "payment" ? "Who paid" : f.kind === "loan" ? "Who lent the money" : "Who paid"),
          h("select", { id: "ge-payer", class: "input", on: { change: e => { f.payer = e.target.value; if (f.kind === "loan") f.split.delete(f.payer); if (f.to === f.payer) f.to = (parties.find(p => p.id !== f.payer) || {}).id || ""; draw(); } } }, parties.map(p => h("option", { value: p.id, selected: p.id === f.payer }, p.name))))
      ];
      if (f.kind === "payment") {
        kids.push(h("label", { class: "field" }, h("span", null, "Paid to"), h("select", { id: "ge-to", class: "input", on: { change: e => { f.to = e.target.value; } } }, parties.filter(p => p.id !== f.payer).map(p => h("option", { value: p.id, selected: p.id === f.to }, p.name)))));
      } else {
        kids.push(h("div", { class: "field" }, h("span", null, f.kind === "loan" ? "Lent to" : "Split between"),
          h("div", { class: "chips wrap" }, parties.filter(p => f.kind !== "loan" || p.id !== f.payer).map(p => h("button", { type: "button", class: "chip" + (f.split.has(p.id) ? " on" : ""), "aria-pressed": String(f.split.has(p.id)), on: { click: () => { if (f.split.has(p.id)) f.split.delete(p.id); else f.split.add(p.id); draw(); } } }, p.name))),
          h("small", { class: "hint split-each" }, splitText())));
      }
      const flow = f.kind === "payment" ? (f.payer === me ? "out" : f.to === me ? "in" : null) : f.payer === me ? "out" : f.kind === "loan" && f.split.has(me) ? "in" : null;
      if (flow) kids.push(accountPicker(f, flow, f.kind === "expense" && f.payer === me && f.split.has(me)));
      kids.push(
        h("label", { class: "note-line" + (!f.note.trim() ? " need" : "") }, h("span", { class: "ftile-ico" }, icon("note", "ico sm")), h("input", { id: "ge-note", class: "note-input", maxlength: "200", autocomplete: "off", placeholder: f.kind === "payment" ? "Note (optional)" : "What was it for?", value: f.note, on: { input: e => { f.note = e.target.value; e.target.parentNode.classList.toggle("need", f.kind !== "payment" && !f.note.trim()); } } })),
        h("label", { class: "field" }, h("span", null, "Date"), h("input", { id: "ge-date", class: "input", type: "date", value: f.date, on: { input: e => { f.date = e.target.value; } } })),
        err);
      keepFocus(() => body.replaceChildren(...kids));
      function splitText() { const n = f.split.size, a = parseAmt(f.amount); return n ? (a ? `${fmt(a / n, g.meta.currency, { show: true })} each · ${n} ${n === 1 ? "person" : "people"}` : `${n} ${n === 1 ? "person" : "people"}`) : "Pick at least one person"; }
      void each;
    };
    draw();
    const btn = h("button", { type: "submit", class: "btn", form: "gentry-form" }, "Save");
    body.addEventListener("submit", async ev => {
      ev.preventDefault();
      const amount = roundCur(parseAmt(f.amount), g.meta.currency);
      if (!amount || amount <= 0) return fail(err, "Enter an amount.", document.getElementById("ge-amt"));
      if (f.kind !== "payment" && !f.note.trim()) return fail(err, "Write a short note so everyone knows what it was.", document.getElementById("ge-note"));
      if (!DATE_RE.test(f.date)) return fail(err, "Pick a date.");
      let shares = {};
      if (f.kind === "payment") { if (!f.to || f.to === f.payer) return fail(err, "Pick who received the money."); shares[f.to] = amount; }
      else {
        const list = [...f.split];
        if (!list.length) return fail(err, "Pick at least one person.");
        const dec = curDec(g.meta.currency), unit = Math.pow(10, -dec);
        const base = Math.floor(amount / list.length / unit) * unit;
        list.forEach((k, i) => { shares[k] = Number((base + (i === 0 ? amount - base * list.length : 0)).toFixed(dec)); });
      }
      if (!navigator.onLine) return fail(err, "Connect to the internet to add to a shared group.");
      btn.disabled = true;
      try {
        const key = await groupKey(g.id);
        const entryId = "ge-" + gid8();
        const enc = await sealWith(key, { kind: f.kind, payer: f.payer, amount, shares, note: f.note.trim().slice(0, 200), date: f.date });
        const { error } = await sb.from("group_entries").insert({ id: entryId, group_id: g.id, enc });
        if (error) throw error;
        if (f.account) recordGroupMoney(g, { id: entryId, kind: f.kind, payer: f.payer, amount, shares, note: f.note.trim().slice(0, 200), date: f.date }, f.account, f.category);
        track("add", "group_" + f.kind);
        groupPing(g.id);
        closeSheet();
        toast("Saved. Everyone in the group can see it.");
        await loadGroups(true);
        setTimeout(() => groupSheet(g.id), 300);
      } catch { btn.disabled = false; fail(err, "Couldn't save. Check your connection and try again."); }
    });
    toneSheet("#a2446f", `${g.meta.name}`, body, btn, { stack: true });
  }

  function groupEntryInfo(id, entryId) {
    const g = GROUPS.list.get(id);
    const e = g && g.entries.find(x => x.id === entryId);
    if (!e) return;
    const cur = g.meta.currency;
    const need = g.members.filter(m => m.joined).length;
    const voted = e.votes.includes(S.uid);
    const lines = Object.entries(e.shares).map(([k, v]) => h("div", { class: "row" }, h("span", { class: "row-main" }, h("span", { class: "row-title" }, gName(g, k))), h("span", { class: "row-end num" }, fmt(Number(v), cur))));
    const author = g.members.find(m => m.user_id === e.author);
    const body = h("div", { class: "form" },
      h("div", { class: "hero person-hero settled" }, h("p", { class: "hero-label" }, kindLabel(e.kind)), h("p", { class: "hero-total num" }, fmt(e.amount, cur, { show: true })), h("p", { class: "hero-sub" }, `${e.kind === "loan" ? "Lent by" : "Paid by"} ${gName(g, e.payer)} · ${dayLabel(e.date)}`)),
      e.note ? h("p", { class: "hint" }, e.note) : null,
      h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, e.kind === "payment" ? "Received by" : e.kind === "loan" ? "Lent to" : "Shares")), ...lines),
      h("p", { class: "hint" }, `Added by ${author ? (author.user_id === S.uid ? "you" : author.name) : "a former member"}.`),
      e.votes.length ? h("p", { class: "hint" }, `${e.votes.length} of ${need} agreed to delete it. It's removed when everyone agrees.`) : h("p", { class: "hint" }, "Removing an entry needs everyone in the group to agree."));
    const act = async (fn, msg) => {
      const { data, error } = await sb.rpc(fn, { p_entry: e.id });
      if (error) return toast("Couldn't do that. Try again.", "error");
      groupPing(g.id);
      closeSheet();
      toast(data && data.deleted ? "Everyone agreed. The entry was removed." : msg);
      await loadGroups(true);
    };
    const mv = myMoney(g, e);
    if (mv && !S.data.transactions.has("gx-" + e.id)) body.append(h("button", { type: "button", class: "btn alt", on: { click: () => recordLaterSheet(g.id, e.id) } }, icon("bank", "ico sm"), mv.dir === "out" ? "Record it in my accounts" : "Record the money I received"));
    else if (S.data.transactions.has("gx-" + e.id)) body.append(h("p", { class: "hint" }, icon("check", "ico sm"), " Recorded in your accounts."));
    const btn = voted
      ? h("button", { type: "button", class: "btn alt", on: { click: () => act("unvote_delete", "Your delete request was withdrawn.") } }, "Keep it, withdraw my request")
      : h("button", { type: "button", class: "btn danger", on: { click: () => act("vote_delete", e.votes.length ? "You agreed to delete it." : "Delete requested. Everyone else needs to agree.") } }, need === 1 ? "Delete" : e.votes.length ? "Agree to delete" : "Ask to delete");
    toneSheet("#a2446f", e.note || kindLabel(e.kind), body, btn, { stack: true });
  }

  function groupAccount(g) {
    const list = rows("accounts").filter(a => !a.archived).sort(bySort);
    const saved = store.get("groupAcc:" + g.id, null);
    if (saved && list.some(a => a.id === saved)) return saved;
    const same = list.find(a => a.currency === g.meta.currency && a.kind === "cash") || list.find(a => a.currency === g.meta.currency);
    return same ? same.id : null;
  }
  function groupCategory() {
    const cats = rows("categories").filter(c => c.kind === "expense");
    const used = new Map();
    for (const x of rows("transactions")) if (x.category_id && x.kind === "expense") used.set(x.category_id, (used.get(x.category_id) || 0) + 1);
    cats.sort((a, b) => (used.get(b.id) || 0) - (used.get(a.id) || 0) || bySort(a, b));
    return cats[0] ? cats[0].id : null;
  }
  function accountPicker(f, flow, needCat) {
    const accounts = rows("accounts").filter(a => !a.archived).sort(bySort);
    const wrap = h("div", { class: "field money-pick" },
      h("span", null, flow === "out" ? "Take the money from" : "Put the money into"),
      h("div", { class: "chips wrap" },
        accounts.map(a => h("button", { type: "button", class: "chip" + (f.account === a.id ? " on" : ""), "aria-pressed": String(f.account === a.id), on: { click: () => { f.account = a.id; wrap.replaceWith(accountPicker(f, flow, needCat)); } } }, h("span", { class: "chip-cur" }, curTag(a.currency)), a.name)),
        h("button", { type: "button", class: "chip" + (!f.account ? " on" : ""), "aria-pressed": String(!f.account), on: { click: () => { f.account = null; wrap.replaceWith(accountPicker(f, flow, needCat)); } } }, "Don't record")),
      needCat && f.account ? h("label", { class: "field" }, h("span", null, "Your share counts as"),
        h("select", { id: "ge-cat", class: "input", on: { change: e => { f.category = e.target.value; } } }, rows("categories").filter(c => c.kind === "expense").sort(bySort).map(c => h("option", { value: c.id, selected: c.id === f.category }, c.name)))) : null,
      h("small", { class: "hint" }, f.account ? (flow === "out" ? "Your account goes down by what you paid. Only your share counts as spending." : "Your account goes up by what you received.") : "Nothing changes in your accounts."));
    return wrap;
  }
  function myMoney(g, e) {
    const mine = Object.entries(e.shares).filter(([k]) => isMe(g, k)).reduce((t, [, v]) => t + (Number(v) || 0), 0);
    if (isMe(g, e.payer)) return { dir: "out", amount: e.amount, share: e.kind === "expense" ? mine : 0 };
    if ((e.kind === "loan" || e.kind === "payment") && mine > 0) return { dir: "in", amount: mine, share: 0 };
    return null;
  }
  function recordGroupMoney(g, e, accId, catId) {
    const a = acc(accId);
    const mv = myMoney(g, e);
    if (!a || !mv) return;
    const now = new Date().toISOString();
    const conv = v => roundCur(convert(v, g.meta.currency, a.currency), a.currency);
    const note = [g.meta.name, e.note].filter(Boolean).join(" · ").slice(0, 200);
    const base = { currency: a.currency, rate: rateOf(a.currency), account_id: a.id, to_account_id: null, to_amount: null, occurred_on: e.date, rule_id: null, receipt: null, created_at: now, note };
    const items = [];
    if (mv.dir === "out" && mv.share > 0 && catId && cat(catId)) {
      items.push({ t: "transactions", r: { ...base, id: "gx-" + e.id, kind: "expense", amount: conv(mv.share), category_id: catId } });
      if (mv.amount - mv.share > 0.004) items.push({ t: "transactions", r: { ...base, id: "gx-" + e.id + "-o", kind: "loan_out", amount: conv(mv.amount - mv.share), category_id: null } });
    } else items.push({ t: "transactions", r: { ...base, id: "gx-" + e.id, kind: mv.dir === "out" ? "loan_out" : "loan_in", amount: conv(mv.amount), category_id: null } });
    putMany(items);
    store.set("groupAcc:" + g.id, a.id);
    const map = store.get("gxGroup", {});
    for (const it of items) map[it.r.id] = g.id;
    store.set("gxGroup", map);
  }
  function recordLaterSheet(id, entryId) {
    const g = GROUPS.list.get(id);
    const e = g && g.entries.find(x => x.id === entryId);
    const mv = e && myMoney(g, e);
    if (!mv) return;
    const f = { account: groupAccount(g), category: groupCategory() };
    const body = h("div", { class: "form" }, h("p", { class: "hint" }, `${e.note || kindLabel(e.kind)} · ${fmt(mv.amount, g.meta.currency, { show: true })}`), accountPicker(f, mv.dir, mv.share > 0));
    toneSheet("#a2446f", "Record in my accounts", body, h("button", { type: "button", class: "btn", on: { click: () => {
      if (!f.account) return toast("Pick an account.");
      recordGroupMoney(g, e, f.account, f.category);
      closeSheet();
      toast("Recorded in your accounts.");
    } } }, "Save"), { stack: true });
  }
  function groupOfTx(x) {
    const m = String(x.id).match(/^gx-(ge-[A-Za-z0-9_-]+?)(-o)?$/);
    if (!m) return null;
    for (const g of GROUPS.list.values()) { const e = g.entries.find(q => q.id === m[1]); if (e) return { g, e }; }
    const gid = (store.get("gxGroup", {}) || {})[x.id];
    const g = gid && GROUPS.list.get(gid);
    return g ? { g, e: null } : null;
  }
  function cleanGroupMoney() {
    const map = store.get("gxGroup", {}) || {};
    const gone = [];
    for (const x of rows("transactions")) {
      const m = String(x.id).match(/^gx-(ge-[A-Za-z0-9_-]+?)(-o)?$/);
      if (!m) continue;
      const g = GROUPS.list.get(map[x.id]);
      if (g && g.joined && !g.entries.some(e => e.id === m[1])) gone.push({ t: "transactions", r: { ...x, deleted_at: new Date().toISOString() } });
    }
    if (gone.length) { TRACK.mute = true; putMany(gone); TRACK.mute = false; toast("An entry was removed from a group, so your accounts were corrected."); }
  }

  function guestSheet(id, guestId) {
    const g = GROUPS.list.get(id);
    const guest = g && g.meta.guests.find(x => x.id === guestId);
    if (!guest) return;
    const used = g.entries.some(e => e.payer === "g:" + guestId || ("g:" + guestId) in e.shares);
    const members = g.members.filter(m => m.joined);
    const save = async meta => {
      const key = await groupKey(g.id);
      const { error } = await sb.rpc("update_group", { p_group: g.id, p_enc: await sealWith(key, meta) });
      if (error) return toast("Couldn't save. Try again.", "error");
      groupPing(g.id);
      closeSheet();
      await loadGroups(true);
      setTimeout(() => groupSheet(g.id), 300);
    };
    const fe = { email: "" };
    const gerr = h("p", { class: "form-err", role: "alert" });
    const body = h("div", { class: "form" },
      h("section", { class: "card" }, h("div", { class: "card-head" }, h("h2", null, `Invite ${guest.name} (optional)`)),
        h("p", { class: "hint" }, `Add ${guest.name}'s email to send a request. If they accept, they see this group and everything recorded for ${guest.name} counts for their account.`),
        h("input", { id: "gs-email", class: "input", type: "email", inputmode: "email", autocomplete: "off", autocapitalize: "none", placeholder: "name@example.com", on: { input: e => { fe.email = e.target.value; } } }),
        h("button", { type: "button", class: "btn", on: { click: async () => {
          const email = fe.email.trim().toLowerCase();
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(gerr, "Enter a valid email.", document.getElementById("gs-email"));
          if (!navigator.onLine) return fail(gerr, "Connect to the internet to invite.");
          try {
            const r = await emailInvite(g, email, guestId);
            if (r.self || r.member) return fail(gerr, inviteMessage(r, email));
            closeSheet(); toast(inviteMessage(r, email)); loadGroups(true);
          } catch (x) { fail(gerr, x && x.code === "54000" ? "Too many invites today. Try again tomorrow." : "Couldn't send the invite. Try again."); }
        } } }, "Send request"), gerr),
      h("p", { class: "hint" }, `If ${guest.name} already joined the group with the app, link them here instead.`),
      h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, `${guest.name} is…`)),
        ...members.map(m => h("button", { type: "button", class: "row", on: { click: () => save({ ...g.meta, claims: { ...(g.meta.claims || {}), [guestId]: m.user_id } }).then(() => toast(`${guest.name} is now linked to ${m.user_id === S.uid ? "you" : m.name}.`)) } },
          h("span", { class: "dot neutral" }, (m.user_id === S.uid ? "Y" : m.name.charAt(0)).toUpperCase()),
          h("span", { class: "row-main" }, h("span", { class: "row-title" }, m.user_id === S.uid ? "Me" : m.name))))),
      used ? h("p", { class: "hint" }, `${guest.name} has entries, so they can't be removed. Link them to a member instead.`)
        : h("button", { type: "button", class: "btn danger", on: { click: () => save({ ...g.meta, guests: g.meta.guests.filter(x => x.id !== guestId) }).then(() => toast(`${guest.name} removed.`)) } }, `Remove ${guest.name}`));
    toneSheet("#a2446f", guest.name, body, null, { stack: true });
  }

  async function groupToLoan(g) {
    if (!navigator.onLine) return toast("Connect to the internet first.", "error");
    const other = gParties(g).find(p => !p.me);
    if (!other) return;
    const bal = myGroupBalance(g);
    const direction = bal < 0 ? "i_owe" : "owes_me";
    const sign = direction === "owes_me" ? 1 : -1;
    const now = new Date().toISOString();
    const person = { id: newId(), name: other.name.slice(0, 40), direction, currency: g.meta.currency, phone: null, share_token: null, sort: Math.max(-1, ...rows("people").map(r => r.sort || 0)) + 1 };
    const items = [{ t: "people", r: person }];
    const map = store.get("gxGroup", {}) || {};
    for (const e of [...g.entries].reverse()) {
      const paid = isMe(g, e.payer) ? e.amount : 0;
      const owed = Object.entries(e.shares).filter(([k]) => isMe(g, k)).reduce((t, [, v]) => t + (Number(v) || 0), 0);
      const net = roundCur(paid - owed, g.meta.currency);
      if (!net) continue;
      const id = newId();
      items.push({ t: "loan_entries", r: { id, person_id: person.id, amount: net * sign, note: e.note || null, occurred_on: e.date, created_at: e.created_at || now } });
      for (const txId of ["gx-" + e.id + "-o", "gx-" + e.id]) {
        const tx = S.data.transactions.get(txId);
        if (!tx || (tx.kind !== "loan_out" && tx.kind !== "loan_in")) continue;
        items.push({ t: "transactions", r: { ...tx, id: "ln-" + id } }, { t: "transactions", r: { ...tx, deleted_at: now } });
        delete map[txId];
        break;
      }
    }
    try {
      const { error } = await sb.rpc("delete_group", { p_group: g.id });
      if (error) throw error;
    } catch { return toast("Couldn't turn it into a loan. Nothing was changed. Try again.", "error"); }
    TRACK.mute = true; putMany(items); TRACK.mute = false;
    store.set("gxGroup", map);
    GROUPS.list.delete(g.id); GROUPS.keys.delete(g.id); cacheGroups();
    track("add", "loan_from_group");
    closeSheet();
    go("people");
    setTimeout(() => personSheet(S.data.people.get(person.id)), 350);
    toast(`${g.meta.name} is a loan with ${person.name} again.`);
  }

  async function personToGroup(p, email) {
    if (!navigator.onLine) return toast("Connect to the internet first.", "error");
    const history = rows("loan_entries").filter(e => e.person_id === p.id).sort((a, b) => a.occurred_on.localeCompare(b.occurred_on) || String(a.created_at || "").localeCompare(String(b.created_at || "")));
    if (history.length > 100) return toast("This person has too many entries to move at once.", "error");
    try {
      const k = await myKeys();
      await publishKey();
      const raw = rand(32);
      const key = await aesKey(raw);
      const id = crypto.randomUUID();
      const guestId = gid8().slice(0, 12);
      const meta = { name: p.name.slice(0, 40), currency: p.currency, guests: [{ id: guestId, name: p.name.slice(0, 40) }], claims: {} };
      const r = await sb.rpc("create_group", { p_id: id, p_enc: await sealWith(key, meta), p_sealed: await sealTo(k.pub, raw) });
      if (r.error) throw r.error;
      GROUPS.keys.set(id, raw);
      await setGroupProfile(id);
      const me = memberKey(S.uid), them = "g:" + guestId;
      const items = [];
      const map = store.get("gxGroup", {}) || {};
      for (const le of history) {
        const v = Number(le.amount);
        if (!v) continue;
        const amt = Math.abs(v);
        const lend = owesMe(p) ? v > 0 : v < 0;
        const kind = v > 0 ? "loan" : "payment";
        const payer = lend ? me : them;
        const to = lend ? them : me;
        const entryId = "ge-" + gid8();
        const { error } = await sb.from("group_entries").insert({ id: entryId, group_id: id, enc: await sealWith(key, { kind, payer, amount: amt, shares: { [to]: amt }, note: le.note || "", date: le.occurred_on }) });
        if (error) throw error;
        const tx = S.data.transactions.get("ln-" + le.id);
        if (tx) { items.push({ t: "transactions", r: { ...tx, id: "gx-" + entryId } }, { t: "transactions", r: { ...tx, deleted_at: new Date().toISOString() } }); map["gx-" + entryId] = id; }
        items.push({ t: "loan_entries", r: { ...le, deleted_at: new Date().toISOString() } });
      }
      store.set("gxGroup", map);
      items.push({ t: "people", r: { ...p, share_token: null, deleted_at: new Date().toISOString() } });
      TRACK.mute = true; putMany(items); TRACK.mute = false;
      track("add", "group_from_person");
      closeSheet();
      await loadGroups(true);
      let msg = `${p.name}'s loan is now a shared group. Add more people or invite ${p.name} by email.`;
      if (email) { try { const r = await emailInvite(GROUPS.list.get(id) || { id, meta, members: [], entries: [] }, email, guestId); msg = inviteMessage(r, email); await loadGroups(true); } catch { msg = "The group is ready, but the request couldn't be sent. Open the group and try again."; } }
      go("people");
      setTimeout(() => groupSheet(id), 350);
      toast(msg);
    } catch { toast("Couldn't move the loan. Nothing was changed. Try again.", "error"); }
  }

  async function saveGroupMeta(g, meta) {
    const key = await groupKey(g.id);
    const { error } = await sb.rpc("update_group", { p_group: g.id, p_enc: await sealWith(key, { ...g.meta, ...meta }) });
    if (error) throw error;
    g.meta = { ...g.meta, ...meta };
  }
  async function emailInvite(g, email, guestId) {
    const addr = String(email || "").trim().toLowerCase();
    const { data, error } = await sb.rpc("invite_email", { p_group: g.id, p_email: addr, p_guest: guestId || null });
    if (error) throw error;
    if (data && data.self) return { self: true };
    if (data && data.member) return { member: true };
    let invited = false;
    if (data && data.user_id && data.pub) {
      const r = await sb.rpc("invite_to_group", { p_group: g.id, p_user: data.user_id, p_sealed: await sealTo(data.pub, GROUPS.keys.get(g.id)) });
      if (r.error) throw r.error;
      if (guestId) await saveGroupMeta(g, { claims: { ...(g.meta.claims || {}), [guestId]: data.user_id } });
      groupPing(g.id, data.user_id);
      invited = true;
    }
    const emails = { ...(g.meta.emails || {}) };
    if (guestId) emails["g:" + guestId] = addr;
    if (data && data.user_id) emails["u:" + data.user_id] = addr;
    if (!guestId && !(data && data.user_id)) emails["e:" + addr] = addr;
    try { await saveGroupMeta(g, { emails }); } catch { }
    let mail = null;
    try { mail = (await sb.functions.invoke("send-invite", { body: { group_id: g.id, email: addr, name: settings().name || "", existing: !!(data && data.user_id) } })).data; } catch { mail = null; }
    if (invited) sb.from("group_email_invites").delete().eq("group_id", g.id).eq("email", addr).then(() => { }, () => { });
    track("add", "group_invite");
    return { invited, emailed: !!(mail && mail.emailed), reason: mail && mail.reason, existing: !!(data && data.user_id) };
  }
  function inviteMessage(r, email) {
    if (r.self) return "That's your own email.";
    if (r.member) return "They're already in the group.";
    if (r.invited && r.emailed) return "Request sent. They got an email and a notification in the app.";
    if (r.invited) return "Request sent. They'll see it in the app.";
    if (r.emailed) return `Email sent to ${email}. They'll see the request as soon as they sign up with this email.`;
    return `Saved. When ${email} signs up, they'll see the request.`;
  }
  async function resolveEmailInvites() {
    for (const g of GROUPS.list.values()) {
      if (!g.joined || !GROUPS.keys.get(g.id)) continue;
      try {
        const { data } = await sb.rpc("resolve_email_invites", { p_group: g.id });
        if (!data || !data.length) continue;
        const claims = { ...(g.meta.claims || {}) };
        const emails = { ...(g.meta.emails || {}) };
        for (const r of data) {
          const res = await sb.rpc("invite_to_group", { p_group: g.id, p_user: r.user_id, p_sealed: await sealTo(r.pub, GROUPS.keys.get(g.id)) });
          if (res.error) continue;
          if (r.guest_id) claims[r.guest_id] = r.user_id;
          emails["u:" + r.user_id] = r.email;
          delete emails["e:" + r.email];
          groupPing(g.id, r.user_id);
          await sb.from("group_email_invites").delete().eq("id", r.id);
        }
        if (JSON.stringify(claims) !== JSON.stringify(g.meta.claims || {}) || JSON.stringify(emails) !== JSON.stringify(g.meta.emails || {})) await saveGroupMeta(g, { claims, emails });
      } catch { }
    }
  }

  function groupInviteSheet(id) {
    const g = GROUPS.list.get(id);
    if (!g) return;
    const f = { email: "", guest: "" };
    const err = h("p", { class: "form-err", role: "alert" });
    const out = h("div", { class: "invite-out" });
    const body = h("div", { class: "form" },
      h("section", { class: "card" }, h("div", { class: "card-head" }, h("h2", null, "Invite by email")),
        h("p", { class: "hint" }, "If they use BudgetSplit, they get a notification and accept in the app. If not, we open an email for you to send them a link."),
        h("input", { id: "gi-email", class: "input", type: "email", inputmode: "email", autocomplete: "off", autocapitalize: "none", placeholder: "name@example.com", on: { input: e => { f.email = e.target.value; } } }),
        h("button", { type: "button", class: "btn", on: { click: sendInvite } }, "Send invite"), out),
      h("section", { class: "card" }, h("div", { class: "card-head" }, h("h2", null, "Add a name only")),
        h("p", { class: "hint" }, "For someone without the app. You keep track for them."),
        h("input", { id: "gi-guest", class: "input", maxlength: "40", autocomplete: "off", placeholder: "Name", on: { input: e => { f.guest = e.target.value; } } }),
        h("button", { type: "button", class: "btn alt", on: { click: addGuest } }, "Add")),
      err);
    async function sendInvite() {
      const email = f.email.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(err, "Enter a valid email.", document.getElementById("gi-email"));
      if (!navigator.onLine) return fail(err, "Connect to the internet to invite.");
      err.textContent = "";
      try {
        const r = await emailInvite(g, email);
        if (r.self || r.member) return fail(err, inviteMessage(r, email));
        if (!r.emailed && !r.invited) {
          const text = `Hi! I'm using BudgetSplit to keep track of what we share in "${g.meta.name}". Sign up with this email (${email}) and you'll see my request:\n\n${location.origin}${location.pathname}`;
          out.replaceChildren(
            h("p", { class: "hint" }, "The email couldn't be sent automatically. Send it yourself:"),
            h("a", { class: "btn alt", href: `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`Join "${g.meta.name}" on BudgetSplit`)}&body=${encodeURIComponent(text)}` }, icon("mail", "ico sm"), "Open email"));
          return;
        }
        closeSheet();
        toast(inviteMessage(r, email));
        loadGroups(true);
      } catch (x) { fail(err, x && x.code === "54000" ? "Too many invites today. Try again tomorrow." : "Couldn't send the invite. Try again."); }
    }
    async function addGuest() {
      const name = f.guest.trim().replace(/\s+/g, " ");
      if (!name) return fail(err, "Enter a name.", document.getElementById("gi-guest"));
      try {
        const key = await groupKey(g.id);
        const guests = [...g.meta.guests, { id: gid8().slice(0, 12), name: name.slice(0, 40) }];
        const { error } = await sb.rpc("update_group", { p_group: g.id, p_enc: await sealWith(key, { ...g.meta, guests }) });
        if (error) throw error;
        groupPing(g.id);
        closeSheet();
        toast(`${name} added to the group.`);
        await loadGroups(true);
        setTimeout(() => groupSheet(g.id), 300);
      } catch { fail(err, "Couldn't add them. Try again."); }
    }
    toneSheet("#a2446f", `Add to ${g.meta.name}`, body, null, { stack: true });
  }

  const busyUi = () => S.onboarding || !storedSettings().onboarded || TOUR.el || document.querySelector(".overlay, .lock, .viewer");
  function whenIdle(fn, tries = 0) {
    if (!busyUi()) return fn();
    if (tries < 100) setTimeout(() => whenIdle(fn, tries + 1), 1500);
  }
  async function processGroupJoin() {
    let pend = null;
    try { pend = localStorage.getItem("wallet:joinGroup"); } catch { pend = null; }
    if (!pend || !/^[A-Za-z0-9_-]{32,64}\.[A-Za-z0-9_-]{43}$/.test(pend) || !sb || !S.session || !VAULT.key || !navigator.onLine) return;
    if (busyUi()) { if (!GROUPS.waitJoin) { GROUPS.waitJoin = true; whenIdle(() => { GROUPS.waitJoin = false; processGroupJoin(); }); } return; }
    try { localStorage.removeItem("wallet:joinGroup"); } catch { }
    const [token, keyB64] = pend.split(".");
    try {
      const k = await myKeys();
      await publishKey();
      const raw = fromB64u(keyB64);
      const { data, error } = await sb.rpc("join_group_link", { p_token: token, p_sealed: await sealTo(k.pub, raw) });
      if (error || !data) return toast("This group link doesn't work anymore. Ask for a new one.", "error");
      GROUPS.keys.set(data, raw);
      await setGroupProfile(data);
      groupPing(data);
      await loadGroups(true);
      go("people");
      setTimeout(() => groupSheet(data), 350);
      const g = GROUPS.list.get(data);
      toast(g ? `You joined ${g.meta.name}.` : "You joined the group.");
    } catch { toast("Couldn't join the group. Open the link again.", "error"); }
  }

  function orbitFx(c) {
    const card = c.closest(".sp-aura"), read = card?.querySelector(".orb-read");
    if (!card) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), ctx = c.getContext("2d");
    let W = 0, H = 0, list = [], stars = [], phi = -0.6, vel = 0, raf = 0, vis = true, last = 0, drag = null, sel = -1, pos = [];
    const AUTO = 0.14, TAU = Math.PI * 2;
    const size = () => { const r = c.parentElement.getBoundingClientRect(); W = r.width; H = r.height; c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.width = W + "px"; c.style.height = H + "px"; };
    const load = () => {
      try { list = JSON.parse(c.dataset.orbit || "[]"); } catch { list = []; }
      const n = list.length, max = Math.max(1, ...list.map(o => Math.abs(o.v)));
      list.forEach((o, i) => { o.ring = n < 3 ? 1 : i % 3; o.t = i / Math.max(1, n) * TAU + o.ring * 0.7; o.s = 0.75 + 0.35 * Math.sqrt(Math.abs(o.v) / max); });
      sel = -1; if (read) read.hidden = true;
      stars = Array.from({ length: 30 }, (_, i) => { const fr = v => v - Math.floor(v); return { x: fr(Math.sin(i * 12.9898 + 1) * 43758.5453), y: fr(Math.sin(i * 78.233 + 2) * 43758.5453), r: 0.6 + (i % 3) * 0.45, p: i * 1.7 }; });
    };
    const geo = ring => { const rx = Math.min(W / 2 - 26, 70 + ring * 46 * (W / 360)); return { rx, ry: rx * 0.3 }; };
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      if (W < 80 || H < 40) return;
      const cx = W / 2, cy = H / 2 + 4, rings = new Set(list.map(o => o.ring));
      if (!rings.size) rings.add(1);
      if (innerWidth < 900 && document.body.dataset.view) return drawBand(cx, cy, rings);
      for (const k of rings) { const { rx, ry } = geo(k); const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, "rgba(217,185,107,.05)"); g.addColorStop(.5, "rgba(217,185,107,.42)"); g.addColorStop(1, "rgba(217,185,107,.05)"); ctx.strokeStyle = g; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.stroke(); }
      pos = list.map((o, i) => { const { rx, ry } = geo(o.ring), a = o.t + phi * (1 - o.ring * 0.18); const z = Math.sin(a); return { i, o, a, x: cx + rx * Math.cos(a), y: cy + ry * z, z, k: 0.78 + 0.22 * (z + 1) / 2 }; });
      const bead = p => {
        const { o, x, y, z, k } = p, col = o.v > 0 ? "52,211,153" : "251,113,133", r = 13 * o.s * k, on = p.i === sel;
        const { rx, ry } = geo(o.ring);
        ctx.lineCap = "round";
        for (let j = 1; j <= 14; j++) { const b = p.a - j * 0.045 * Math.sign(vel || 1), a2 = p.a - (j - 1) * 0.045 * Math.sign(vel || 1); ctx.strokeStyle = `rgba(${col},${(0.42 * (1 - j / 14) * (0.5 + 0.5 * (z + 1) / 2)).toFixed(3)})`; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.moveTo(cx + rx * Math.cos(a2), cy + ry * Math.sin(a2)); ctx.lineTo(cx + rx * Math.cos(b), cy + ry * Math.sin(b)); ctx.stroke(); }
        if (on) { ctx.strokeStyle = "rgba(217,185,107,.7)"; ctx.lineWidth = 1; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]); }
        const g = ctx.createRadialGradient(x, y, r * .4, x, y, r * 2.4); g.addColorStop(0, `rgba(${col},${on ? .5 : .28})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, TAU); ctx.fill();
        const f = ctx.createLinearGradient(x, y - r, x, y + r); f.addColorStop(0, "#1d2e29"); f.addColorStop(1, "#0a1311"); ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        ctx.strokeStyle = `rgb(${col})`; ctx.lineWidth = on ? 2 : 1.4; ctx.stroke();
        ctx.globalAlpha = 0.55 + 0.45 * (z + 1) / 2; ctx.fillStyle = "#f4efe2"; ctx.font = `600 ${Math.round(r * .95)}px -apple-system, Segoe UI, Roboto, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(o.i, x, y + 0.5); ctx.globalAlpha = 1;
      };
      const back = pos.filter(p => p.z < 0).sort((p, q) => p.z - q.z), front = pos.filter(p => p.z >= 0).sort((p, q) => p.z - q.z);
      back.forEach(bead);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 26); g.addColorStop(0, "rgba(242,214,140,.55)"); g.addColorStop(1, "rgba(242,214,140,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4); const gd = ctx.createLinearGradient(-6, -6, 6, 6); gd.addColorStop(0, "#fff3cf"); gd.addColorStop(.5, "#d9b96b"); gd.addColorStop(1, "#8a6a26"); ctx.fillStyle = gd; ctx.fillRect(-5.5, -5.5, 11, 11); ctx.restore();
      front.forEach(bead);
    };
    const drawBand = (cx, cy, rings) => {
      const t = performance.now() / 1000;
      for (const st of stars) { ctx.globalAlpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.6 + st.p)); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      const outer = geo(Math.max(...rings));
      const disc = ctx.createRadialGradient(cx, cy, 0, cx, cy, outer.rx);
      disc.addColorStop(0, "rgba(255,255,255,.16)"); disc.addColorStop(1, "rgba(255,255,255,0)");
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, outer.ry / outer.rx); ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(0, 0, outer.rx, 0, TAU); ctx.fill(); ctx.restore();
      for (const k of rings) { const { rx, ry } = geo(k); const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, "rgba(255,255,255,.12)"); g.addColorStop(.5, "rgba(255,255,255,.7)"); g.addColorStop(1, "rgba(255,255,255,.12)"); ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.stroke(); }
      pos = list.map((o, i) => { const { rx, ry } = geo(o.ring), a = o.t + phi * (1 - o.ring * 0.18); const z = Math.sin(a); return { i, o, a, x: cx + rx * Math.cos(a), y: cy + ry * z, z, k: 0.8 + 0.2 * (z + 1) / 2 }; });
      const bead = p => {
        const { o, x, y, z, k } = p, inn = o.v > 0, r = 15 * o.s * k, on = p.i === sel, { rx, ry } = geo(o.ring);
        ctx.lineCap = "round";
        for (let j = 1; j <= 16; j++) { const b = p.a - j * 0.04 * Math.sign(vel || 1), a2 = p.a - (j - 1) * 0.04 * Math.sign(vel || 1); ctx.strokeStyle = `rgba(255,255,255,${(0.55 * (1 - j / 16) * (0.5 + 0.5 * (z + 1) / 2)).toFixed(3)})`; ctx.lineWidth = 2.4 * k; ctx.beginPath(); ctx.moveTo(cx + rx * Math.cos(a2), cy + ry * Math.sin(a2)); ctx.lineTo(cx + rx * Math.cos(b), cy + ry * Math.sin(b)); ctx.stroke(); }
        if (on) { ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 1.2; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]); }
        const halo = ctx.createRadialGradient(x, y, r * .6, x, y, r * 2.2); halo.addColorStop(0, `rgba(255,255,255,${on ? .55 : .3})`); halo.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, TAU); ctx.fill();
        ctx.save(); ctx.shadowColor = "rgba(60,10,35,.35)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
        const f = ctx.createLinearGradient(x, y - r, x, y + r); f.addColorStop(0, o.c); f.addColorStop(1, o.c); ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = on ? 3 : 2; ctx.setLineDash(inn ? [] : [4, 4]); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        const sh = ctx.createRadialGradient(x - r * .35, y - r * .45, 0, x - r * .35, y - r * .45, r * .9); sh.addColorStop(0, "rgba(255,255,255,.55)"); sh.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        ctx.globalAlpha = 0.7 + 0.3 * (z + 1) / 2; ctx.fillStyle = "#fff"; ctx.font = `700 ${Math.round(r * .95)}px -apple-system, Segoe UI, Roboto, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(o.i, x, y + 0.5); ctx.globalAlpha = 1;
      };
      const back = pos.filter(p => p.z < 0).sort((p, q) => p.z - q.z), front = pos.filter(p => p.z >= 0).sort((p, q) => p.z - q.z);
      back.forEach(bead);
      const pr = 30 + 5 * Math.sin(t * 2);
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, pr); glow.addColorStop(0, "rgba(255,240,200,.85)"); glow.addColorStop(.35, "rgba(255,214,150,.45)"); glow.addColorStop(1, "rgba(255,214,150,0)"); ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, pr, 0, TAU); ctx.fill();
      const core = ctx.createRadialGradient(cx - 2, cy - 3, 0, cx, cy, 10); core.addColorStop(0, "#ffffff"); core.addColorStop(.55, "#ffe6a8"); core.addColorStop(1, "#f2b84b"); ctx.fillStyle = core; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, TAU); ctx.fill();
      front.forEach(bead);
    };
    const tick = now => {
      raf = 0;
      if (!c.isConnected || !vis || document.hidden) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (!drag) { vel += ((vel < 0 ? -AUTO : AUTO) - vel) * Math.min(1, dt * 1.6); phi += vel * dt; }
      draw(); raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf && !RM.matches && vis) { last = 0; raf = requestAnimationFrame(tick); } };
    const show = i => {
      sel = i;
      if (!read) return;
      if (i < 0) { read.hidden = true; return; }
      const o = list[i]; read.hidden = false;
      read.replaceChildren(h("span", null, o.n), h("b", { class: "num " + (o.v > 0 ? "in" : "out") }, o.m), h("small", null, tr(o.v > 0 ? "To collect" : "To repay")));
    };
    const pt = e => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    c.addEventListener("pointerdown", e => { const p = pt(e); drag = { x: p.x, sx: p.x, t: performance.now(), moved: 0 }; vel = 0; });
    c.addEventListener("pointermove", e => {
      if (!drag) return;
      const p = pt(e), dx = p.x - drag.x, now = performance.now(), dt = Math.max(8, now - drag.t) / 1000;
      drag.moved += Math.abs(dx); const d = dx / (W * 0.32); phi += d; vel = vel * 0.5 + d / dt * 0.5; drag.x = p.x; drag.t = now;
      if (RM.matches) draw();
    });
    const up = e => {
      if (!drag) return;
      if (drag.moved < 6) { const p = pt(e); let best = -1, bd = 26; for (const q of pos) { const d = Math.hypot(q.x - p.x, q.y - p.y) - q.z * 4; if (d < bd) { bd = d; best = q.i; } } show(best === sel ? -1 : best); if (best >= 0 && navigator.vibrate) navigator.vibrate(6); draw(); }
      vel = Math.max(-6, Math.min(6, vel)); drag = null;
    };
    c.addEventListener("pointerup", up); c.addEventListener("pointercancel", () => { drag = null; });
    if ("IntersectionObserver" in window) new IntersectionObserver(es => { for (const en of es) vis = en.isIntersecting; if (vis) kick(); }).observe(c);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) kick(); });
    const sync = () => {
      const k = c.dataset.orbit;
      if (c.__k === k) { if (!c.style.width || c.width !== Math.round(W * dpr)) { size(); draw(); } kick(); return; }
      c.__k = k; size(); load(); draw(); kick();
    };
    if ("ResizeObserver" in window) new ResizeObserver(() => { if (!c.parentElement) return; const r = c.parentElement.getBoundingClientRect(); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) { size(); draw(); } }).observe(c.parentElement);
    c.__orb = { sync };
    sync();
  }

  const pressMenu = (ic, title, sub, fn, cls = "") => h("button", { type: "button", class: "split-opt " + cls, on: { click: fn } },
    h("span", { class: "split-opt-ico" }, icon(ic)), h("span", { class: "row-main" }, h("span", { class: "row-title" }, title), sub ? h("span", { class: "row-sub wrap" }, sub) : null), icon("fwd", "ico sm"));
  const nextSheet = fn => () => { closeSheet(); setTimeout(fn, 330); };
  const faceColor = (q, i) => { const all = rows("people").sort(bySort), k = all.findIndex(p => p.name.toLowerCase() === String(q.name).toLowerCase()); return q.me ? "#6b7280" : k >= 0 ? pColor(all[k], k) : COLORS[(i * 2 + 2) % COLORS.length]; };
  const faceRow = (list, max = 4) => h("span", { class: "sc-faces", "aria-hidden": "true" }, [...list.filter(q => !q.me), ...list.filter(q => q.me)].slice(0, max).map((q, i) => h("span", { class: "sp-ava" + (q.me ? " me" : ""), style: { "--c": faceColor(q, i) } }, q.me ? tr("You") : String(q.name || "?").charAt(0).toUpperCase())), list.length > max ? h("span", { class: "sp-ava more" }, `+${list.length - max}`) : null);
  const amtSize = t => t.length > 13 ? " xs" : t.length > 10 ? " s" : t.length > 7 ? " m" : "";

  function personMenu(p) {
    const net = netMine(p, loanBalances().get(p.id) || 0), balance = loanBalances().get(p.id) || 0, due = net > 0 ? dueInfo(p) : null;
    const amount = fmt(Math.abs(balance), p.currency, { show: true });
    toneSheet("#a2446f", p.name, h("div", { class: "form sc-menu" },
      p.phone ? waButton(p.phone, balanceMessage(p, balance), "Send balance on WhatsApp", "wa") : null,
      p.phone && due ? waButton(p.phone, `Hi ${p.name}, a friendly reminder that ${amount} ${due.late ? "was due on" : "is due on"} ${dayLabel(dueOf(p)).toLowerCase()}. Thank you.`, "Send a payment reminder", "alt wa-alt") : null,
      pressMenu("list", "See all entries", null, nextSheet(() => personSheet(S.data.people.get(p.id) || p))),
      pressMenu("link", `Share with ${p.name}`, "A private link, or the same loan in both apps", nextSheet(() => personSheet(S.data.people.get(p.id) || p, null, "share"))),
      pressMenu("pencil", "Edit or remove", "Name, photo, color, WhatsApp number, due date", nextSheet(() => personSheet(S.data.people.get(p.id) || p, null, "edit")))));
  }
  function groupMenu(id) {
    const g = GROUPS.list.get(id);
    if (!g) return;
    toneSheet("#a2446f", g.meta.name, h("div", { class: "form sc-menu" },
      pressMenu("people", "People in the group", "Add someone, invite by email, or leave the group", nextSheet(() => groupSheet(id, "manage"))),
      pressMenu("up", "Lend to the group", "Money one person gave to others", nextSheet(() => groupEntrySheet(id, "loan")))));
  }
  function addSharedSheet() {
    const big = (ic, color, title, sub, fn) => h("button", { type: "button", class: "sc-pick", style: { "--c": color }, on: { click: nextSheet(fn) } }, h("i", null, icon(ic, "ico")), h("span", null, h("strong", null, title), h("small", null, sub)));
    toneSheet("#a2446f", "Who do you want to add?", h("div", { class: "form" },
      big("user", "#6d52cc", "One person", "Track money you lend or borrow", newPersonSheet),
      big("people", "#a2446f", "A group", "Split a trip, the house or a dinner", newGroupSheet),
      h("button", { type: "button", class: "link-btn split-items", on: { click: nextSheet(itemSplitSheet) } }, icon("note", "ico sm"), "Split a receipt by item")));
  }

  function sharedItems() {
    const bal = loanBalances(), people = rows("people").sort(bySort), list = [], even = [];
    for (const p of people) {
      const v = bal.get(p.id) || 0;
      if (Math.abs(v) < 0.005) even.push(p);
      else list.push({ k: "p:" + p.id, name: p.name, p, v, size: Math.abs(toMain(v, p.currency)) });
    }
    const invites = [];
    for (const g of GROUPS.list.values()) {
      if (!g.joined) invites.push({ k: "i:" + g.id, name: g.meta.name, invite: g });
      else { const v = myGroupBalance(g); list.push({ k: "g:" + g.id, name: g.meta.name, g, v, size: Math.abs(toMain(v, g.meta.currency)) }); }
    }
    list.sort((a, b) => b.size - a.size);
    return [...invites, ...list, ...(even.length ? [{ k: "even", name: tr("All square"), even }] : [])];
  }
  const moneyWords = net => net > 0.004 ? { main: ["in", "Record payment"], other: ["out", "Lend more"] } : net < -0.004 ? { main: ["out", "Pay back"], other: ["in", "Borrow more"] } : { main: ["out", "Lend"], other: ["in", "Borrow"] };
  function personCard(it) {
    const p = it.p, n = netMine(p, it.v), color = pColor(p, rows("people").sort(bySort).indexOf(p)), text = fmt(Math.abs(it.v), p.currency), due = n > 0 ? dueInfo(p) : null;
    const words = moneyWords(n), face = typeof p.photo === "string" || P_EMOJI.includes(p.emoji);
    const readOnly = !!(linkOf(p) && (LINKED.get(p.id) || {}).viewOnly);
    const open = loanLedger(loanRows().filter(e => e.person_id === p.id)), count = [...open.values()].filter(x => !x.of && x.open > 0.004).length;
    return h("article", { class: "sc", id: "sc-" + it.k, "data-k": it.k, "aria-label": p.name, style: { "--c": color } },
      h("button", { type: "button", class: "sc-hit", "aria-label": `${p.name}. ${tr("See all entries")}`, on: { click: () => personSheet(p) } }),
      face ? withPhoto(h("span", { class: "sc-face", "aria-hidden": "true" }, pMark(p)), p) : h("span", { class: "sc-mark", "aria-hidden": "true" }, pMark(p)),
      h("button", { type: "button", class: "sc-more", "aria-label": `${tr("More")}: ${p.name}`, on: { click: () => personMenu(p) } }, icon("more", "ico")),
      h("div", { class: "sc-in" },
        h("h2", { class: "sc-name" }, document.createTextNode(p.name)),
        h("p", { class: "sc-say" }, n > 0 ? "owes you" : "You owe"),
        h("strong", { class: "sc-amt num" + amtSize(text) }, text),
        h("p", { class: "sc-sub" + (due && due.late ? " late" : "") }, due ? due.text : `${count} ${tr(count === 1 ? "open loan" : "open loans")}`),
        readOnly ? h("p", { class: "sc-sub" }, "View only") : h("div", { class: "sc-acts" },
          h("button", { type: "button", class: "sc-btn main", on: { click: () => moneySheet(p, words.main[0]) } }, words.main[1]),
          h("button", { type: "button", class: "sc-btn", on: { click: () => moneySheet(p, words.other[0]) } }, words.other[1]))));
  }
  function groupCard(it) {
    const g = it.g, v = it.v, cur = g.meta.currency, parties = gParties(g), me = memberKey(S.uid), text = fmt(Math.abs(v), cur), flat = Math.abs(v) < 0.005;
    const nameOf = k => { const q = parties.find(x => x.id === k); return q ? q.name : gName(g, k); };
    const lines = gSettle(g).filter(x => x.from === me || x.to === me);
    const wait = g.entries.filter(e => e.votes.length && !e.votes.includes(S.uid)).length;
    return h("article", { class: "sc group", id: "sc-" + it.k, "data-k": it.k, "aria-label": g.meta.name, style: { "--c": "#a2446f" } },
      h("button", { type: "button", class: "sc-hit", "aria-label": `${g.meta.name}. ${tr("Open the group")}`, on: { click: () => groupSheet(g.id) } }),
      h("div", { class: "sc-top" }, h("span", { class: "sc-tag" }, icon("people", "ico sm"), h("span", null, `Group of ${parties.length}`)), faceRow(parties)),
      h("button", { type: "button", class: "sc-more", "aria-label": `${tr("More")}: ${g.meta.name}`, on: { click: () => groupMenu(g.id) } }, icon("more", "ico")),
      h("div", { class: "sc-in" },
        h("h2", { class: "sc-name" }, document.createTextNode(g.meta.name)),
        h("p", { class: "sc-say" }, flat ? "Everyone is settled." : v > 0 ? "owes you" : "you owe the group"),
        flat ? null : h("strong", { class: "sc-amt num" + amtSize(text) }, text),
        wait ? h("p", { class: "sc-sub late" }, `${wait} ${tr("to approve")}`) : null,
        lines.length ? h("div", { class: "sc-lines num" }, lines.slice(0, 3).map(x => h("div", null, h("span", null, x.from === me ? `${tr("You pay")} ${nameOf(x.to)}` : document.createTextNode(nameOf(x.from))), h("span", null, fmt(x.amount, cur)))), lines.length > 3 ? h("div", null, h("span", null, `+${lines.length - 3}`)) : null) : null,
        h("div", { class: "sc-acts" }, h("button", { type: "button", class: "sc-btn main", on: { click: () => groupEntrySheet(g.id, "expense") } }, "Add an expense"))));
  }
  function inviteCard(it) {
    const g = it.invite, by = g.members.find(m => m.user_id === g.invited_by);
    return h("article", { class: "sc group", id: "sc-" + it.k, "data-k": it.k, "aria-label": g.meta.name, style: { "--c": "#a2446f" } },
      h("div", { class: "sc-top" }, h("span", { class: "sc-tag" }, icon("people", "ico sm"), h("span", null, "Invite"))),
      h("div", { class: "sc-in" },
        h("h2", { class: "sc-name" }, document.createTextNode(g.meta.name)),
        h("p", { class: "sc-say" }, `${by && by.name !== "Member" ? by.name : tr("Someone")} ${tr("invited you")}`),
        h("div", { class: "sc-acts" },
          h("button", { type: "button", class: "sc-btn main", on: { click: () => answerGroup(g, true) } }, "Accept"),
          h("button", { type: "button", class: "sc-btn", on: { click: () => answerGroup(g, false) } }, "Decline"))));
  }
  function evenCard(it) {
    return h("article", { class: "sc even", id: "sc-even", "data-k": "even", "aria-label": tr("Settled"), style: { "--c": "#5b7083" } },
      h("h2", { class: "sc-name" }, "All square"),
      h("p", { class: "sc-say" }, "Nobody here owes anything."),
      h("div", { class: "sc-even" }, it.even.map(p => h("button", { type: "button", class: "sc-even-p", on: { click: () => personSheet(p) } },
        withPhoto(h("span", { class: "sp-ava", style: { "--c": pColor(p, rows("people").sort(bySort).indexOf(p)) } }, pMark(p)), p), h("span", null, document.createTextNode(p.name)), icon("check", "ico sm")))));
  }
  const cardLeft = (rail, el) => el.offsetLeft - (rail.clientWidth - el.offsetWidth) / 2;
  function markCard(k) {
    S.shared = k;
    const nav = document.getElementById("sc-nav");
    if (!nav) return;
    for (const c of nav.querySelectorAll("[data-c]")) {
      const on = c.dataset.c === k;
      if ((c.getAttribute("aria-current") === "true") === on) continue;
      c.setAttribute("aria-current", String(on));
      if (on) nav.scrollTo({ left: c.offsetLeft - nav.clientWidth / 2 + c.offsetWidth / 2, behavior: RM.matches ? "auto" : "smooth" });
    }
  }
  function goCard(k, smooth) {
    const rail = document.getElementById("sc-rail"), el = rail && [...rail.children].find(x => x.dataset.k === k);
    if (!el) return;
    markCard(k);
    rail.scrollTo({ left: cardLeft(rail, el), behavior: smooth && !RM.matches ? "smooth" : "auto" });
  }
  function onRail(e) {
    const rail = e.currentTarget && e.currentTarget.id === "sc-rail" ? e.currentTarget : document.getElementById("sc-rail");
    if (!rail) return;
    const mid = rail.scrollLeft + rail.clientWidth / 2;
    let best = null, gap = Infinity;
    for (const c of rail.children) { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < gap) { gap = d; best = c; } }
    if (best && best.dataset.k !== S.shared) markCard(best.dataset.k);
  }

  function viewPeople() {
    const items = sharedItems();
    const out = h("div", { class: "stack sp" });
    if (!items.length) {
      out.append(h("div", { class: "sc-rail", id: "sc-rail" }, h("article", { class: "sc", id: "sc-new", "data-k": "new", style: { "--c": "#6d52cc" } },
        h("div", { class: "sc-in" },
          h("h2", { class: "sc-name" }, "Who owes who?"),
          h("p", { class: "sc-say" }, "Add a person for a loan, or a group to split a trip, the house or a dinner."),
          h("div", { class: "sc-acts" },
            h("button", { type: "button", class: "sc-btn main", on: { click: newPersonSheet } }, "One person"),
            h("button", { type: "button", class: "sc-btn", on: { click: newGroupSheet } }, "A group"))))));
      return out;
    }
    if (!items.some(x => x.k === S.shared)) S.shared = items[0].k;
    const order = items.map(x => x.k).join("|");
    if (S.sharedOrder !== order || !document.getElementById("sc-rail")) { S.sharedOrder = order; const k = S.shared; requestAnimationFrame(() => goCard(k)); }
    out.append(
      h("div", { class: "sc-bar" },
        h("button", { type: "button", class: "sc-add", "aria-label": tr("Add a person or a group"), on: { click: addSharedSheet } }, icon("plus", "ico")),
        h("div", { class: "sc-nav", id: "sc-nav", role: "group", "aria-label": tr("People and groups") }, items.map(x => h("button", { type: "button", class: "sc-chip", "data-c": x.k, "aria-current": String(x.k === S.shared), on: { click: () => goCard(x.k, true) } }, x.g || x.invite ? icon("people", "ico sm") : null, h("span", null, document.createTextNode(x.name)))))),
      h("div", { class: "sc-rail", id: "sc-rail", tabindex: "0", "aria-label": tr("People and groups"), on: { scroll: onRail } }, items.map(x => x.p ? personCard(x) : x.g ? groupCard(x) : x.invite ? inviteCard(x) : evenCard(x))));
    return out;
  }

  function repayPlan(p, v, sign) {
    const open = [...loanLedger(loanRows().filter(e => e.person_id === p.id)).values()].filter(x => !x.of && x.sign === -sign && x.open > 0.004).sort((a, b) => a.e.occurred_on.localeCompare(b.e.occurred_on) || String(a.e.created_at || "").localeCompare(String(b.e.created_at || "")));
    const same = open.find(x => Math.abs(x.open - v) < 0.005);
    const parts = [];
    let left = v;
    for (const x of same ? [same] : open) {
      if (left < 0.005) break;
      const amt = roundCur(Math.min(left, x.open), p.currency);
      parts.push({ to: x.e, amt });
      left = roundCur(left - amt, p.currency);
    }
    if (left > 0.004) parts.push({ to: null, amt: left });
    return parts;
  }
  function moneySheet(p, mode) {
    p = S.data.people.get(p.id) || p;
    const balance = loanBalances().get(p.id) || 0, cur = p.currency, moneyOut = mode === "out";
    const net = netMine(p, balance), sign = (moneyOut ? 1 : -1) * (owesMe(p) ? 1 : -1);
    const back = moneyOut ? net < -0.004 : net > 0.004;
    amountSheet({
      title: `${tr(back ? (moneyOut ? "Pay back" : "Payment from") : moneyOut ? "Lend to" : "Borrow from")} ${p.name}`,
      cur, max: null, tint: pColor(p, rows("people").sort(bySort).indexOf(p)), note: back ? tr("Repayment") : "",
      quick: back ? [roundCur(Math.abs(net), cur)] : isBig(cur) ? [1e6, 5e6, 10e6] : [50, 100, 500, 1000],
      verbFor: v => !v ? "Enter an amount" : `${tr(back ? "Record payment" : moneyOut ? "Lend" : "Borrow")} · ${fmt(v, cur, { show: true })}`,
      accountPick: { label: moneyOut ? "Take the money from" : "Put the money into", initial: loanAccount(p) },
      previewFor: v => {
        const nb = net + (moneyOut ? v : -v), names = repayPlan(p, v, sign).filter(x => x.to).map(x => x.to.note || dayLabel(x.to.occurred_on));
        const pays = names.length ? ` · ${tr("Pays back")}: ${names.slice(0, 2).join(", ")}${names.length > 2 ? ` +${names.length - 2}` : ""}` : "";
        return `${Math.abs(nb) < 0.005 ? tr("All settled") : nb > 0 ? `${p.name} ${tr("owes you")} ${fmt(nb, cur, { show: true })}` : `${tr("You owe")} ${p.name} ${fmt(-nb, cur, { show: true })}`}${pays}`;
      },
      onSave: (v, note, accId) => {
        const a = accId && acc(accId), total = roundCur(v, cur), now = Date.now(), loans = [], items = [];
        repayPlan(p, total, sign).forEach((part, i) => {
          const id = linkOf(p) ? sharedId() : newId(), at = new Date(now + i).toISOString();
          loans.push({ id, person_id: p.id, amount: part.amt * sign, note, ...(part.to ? { pays: part.to.id } : {}), occurred_on: today(), created_at: at });
          if (a) items.push({ t: "transactions", r: { id: `ln-${id}`, kind: moneyOut ? "loan_out" : "loan_in", amount: roundCur(convert(part.amt, cur, a.currency), a.currency), currency: a.currency, rate: rateOf(a.currency), account_id: a.id, to_account_id: null, to_amount: null, category_id: null, note: note || null, occurred_on: today(), rule_id: null, receipt: null, created_at: at } });
        });
        if (a) store.set("loanAcc:" + p.id, a.id);
        loans.forEach((entry, i) => saveLoan(p, entry, i ? [] : items));
        if (navigator.vibrate) navigator.vibrate(12);
        const next = balance + total * sign, nn = netMine(p, next);
        S.shared = Math.abs(next) < 0.005 ? "even" : "p:" + p.id;
        personSheet(S.data.people.get(p.id) || p, { title: Math.abs(next) < 0.005 ? "Saved. All settled." : nn > 0 ? `Saved. ${p.name} owes you ${fmt(nn, cur, { show: true })}.` : `Saved. You owe ${p.name} ${fmt(-nn, cur, { show: true })}.`, message: loanMessage(p, total * sign, next, note) });
      }
    });
  }

  function loanEntrySheet(p, e) {
    const cur = p.currency;
    const linked = S.data.transactions.get(`ln-${e.id}`);
    const f = { amount: String(Math.abs(Number(e.amount))), gave: netMine(p, Number(e.amount)) > 0, note: e.note || "", date: e.occurred_on, account: linked ? linked.account_id : null };
    const accs = rows("accounts").filter(a => !a.archived || (linked && a.id === linked.account_id)).sort(bySort);
    const body = h("form", { class: "form", id: "le-form", novalidate: true });
    const err = h("p", { class: "form-err", role: "alert" });
    const draw = () => body.replaceChildren(
      h("div", { class: "tx-type" },
        h("button", { type: "button", class: "tx-tab" + (f.gave ? " on" : ""), on: { click: () => { f.gave = true; draw(); } } }, `${tr("Money to")} ${p.name}`),
        h("button", { type: "button", class: "tx-tab" + (!f.gave ? " on" : ""), on: { click: () => { f.gave = false; draw(); } } }, `${tr("Money from")} ${p.name}`)),
      h("label", { class: "field" }, h("span", null, `${tr("Amount")} (${curSymbol(cur)})`), h("input", { id: "le-amt", class: "input num", inputmode: "decimal", autocomplete: "off", value: f.amount, on: { input: ev => { f.amount = ev.target.value; } } })),
      h("label", { class: "field" }, h("span", null, "Note"), h("input", { id: "le-note", class: "input", maxlength: "200", autocomplete: "off", value: f.note, on: { input: ev => { f.note = ev.target.value; } } })),
      h("label", { class: "field" }, h("span", null, "Date"), h("input", { id: "le-date", class: "input", type: "date", value: f.date, on: { change: ev => { f.date = ev.target.value; } } })),
      h("div", { class: "field" }, h("span", { class: "label" }, f.gave ? "Taken from" : "Put into"),
        h("div", { class: "chips wrap" },
          accs.map(a => h("button", { type: "button", class: "chip", "aria-pressed": String(f.account === a.id), on: { click: () => { f.account = a.id; draw(); } } }, h("span", { class: "chip-cur" }, curTag(a.currency)), a.name)),
          h("button", { type: "button", class: "chip", "aria-pressed": String(!f.account), on: { click: () => { f.account = null; draw(); } } }, "Don't move money"))),
      h("p", { class: "hint" }, f.account ? `${tr("This money is counted in")} ${(acc(f.account) || {}).name} ${tr("and in this month's totals.")}` : tr("No account changes. Use this for an old debt from before.")),
      err,
      holdify(h("button", { type: "button", class: "btn danger alt", on: { click: () => {
        removeRow("loan_entries", e); if (linked) removeRow("transactions", linked);
        closeSheet(); toast("Entry deleted."); personSheet(S.data.people.get(p.id) || p);
      } } }, "Hold to delete this entry"), undefined, "Hold the button to delete."));
    body.addEventListener("submit", ev => {
      ev.preventDefault();
      const v = parseAmt(f.amount);
      if (!v) return fail(err, "Enter an amount.", document.getElementById("le-amt"));
      if (!DATE_RE.test(f.date)) return fail(err, "Pick a date.");
      const amount = roundCur(v, cur) * (f.gave ? 1 : -1) * (owesMe(p) ? 1 : -1);
      const note = f.note.trim().slice(0, 200) || null;
      const items = [{ t: "loan_entries", r: { ...e, amount, note, occurred_on: f.date } }];
      const ta = f.account && acc(f.account);
      if (ta) items.push({ t: "transactions", r: { ...(linked || { id: `ln-${e.id}`, to_account_id: null, to_amount: null, category_id: null, rule_id: null, receipt: null, created_at: new Date().toISOString() }), kind: f.gave ? "loan_out" : "loan_in", account_id: ta.id, currency: ta.currency, rate: rateOf(ta.currency), amount: roundCur(convert(v, cur, ta.currency), ta.currency), note, occurred_on: f.date } });
      putMany(items);
      if (!ta && linked) removeRow("transactions", linked);
      closeSheet(); toast("Entry updated."); personSheet(S.data.people.get(p.id) || p);
    });
    draw();
    toneSheet("#a2446f", "Edit entry", body, h("button", { type: "submit", class: "btn", form: "le-form" }, "Save changes"), { stack: true });
  }

  function loanLedger(list) {
    const es = list.slice().sort((a, b) => a.occurred_on.localeCompare(b.occurred_on) || String(a.created_at || "").localeCompare(String(b.created_at || "")));
    const info = new Map(es.map(e => [e.id, { e, amt: Math.abs(Number(e.amount)), sign: Math.sign(Number(e.amount)), paid: 0, open: 0, by: [], of: null, last: null }]));
    for (const x of info.values()) {
      const t = x.e.pays && info.get(x.e.pays);
      if (t && t !== x && t.sign === -x.sign) { x.of = t; t.paid += x.amt; t.by.push({ e: x.e, v: x.amt }); if (!t.last || x.e.occurred_on > t.last) t.last = x.e.occurred_on; }
    }
    for (const x of info.values()) x.open = x.of ? 0 : Math.max(0, x.amt - x.paid);
    return info;
  }
  function relinkSheet(p, x, L) {
    const cur = p.currency;
    const targets = [...L.values()].filter(y => !y.of && y.sign === -x.sign && y.e.id !== x.e.id && (y.open > 0.004 || (x.of && y === x.of))).sort((a, b) => byRecent(a.e, b.e));
    const body = h("div", { class: "form" },
      h("p", { class: "hint" }, tr("Pick the entry this payment pays back.")),
      h("div", { class: "prof-list" }, targets.map(y => h("button", { type: "button", class: "set-row link-cand", style: { "--c": "#d9b96b" }, on: { click: () => {
        put("loan_entries", { ...x.e, pays: y.e.id }); closeSheet(); toast("Payment linked."); personSheet(S.data.people.get(p.id) || p);
      } } },
        h("span", { class: "set-glyph" }, x.of && y === x.of ? icon("check", "ico sm") : icon("link", "ico sm")),
        h("span", { class: "set-row-t" }, `${y.e.note || tr("No note")} · ${dayLabel(y.e.occurred_on)}`),
        h("span", { class: "set-pill num" }, `${fmt(y.open || y.amt, cur, { show: true })}`)))));
    toneSheet("#a2446f", tr("Which entry does it pay back?"), body, x.of ? h("button", { type: "button", class: "btn alt", on: { click: () => { put("loan_entries", { ...x.e, pays: null }); closeSheet(); toast("Payment unlinked."); personSheet(S.data.people.get(p.id) || p); } } }, "Not a repayment") : null, { stack: true });
  }
  function payBackSheet(p, d, fresh) {
    const cur = p.currency, inFlow = netMine(p, d.sign) > 0, open = roundCur(d.open, cur);
    if (!fresh && d.e.id) {
      const L = loanLedger(loanRows().filter(e => e.person_id === p.id));
      const cands = [...L.values()].filter(x => x.e.id !== d.e.id && !x.of && x.sign === -d.sign && x.paid <= 0.004 && !x.e.remote && S.data.loan_entries.has(x.e.id) && x.amt <= open + 0.004).sort((a, b) => byRecent(a.e, b.e)).slice(0, 8);
      if (cands.length) {
        const body = h("div", { class: "form" },
          h("p", { class: "hint" }, inFlow ? `${tr("Did you already record the money")} ${p.name} ${tr("gave you back? Pick it so it isn't counted twice.")}` : `${tr("Did you already record the money you gave")} ${p.name} ${tr("back? Pick it so it isn't counted twice.")}`),
          h("div", { class: "prof-list" }, cands.map(x => h("button", { type: "button", class: "set-row link-cand", style: { "--c": "#d9b96b" }, on: { click: () => {
            put("loan_entries", { ...x.e, pays: d.e.id });
            closeSheet(); toast(x.amt >= open - 0.004 ? "Marked as paid back." : "Part payment linked.");
            personSheet(S.data.people.get(p.id) || p);
          } } },
            h("span", { class: "set-glyph" }, icon("link", "ico sm")),
            h("span", { class: "set-row-t" }, `${x.e.note || tr("No note")} · ${dayLabel(x.e.occurred_on)}`),
            h("span", { class: "set-pill num" }, fmt(x.amt, cur, { show: true }))))));
        toneSheet("#a2446f", tr("Already paid back?"), body, h("button", { type: "button", class: "btn alt", on: { click: () => { closeSheet(); payBackSheet(p, d, true); } } }, "No, record a new payment"), { stack: true });
        return;
      }
    }
    amountSheet({
      title: inFlow ? `${p.name} ${tr("paid you back")}` : `${tr("You paid back")} ${p.name}`,
      cur, max: open, initial: open, quick: [], tint: pColor(p),
      note: d.e.note ? `${tr("Repayment")}: ${d.e.note}`.slice(0, 200) : "",
      verbFor: v => !v ? "Enter an amount" : v >= open - 0.004 ? `${tr("Hold to settle")} · ${fmt(v, cur, { show: true })}` : `${tr("Record part payment")} · ${fmt(v, cur, { show: true })}`,
      holdIf: v => !!v && v >= open - 0.004,
      accountPick: { label: inFlow ? "Put the money into" : "Take the money from", initial: loanAccount(p) },
      previewFor: (v, accId) => {
        const a = accId && acc(accId), rest = open - v;
        const moved = a ? ` · ${a.name} ${inFlow ? "+" : "−"}${fmt(roundCur(convert(v, cur, a.currency), a.currency), a.currency, { show: true })}` : "";
        return (rest <= 0.004 ? tr("This entry will be fully paid back.") : `${fmt(rest, cur, { show: true })} ${tr("will still be open on this entry.")}`) + moved;
      },
      onSave: (v, note, accId) => {
        const id = linkOf(p) ? sharedId() : newId(), now = new Date().toISOString();
        const entry = { id, person_id: p.id, amount: roundCur(v, cur) * -d.sign, note, pays: d.e.id, occurred_on: today(), created_at: now };
        const items = [], a = accId && acc(accId);
        if (a) {
          items.push({ t: "transactions", r: { id: `ln-${id}`, kind: inFlow ? "loan_in" : "loan_out", amount: roundCur(convert(v, cur, a.currency), a.currency), currency: a.currency, rate: rateOf(a.currency), account_id: a.id, to_account_id: null, to_amount: null, category_id: null, note: note || null, occurred_on: today(), rule_id: null, receipt: null, created_at: now } });
          store.set("loanAcc:" + p.id, a.id);
        }
        saveLoan(p, entry, items);
        if (navigator.vibrate) navigator.vibrate(12);
        toast(v >= open - 0.004 ? "Marked as paid back." : "Part payment recorded.");
        personSheet(S.data.people.get(p.id) || p);
      }
    });
  }

  function personSheet(p, notice, mode) {
    if (!p) return newPersonSheet();
    const body = h("div", { class: "form hold-form person-form" });
    const opened = new Set();
    const f = { photo: p.photo || null, photoData: null, phone: p.phone || "", name: p.name, due: dueOf(p) || "", color: Number.isInteger(p.color) && p.color >= 0 && p.color < COLORS.length ? p.color : (p.sort || 0) % COLORS.length, emoji: P_EMOJI.includes(p.emoji) ? p.emoji : null };
    let armed = null;
    const draw = () => {
      p = S.data.people.get(p.id) || p;
      const balance = loanBalances().get(p.id) || 0;
      const cur = p.currency;
      const history = loanRows().filter(e => e.person_id === p.id).sort(byRecent);
      const kids = [];
      const net = netMine(p, balance), settled = Math.abs(balance) < 0.005;
      const roOnly = !!(linkOf(p) && (LINKED.get(p.id) || {}).viewOnly);
      const due = net > 0 ? dueInfo(p) : null;
      kids.push(h("div", { class: "hhead person-head" },
        withPhoto(h("span", { class: "sp-ava person-ava" + (P_EMOJI.includes(p.emoji) ? " emo" : ""), "aria-hidden": "true" }, pMark(p)), p),
        h("p", { class: "hhero-sub" }, settled ? "All settled" : net > 0 ? `${p.name} owes you` : `You owe ${p.name}`),
        h("p", { class: "hhero-big num" }, fmt(Math.abs(balance), cur, { show: true })),
        due ? h("span", { class: "hhero-pill" + (due.late ? " late" : "") }, due.text) : null,
        history.length ? h("p", { class: "person-last" }, `Last change ${dayLabel(history[0].occurred_on).toLowerCase()}`) : null,
        roOnly ? null : h("div", { class: "person-acts" },
          h("button", { type: "button", class: "hq solid", on: { click: () => moneySheet(p, moneyWords(net).main[0]) } }, moneyWords(net).main[1]),
          h("button", { type: "button", class: "hq", on: { click: () => moneySheet(p, moneyWords(net).other[0]) } }, moneyWords(net).other[1]))));

      if (notice) {
        kids.push(h("div", { class: "notice" }, h("p", null, icon("check", "ico sm"), notice.title),
          h("div", { class: "btn-row" },
            p.phone ? waButton(p.phone, notice.message, `Tell ${p.name}`, "wa") : null,
            h("button", { type: "button", class: "btn alt", on: { click: () => { notice = null; draw(); } } }, p.phone ? "Skip" : "OK")),
          p.phone ? null : h("p", { class: "hint" }, "Add their WhatsApp number under Edit to send updates.")));
      }

      let listAt = 0;
      if (roOnly) kids.push(h("p", { class: "ro-note" }, icon("eye", "ico sm"), `${tr("View only. Only")} ${(LINKED.get(p.id) || {}).from || p.name} ${tr("can add or change entries.")}`));
      if (!settled) kids.push(h("p", { class: "hint person-note" }, net > 0 ? "To collect. Not counted in your balance until it's paid back." : "To repay. Your balance already includes this money."));
      listAt = kids.length;

      const link = linkOf(p);
      const lk = link ? LINKED.get(p.id) || {} : null;
      const connected = !link && p.share_token && LINKS.owned.has(p.share_token);
      const share = h("section", { class: "card flush" + (link || connected ? " shared-card" : "") }, h("div", { class: "card-head" }, h("h2", null, link || connected ? "Shared loan" : "Their private page")));
      if (link) {
        share.append(
          h("div", { class: "row" }, h("span", { class: "dot " + (lk.off ? "bad" : "ok") }, icon(lk.off ? "warn" : "link", "ico sm")),
            h("span", { class: "row-main" }, h("span", { class: "row-title" }, lk.off ? "Sharing was turned off" : `Connected to ${p.name}'s account`),
              h("span", { class: "row-sub wrap" }, lk.off ? `${p.name} turned off the link. You still see the last entries you got.` : lk.viewOnly ? `${tr("View only")}. ${tr("You see the balance and history, and only")} ${lk.from || p.name} ${tr("can change it.")}` : `You both see the same history. What you add is sent to ${p.name}, and you're notified when they change something.`))),
          h("button", { type: "button", class: "row-btn", on: { click: async () => { await loadLinked(); draw(); toast("Up to date."); } } }, "Check for changes"));
      } else if (connected) {
        share.append(
          h("div", { class: "row" }, h("span", { class: "dot ok" }, icon("link", "ico sm")),
            h("span", { class: "row-main" }, h("span", { class: "row-title" }, `Connected to ${p.name}'s account`),
              h("span", { class: "row-sub wrap" }, LINKS.view && LINKS.view.get(p.share_token) !== false ? `${p.name} ${tr("sees this loan in their own app but can't change it. Only you can.")}` : `${p.name} sees this loan in their own app and can add entries. You both get notified when something changes.`))),
          h("button", { type: "button", class: "row-btn", on: { click: async () => {
            const cur = !(LINKS.view && LINKS.view.get(p.share_token) === false);
            const { error } = await sb.rpc("set_loan_view_only", { p_token: p.share_token, p_on: !cur });
            if (error) return toast("Couldn't change it. Try again.", "error");
            if (!LINKS.view) LINKS.view = new Map();
            LINKS.view.set(p.share_token, !cur);
            toast(!cur ? `${p.name} can only see it now.` : `${p.name} can add entries now.`);
            draw();
          } } }, LINKS.view && LINKS.view.get(p.share_token) === false ? `${tr("Make it view only for")} ${p.name}` : `${tr("Let")} ${p.name} ${tr("add entries too")}`),
          h("button", { type: "button", class: "row-btn danger", on: { click: () => {
            if (armed !== "disconnect") { armed = "disconnect"; draw(); return; }
            armed = null;
            sb.from("loan_links").delete().eq("token", p.share_token).then(({ error }) => { if (error) return toast("Couldn't disconnect. Try again.", "error"); LINKS.owned.delete(p.share_token); toast(`${p.name}'s account is disconnected.`); draw(); }, () => toast("Couldn't disconnect. Try again.", "error"));
          } } }, armed === "disconnect" ? "Tap again to disconnect" : "Disconnect their account"));
      } else if (p.share_token && p.skey) {
        const url = shareUrl(p);
        addKids(share, 
          h("p", { class: "row-sub", style: { padding: "0 16px 6px", whiteSpace: "normal" } }, `${p.name} ${tr("sees their balance and history, but can't change anything. No account needed. If they use BudgetSplit, opening the link while signed in adds it to their app, view only.")}`),
          h("input", { id: "f-plink", class: "input", readOnly: true, value: url, hidden: true, style: { margin: "0 16px", width: "calc(100% - 32px)" } }),
          h("button", { type: "button", class: "row-btn", on: { click: () => copyText(url, "f-plink") } }, "Copy link"),
          p.phone ? h("a", { class: "row-btn", style: { display: "block", textDecoration: "none" }, href: waUrl(p.phone, linkMessage(p, p.share_token)), target: "_blank", rel: "noopener noreferrer", on: { click: () => track("whatsapp", "link") } }, "Send link on WhatsApp") : null,
          h("button", { type: "button", class: "row-btn danger", on: { click: () => { if (armed !== "unshare") { armed = "unshare"; draw(); return; } armed = null; putMany([{ t: "people", r: { ...p, share_token: null, skey: null } }, ...history.map(e => ({ t: "loan_entries", r: { ...e } }))]); toast("Link turned off."); draw(); } } }, armed === "unshare" ? "Tap again to turn off the link" : "Turn off link"));
      } else {
        share.append(h("p", { class: "row-sub", style: { padding: "0 16px 6px", whiteSpace: "normal" } }, `Make a link that shows ${p.name} only their own balance and history.`),
          h("button", { type: "button", class: "row-btn", on: { click: () => { putMany([{ t: "people", r: { ...p, share_token: newToken(), skey: toUrl(b64u8(rand(32))) } }, ...history.map(e => ({ t: "loan_entries", r: { ...e } }))]); draw(); } } }, "Create private link"));
      }
      if (!link && !connected) {
        const pe = { email: "" };
        const perr = h("p", { class: "form-err", role: "alert" });
        share.append(h("div", { class: "email-req" },
          h("label", { class: "field" }, h("span", null, `${p.name}'s email (optional)`), h("input", { id: "p-email", class: "input", type: "email", inputmode: "email", autocomplete: "off", autocapitalize: "none", placeholder: "name@example.com", on: { input: e => { pe.email = e.target.value; } } })),
          h("small", { class: "hint" }, `We send ${p.name} a request. If they accept, you both see this loan in your apps and get notified on every change.`),
          h("button", { type: "button", class: "btn alt", on: { click: () => {
            const email = pe.email.trim().toLowerCase();
            if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(perr, "Enter a valid email.", document.getElementById("p-email"));
            personToGroup(p, email);
          } } }, "Send request"), perr));
      }
      if (!link && !connected) addKids(share, h("button", { type: "button", class: "row-btn", on: { click: () => {
        if (armed !== "togroup") { armed = "togroup"; draw(); return; }
        armed = null;
        personToGroup(p);
      } } }, armed === "togroup" ? "Tap again to move it to a shared group" : "Move to a shared group"),
        armed === "togroup" ? h("p", { class: "row-sub", style: { padding: "0 16px 10px", whiteSpace: "normal" } }, `${p.name} becomes a member of a new shared group with the same history. You can then invite them by email or add more people.`) : null);
      const L = loanLedger(history);
      const canEdit = e => !e.remote && !linkOf(p) && S.data.loan_entries.has(e.id);
      const delBtn = e => e.remote ? h("span", { class: "row-lock", "aria-hidden": "true" }) : h("button", { type: "button", class: "icon-btn", "aria-label": armed === e.id ? "Confirm delete" : "Delete entry", style: armed === e.id ? { color: "var(--neg)" } : null,
        on: { click: () => { if (armed !== e.id) { armed = e.id; draw(); return; } armed = null; removeRow("loan_entries", e); const linked = S.data.transactions.get(`ln-${e.id}`); if (linked) removeRow("transactions", linked); toast(linked ? "Entry deleted, and the account was corrected." : "Entry deleted."); draw(); } } }, icon(armed === e.id ? "warn" : "close"));
      const lineOf = (e, x, isRepay) => {
        const mine = netMine(p, x.sign) > 0, lt = S.data.transactions.get(`ln-${e.id}`), la = lt && acc(lt.account_id);
        const what = isRepay ? (mine ? `${tr("You paid back")} ${p.name}` : `${p.name} ${tr("paid you back")}`) : mine ? `${tr("You lent")} ${p.name}` : `${p.name} ${tr("lent you")}`;
        return h("div", { class: "loan-line" + (isRepay ? " repay" : "") },
          canEdit(e) ? h("button", { type: "button", class: "loan-hit", "aria-label": "Edit entry", on: { click: () => loanEntrySheet(p, e) } }) : null,
          h("span", { class: "loan-kind " + (mine ? "k-out" : "k-in") }, mine ? icon("up", "ico sm") : icon("down", "ico sm")),
          h("span", { class: "loan-main" }, h("strong", null, isRepay ? what : e.note || what), h("small", null, [isRepay ? (e.note && !/^Repayment/i.test(e.note) ? e.note : null) : e.note ? what : null, dayLabel(e.occurred_on), la ? la.name : null].filter(Boolean).join(" · "))),
          h("span", { class: "loan-amt num" }, fmt(x.amt, cur, { show: true })),
          isRepay ? (canEdit(e) && !roOnly ? h("button", { type: "button", class: "loan-undo", on: { click: () => relinkSheet(p, x, L) } }, tr("Change")) : null) : delBtn(e));
      };
      const entryCard = e => {
        const x = L.get(e.id), mine = netMine(p, x.sign) > 0;
        const part = x.paid > 0.004;
        const pct = x.amt ? Math.min(100, x.paid / x.amt * 100) : 0;
        const pays = x.by.map(b => L.get(b.e.id)).filter(Boolean).sort((u, v) => u.e.occurred_on.localeCompare(v.e.occurred_on));
        const orphan = !x.paid && canEdit(e) && !roOnly && [...L.values()].some(y => !y.of && y.sign === -x.sign && y.e.id !== e.id && y.open > 0.004) && history.some(y => y.id !== e.id && Number(y.amount) * x.sign < 0 && y.occurred_on <= e.occurred_on);
        return h("div", { class: "loan-item" + (mine ? " lent" : " borrowed") },
          part ? h("div", { class: "loan-head" },
            h("span", { class: "loan-status" }, `${Math.round(pct)}% ${tr("paid back")}`),
            h("span", { class: "loan-when num" }, `${fmt(x.open, cur, { show: true })} ${tr("left")}`)) : null,
          lineOf(e, x, false),
          ...pays.map(y => lineOf(y.e, y, true)),
          part ? h("div", { class: "loan-prog" }, h("i", { style: { width: pct.toFixed(1) + "%" } })) : null,
          roOnly ? null : h("div", { class: "loan-open" },
            h("button", { type: "button", class: "loan-pay", on: { click: () => payBackSheet(p, x) } }, icon("check", "ico sm"), mine ? `${p.name} ${tr("paid me back")}` : tr("I paid it back"),
              part ? h("span", { class: "num" }, fmt(x.open, cur, { show: true })) : null),
            orphan ? h("button", { type: "button", class: "loan-undo link-this", on: { click: () => relinkSheet(p, x, L) } }, icon("link", "ico sm"), tr("This is a repayment of an earlier entry")) : null));
      };
      const lastAct = x => x.by.reduce((m, b) => b.e.occurred_on > m ? b.e.occurred_on : m, x.e.occurred_on);
      const groups = [...L.values()].filter(x => !x.of).sort((u, v) => lastAct(v).localeCompare(lastAct(u)) || byRecent(u.e, v.e));
      const isDone = x => x.paid > 0.004 && x.open <= 0.004;
      const doneRow = x => {
        const mine = netMine(p, x.sign) > 0, open = opened.has(x.e.id);
        const pays = x.by.map(b => L.get(b.e.id)).filter(Boolean).sort((u, v) => u.e.occurred_on.localeCompare(v.e.occurred_on));
        const lt = pays.length && S.data.transactions.get(`ln-${pays[pays.length - 1].e.id}`), la = lt && acc(lt.account_id);
        return h("div", { class: "done-item" + (open ? " open" : "") },
          h("button", { type: "button", class: "done-row", id: `dn-${x.e.id}`, "aria-expanded": String(open), on: { click: () => { if (open) opened.delete(x.e.id); else opened.add(x.e.id); armed = null; draw(); } } },
            h("span", { class: "done-ic" }, icon("check", "ico sm")),
            h("span", { class: "loan-main" }, h("strong", null, x.e.note || (mine ? `${tr("You lent")} ${p.name}` : `${p.name} ${tr("lent you")}`)),
              h("small", null, [mine ? `${p.name} ${tr("paid you back")}` : tr("You paid it back"), dayLabel(x.last), la ? la.name : null].filter(Boolean).join(" · "))),
            h("span", { class: "loan-amt num" }, fmt(x.amt, cur, { show: true })), icon("chev", "ico sm done-chev")),
          open ? h("div", { class: "done-more" }, lineOf(x.e, x, false), pays.map(y => lineOf(y.e, y, true))) : null);
      };
      const openRow = x => {
        const mine = netMine(p, x.sign) > 0, on = opened.has(x.e.id);
        return h("div", { class: "done-item" + (on ? " open" : "") },
          h("button", { type: "button", class: "done-row", id: `dn-${x.e.id}`, "aria-expanded": String(on), on: { click: () => { if (on) opened.delete(x.e.id); else opened.add(x.e.id); armed = null; draw(); } } },
            h("span", { class: "loan-main" }, h("strong", null, x.e.note || (mine ? `${tr("You lent")} ${p.name}` : `${p.name} ${tr("lent you")}`)),
              h("small", null, [dayLabel(x.e.occurred_on), x.paid > 0.004 ? `${fmt(x.paid, cur, { show: true })} ${tr("paid back")}` : null].filter(Boolean).join(" · "))),
            h("span", { class: "loan-amt num" }, fmt(x.open, cur, { show: true })), icon("chev", "ico sm done-chev")),
          on ? h("div", { class: "done-more open-more" }, entryCard(x.e)) : null);
      };
      const section = (label, list, wrap) => list.length ? h("section", { class: "person-list" }, h("h2", { class: "hlabel" }, label), wrap ? h("div", { class: "hcard" }, list) : list) : null;
      const openOnes = groups.filter(x => !isDone(x)), mineOf = x => netMine(p, x.sign) > 0;
      const lists = history.length ? [
        section("To collect", openOnes.filter(mineOf).map(openRow), true),
        section("To repay", openOnes.filter(x => !mineOf(x)).map(openRow), true),
        section("Settled", groups.filter(isDone).map(doneRow), true)] : [h("p", { class: "empty" }, "No entries yet.")];
      kids.splice(listAt, 0, ...lists);

      const phoneIn = h("input", { id: "f-pphone", class: "input", type: "tel", autocomplete: "off", placeholder: "70 123 456", value: f.phone, on: { input: e => { f.phone = e.target.value; } } });
      const nameIn = h("input", { id: "f-pname", class: "input", maxlength: "40", autocomplete: "off", value: f.name, on: { input: e => { f.name = e.target.value; } } });
      const details = h("section", { class: "card" },
        h("div", { class: "card-head" }, h("h2", null, "Details")),
        h("label", { class: "field" }, h("span", null, "Name"), nameIn),
        h("div", { class: "field" }, h("span", { class: "label" }, "Look"), lookPicker(f, () => { })),
        h("label", { class: "field" }, h("span", null, "WhatsApp number"), phoneIn),
        h("label", { class: "field" }, h("span", null, "Due date (optional)"), h("input", { id: "f-pdue", class: "input", type: "date", value: f.due, on: { input: e => { f.due = e.target.value; } } })),
        h("button", { type: "button", class: "btn alt", on: { click: async () => {
          const name = f.name.trim().replace(/\s+/g, " ");
          if (!name || name.length > 40) return toast("Enter a name.");
          const phone = f.phone.trim() ? cleanPhone(f.phone) : null;
          if (phone && !PHONE_RE.test(phone)) return toast("Enter the number with its country code, like +44 7700 900123.");
          let photo = p.photo || null;
          if (f.photoData != null) { try { photo = await storePhoto(p.photo || null, f.photoData); } catch { return toast("The photo couldn't be saved. Connect to the internet and try again.", "error"); } f.photoData = null; f.photo = photo; }
          put("people", { ...p, name, phone, color: f.color, emoji: f.emoji, photo });
          const due = { ...settings().loanDue };
          if (DATE_RE.test(f.due)) due[p.id] = f.due; else delete due[p.id];
          saveSettings({ loanDue: due });
          f.phone = phone || "";
          toast("Changes saved.");
          draw();
        } } }, "Save details"),
        h("button", { type: "button", class: "btn danger" + (armed === "delete" ? " sure" : ""), on: { click: () => {
          if (armed !== "delete") { armed = "delete"; draw(); return; }
          const items = [{ t: "people", r: { ...p, share_token: null, deleted_at: new Date().toISOString() } }, ...history.filter(e => !e.remote).map(e => ({ t: "loan_entries", r: { ...e, deleted_at: new Date().toISOString() } })), ...history.map(e => S.data.transactions.get(`ln-${e.id}`)).filter(Boolean).map(x => ({ t: "transactions", r: { ...x, deleted_at: new Date().toISOString() } }))];
          if (linkOf(p)) unlinkMember(p);
          if (p.photo) storePhoto(p.photo, "").catch(() => { });
          putMany(items); closeSheet(); toast(`${p.name} removed.`);
        } } }, armed === "delete" ? `Tap again to remove ${p.name} and their history` : "Remove person"));

      keepFocus(() => body.replaceChildren(...(mode === "share" ? [share] : mode === "edit" ? [details] : kids.filter(Boolean))));
      softTint(body, pColor(p));
    };
    draw();
    openSheet(mode === "share" ? `Share with ${p.name}` : p.name, body, null, { cls: "hold-sheet person-sheet", headBtn: mode ? null : h("button", { type: "button", class: "icon-btn close", "aria-label": "More", on: { click: () => personMenu(p) } }, icon("more")) });
    softTint(body, pColor(p));
  }

  const PHOTO_RE = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.bin$/;
  const PHOTO_URL_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
  const PHOTOS = new Map();
  function photoUrl(path) {
    if (!PHOTO_RE.test(path)) return Promise.resolve(null);
    if (PHOTOS.has(path)) return PHOTOS.get(path);
    const pr = (async () => {
      const cached = store.get("ph:" + path, null);
      if (typeof cached === "string" && PHOTO_URL_RE.test(cached)) return cached;
      if (!navigator.onLine || !VAULT.key || !S.session) return null;
      const { data, error } = await sb.storage.from("avatars").download(path);
      if (error || !data) return null;
      const obj = await openWith(VAULT.key, await data.text());
      const url = obj && typeof obj.d === "string" && PHOTO_URL_RE.test(obj.d) ? obj.d : null;
      if (url) store.set("ph:" + path, url);
      return url;
    })().catch(() => null);
    PHOTOS.set(path, pr);
    pr.then(u => { if (!u) PHOTOS.delete(path); });
    return pr;
  }
  const paintPhoto = (el, url) => { el.style.backgroundImage = url ? `url("${url}")` : ""; el.classList.toggle("ph", !!url); };
  const withPhoto = (el, p) => { if (p && typeof p.photo === "string") photoUrl(p.photo).then(u => { if (u) paintPhoto(el, u); }); return el; };
  async function squarePhoto(file) {
    if (!file || !/^image\//.test(file.type) || file.size > 25e6) return null;
    const bmp = await createImageBitmap(file);
    const side = Math.min(bmp.width, bmp.height);
    const c = document.createElement("canvas");
    c.width = c.height = 192;
    c.getContext("2d").drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, 192, 192);
    const url = c.toDataURL("image/jpeg", 0.8);
    return PHOTO_URL_RE.test(url) ? url : null;
  }
  async function storePhoto(oldPath, dataUrl) {
    let path = oldPath || null;
    if (dataUrl) {
      if (!navigator.onLine || !VAULT.key) throw new Error("offline");
      path = `${S.uid}/${newId()}.bin`;
      const enc = await sealWith(VAULT.key, { d: dataUrl });
      const { error } = await sb.storage.from("avatars").upload(path, new Blob([enc], { type: "text/plain" }), { contentType: "text/plain", upsert: false });
      if (error) throw error;
      store.set("ph:" + path, dataUrl);
      PHOTOS.set(path, Promise.resolve(dataUrl));
    } else if (dataUrl === "") path = null;
    if (oldPath && oldPath !== path && PHOTO_RE.test(oldPath) && oldPath.startsWith(S.uid + "/")) sb.storage.from("avatars").remove([oldPath]).catch(() => { });
    return path;
  }
  function lookPicker(f, onChange) {
    const pressed = (wrap, btn) => { for (const b of wrap.children) if (b.tagName === "BUTTON") b.setAttribute("aria-pressed", String(b === btn)); };
    const hasPhoto = () => f.photoData ? true : f.photoData === "" ? false : !!f.photo;
    const colors = h("div", { class: "np-colors", role: "group", "aria-label": tr("Color") }, COLORS.map((c, i) => h("button", { type: "button", class: "np-dot", style: { "--c": c }, "aria-label": `${tr("Color")} ${i + 1}`, "aria-pressed": String(i === f.color), on: { click: e => { f.color = i; pressed(colors, e.currentTarget); onChange("color"); } } })));
    const dropPhoto = () => { if (hasPhoto()) f.photoData = ""; };
    const photoBtn = h("button", { type: "button", class: "np-mark photo", "aria-label": tr("Photo"), "aria-pressed": String(hasPhoto()), on: { click: () => fileIn.click() } }, icon("cam", "ico sm"));
    const fileIn = h("input", { type: "file", accept: "image/*", hidden: true, on: { change: async e => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file) return;
      const url = await squarePhoto(file).catch(() => null);
      if (!url) return toast("That photo couldn't be used. Try another one.", "error");
      f.photoData = url;
      pressed(marks, photoBtn);
      paintPhoto(photoBtn, url);
      onChange("photo");
    } } });
    const marks = h("div", { class: "np-marks", role: "group", "aria-label": tr("Avatar") }, photoBtn, fileIn,
      h("button", { type: "button", class: "np-mark letter", "aria-label": tr("First letter"), "aria-pressed": String(!f.emoji && !hasPhoto()), on: { click: e => { f.emoji = null; dropPhoto(); paintPhoto(photoBtn, null); pressed(marks, e.currentTarget); onChange("emoji"); } } }, "Aa"),
      P_EMOJI.map(m => h("button", { type: "button", class: "np-mark", "aria-label": m, "aria-pressed": String(f.emoji === m && !hasPhoto()), on: { click: e => { f.emoji = m; dropPhoto(); paintPhoto(photoBtn, null); pressed(marks, e.currentTarget); onChange("emoji"); } } }, document.createTextNode(m))));
    if (f.photoData) paintPhoto(photoBtn, f.photoData); else if (f.photo && f.photoData !== "") photoUrl(f.photo).then(u => { if (u && f.photoData !== "") paintPhoto(photoBtn, u); });
    return [colors, marks];
  }

  const heroRow = (ic, color, label, ctl, hint, tag) => h(tag || "label", { class: "hrow" }, h("i", { class: "hrow-ic", style: { background: color } }, icon(ic, "ico sm")), h("span", { class: "hrow-main" }, h("span", { class: "hrow-l" }, label), hint ? h("small", null, hint) : null), ctl);
  const heroTint = (sheet, c) => { if (!sheet) return; sheet.style.setProperty("--h1", c); sheet.style.setProperty("--h2", `color-mix(in srgb, ${c} 68%, #000)`); sheet.style.setProperty("--h3", `color-mix(in srgb, ${c} 42%, #000)`); sheet.style.setProperty("--hg", `color-mix(in srgb, ${c} 45%, #fff)`); };
  const softTint = (el, c) => heroTint(el.closest(".sheet"), `color-mix(in srgb, ${c} 86%, #000)`);
  function newPersonSheet() {
    const next = Math.max(-1, ...rows("people").map(r => r.sort || 0)) + 1;
    const f = { name: "", direction: "owes_me", currency: mainCur(), amount: "", note: "", phone: "", email: "", color: next % COLORS.length || 1, emoji: null, photo: null, photoData: null };
    const body = h("form", { class: "form np hold-form", novalidate: true });
    const err = h("p", { class: "form-err", role: "alert" });
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bump = el => { if (reduce) return; el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); };
    const cAva = h("span", { class: "sp-ava np-ava" });
    const cName = h("span", { class: "hhero-sub" });
    const cAmt = h("strong", { class: "hhero-big num" });
    const cSt = h("span", { class: "hhero-pill" });
    const card = h("div", { class: "hhead np-hero", "aria-hidden": "true" }, h("span", { class: "np-ring" }, cAva), h("div", { class: "hhero" }, cName, cAmt, cSt));
    const amt = () => { const v = f.amount.trim() ? parseAmt(f.amount) : 0; return v && v > 0 ? v : 0; };
    const paint = () => {
      const name = f.name.trim();
      card.style.setProperty("--c", COLORS[f.color]);
      heroTint(body.closest(".sheet"), COLORS[f.color]);
      cAva.textContent = f.emoji || (name ? name.charAt(0).toUpperCase() : "?");
      paintPhoto(cAva, f.photoData || null);
      cName.textContent = name || tr("Their name");
      const v = amt();
      cAmt.textContent = v ? fmt(v, f.currency, { show: true }) : fmt(0, f.currency, { whole: true, show: true });
      cSt.textContent = tr(!v ? "Nothing yet" : f.direction === "owes_me" ? "To collect" : "To repay");
      submit.replaceChildren(document.createTextNode(name ? `${tr("Add")} ${name}` : tr("Add person")));
    };
    const [colors, marks] = lookPicker(f, which => { paint(); bump(which === "color" ? card : cAva); });
    const dirBox = h("div", { class: "seg-row", role: "group", "aria-label": tr("Direction") });
    const drawDir = () => dirBox.replaceChildren(...[["owes_me", "They owe me"], ["i_owe", "I owe them"]].map(([k, l]) => h("button", { type: "button", class: "chip-btn" + (f.direction === k ? " on" : ""), "aria-pressed": String(f.direction === k), on: { click: () => { if (f.direction === k) return; f.direction = k; drawDir(); paint(); bump(card); } } }, l)));
    const curSel = h("select", { id: "f-ncur", "aria-label": tr("Currency"), on: { change: e => { f.currency = e.target.value; paint(); } } }, [...new Set([...usedCurrencies(), ...Object.keys(CURRENCIES)])].map(c => h("option", { value: c, selected: c === f.currency }, c)));
    drawDir();
    const submit = h("button", { type: "submit", class: "btn np-go" });
    body.append(
      card,
      dirBox,
      h("div", { class: "hcard" },
        heroRow("user", "#3b74d0", "Name", h("input", { id: "f-nname", class: "hrow-in np-input", maxlength: "40", autocomplete: "off", enterkeyhint: "next", placeholder: tr("Their name"), on: { input: e => { const was = !f.name.trim(); f.name = e.target.value; paint(); if (was && f.name.trim()) bump(card); } } })),
        heroRow("coin", "#12b886", "Amount owed now", h("span", { class: "hrow-ctl" }, h("input", { id: "f-namt", class: "hrow-in num", inputmode: "decimal", autocomplete: "off", placeholder: "0", "aria-label": tr("Amount owed now"), on: { input: e => { f.amount = e.target.value; paint(); } } }), curSel)),
        heroRow("note", "#e8892b", "What for", h("input", { id: "f-nnote", class: "hrow-in", maxlength: "200", autocomplete: "off", placeholder: tr("optional"), on: { input: e => { f.note = e.target.value; } } }))),
      h("div", { class: "hcard np-look" }, h("span", { class: "hlabel" }, "Look"), colors, marks),
      h("details", { class: "hcard np-more" }, h("summary", null, "WhatsApp and email (optional)"),
        heroRow("phone", "#1c9f55", "WhatsApp", h("input", { id: "f-nphone", class: "hrow-in", type: "tel", autocomplete: "off", placeholder: "70 123 456", on: { input: e => { f.phone = e.target.value; } } })),
        heroRow("mail", "#7a5cd6", "Email", h("input", { id: "f-nemail", class: "hrow-in", type: "email", inputmode: "email", autocomplete: "off", autocapitalize: "none", placeholder: "name@example.com", on: { input: e => { f.email = e.target.value; } } }), "If you add it, they get a request to share this loan with you in their app.")),
      err, h("div", { class: "np-dock" }, submit));
    paint();
    body.addEventListener("submit", async ev => {
      ev.preventDefault();
      const name = f.name.trim().replace(/\s+/g, " ");
      if (!name || name.length > 40) { fail(err, "Enter a name."); return; }
      if (rows("people").some(p => p.name.toLowerCase() === name.toLowerCase())) { fail(err, `${name} is already on your list.`); return; }
      const start = f.amount.trim() ? parseAmt(f.amount) : 0;
      if (start === null) { fail(err, "Enter the amount as a number, like 2000."); return; }
      const phone = f.phone.trim() ? cleanPhone(f.phone) : null;
      if (phone && !PHONE_RE.test(phone)) { fail(err, "Enter the number with its country code, like +44 7700 900123."); return; }
      const email = f.email.trim().toLowerCase();
      if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { fail(err, "Enter a valid email, or leave it empty."); return; }
      let photo = null;
      if (f.photoData) { try { photo = await storePhoto(null, f.photoData); } catch { fail(err, "The photo couldn't be saved. Connect to the internet, or remove the photo."); return; } }
      const person = { id: newId(), name, direction: f.direction, currency: f.currency, phone, share_token: null, sort: next, color: f.color, emoji: f.emoji, photo };
      const items = [{ t: "people", r: person }];
      if (start) items.push({ t: "loan_entries", r: { id: newId(), person_id: person.id, amount: roundCur(start, f.currency), note: f.note.trim().slice(0, 200) || "Starting balance", occurred_on: today(), created_at: new Date().toISOString() } });
      putMany(items);
      if (email && navigator.onLine) { closeSheet(); toast("Sending the request…"); personToGroup(S.data.people.get(person.id), email); return; }
      personSheet(S.data.people.get(person.id));
    });
    openSheet("New person", body, null, { cls: "hold-sheet" });
    heroTint(body.closest(".sheet"), COLORS[f.color]);
  }

  async function renderShared(token) {
    shell = null;
    const box = h("div", { class: "auth-box" }, h("p", { class: "hint" }, "Loading your balance…"));
    root.replaceChildren(h("div", { class: "auth" }, box));
    const fail = text => box.replaceChildren(h("img", { class: "auth-mark", src: "icons/icon-192-r.png", alt: "" }), h("h1", null, "Can't open this page"), h("p", null, text));
    const [tok, skey] = String(token).split(".");
    token = tok;
    if (!TOKEN_RE.test(token) || !/^[A-Za-z0-9_-]{43}$/.test(skey || "")) return fail("This link is from an older version or isn't complete. Ask for a new one.");
    let data = null;
    try {
      const res = await sb.rpc("shared_ledger", { p_token: token });
      if (res.error) return fail("Couldn't load your balance. Check your connection and reload.");
      data = res.data;
    } catch { return fail("Couldn't load your balance. Check your connection and reload."); }
    if (!data || typeof data !== "object" || !data.person) return fail("This link doesn't work anymore. Ask for a new one.");
    try {
      const key = await aesKey(unb64(fromUrl(skey)));
      const person = await openWith(key, data.person);
      const entries = [];
      for (const item of Array.isArray(data.history) ? data.history : []) { try { entries.push(await openWith(key, item)); } catch { } }
      data = { ...person, history: entries, balance: entries.reduce((t, e) => t + (Number(e.amount) || 0), 0) };
    } catch { return fail("This link doesn't work anymore. Ask for a new one."); }
    const cur = CUR_RE.test(String(data.currency)) ? data.currency : "USD";
    const balance = Number(data.balance) || 0;
    const from = typeof data.from === "string" && data.from.trim() ? data.from.trim().slice(0, 40) : "";
    const viewerOwes = (data.direction === "owes_me") === (balance > 0);
    const label = balance === 0 ? "You're all settled" : viewerOwes ? (from ? `You owe ${from}` : "You owe") : (from ? `${from} owes you` : "You're owed");
    const history = Array.isArray(data.history) ? data.history : [];
    const list = h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, "History")));
    for (const e of history) {
      const v = Number(e.amount) || 0;
      const ownerGave = (data.direction === "owes_me") === (v > 0);
      const kind = ownerGave ? "You got" : "You gave";
      list.append(h("div", { class: "row" },
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, typeof e.note === "string" && e.note ? e.note : kind), h("span", { class: "row-sub" }, `${kind} · ${DATE_RE.test(String(e.date)) ? dayLabel(e.date) : ""}`)),
        h("span", { class: "row-end" + (v < 0 ? " neg" : " pos") }, (v > 0 ? "+" : "−") + fmt(Math.abs(v), cur, { show: true }))));
    }
    if (!history.length) list.append(h("p", { class: "empty" }, "No history yet."));
    box.className = "auth-box";
    box.replaceChildren(
      h("section", { class: "hero" },
        h("p", { class: "hero-label" }, `Hi ${String(data.name || "").slice(0, 40)}`),
        h("p", { class: "hero-total num" }, fmt(Math.abs(balance), cur, { show: true })),
        h("p", { class: "hero-sub" }, label)),
      list,
      h("p", { class: "hint", style: { textAlign: "center" } }, "Only people with this link can see this page."));
    document.title = "Your balance";
    let session = null;
    try { session = (await sb.auth.getSession()).data.session; } catch { session = null; }
    const join = () => {
      try { localStorage.setItem("wallet:joinLink", JSON.stringify({ link: `${token}.${skey}` })); } catch { }
      location.hash = "";
      location.reload();
    };
    box.append(h("section", { class: "card join-card" },
      h("h2", null, session ? "Add it to your wallet" : "Use BudgetSplit?"),
      h("p", { class: "hint" }, session ? `See this loan in your own app${from ? ` next to your other entries. You and ${from}` : ". You both"} see the same history and get notified when something changes.` : "Sign in to BudgetSplit to keep this loan in your own app and get notified when it changes."),
      h("button", { type: "button", class: "btn", on: { click: join } }, session ? "Add to my wallet" : "Sign in and add it")));
  }

  const ADMIN = { allowed: null, data: null, loading: false, error: null };

  const CLAUDE = { sig: "", busy: false };
  const claudeOn = () => ADMIN.allowed && settings().claudeShare === true;
  function claudeSnapshot() {
    const since = ymd(new Date(Date.now() - 366 * 864e5));
    const bal = balances();
    const lb = loanBalances();
    const accName = id => { const a = acc(id); return a ? a.name : null; };
    const catName = id => { const c = cat(id); return c ? c.name : null; };
    const st = settings();
    const months = [];
    for (let k = 11; k >= 0; k--) {
      const m = shiftMonth(today().slice(0, 7), -k);
      const ms = asCalendar(() => monthStats(m));
      months.push({ month: m, spent: Math.round(ms.spent * 100) / 100, came_in: Math.round(ms.income * 100) / 100, invested: Math.round((ms.invested || 0) * 100) / 100, by_category: Object.fromEntries([...ms.byCat].map(([id, v]) => [catName(id) || "Uncategorized", Math.round(v * 100) / 100])) });
    }
    const pp = payPeriods();
    return {
      app_version: VERSION,
      pay_periods: pp ? pp.list.slice(-12).map(p => { const ms = monthStats(p.k); return { from: p.start, to: p.end, spent: Math.round(ms.spent * 100) / 100, came_in: Math.round(ms.income * 100) / 100, invested: Math.round((ms.invested || 0) * 100) / 100, by_category: Object.fromEntries([...ms.byCat].map(([id, v]) => [catName(id) || "Uncategorized", Math.round(v * 100) / 100])) }; }) : undefined,
      main_currency: mainCur(),
      rates_per_usd: st.rates,
      amounts_in: "each item's own currency; month totals in main_currency",
      accounts: rows("accounts").sort(bySort).map(a => ({ name: a.name, kind: a.kind, currency: a.currency, balance: roundCur(bal.get(a.id) || 0, a.currency), archived: !!a.archived })),
      months,
      entries: rows("transactions").filter(x => x.occurred_on >= since).sort(byRecent).slice(0, 6000).map(x => ({ date: x.occurred_on, kind: x.kind, amount: Number(x.amount), currency: x.currency, account: accName(x.account_id), to_account: x.to_account_id ? accName(x.to_account_id) : undefined, to_amount: x.to_amount != null ? Number(x.to_amount) : undefined, category: catName(x.category_id) || undefined, subcategory: (subOf(x) || {}).name, note: x.note || undefined, monthly: x.rule_id ? true : undefined })),
      categories: rows("categories").sort(bySort).map(c => ({ name: c.name, kind: c.kind, group: c.bucket ? groupInfo(c.bucket).name : undefined, budget: Number(c.budget) > 0 ? Number(c.budget) : undefined, subcategories: subsOf(c).length ? subsOf(c).map(o => o.name) : undefined })),
      plan: { groups: planGroups().map(g => ({ name: g.name, percent: g.pct, saving: !!g.save })), income_mode: st.incomeMode, monthly_income: fixedIncome(today().slice(0, 7)) || undefined },
      repeating: rows("rules").map(r => ({ kind: r.kind, amount: Number(r.amount), currency: r.currency, account: accName(r.account_id), category: catName(r.category_id) || undefined, note: r.note || undefined, day: r.day, next: r.next_on, active: r.active !== false })),
      people: rows("people").map(p => ({ name: p.name, currency: p.currency, owes_you: roundCur(netMine(p, lb.get(p.id) || 0), p.currency), loans: loanRows().filter(e => e.person_id === p.id && e.occurred_on >= since).map(e => ({ date: e.occurred_on, you_gave: roundCur(netMine(p, Number(e.amount)), p.currency), note: e.note || undefined })) })),
      investments: holdings().map(x => { const v = holdUSD(x); return { name: holdTitle(x), type: x.type, quantity: x.type === "other" ? undefined : x.qty, unit: x.type === "gold" || x.type === "silver" ? x.unit : undefined, karat: x.type === "gold" ? x.karat : undefined, pieces: x.pcs || undefined, brand: x.brand || undefined, bought: x.bought || undefined, paid: x.cost || undefined, paid_currency: x.cost ? x.costCur || mainCur() : undefined, worth_usd: v != null ? Math.round(v * 100) / 100 : undefined, paid_from: x.from ? accName(x.from) || undefined : undefined }; })
    };
  }
  async function pushClaude() {
    if (CLAUDE.busy || !ADMIN.allowed || !S.session || !navigator.onLine) return;
    CLAUDE.busy = true;
    try {
      if (!claudeOn()) {
        if (store.get("claudeDel", false)) { const { error } = await sb.from("claude_snapshot").delete().eq("user_id", S.uid); if (!error) store.set("claudeDel", false); }
        return;
      }
      const data = claudeSnapshot();
      const sig = JSON.stringify(data);
      if (sig === CLAUDE.sig || sig.length > 3.8e6) return;
      const { error } = await sb.from("claude_snapshot").upsert({ user_id: S.uid, data, updated_at: new Date().toISOString() });
      if (!error) CLAUDE.sig = sig;
    } catch { } finally { CLAUDE.busy = false; }
  }
  async function setClaudeShare(on) {
    if (!navigator.onLine) return toast("Connect to the internet to change this.", "error");
    saveSettings({ claudeShare: on });
    CLAUDE.sig = "";
    if (on) { store.set("claudeDel", false); await pushClaude(); return toast("Claude can now read your data."); }
    store.set("claudeDel", true);
    await pushClaude();
    toast(store.get("claudeDel", false) ? "Turned off. The copy is deleted next time you're online." : "Turned off. Claude's copy is deleted.");
  }

  async function checkAdmin() {
    if (ADMIN.checking || !sb || !S.session) return;
    ADMIN.checking = true;
    try { const { data } = await sb.rpc("is_admin"); ADMIN.allowed = data === true; } catch { ADMIN.allowed = false; }
    ADMIN.checking = false;
    if (ADMIN.allowed) { mailRelease(); pushClaude(); }
    if (S.view === "settings" && ADMIN.allowed) render();
  }

  const vnum = v => String(v).split(".").reduce((t, x) => t * 1000 + (Number(x) || 0), 0);
  async function mailRelease() {
    const last = storedSettings().releaseMailed;
    if (last === VERSION || !navigator.onLine) return;
    const notes = [...CHANGES, ...ADMIN_CHANGES].sort((p, q) => vnum(q.v) - vnum(p.v)).filter(c => vnum(c.v) <= vnum(VERSION) && (!last || vnum(c.v) > vnum(last))).slice(0, last ? 12 : 1)
      .map(c => ({ v: c.v, items: c.items.map(([, title, text]) => ({ title, text })) }));
    if (!notes.length) return saveSettings({ releaseMailed: VERSION });
    try {
      const { data } = await sb.functions.invoke("send-invite", { body: { action: "release", version: VERSION, notes } });
      if (data && (data.emailed || data.already)) saveSettings({ releaseMailed: VERSION });
    } catch { }
  }

  async function adminCall(action, extra = {}) {
    const res = await sb.functions.invoke("admin", { body: { action, ...extra } });
    if (!res.error) return res.data;
    let msg = "The admin server didn't answer. Check your connection.";
    try { const r = res.error.context; if (r && typeof r.json === "function") { const j = await r.json(); if (j && j.error) msg = j.error; } } catch { }
    throw new Error(msg);
  }

  function notifySheet(u, preset) {
    const f = { title: preset ? preset.title : "", body: preset ? preset.body : "" };
    const err = h("p", { class: "form-err", role: "alert" });
    const reach = u ? (u.stats && u.stats.reminders) || 0 : (ADMIN.data && ADMIN.data.totals && ADMIN.data.totals.reminders_on) || 0;
    let busy = false;
    const btn = h("button", { type: "submit", class: "btn", form: "nt-form" }, u ? "Send to this user" : "Send to everyone");
    const body = h("form", { class: "form", id: "nt-form", novalidate: true },
      h("p", { class: "hint" }, u ? `Goes to ${u.email || "this user"} on every device where they turned on notifications.` : "Goes to every user who turned on notifications in the app."),
      h("p", { class: "hint" }, (reach ? `${reach} ${reach === 1 ? "device gets" : "devices get"} an alert right away.` : "No devices have notifications turned on, so nobody gets an alert.") + " " + (u ? "It also appears in their inbox in the app." : "It also appears in every user's inbox in the app.")),
      h("label", { class: "field" }, h("span", null, "Title"), h("input", { id: "nt-title", class: "input", maxlength: "60", autocomplete: "off", value: f.title, placeholder: "e.g. New in BudgetSplit", on: { input: e => { f.title = e.target.value; err.textContent = ""; e.target.classList.remove("invalid"); } } })),
      h("label", { class: "field" }, h("span", null, "Message"), h("textarea", { id: "nt-body", class: "input", maxlength: "180", rows: "3", value: f.body, placeholder: "Keep it short. Up to 180 characters.", on: { input: e => { f.body = e.target.value; err.textContent = ""; e.target.classList.remove("invalid"); } } })),
      err);
    body.addEventListener("submit", async ev => {
      ev.preventDefault();
      if (busy) return;
      if (!f.title.trim()) return fail(err, "Write a title.", document.getElementById("nt-title"));
      if (!f.body.trim()) return fail(err, "Write a message.", document.getElementById("nt-body"));
      if (!navigator.onLine) return fail(err, "Connect to the internet to send.");
      busy = true; btn.disabled = true; btn.textContent = tr("Sending…");
      let res = null;
      try { res = await sb.functions.invoke("send-reminder", { body: { action: "broadcast", title: f.title.trim(), body: f.body.trim(), user_id: u ? u.id : null } }); } catch { res = { error: true }; }
      busy = false; btn.disabled = false; btn.textContent = tr(u ? "Send to this user" : "Send to everyone");
      if (res.error || !res.data) return fail(err, "Couldn't send. Check your connection and try again.");
      const d = res.data;
      closeSheet();
      loadInbox(true);
      const inbox = d.saved ? (u ? " It's also in their inbox in the app." : " It's also in everyone's inbox in the app.") : "";
      if (!d.devices) return toast(d.saved ? (u ? "Saved to their inbox. They haven't turned on notifications, so no alert was sent." : "Saved to everyone's inbox. Nobody has notifications turned on, so no alert was sent.") : (u ? "This user hasn't turned on notifications, so nothing was sent." : "Nobody has notifications turned on yet."), d.saved ? undefined : "error");
      toast((d.sent === d.devices ? `Sent to ${d.sent} ${d.sent === 1 ? "device" : "devices"}.` : `Sent to ${d.sent} of ${d.devices} devices. The others may have turned notifications off.`) + inbox);
    });
    toneSheet("#5f7085", u ? "Notify this user" : "Notify everyone", body, btn);
  }

  const USAGE = { data: null, error: false, busy: false };
  async function loadUsage() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const { data, error } = await sb.rpc("admin_usage", { p_days: 30, p_tz: tz });
      USAGE.error = !!error; if (!error) USAGE.data = data;
    } catch { USAGE.error = true; }
  }
  const DEVICE_NAMES = { iphone: "iPhone", ipad: "iPad", android: "Android", mac: "Mac", windows: "Windows", linux: "Linux", other: "Other" };
  const SCREENS = { home: "Home", activity: "Activity", insights: "Insights", people: "Shared", settings: "Settings", plan: "Plan", admin: "Admin" };
  const THINGS = { expense: "an expense", income: "income", transfer: "a transfer", loan_out: "money lent", loan_in: "money borrowed", entry: "an entry", person: "a person", loan: "a loan entry", account: "an account", category: "a category", repeat: "a repeating entry" };
  function featureLabel(e, d) {
    if (e === "view") return `Opened ${SCREENS[d] || d}`;
    if (e === "add") return `Added ${THINGS[d] || d}`;
    if (e === "edit") return `Edited ${THINGS[d] || d}`;
    if (e === "delete") return `Deleted ${THINGS[d] || d}`;
    if (e === "tour") return `Watched the ${SCREENS[d] || ""} tour`.replace("  ", " ");
    if (e === "goal") return d === "new" ? "Created a savings goal" : d === "nudge" ? "Saw the payday savings nudge" : d === "nudge_later" ? "Skipped the payday savings nudge" : "Opened a savings goal";
    return { help: "Opened help", inbox: "Read notifications", budgets: "Checked budgets", whatsapp: d === "link" ? "Sent a share link on WhatsApp" : "Sent a WhatsApp reminder" }[e] || [e, d].filter(Boolean).join(" · ");
  }
  const emailOf = id => { const u = ADMIN.data && ADMIN.data.users.find(x => x.id === id); return u ? u.email || "No email" : "Deleted user"; };

  function usageCard() {
    const card = h("section", { class: "card flush usage" }, h("div", { class: "card-head" }, h("h2", null, "Usage, last 30 days")));
    const u = USAGE.data;
    if (!u) { card.append(h("p", { class: "empty" }, USAGE.error ? "Run supabase/usage.sql in the Supabase SQL editor once." : "Loading…")); return card; }
    const a = u.active || {};
    card.append(h("div", { class: "tiles four" },
      h("div", { class: "tile" }, h("small", null, "Active today"), h("strong", null, String(a.today ?? 0))),
      h("div", { class: "tile" }, h("small", null, "This week"), h("strong", null, String(a.week ?? 0))),
      h("div", { class: "tile" }, h("small", null, "This month"), h("strong", null, String(a.month ?? 0))),
      h("div", { class: "tile" }, h("small", null, "Opens today"), h("strong", null, String(u.opens_today ?? 0)))));
    const byDay = new Map((u.days || []).map(d => [d.day, d]));
    const days = [];
    for (let i = 13; i >= 0; i--) { const d = ymd(new Date(Date.now() - i * 864e5)); days.push({ day: d, opens: byDay.get(d)?.opens || 0, users: byDay.get(d)?.users || 0 }); }
    const max = Math.max(1, ...days.map(d => d.opens));
    card.append(h("div", { class: "usage-chart", role: "img", "aria-label": tr("App opens, last 14 days") },
      days.map(d => h("div", { class: "uc-col", title: `${d.day}: ${d.opens} opens, ${d.users} people` },
        h("span", { class: "uc-n num" }, d.opens ? String(d.opens) : ""),
        h("span", { class: "uc-bar", style: { height: Math.max(3, d.opens / max * 100) + "%" } }),
        h("small", null, String(Number(d.day.slice(8))))))));
    card.append(h("p", { class: "hint usage-cap" }, "App opens per day, last 14 days"));
    const devs = Object.entries(u.devices || {}).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${DEVICE_NAMES[k] || k} ${n}`).join(" · ");
    if (devs) card.append(h("p", { class: "hint usage-cap" }, `People by device: ${devs}`));
    const on = !!u.alert_opens;
    card.append(h("div", { class: "row" }, h("span", { class: "dot " + (on ? "gold" : "neutral") }, icon("bell", "ico sm")),
      h("span", { class: "row-main" }, h("span", { class: "row-title" }, "Alert me when someone opens the app"), h("span", { class: "row-sub wrap" }, "At most once every 30 minutes per person. Needs notifications on for this device.")),
      h("button", { type: "button", class: "switch", role: "switch", "aria-checked": String(on), "aria-label": "Alert me when someone opens the app", disabled: USAGE.busy, on: { click: async () => {
        USAGE.busy = true; render();
        try { const { data, error } = await sb.rpc("admin_set_open_alerts", { p_on: !on }); if (error) throw error; u.alert_opens = !!data; toast(data ? "You'll get a notification when someone opens the app." : "Open alerts turned off."); }
        catch { toast("Couldn't change that. Try again.", "error"); }
        USAGE.busy = false; render();
      } } }, h("span", { class: "knob" }))));
    const top = (u.top || []).slice(0, 10);
    const topMax = Math.max(1, ...top.map(t => t.n));
    card.append(h("div", { class: "card-head sub" }, h("h3", null, "Most used")));
    card.append(top.length ? h("div", { class: "usage-top" }, top.map(t => h("div", { class: "ut-row" },
      h("div", { class: "ut-line" }, h("span", null, featureLabel(t.event, t.detail)), h("span", { class: "num" }, `${t.n} · ${t.users} ${t.users === 1 ? "person" : "people"}`)),
      h("div", { class: "bar" }, h("span", { style: { width: (t.n / topMax * 100) + "%" } })))))
      : h("p", { class: "empty" }, "Nothing yet. Usage appears as people use the app."));
    const recent = (u.recent || []).slice(0, 10);
    card.append(h("div", { class: "card-head sub" }, h("h3", null, "Recently opened")));
    card.append(recent.length ? h("div", null, recent.map(r => h("div", { class: "row" },
      h("span", { class: "dot neutral" }, emailOf(r.user_id).charAt(0).toUpperCase()),
      h("span", { class: "row-main" }, h("span", { class: "row-title" }, emailOf(r.user_id)), h("span", { class: "row-sub" }, [DEVICE_NAMES[r.device] || null, r.standalone ? "Home Screen app" : r.standalone === false ? "Browser" : null, r.version ? `v${r.version}` : null].filter(Boolean).join(" · "))),
      h("span", { class: "row-end muted" }, ago(r.at)))))
      : h("p", { class: "empty" }, "No opens recorded yet."));
    return card;
  }

  async function loadAdmin() {
    if (ADMIN.loading) return;
    ADMIN.loading = true; ADMIN.error = null;
    if (S.view === "admin") render();
    try { [ADMIN.data] = await Promise.all([adminCall("overview"), loadUsage(), loadInsights(), loadErrors()]); } catch (e) { ADMIN.error = e.message; }
    ADMIN.loading = false;
    if (S.view === "admin") render();
  }

  const ERRS = { data: null, error: false, show: "open" };
  async function loadErrors() {
    try { const { data, error } = await sb.rpc("admin_errors", { p_days: 90 }); ERRS.error = !!error; if (!error) ERRS.data = data || []; } catch { ERRS.error = true; }
  }
  const ERR_KINDS = { crash: "Crash", promise: "Unhandled error", sync_up: "Sync upload failed", sync_down: "Sync download failed", gio: "Gio failed" };
  function errorsCard() {
    const all = ERRS.data || [], open = all.filter(e => !e.fixed), list = ERRS.show === "fixed" ? all.filter(e => e.fixed) : open;
    const card = h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, `${ERRS.show === "fixed" ? "Fixed" : "Open"} errors (${list.length})`),
      h("button", { type: "button", class: "link-btn", on: { click: () => { ERRS.show = ERRS.show === "fixed" ? "open" : "fixed"; render(); } } }, ERRS.show === "fixed" ? `Open (${open.length})` : `Fixed (${all.length - open.length})`)));
    if (!ERRS.data) { card.append(h("p", { class: "empty" }, ERRS.error ? "Errors couldn't load. Tap Refresh." : "Loading…")); return card; }
    if (!list.length) { card.append(h("p", { class: "empty" }, ERRS.show === "fixed" ? "Nothing marked fixed yet." : "No open errors. 👍")); return card; }
    list.forEach(e => card.append(h("div", { class: "adm-err" + (e.fixed ? " fixed" : "") },
      h("div", { class: "adm-err-top" }, h("span", { class: "dot " + (e.fixed ? "good" : "bad") }, icon(e.fixed ? "check" : "warn", "ico sm")), h("b", null, ERR_KINDS[e.kind] || e.kind), h("small", null, ago(e.last))),
      h("code", { class: "adm-err-msg" }, e.message),
      h("small", { class: "adm-err-meta" }, [`${e.count}× · ${e.users} ${e.users === 1 ? "person" : "people"}`, (e.devices || []).map(x => DEVICE_NAMES[x] || x).join(", "), e.view ? SCREENS[e.view] || e.view : "", `v${e.version}`, e.fixed ? `fixed ${ago(e.fixed_at)}` : `first ${ago(e.first)}`].filter(Boolean).join(" · ")),
      e.source ? h("small", { class: "adm-err-src" }, e.source) : null,
      e.fixed ? null : h("button", { type: "button", class: "link-btn", on: { click: async ev => { ev.currentTarget.disabled = true; const { error } = await sb.rpc("admin_error_fix", { p_kind: e.kind, p_message: e.message }); if (error) return toast("Couldn't mark it fixed."); e.fixed = true; e.fixed_at = new Date().toISOString(); render(); } } }, "Mark fixed"))));
    return card;
  }
  const INSIGHTS = { data: null, error: false };
  async function loadInsights() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const { data, error } = await sb.rpc("admin_insights", { p_tz: tz });
      INSIGHTS.error = !!error; if (!error) INSIGHTS.data = data;
    } catch { INSIGHTS.error = true; }
  }
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  function bars(list, opts = {}) {
    const max = Math.max(1, ...list.map(x => x.n));
    return h("div", { class: "ibars" + (opts.tall ? " tall" : "") }, list.map(x => h("div", { class: "ibar", title: `${x.label}: ${x.n}` },
      h("span", { class: "ibar-fill" + (x.hot ? " hot" : ""), style: { height: `${Math.max(x.n ? 6 : 0, Math.round(x.n / max * 100))}%` } }),
      opts.labels ? h("small", null, x.short ?? "") : null)));
  }
  function hbar(label, n, total, sub) {
    return h("div", { class: "hbar" }, h("div", { class: "hbar-top" }, h("span", null, label), h("span", { class: "num" }, sub ?? `${n} · ${pct(n, total)}%`)),
      h("div", { class: "hbar-track" }, h("span", { style: { width: `${pct(n, total)}%` } })));
  }
  function insightsCards() {
    const d = INSIGHTS.data;
    if (!d) return [h("p", { class: "hint" }, INSIGHTS.error ? "Insights couldn't load. Tap Refresh." : "Loading insights…")];
    const days30 = Array.from({ length: 30 }, (_, i) => ymd(new Date(Date.now() - (29 - i) * 864e5)));
    const byDay = (arr, k = "n") => { const m = new Map((arr || []).map(x => [x.day, x[k]])); return days30.map((day, i) => ({ label: day, n: m.get(day) || 0, short: i % 7 === 0 ? day.slice(8) : "", hot: day === today() })); };
    const f = d.funnel || {}, r = d.retention || {}, ad = d.adoption || {}, g = d.groups || {};
    const users = f.signed_up || 0;
    const cards = [];
    cards.push(h("section", { class: "card icard" }, h("div", { class: "card-head" }, h("h2", null, "Growth")),
      h("p", { class: "hint" }, `${(d.signups || []).reduce((t, x) => t + x.n, 0)} new accounts in the last 30 days`), bars(byDay(d.signups), { labels: true }),
      h("h3", null, "From sign-up to habit"),
      hbar("Signed up", f.signed_up || 0, users), hbar("Opened the app", f.opened || 0, users), hbar("Added a first entry", f.first_entry || 0, users),
      hbar("10+ entries", f.ten_entries || 0, users), hbar("50+ entries", f.fifty_entries || 0, users)));
    cards.push(h("section", { class: "card icard" }, h("div", { class: "card-head" }, h("h2", null, "Do people come back?")),
      h("div", { class: "facts" },
        h("div", { class: "fact" }, h("small", null, "Back the next day"), h("strong", { class: "num" }, `${pct(r.day1 || 0, r.day1_cohort || 0)}%`), h("small", null, `${r.day1 || 0} of ${r.day1_cohort || 0}`)),
        h("div", { class: "fact" }, h("small", null, "Active this week"), h("strong", { class: "num" }, `${pct(r.week_back || 0, r.week_cohort || 0)}%`), h("small", null, `${r.week_back || 0} of ${r.week_cohort || 0} older users`)))));
    const hours = Array.from({ length: 24 }, (_, i) => ({ label: `${i}:00`, n: Number((d.hours || {})[i] || 0), short: i % 6 === 0 ? String(i) : "" }));
    const peak = hours.reduce((a, b) => b.n > a.n ? b : a, hours[0]);
    const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const wds = WD.map((w, i) => ({ label: w, n: Number((d.weekdays || {})[i + 1] || 0), short: w.slice(0, 2) }));
    cards.push(h("section", { class: "card icard" }, h("div", { class: "card-head" }, h("h2", null, "When people open the app")),
      h("p", { class: "hint" }, peak.n ? `Busiest around ${peak.label}. Good time for announcements.` : "Not enough data yet."),
      bars(hours.map(x => ({ ...x, hot: x === peak && x.n > 0 })), { labels: true }), bars(wds, { labels: true })));
    const kinds = d.kinds || {};
    const KN = { expense: "Expenses", income: "Income", transfer: "Transfers", loan_out: "Money lent / paid", loan_in: "Money received back / borrowed" };
    const ktotal = Object.values(kinds).reduce((a, b) => a + Number(b), 0);
    cards.push(h("section", { class: "card icard" }, h("div", { class: "card-head" }, h("h2", null, "Entries added")),
      h("p", { class: "hint" }, `${ktotal} entries in 30 days`), bars(byDay(d.entries), { labels: true }),
      ...Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => hbar(KN[k] || k, Number(n), ktotal))));
    const FEAT = [["reminders", "Daily reminder on"], ["installed", "Installed on Home Screen"], ["loans", "Loans with people"], ["groups", "Shared groups"], ["budgets", "Category budgets"], ["bills", "Bill reminders"], ["repeats", "Monthly repeats"], ["receipts", "Receipt photos"], ["reports", "Got a monthly report"], ["quick_add", "Lock Screen quick add"]];
    cards.push(h("section", { class: "card icard" }, h("div", { class: "card-head" }, h("h2", null, "Which features people use")),
      h("p", { class: "hint" }, `Out of ${users} users`),
      ...FEAT.map(([k, label]) => ({ k, label, n: Number(ad[k] || 0) })).sort((a, b) => b.n - a.n).map(x => hbar(x.label, x.n, users)),
      h("p", { class: "hint" }, `Groups: ${g.total || 0} · members ${g.members || 0} · waiting to answer ${g.pending || 0} · email invites ${g.email_invites || 0}`)));
    const vers = Object.entries(d.versions || {}).sort((a, b) => String(b[0]).localeCompare(String(a[0]), undefined, { numeric: true }));
    const vtotal = vers.reduce((a, [, n]) => a + Number(n), 0);
    cards.push(h("section", { class: "card icard" }, h("div", { class: "card-head" }, h("h2", null, "App versions in use")),
      ...vers.map(([v, n], i) => hbar(`v${v}${v === VERSION ? " · latest" : ""}`, Number(n), vtotal)),
      vers.length && vers[0][0] !== VERSION ? h("p", { class: "hint" }, "Some people haven't opened the app since the last update.") : null));
    const LN = { en: "English", fr: "Français", ar: "العربية" };
    const langs = Object.entries(d.langs || {});
    const ltotal = langs.reduce((t, [, n]) => t + Number(n), 0);
    if (langs.length) cards.push(h("section", { class: "card icard" }, h("div", { class: "card-head" }, h("h2", null, "Languages")),
      ...langs.sort((a, b) => b[1] - a[1]).map(([k, n]) => hbar(LN[k] || k, Number(n), ltotal))));
    const person = (id, sub) => {
      const u = ADMIN.data && ADMIN.data.users.find(x => x.id === id);
      return h("div", { class: "row" }, h("span", { class: "dot neutral" }, (u && u.email || "?").charAt(0).toUpperCase()),
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, u ? u.email || "No email" : "Deleted user"), h("span", { class: "row-sub" }, sub)),
        u ? h("button", { type: "button", class: "chip", on: { click: () => notifySheet(u, { title: "We miss you 👋", body: "Your budget is waiting. Open BudgetSplit and log today's spending, it takes 5 seconds." }) } }, "Nudge") : null);
    };
    const quiet = d.quiet || [], never = d.never || [];
    cards.push(h("section", { class: "card flush icard" }, h("div", { class: "card-head" }, h("h2", null, `People drifting away (${quiet.length + never.length})`)),
      quiet.length || never.length ? null : h("p", { class: "empty" }, "Everyone is active. 🎉"),
      ...quiet.slice(0, 15).map(x => person(x.user_id, `Last opened ${ago(x.last)} · ${x.entries} entries`)),
      ...never.slice(0, 15).map(x => person(x.user_id, `Joined ${ago(x.created)} · never added an entry`))));
    return cards;
  }

  const whenText = iso => iso ? ago(iso) : "never";
  const isBlocked = u => !!u.banned_until && new Date(u.banned_until) > new Date();

  function spark(vals, w = 300, hgt = 64) {
    const NS = "http://www.w3.org/2000/svg", max = Math.max(1, ...vals), n = Math.max(1, vals.length - 1);
    const pts = vals.map((v, i) => [i / n * w, hgt - 6 - v / max * (hgt - 14)]);
    const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${w} ${hgt}`); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("class", "adm-spark"); svg.setAttribute("aria-hidden", "true");
    const mk = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
    const gid = "asg" + Math.random().toString(36).slice(2, 7);
    const defs = mk("defs", {}), lg = mk("linearGradient", { id: gid, x1: "0", y1: "0", x2: "0", y2: "1" });
    lg.append(mk("stop", { offset: "0", "stop-color": "#3ee8a5", "stop-opacity": ".45" }), mk("stop", { offset: "1", "stop-color": "#3ee8a5", "stop-opacity": "0" }));
    defs.append(lg);
    svg.append(defs, mk("path", { d: `${line} L${w} ${hgt} L0 ${hgt} Z`, fill: `url(#${gid})` }), mk("path", { d: line, fill: "none", stroke: "#f5c451", "stroke-width": "2.5", "stroke-linecap": "round", "stroke-linejoin": "round", "vector-effect": "non-scaling-stroke" }));
    const last = pts[pts.length - 1];
    svg.append(mk("circle", { cx: last[0].toFixed(1), cy: last[1].toFixed(1), r: "4", fill: "#fff" }));
    return svg;
  }

  function viewAdmin() {
    const out = h("div", { class: "stack adm" });
    if (!ADMIN.allowed) { out.append(h("p", { class: "empty" }, "This area is for the admin only.")); return out; }
    if (!ADMIN.data && !ADMIN.loading && !ADMIN.error) loadAdmin();
    out.append(h("button", { type: "button", class: "back-row", on: { click: () => { go("settings"); settingsOpen("profile"); } } }, icon("back", "ico"), h("span", null, "Settings")));
    if (ADMIN.error) { out.append(h("div", { class: "alert bad" }, icon("warn"), h("span", null, ADMIN.error)), h("button", { type: "button", class: "btn", on: { click: loadAdmin } }, "Try again")); return out; }
    const d = ADMIN.data;
    if (!d) { out.append(h("div", { class: "adm-hero adm-skel" }, h("span", { class: "hero-label" }, "Loading the dashboard…"))); return out; }
    const t = d.totals || {}, u = USAGE.data || {}, act = u.active || {};
    const weekAgo = Date.now() - 7 * 864e5;
    const fresh = d.users.filter(x => new Date(x.created_at).getTime() > weekAgo).length;
    const byDay = new Map((u.days || []).map(x => [x.day, x]));
    const opens = Array.from({ length: 14 }, (_, i) => byDay.get(ymd(new Date(Date.now() - (13 - i) * 864e5)))?.opens || 0);
    const cron = d.cron, calls = d.reminder_calls || {};
    const cronOk = cron && cron.status === "succeeded" && (Date.now() - new Date(cron.at).getTime()) < 15 * 60000;
    const led = (ok, label, sub) => h("span", { class: "adm-led" + (ok ? " ok" : " bad"), title: sub }, h("i"), label);
    const users = t.users ?? d.users.length, today = act.today ?? 0, week = act.week ?? 0;
    const ring = (() => {
      const NS = "http://www.w3.org/2000/svg", R = 52, C = 2 * Math.PI * R, k = users ? Math.min(1, today / users) : 0, kw = users ? Math.min(1, week / users) : 0;
      const mk = (tag, at) => { const e = document.createElementNS(NS, tag); for (const x in at) e.setAttribute(x, at[x]); return e; };
      const svg = mk("svg", { viewBox: "0 0 128 128", class: "adm-ring", "aria-hidden": "true" });
      const g = mk("linearGradient", { id: "admRg", x1: "0", y1: "0", x2: "1", y2: "1" });
      g.append(mk("stop", { offset: "0", "stop-color": "#3ee8a5" }), mk("stop", { offset: "1", "stop-color": "#f5c451" }));
      const defs = mk("defs", {}); defs.append(g);
      svg.append(defs,
        mk("circle", { cx: 64, cy: 64, r: R, fill: "none", stroke: "rgba(255,255,255,.08)", "stroke-width": 10 }),
        mk("circle", { cx: 64, cy: 64, r: R, fill: "none", stroke: "rgba(62,232,165,.28)", "stroke-width": 10, "stroke-linecap": "round", "stroke-dasharray": `${(C * kw).toFixed(1)} ${C.toFixed(1)}`, transform: "rotate(-90 64 64)" }),
        mk("circle", { cx: 64, cy: 64, r: R, fill: "none", stroke: "url(#admRg)", "stroke-width": 10, "stroke-linecap": "round", "stroke-dasharray": `${(C * k).toFixed(1)} ${C.toFixed(1)}`, transform: "rotate(-90 64 64)", class: "adm-ring-arc" }));
      for (let i = 0; i < 48; i++) { const an = i / 48 * Math.PI * 2, r1 = 62, r2 = i % 4 ? 60 : 58; svg.append(mk("line", { x1: (64 + Math.cos(an) * r1).toFixed(1), y1: (64 + Math.sin(an) * r1).toFixed(1), x2: (64 + Math.cos(an) * r2).toFixed(1), y2: (64 + Math.sin(an) * r2).toFixed(1), stroke: "rgba(243,210,138,.35)", "stroke-width": 1 })); }
      return svg;
    })();
    const stat = (v, label, cls) => h("div", { class: "adm-stat " + (cls || "") }, h("b", { class: "num" }, v), h("small", null, label));
    out.append(h("section", { class: "adm-hero" },
      h("span", { class: "adm-grid-bg", "aria-hidden": "true" }),
      h("div", { class: "adm-hero-head" },
        h("span", { class: "hero-label" }, h("span", { class: "adm-pulse" }), "Mission control"),
        h("button", { type: "button", class: "adm-refresh" + (ADMIN.loading ? " spin" : ""), "aria-label": "Refresh", disabled: ADMIN.loading, on: { click: loadAdmin } }, icon("sync", "ico sm"))),
      h("div", { class: "adm-core" },
        h("div", { class: "adm-ring-wrap" }, ring, h("div", { class: "adm-ring-mid" }, h("strong", { class: "num" }, String(users)), h("small", null, "users"))),
        h("div", { class: "adm-stats" },
          stat(String(today), "Active today", "live"),
          stat(String(week), "Active this week"),
          stat(fresh ? `+${fresh}` : "0", "New this week", fresh ? "up" : ""))),
      h("div", { class: "adm-chart" }, spark(opens), h("div", { class: "adm-chart-cap" }, h("span", null, "App opens, last 14 days"), h("b", { class: "num" }, String(opens.reduce((x, y) => x + y, 0))))),
      h("div", { class: "adm-leds" }, led(cronOk, "Reminder timer", cron ? `${whenText(cron.at)} · ${cron.status}` : "never"), led(!calls.failed, "Push server", `${calls.ok ?? 0} OK · ${calls.failed ?? 0} failed`), led(!(ERRS.data || []).some(e => !e.fixed), "App errors", `${(ERRS.data || []).filter(e => !e.fixed).length} open`))));
    const openErrs = (ERRS.data || []).filter(e => !e.fixed).length;
    const TABS = [["overview", "Overview"], ["people", "People"], ["growth", "Growth"], ["messages", "Messages"], ["errors", openErrs ? `Errors ${openErrs}` : "Errors"]];
    const tab = TABS.some(x => x[0] === S.adminTab) ? S.adminTab : "overview";
    out.append(h("div", { class: "adm-tabs at-" + TABS.findIndex(x => x[0] === tab), role: "tablist" }, TABS.map(([k, label]) => h("button", { type: "button", role: "tab", class: "adm-tab" + (tab === k ? " on" : ""), "aria-selected": String(tab === k), on: { click: () => { S.adminTab = k; render(); } } }, label))));
    if (tab === "overview") {
      const kpi = (ic, c, label, v) => h("div", { class: "adm-kpi", style: { "--c": c } }, h("span", { class: "set-glyph" }, icon(ic, "ico sm")), h("strong", { class: "num" }, String(v ?? 0)), h("small", null, label));
      out.append(h("div", { class: "adm-kpis" },
        kpi("users", "#3b74d0", "Users", t.users), kpi("list", "#12916f", "Entries", t.transactions), kpi("bell", "#e0534a", "Reminders on", t.reminders_on),
        kpi("people", "#7a5cd6", "Loan contacts", t.people), kpi("up", "#c99a1c", "Loan entries", t.loan_entries), kpi("link", "#1f9bb0", "Shared pages", t.shared_links)));
      const latest = CHANGES[0], annTitle = `Version ${latest.v} is here`, announced = INBOX.items.some(n => n.title === annTitle);
      const annBody = (latest.items.length === 1 ? latest.items[0][2] : `New: ${latest.items.map(x => x[1]).join(", ")}. Open the app to see what changed.`).slice(0, 180);
      out.append(h("div", { class: "adm-acts" },
        h("button", { type: "button", class: "adm-act" + (announced ? " done" : " hot"), disabled: announced, on: { click: () => notifySheet(null, { title: annTitle, body: annBody }) } }, h("span", { class: "adm-act-ico" }, icon(announced ? "check" : "star", "ico sm")), h("strong", null, announced ? `v${latest.v} ${tr("announced")}` : `${tr("Announce")} v${latest.v}`), h("small", null, announced ? "Everyone has been told" : "Tell everyone what's new")),
        h("button", { type: "button", class: "adm-act", on: { click: () => notifySheet(null) } }, h("span", { class: "adm-act-ico" }, icon("bell", "ico sm")), h("strong", null, "Send a notification"), h("small", null, "To every user"))));
      const recent = [...d.users].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 4);
      out.append(h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, "Newest users"), h("button", { type: "button", class: "link-btn", on: { click: () => { S.adminTab = "people"; render(); } } }, "See all")), recent.map(userRow)));
    } else if (tab === "people") {
      const q = (S.adminQ || "").trim().toLowerCase();
      const list = [...d.users].filter(x => !q || String(x.email || "").toLowerCase().includes(q)).sort((a, b) => String(((USAGE.data?.per_user || {})[b.id] || {}).last || b.last_sign_in_at || "").localeCompare(String(((USAGE.data?.per_user || {})[a.id] || {}).last || a.last_sign_in_at || "")));
      out.append(h("label", { class: "set-search" }, icon("search", "ico sm"), h("input", { id: "adm-q", type: "search", class: "set-q", placeholder: tr("Search by email"), autocomplete: "off", value: S.adminQ || "", on: { input: e => { S.adminQ = e.target.value; render(); } } })),
        h("section", { class: "card flush" }, h("div", { class: "card-head" }, h("h2", null, `${tr("Users")} (${list.length})`)), list.length ? list.map(userRow) : h("p", { class: "empty" }, "No user matches that.")),
        h("p", { class: "hint" }, "To stop new people from creating accounts, turn off “Allow new users to sign up” in Supabase → Authentication → Sign In / Providers."));
    } else if (tab === "growth") {
      out.append(usageCard(), ...insightsCards());
    } else if (tab === "errors") {
      out.append(errorsCard(), h("p", { class: "hint" }, "Crashes, failed syncs and Gio failures from every user, grouped by message. Numbers, quoted text and emails are removed before sending. Kept 90 days."));
    } else {
      if (!INBOX.at) loadInbox(true);
      out.append(h("button", { type: "button", class: "btn", on: { click: () => notifySheet(null) } }, icon("bell", "ico sm"), "Send a notification to everyone"), sentCard());
    }
    return out;
  }
  function userRow(u) {
    const st = u.stats || {}, us = (USAGE.data?.per_user || {})[u.id] || {};
    const last = us.last || u.last_sign_in_at;
    const hot = last && Date.now() - new Date(last).getTime() < 864e5;
    const i = [...String(u.email || "?")].reduce((a, c) => a + c.charCodeAt(0), 0);
    return h("button", { type: "button", class: "row adm-user", on: { click: () => adminUserSheet(u) } },
      h("span", { class: "sp-ava" + (hot ? " live" : ""), style: { "--c": COLORS[i % COLORS.length] } }, (u.email || "?").charAt(0).toUpperCase()),
      h("span", { class: "row-main" }, h("span", { class: "row-title" }, u.email || "No email"),
        h("span", { class: "row-sub" }, [`${st.transactions ?? 0} ${tr("entries")}`, last ? ago(last) : tr("never"), DEVICE_NAMES[us.device] || null].filter(Boolean).join(" · "))),
      u.is_me ? h("span", { class: "adm-badge gold" }, "Admin") : isBlocked(u) ? h("span", { class: "adm-badge bad" }, "Blocked") : null,
      icon("fwd"));
  }

  function adminUserSheet(u) {
    const st = u.stats || {};
    const body = h("div", { class: "form" });
    let confirmText = "";
    let busy = false;
    const act = async (action, extra, done) => {
      if (busy) return;
      busy = true; draw();
      try { await adminCall(action, { user_id: u.id, ...extra }); closeSheet(); toast(done); ADMIN.data = null; loadAdmin(); }
      catch (e) { busy = false; draw(); toast(e.message, "error"); }
    };
    const draw = () => {
      const fact = (label, value) => h("div", { class: "fact" }, h("small", null, label), h("strong", { class: "num" }, String(value)));
      const kids = [
        h("section", { class: "card" }, h("div", { class: "facts" },
          fact("Entries", st.transactions ?? 0), fact("Money accounts", st.accounts ?? 0),
          fact("Loan contacts", st.people ?? 0), fact("Reminders on", st.reminders ?? 0)),
          h("p", { class: "hint" }, `Joined ${dfmt({ day: "numeric", month: "short", year: "numeric" }).format(new Date(u.created_at))} · last sign-in ${whenText(u.last_sign_in_at)} · last entry ${whenText(st.last_entry)}`))
      ];
      const us = (USAGE.data?.per_user || {})[u.id];
      kids.push(h("section", { class: "card" }, h("div", { class: "card-head" }, h("h2", null, "Activity, last 30 days")),
        us ? [h("div", { class: "facts" }, fact("App opens", us.opens ?? 0), fact("Actions", us.actions ?? 0)),
          h("p", { class: "hint" }, [`Last active ${ago(us.last)}`, DEVICE_NAMES[us.device] || null, us.version ? `v${us.version}` : null].filter(Boolean).join(" · ")),
          (us.top || []).length ? h("div", { class: "usage-top" }, us.top.map(t => h("div", { class: "ut-line" }, h("span", null, featureLabel(t.event, t.detail)), h("span", { class: "num" }, String(t.n))))) : null]
          : h("p", { class: "hint" }, "No activity recorded yet. It's counted from version 3.14.0 on.")));
      kids.push(h("button", { type: "button", class: "btn", disabled: busy, on: { click: () => { closeSheet(); setTimeout(() => notifySheet(u), 350); } } }, icon("bell", "ico sm"), "Send a notification"));
      if (u.is_me) {
        kids.push(h("p", { class: "hint" }, "This is your admin account. You can't block or delete it from here."));
      } else {
        kids.push(h("button", { type: "button", class: "btn alt", disabled: busy, on: { click: () => act(isBlocked(u) ? "unblock" : "block", {}, isBlocked(u) ? "Account unblocked." : "Account blocked. They can't sign in.") } },
          isBlocked(u) ? "Unblock account" : "Block account"));
        const input = h("input", { id: "f-admin-confirm", class: "input", autocomplete: "off", autocapitalize: "characters", placeholder: "Type DELETE to confirm", value: confirmText, "aria-label": "Type DELETE to confirm",
          on: { input: e => { confirmText = e.target.value; del.disabled = busy || confirmText.trim() !== "DELETE"; } } });
        const del = h("button", { type: "button", class: "btn danger sure", disabled: busy || confirmText.trim() !== "DELETE", on: { click: () => act("delete", { confirm: "DELETE" }, "Account and all its data deleted.") } }, icon("trash", "ico sm"), "Delete account and all data");
        kids.push(h("section", { class: "card" }, h("div", { class: "card-head" }, h("h2", null, "Danger zone")),
          h("p", { class: "hint" }, "Deleting removes this account and every entry, account, person, shared page and reminder it has. This can't be undone."),
          input, del));
      }
      keepFocus(() => body.replaceChildren(...kids.filter(Boolean)));
    };
    draw();
    toneSheet("#5f7085", u.email || "User", body);
  }

  const isTyping = el => !!(el && el.matches && el.matches("input, textarea, select, [contenteditable]"));
  function settleView() {
    if (isTyping(document.activeElement) || liveOverlays().length) return;
    const y = window.scrollY;
    window.scrollTo(0, y > 0 ? y - 1 : 1);
    requestAnimationFrame(() => window.scrollTo(0, y));
  }
  function dropKeyboard(within) {
    const a = document.activeElement;
    if (!isTyping(a) || !within.contains(a)) return;
    a.blur();
    clearTimeout(dropKeyboard.t);
    dropKeyboard.t = setTimeout(settleView, 450);
  }
  const liveOverlays = () => [...document.querySelectorAll(".overlay:not(.closing)")];
  function closeSheet() {
    const list = liveOverlays();
    const o = list.pop();
    if (!o) return;
    const sheet = o.querySelector(".sheet");
    if (sheet) { sheet.style.transition = ""; sheet.style.transform = ""; }
    dropKeyboard(o);
    o.classList.add("closing");
    o.classList.remove("open");
    const below = list[list.length - 1];
    if (below) below.classList.remove("under");
    else { document.body.classList.remove("locked"); document.removeEventListener("keydown", onSheetKey); }
    setTimeout(() => o.remove(), 320);
  }
  const dismissSheet = () => closeSheet();
  function onSheetKey(e) {
    if (e.key === "Escape") return dismissSheet();
    if (e.target && e.target.closest && e.target.closest("input, textarea, select")) return;
    const pad = document.querySelector(".overlay.open .keypad");
    if (!pad || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); pad.press(e.key); }
    else if (e.key === "." || e.key === ",") { e.preventDefault(); pad.press("."); }
    else if (e.key === "Backspace") { e.preventDefault(); pad.press("del"); }
  }
  function dragToClose(sheet) {
    const body = sheet.querySelector(".sheet-body");
    let y0 = null, x0 = 0, dy = 0, t0 = 0, fromBody = false, live = false;
    sheet.addEventListener("touchstart", e => {
      y0 = null;
      if (e.touches.length !== 1) return;
      const inBody = body.contains(e.target);
      if (inBody && (body.scrollTop > 0 || e.target.closest("input, textarea, .keypad, .chips, .cat-grid, .tx-sugs, .tx-subs, .acc-fan, .acc-strip"))) return;
      y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; dy = 0; t0 = Date.now(); fromBody = inBody; live = false;
    }, { passive: true });
    sheet.addEventListener("touchmove", e => {
      if (y0 == null) return;
      dy = e.touches[0].clientY - y0;
      if (!live) { const dx = Math.abs(e.touches[0].clientX - x0); if (dx < 8 && Math.abs(dy) < 8) return; if (dx >= Math.abs(dy)) { y0 = null; return; } live = true; }
      if (dy <= 0) { if (fromBody) y0 = null; sheet.style.transform = ""; return; }
      if (fromBody && body.scrollTop > 0) { y0 = null; return; }
      e.preventDefault();
      sheet.style.transition = "none";
      sheet.style.transform = `translateY(${dy}px)`;
    }, { passive: false });
    const end = () => {
      if (y0 == null) return;
      const v = dy / Math.max(1, Date.now() - t0);
      sheet.style.transition = "";
      y0 = null;
      if (dy > 130 || (dy > 50 && v > 0.55)) dismissSheet(); else sheet.style.transform = "";
    };
    sheet.addEventListener("touchend", end);
    sheet.addEventListener("touchcancel", end);
  }
  function openSheet(title, body, footer, opts = {}) {
    if (opts.stack && liveOverlays().length) liveOverlays().forEach(o => o.classList.add("under"));
    else document.querySelectorAll(".overlay").forEach(o => { dropKeyboard(o); o.remove(); });
    const sheet = h("section", { class: "sheet" + (opts.fill ? " fill" : "") + (opts.cls ? " " + opts.cls : ""), role: "dialog", "aria-modal": "true", "aria-label": title },
      h("div", { class: "grab", "aria-hidden": "true" }),
      h("header", { class: "sheet-head" }, h("h2", null, title), opts.headBtn || null, h("button", { type: "button", class: "icon-btn close", "aria-label": "Close", on: { click: dismissSheet } }, icon("close"))),
      h("div", { class: "sheet-body" }, body),
      footer ? h("div", { class: "sheet-foot" }, footer) : null);
    const overlay = h("div", { class: "overlay" + (opts.stack && document.querySelector(".overlay.under") ? " stacked" : ""), on: { click: e => { if (e.target === overlay) dismissSheet(); } } }, sheet);
    document.body.append(overlay);
    document.body.classList.add("locked");
    document.removeEventListener("keydown", onSheetKey);
    document.addEventListener("keydown", onSheetKey);
    dragToClose(sheet);
    requestAnimationFrame(() => requestAnimationFrame(() => overlay.classList.add("open")));
  }

  const accTone = a => ({ bank: "#3b74d0", card: "#7a5cd2", wallet: "#c94a48", savings: "#d39a1c", cash: "#c9621d" })[a.kind] || "#3b74d0";
  const FIELD_ICONS = [[/pass|a-pw|recovery/i, "lock", "#5b7083"], [/date|day|month|g-by|time/i, "cal", "#7a5cd6"], [/acc$|account|-to$|-from/i, "bank", "#3b74d0"], [/cur$|rate/i, "globe", "#c2571a"], [/mail/i, "mail", "#3b74d0"], [/phone|tel/i, "phone", "#17936a"], [/cat$|categ/i, "tag", "#c14a87"], [/note|msg|text|body/i, "note", "#5b7083"], [/amt|amount|budget|target|bal|open|bx|paid|price|qty/i, "coin", "#0e8257"], [/name|title/i, "pencil", "#c14a87"]];
  function paintFields(root) {
    for (const el of root.querySelectorAll(".field:not(.with-ic)")) {
      const input = [...el.children].find(k => k.matches(".input"));
      if (!input || el.closest(".two, .inline, .keep")) continue;
      const key = `${input.type === "date" || input.type === "time" || input.type === "month" ? "date" : input.type === "password" ? "pass" : ""} ${input.id}`;
      const [, ic, color] = FIELD_ICONS.find(x => x[0].test(key)) || (input.inputMode === "decimal" ? [0, "coin", "#0e8257"] : [0, "pencil", "#c14a87"]);
      el.classList.add("with-ic");
      el.append(h("i", { class: "f-ic", "aria-hidden": "true", style: { background: color } }, icon(ic, "ico sm")));
    }
  }
  function toneSheet(tone, title, body, footer, opts = {}) {
    const [color, hero] = Array.isArray(tone) ? tone : [tone];
    openSheet(title, body, footer, { ...opts, cls: `hold-sheet tone-sheet ${opts.cls || ""}`.trim() });
    const sheet = [...document.querySelectorAll(".overlay .sheet")].pop();
    sheet.style.setProperty("--g", color);
    const box = sheet.querySelector(".sheet-body");
    if (hero) box.prepend(h("div", { class: "hhead" }, h("div", { class: "hhero" }, h("span", { class: "hhero-sub" }, hero.sub), h("strong", { class: "hhero-big num" }, hero.big), hero.pill ? h("span", { class: "hhero-pill num" }, hero.pill) : null)));
    paintFields(box);
    new MutationObserver(() => paintFields(box)).observe(box, { childList: true, subtree: true });
  }

  const seg = (options, value, onPick, label) => {
    const idx = Math.max(0, options.findIndex(o => o[0] === value));
    const thumb = h("span", { class: "seg-thumb", "aria-hidden": "true", style: { width: `calc((100% - 6px) / ${options.length})`, transform: `translateX(${idx * 100}%)` } });
    const el = h("div", { class: "seg", role: "group", "aria-label": label }, thumb,
      options.map(([k, l, disabled], i) => h("button", { type: "button", "aria-pressed": String(value === k), disabled: !!disabled, on: { click: e => {
        if (k === value) return;
        const live = e.currentTarget.parentElement || el;
        const liveThumb = live.querySelector(".seg-thumb") || thumb;
        liveThumb.style.transform = `translateX(${i * 100}%)`;
        live.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
        setTimeout(() => onPick(k), 170);
      } } }, l)));
    return el;
  };

  const fmtTyped = v => {
    if (!v) return "0";
    const [i, d] = v.split(".");
    const whole = Number(i || "0").toLocaleString("en-US");
    return d !== undefined ? `${whole}.${d}` : whole;
  };

  function amountPad(cur, getV, setV, onChange) {
    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", isBig(cur) ? "000" : curDec(cur) === 0 ? "00" : ".", "0", "del"];
    const press = k => {
      let v = getV();
      if (k === "del") v = v.slice(0, -1);
      else if (k === ".") { if (curDec(cur) === 0 || v.includes(".")) return; v = (v || "0") + "."; }
      else if (k === "00") { if (!v || v === "0" || v.length > 12) return; v += "00"; }
      else if (k === "000") { if (!v || v === "0" || v.length > 11) return; v += "000"; }
      else {
        const [i, d] = v.split(".");
        if (d !== undefined && d.length >= 2) return;
        if (d === undefined && (i || "").length >= (isBig(cur) ? 13 : 10)) return;
        v = v === "0" ? k : v + k;
      }
      setV(v);
      onChange();
      const btn = pad.querySelector(`[data-k="${k}"]`);
      if (btn) { btn.classList.remove("hit"); void btn.offsetWidth; btn.classList.add("hit"); }
    };
    let hold = null;
    const pad = h("div", { class: "keypad", role: "group", "aria-label": "Number pad" },
      keys.map(k => h("button", {
        type: "button", class: "key" + (k === "del" ? " fn" : "") + (k === "000" ? " small" : ""), "data-k": k,
        "aria-label": k === "del" ? "Delete. Hold to clear" : k === "." ? "Decimal point" : k,
        on: {
          click: () => press(k),
          pointerdown: () => { if (k === "del") hold = setTimeout(() => { setV(""); onChange(); }, 550); },
          pointerup: () => clearTimeout(hold),
          pointerleave: () => clearTimeout(hold),
          contextmenu: e => e.preventDefault()
        }
      }, k === "del" ? icon("del") : k)));
    pad.press = press;
    return pad;
  }

  function amountDisplay(cur, kind) {
    const val = h("span", { class: "val" });
    const el = h("div", { class: "amount-display " + (kind || ""), "aria-live": "polite" }, h("span", { class: "cur" }, curSymbol(cur)), val);
    const fit = () => {
      val.style.fontSize = "";
      const box = el.parentElement || el, room = box.clientWidth - (el.firstElementChild?.offsetWidth || 0) - 28;
      if (room > 40 && val.scrollWidth > room) val.style.fontSize = Math.max(22, Math.floor(parseFloat(getComputedStyle(val).fontSize) * room / val.scrollWidth)) + "px";
    };
    el.set = v => { val.textContent = fmtTyped(v); el.classList.toggle("empty", !v); el.classList.toggle("long", fmtTyped(v).length > 9); requestAnimationFrame(fit); };
    return el;
  }

  function amountSheet({ title, cur, max, quick, verbFor, previewFor, onSave, accountPick, initial, note: note0, holdIf, tint }) {
    const f = { amount: initial ? String(initial) : "", note: note0 || "", account: accountPick ? accountPick.initial : null };
    const accTiles = [];
    const paintAcc = () => accTiles.forEach(([id, el]) => { const on = (f.account || null) === id; el.classList.toggle("on", on); el.setAttribute("aria-pressed", String(on)); });
    const accTile = (id, ic, name, sub) => {
      const el = h("button", { type: "button", class: "from-tile", on: { click: () => { f.account = id; paintAcc(); refresh(); el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: RM.matches ? "auto" : "smooth" }); } } },
        icon(ic, "ico sm"), h("span", { class: "ft-name" }, name), h("small", { class: "num" }, sub));
      accTiles.push([id, el]);
      return el;
    };
    const accBal = accountPick ? balances() : null;
    const accRow = accountPick ? h("div", { class: "acc-pick", role: "group", "aria-label": tr(accountPick.label) },
      h("span", { class: "hlabel" }, accountPick.label),
      h("div", { class: "acc-strip" },
        rows("accounts").filter(a => !a.archived).sort(bySort).map(a => accTile(a.id, KIND_ICON[a.kind] || "cash", a.name, fmt(accBal.get(a.id) || 0, a.currency, { compact: true }))),
        accTile(null, "minus", "Don't move money", "Just track it"))) : null;
    const body = h("form", { class: "form hold-form amt-form", id: "amt-form", novalidate: true });
    const save = h("button", { type: "submit", class: "btn", form: "amt-form" });
    if (holdIf) holdify(save, () => holdIf(parseAmt(f.amount)), "Hold the button to confirm.");
    const display = amountDisplay(cur);
    const preview = h("p", { class: "preview num" });
    const refresh = () => {
      display.set(f.amount);
      const v = parseAmt(f.amount);
      const over = max != null && v && v > max;
      save.classList.toggle("waiting", !v || !!over);
      save.textContent = tr(verbFor(v));
      if (save.__holdSync) save.__holdSync();
      preview.textContent = !v ? " " : over ? `That's more than the ${fmt(max, cur, { show: true })} balance.` : previewFor(v, f.account);
      preview.classList.toggle("bad", !!over);
    };
    const pad = amountPad(cur, () => f.amount, v => { f.amount = v; }, refresh);
    const setQuick = n => { f.amount = String(n); refresh(); };
    body.append(...[
      h("div", { class: "hhead amt-head" }, display, preview,
        quick.length || max ? h("div", { class: "amt-quick" },
          quick.map(n => h("button", { type: "button", class: "hq", on: { click: () => setQuick(n) } }, fmt(n, cur, { show: true, compact: true }))),
          max ? h("button", { type: "button", class: "hq", on: { click: () => setQuick(max) } }, "All of it") : null) : null),
      accRow,
      h("label", { class: "amt-note" }, icon("note", "ico sm"),
        h("input", { id: "f-anote", class: "note-input", maxlength: "200", autocomplete: "off", enterkeyhint: "done", placeholder: settings().noteRequired ? "What is it for?" : "Add a note (optional)", "aria-label": "Note", value: f.note, on: { input: e => { f.note = e.target.value; } } })),
      pad].filter(Boolean));
    body.addEventListener("submit", ev => {
      ev.preventDefault();
      const v = parseAmt(f.amount);
      if (!v) return fail(null, "Type the amount on the number pad first.", display);
      if (max != null && v > max) return fail(null, `That's more than the ${fmt(max, cur, { show: true })} balance.`, display);
      if (settings().noteRequired && !f.note.trim()) return fail(null, "Write a short note so you remember what it was.", body.querySelector("#f-anote"));
      onSave(v, f.note.trim().slice(0, 200) || null, f.account);
    });
    paintAcc();
    refresh();
    openSheet(title, body, save, { fill: true, cls: "hold-sheet amt-sheet" });
    softTint(body, tint || COLORS[1]);
    const picked = accTiles.find(([id]) => (f.account || null) === id), strip = body.querySelector(".acc-strip");
    if (picked && strip) strip.scrollLeft = Math.max(0, picked[1].offsetLeft - strip.offsetLeft - 18);
  }

  const ISLAND = { el: null, timer: 0, until: 0 };
  function islandHide() {
    clearTimeout(ISLAND.timer);
    ISLAND.until = 0;
    const el = ISLAND.el;
    if (!el || !el.classList.contains("show")) return;
    el.classList.remove("show");
    el.classList.add("hide");
    setTimeout(() => { if (!el.classList.contains("show")) { el.classList.remove("hide"); el.replaceChildren(); } }, 420);
  }
  function islandArm(ms) {
    clearTimeout(ISLAND.timer);
    ISLAND.until = Date.now() + ms;
    ISLAND.timer = setTimeout(islandHide, ms);
  }
  function saveIsland(d) {
    const { row } = d;
    if (!ISLAND.el) {
      ISLAND.el = h("div", { id: "island", role: "status", "aria-live": "polite" });
      let y0 = null;
      ISLAND.el.addEventListener("pointerdown", e => { y0 = e.clientY; clearTimeout(ISLAND.timer); });
      ISLAND.el.addEventListener("pointerup", e => { const dy = y0 == null ? 0 : e.clientY - y0; y0 = null; if (dy < -18 || !e.target.closest("button")) islandHide(); else islandArm(2500); });
      ISLAND.el.addEventListener("pointercancel", () => { y0 = null; islandArm(2500); });
      document.body.append(ISLAND.el);
    }
    clearTimeout(toast.t);
    toastEl.classList.remove("show");
    const c = cat(row.category_id), a = acc(row.account_id);
    const income = row.kind === "income";
    const kids = [];
    const undo = h("button", { type: "button", class: "isl-undo", on: { click: () => {
      const now = new Date().toISOString();
      putMany(d.undoItems.map(it => ({ t: it.t, r: it.del ? { ...(S.data[it.t].get(it.r.id) || it.r), deleted_at: now } : it.r })));
      if (row.receipt) dropReceipt(row.receipt);
      islandHide();
      toast("Entry removed.");
    } } }, "Undo");
    kids.push(h("div", { class: "isl-top" },
      h("span", { class: "isl-ico" + (income ? " in" : ""), style: c && c.color ? { "--c": c.color } : null }, c ? catGlyph(c, "ico sm") : icon(income ? "up" : "down", "ico sm")),
      h("span", { class: "isl-main" },
        h("span", { class: "isl-title" }, h("span", { class: "isl-name" }, c ? withSub(c.name, row) : income ? "Income" : "Expense"), " ", h("b", { class: "num " + (income ? "pos" : "neg") }, (income ? "+" : "−") + fmt(row.amount, row.currency, { show: true }))),
        h("span", { class: "isl-sub" }, [a ? a.name : null, dayLabel(row.occurred_on)].filter(Boolean).join(" · "))),
      undo));
    const warn = d.crossed || d.overPlan;
    let bar = null;
    if (!income && d.after && d.after.c) bar = { from: d.before.ratio, to: d.after.ratio, label: `${d.after.c.name} budget ${Math.round(d.after.ratio * 100)}% used` };
    else if (!income && d.planAfter && d.planAfter.base > 0) bar = { from: d.planBefore.s.spent / d.planBefore.base, to: d.planAfter.s.spent / d.planAfter.base, label: `${monthName(thisMonth())} plan ${Math.round(d.planAfter.s.spent / d.planAfter.base * 100)}% used` };
    if (bar) {
      const f0 = Math.min(1, bar.from), f1 = Math.min(1, bar.to);
      kids.push(h("div", { class: "isl-bar" + (bar.to > 1 ? " over" : bar.to >= .8 ? " near" : ""), "aria-hidden": "true" },
        h("i", { class: "isl-was", style: { width: (f0 * 100).toFixed(1) + "%" } }),
        h("i", { class: "isl-now", style: { left: (f0 * 100).toFixed(1) + "%", width: (Math.max(0, f1 - f0) * 100).toFixed(1) + "%" } })));
    }
    const safe = d.safeBefore && d.safeAfter && Math.abs(d.safeBefore.perDay - d.safeAfter.perDay) >= 0.005;
    if (bar || safe || warn) kids.push(h("div", { class: "isl-foot" },
      warn ? h("span", { class: "isl-warn" }, warn) : bar ? h("span", null, bar.label) : h("span"),
      safe ? h("span", { class: "isl-safe" }, h("small", null, "Safe today"), " ", h("b", { class: "num" }, `${money(d.safeBefore.perDay, { whole: true })} → ${money(d.safeAfter.perDay, { whole: true })}`)) : null));
    const el = ISLAND.el;
    el.classList.remove("show", "hide", "warn");
    el.replaceChildren(...kids);
    if (warn) el.classList.add("warn");
    void el.offsetWidth;
    el.classList.add("show");
    if (navigator.vibrate) navigator.vibrate(warn ? [12, 60, 12] : 8);
    islandArm(warn ? 6000 : 4200);
  }

  const HOLD_MS = 800;
  function holdify(btn, need = () => true, hint = "Hold the button to confirm.") {
    let t = 0, go = false;
    const sync = () => { const on = !!need() && !btn.disabled; btn.classList.toggle("hold", on); return on; };
    const stop = early => {
      if (!t) return;
      clearTimeout(t); t = 0;
      btn.classList.remove("holding");
      if (early) { btn.classList.remove("nudge"); void btn.offsetWidth; btn.classList.add("nudge"); toast(hint, "error"); }
    };
    btn.addEventListener("pointerdown", e => {
      if (t || e.button > 0 || !sync()) return;
      btn.classList.remove("nudge", "held");
      btn.classList.add("holding");
      if (navigator.vibrate) navigator.vibrate(5);
      t = setTimeout(() => {
        t = 0;
        btn.classList.remove("holding"); btn.classList.add("held");
        if (navigator.vibrate) navigator.vibrate([8, 50, 16]);
        go = true; btn.click(); go = false;
        setTimeout(() => btn.classList.remove("held"), 900);
      }, HOLD_MS);
    });
    btn.addEventListener("pointerup", () => stop(true));
    btn.addEventListener("pointercancel", () => stop(false));
    btn.addEventListener("pointerleave", () => stop(false));
    btn.addEventListener("contextmenu", e => { if (btn.classList.contains("hold")) e.preventDefault(); });
    const blocked = e => !go && e.detail !== 0 && sync();
    const orig = btn.__on && btn.__on.click;
    if (orig) btn.__on = { ...btn.__on, click: function (e) { if (blocked(e)) { e.preventDefault(); return; } return orig.call(this, e); } };
    else btn.addEventListener("click", e => { if (blocked(e)) e.preventDefault(); });
    btn.__holdSync = sync;
    sync();
    return btn;
  }

  function secondLook(f, a, v) {
    if (!v || !a || (f.kind !== "expense" && f.kind !== "income")) return null;
    const amt = roundCur(v, a.currency), since = Date.now() - 864e5;
    let dup = null, dupAt = 0;
    for (const t of rows("transactions")) {
      if (t.kind !== f.kind || t.account_id !== a.id || t.occurred_on !== f.date || Math.abs(Number(t.amount) - amt) > 0.004) continue;
      if (f.category && t.category_id !== f.category) continue;
      const at = Date.parse(t.created_at || "") || 0;
      if (at >= since && at > dupAt) { dup = t; dupAt = at; }
    }
    if (dup) return f.okDup === dup.id ? null : { k: "dup", t: dup };
    if (f.kind === "income") {
      const r = salaryMatch(f, a, amt);
      if (r && f.salRule === r.id) return { k: "salok", r };
      if (r && f.okSal !== r.id) return { k: "sal", r };
      return null;
    }
    if (f.kind !== "expense" || !f.category || f.okBig === f.category + ":" + amt) return null;
    const cutoff = ymd(new Date(Date.now() - 180 * 864e5));
    const vals = rows("transactions").filter(t => t.kind === "expense" && t.category_id === f.category && t.occurred_on >= cutoff && !t.rule_id).map(txMain).sort((p, q) => p - q);
    if (vals.length < 4) return null;
    const usual = vals[Math.floor(vals.length / 2)], mine = toMain(amt, a.currency);
    if (!(usual > 0) || mine < usual * 3 || mine <= vals[vals.length - 1]) return null;
    return { k: "big", n: Math.round(mine / usual), usual, c: cat(f.category), key: f.category + ":" + amt };
  }

  function txnSheet(x, preset) {
    const st = settings();
    const accounts = rows("accounts").filter(a => !a.archived || (x && (a.id === x.account_id || a.id === x.to_account_id))).sort(bySort);
    if (!accounts.length) { toast("Add an account first."); go("settings"); return; }
    const lastAcc = k => { const id = store.get("lastAcc:" + k, null); return acc(id) && !acc(id).archived ? id : null; };
    const defAcc = () => { const id = storedSettings().defAcc; return id && acc(id) && !acc(id).archived ? id : null; };
    const f = x
      ? { kind: x.kind, amount: String(Number(x.amount)), account: x.account_id, to: x.to_account_id, toAmount: x.to_amount != null ? String(Number(x.to_amount)) : "", toTouched: true, category: x.category_id, sub: x.sub || null, date: x.occurred_on, note: x.note || "", repeat: false }
      : { kind: "expense", amount: "", account: null, to: null, toAmount: "", toTouched: false, category: null, sub: null, date: today(), note: "", repeat: false };
    f.receipt = x ? x.receipt || null : null;
    f.blob = null;
    let scanning = false;
    const scanInput = h("input", { type: "file", accept: "image/*", hidden: true, on: { change: async e => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file || scanning) return;
      scanning = true; draw();
      try {
        track("add", "receipt_scan");
        const [res, blob] = await Promise.all([readReceipt(file), shrinkImage(file)]);
        if (blob) f.blob = blob;
        if (res.currency && acc(f.account) && acc(f.account).currency !== res.currency) {
          const same = accounts.find(o => o.currency === res.currency);
          if (same) f.account = same.id;
        }
        if (res.amount) f.amount = String(roundCur(res.amount, (acc(f.account) || accounts[0]).currency));
        if (res.date) f.date = res.date;
        if (res.shop && !f.note.trim()) f.note = res.shop;
        toast(res.amount ? "Filled in from the receipt. Check the amount before saving." : "Couldn't find the total. Type it in, the photo is attached.", res.amount ? undefined : "error");
      } catch { toast("Couldn't read the receipt. Type it in instead.", "error"); }
      scanning = false; draw();
    } } });
    const receiptInput = h("input", { type: "file", accept: "image/*", hidden: true, on: { change: async e => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file) return;
      const blob = await shrinkImage(file);
      if (!blob) return toast("That photo couldn't be read. Try another one.", "error");
      f.blob = blob;
      draw();
    } } });
    f.person = null;
    f.lmode = "out";
    f.chgSame = ""; f.chgOther = ""; f.chgTo = null; f.chgField = null;
    if (!x && preset) { const { who, ...rest } = preset; Object.assign(f, rest); }
    if (x && curDec(x.currency) === 0) f.amount = String(Math.round(Number(x.amount)));
    const usage = new Map();
    const cutoff = ymd(new Date(Date.now() - 90 * 864e5));
    for (const t of rows("transactions")) if (t.category_id && t.occurred_on >= cutoff) usage.set(t.category_id, (usage.get(t.category_id) || 0) + 1);
    const body = h("form", { class: "form txn", id: "txn-form", novalidate: true });
    const err = h("p", { class: "form-err", role: "alert" });
    const saveBtn = h("button", { type: "submit", class: "btn", form: "txn-form" });
    let panel = "none";
    let typeMenu = false, attn = false, catQ = "", stripX = 0, stripIds = null, subX = { id: null, x: 0 };
    const needsNote = () => noteRule(f) && !x && f.kind !== "transfer";
    const isCross = () => { const fa = acc(f.account), ft = f.kind === "transfer" ? acc(f.to) : null; return !!(fa && ft && ft.currency !== fa.currency); };
    const canSave = () => {
      const noteOk = !(needsNote() && !f.note.trim());
      if (f.kind === "expense" || f.kind === "income") return !!f.category && noteOk;
      if (f.kind === "transfer") return !!f.to;
      return !!loanPerson() && noteOk;
    };
    const bigMove = () => !x && f.kind === "transfer" && !!acc(f.account) && !!acc(f.to) && convert(parseAmt(f.amount) || 0, acc(f.account).currency, "USD") >= 1000;
    holdify(saveBtn, () => bigMove() && canSave(), "Hold the button to move this much.");
    const bal = balances();
    const baseBal = id => {
      let v = bal.get(id) || 0;
      if (!x) return v;
      const amt = Number(x.amount) || 0;
      if (x.account_id === id) v += x.kind === "income" ? -amt : x.kind === "expense" || x.kind === "transfer" ? amt : 0;
      if (x.kind === "transfer" && x.to_account_id === id) v -= x.to_amount != null ? Number(x.to_amount) || 0 : amt;
      return v;
    };

    const pick = () => {
      if (!f.account || !acc(f.account)) f.account = (f.kind === "expense" && defAcc()) || lastAcc(f.kind) || accounts[0].id;
      if (f.kind === "transfer" && (!f.to || f.to === f.account || !acc(f.to))) {
        const other = accounts.find(a => a.id !== f.account && a.kind === "savings") || accounts.find(a => a.id !== f.account);
        f.to = other ? other.id : null;
      }
      if (f.kind !== "transfer" && f.category && (!cat(f.category) || cat(f.category).kind !== f.kind)) f.category = null;
      if (f.sub && !subsOf(cat(f.category)).some(o => o.id === f.sub)) f.sub = null;
      if (!x && !f.repeatTouched) {
        const sal = f.kind === "income" && isSalaryCat(cat(f.category));
        if (sal && !f.repeat && !rows("rules").some(r => r.active && isSalaryRule(r))) { f.repeat = true; f.repeatAuto = true; }
        else if (!sal && f.repeatAuto) { f.repeat = false; f.repeatAuto = false; }
      }
      if (f.person && !S.data.people.get(f.person)) f.person = null;
      if (chgOn()) {
        const ca = acc(f.account), ct = acc(f.chgTo);
        if (!ct || ct.archived || ct.currency === ca.currency) { const l = chgAccs(ca.currency); f.chgTo = (l.find(o => o.kind === "cash") || l[0] || {}).id || null; }
      }
    };
    const loanPerson = () => f.kind === "loan" && f.person ? S.data.people.get(f.person) : null;
    const loanOut = () => f.lmode !== "in";
    const loanNet = p => netMine(p, loanBalances().get(p.id) || 0);
    const loanLabel = p => !p ? (f.lmode === "in" ? "Money I got" : "Money I gave") : f.lmode === "in" ? `${p.name} ${tr("gave me")}` : `${tr("I gave")} ${p.name}`;
    const convertFor = (amount, from, to) => roundCur(convert(amount, from, to), to);
    const chgOn = () => !x && !f.adjust && f.kind === "expense";
    const chgAccs = c => accounts.filter(o => o.currency !== c);
    const chgOf = a => {
      if (!chgOn() || !a) return null;
      const same = parseAmt(f.chgSame) || 0, other = parseAmt(f.chgOther) || 0;
      const oa = other ? acc(f.chgTo) : null;
      const otherVal = oa && oa.currency !== a.currency ? convertFor(other, oa.currency, a.currency) : 0;
      return same || otherVal ? { same, other, oa: otherVal ? oa : null, otherVal } : null;
    };

    let heroEl = null;
    const ORB_KIND = { expense: "#ff8a73", income: "#34d399", transfer: "#f5c451", loan: "#7aa7ff" };
    const selOrb = () => {
      if ((f.kind === "expense" || f.kind === "income") && f.category && cat(f.category)) return cat(f.category).color;
      if (f.kind === "loan" && loanPerson()) { const p = loanPerson(), i = rows("people").indexOf(p); return pColor(p, Math.max(0, i)); }
      return ORB_KIND[f.kind] || ORB_KIND.expense;
    };
    let lastAmt = null;
    const setKind = k => { f.kind = k; if (!x) f.account = null; f.toTouched = false; f.category = null; f.chgSame = ""; f.chgOther = ""; f.chgTo = null; f.chgField = null; typeMenu = false; panel = "none"; attn = false; catQ = ""; stripX = 0; stripIds = null; f.adding = false; draw(); };
    const draw = () => {
      pick();
      body.dataset.kind = f.kind;
      const a = acc(f.account);
      const cur = a.currency;
      if (curDec(cur) === 0 && f.amount.includes(".")) f.amount = f.amount.split(".")[0];
      const to = f.kind === "transfer" ? acc(f.to) : null;
      const cross = to && to.currency !== cur;
      const display = amountDisplay(cur, "");
      const preview = h("p", { class: "preview num" });
      const afterEl = h("p", { class: "tx-after num" });
      const toInput = cross ? h("input", { id: "f-toamt", class: "input num", inputmode: "decimal", autocomplete: "off", value: f.toAmount, "aria-label": `${to.name} receives`, on: { input: e => { f.toAmount = e.target.value; f.toTouched = true; refresh(); } } }) : null;
      const xf = f.kind === "transfer" ? { from: h("span", { class: "xf-bal num" }), to: h("span", { class: "xf-bal num" }) } : null;
      const look = h("div", { class: "look", hidden: true, role: "status", "aria-live": "polite" });
      if (panel !== "chg" || !chgOn()) f.chgField = null;
      if (f.chgField === "other" && !acc(f.chgTo)) f.chgField = null;
      const chgEls = {};
      const chgSum = panel === "chg" && chgOn() ? h("p", { class: "chg-sum num", role: "status", "aria-live": "polite" }) : null;
      const paintLook = () => {
        const r = !x && !f.adjust ? secondLook(f, a, parseAmt(f.amount)) : null;
        const key = r ? r.k + ":" + (r.t ? r.t.id : r.key) : "";
        if (look.dataset.key === key) return;
        look.dataset.key = key;
        look.hidden = !r;
        look.classList.toggle("sal", !!r && (r.k === "sal" || r.k === "salok"));
        if (!r) return look.replaceChildren();
        const btn = (label, fn, go) => h("button", { type: "button", class: "look-btn" + (go ? " go" : ""), on: { click: fn } }, label);
        if (r.k === "sal" || r.k === "salok") {
          const sr = r.r, m = calName(sr.next_on.slice(0, 7));
          look.replaceChildren(h("span", { class: "look-ico" }, icon(r.k === "salok" ? "check" : "work", "ico sm")),
            r.k === "sal"
              ? h("div", { class: "look-main" }, h("strong", null, `Is this your ${m} salary?`), h("small", { class: "num" }, `Payday is ${tr(dayLabel(sr.next_on))} · ${fmt(Number(sr.amount), sr.currency, { show: true })}`))
              : h("div", { class: "look-main" }, h("strong", null, `Counted as your ${m} salary`), h("small", null, "Payday won't add it again.")),
            h("div", { class: "look-btns" }, r.k === "sal"
              ? [btn("No", () => { f.okSal = sr.id; paintLook(); }), btn("Yes", () => { f.salRule = sr.id; if (!f.category && cat(sr.category_id)) { f.category = sr.category_id; draw(); } else paintLook(); }, true)]
              : btn("Undo", () => { f.salRule = null; f.okSal = sr.id; paintLook(); })));
        } else if (r.k === "dup") {
          const t = r.t, c = cat(t.category_id);
          const when = dfmt({ hour: "numeric", minute: "2-digit" }).format(new Date(t.created_at));
          look.replaceChildren(h("span", { class: "look-ico" }, icon("repeat", "ico sm")),
            h("div", { class: "look-main" }, h("strong", null, "Looks like a repeat"), h("small", { class: "num" }, h("span", null, c ? c.name : a.name), ` · ${fmt(Number(t.amount), t.currency, { show: true })} · `, h("span", null, "added at"), ` ${when}`)),
            h("div", { class: "look-btns" }, btn("Show it", () => { closeSheet(); setTimeout(() => txnSheet(t), 380); }), btn("Add again", () => { f.okDup = t.id; paintLook(); }, true)));
        } else {
          look.replaceChildren(h("span", { class: "look-ico" }, icon("up", "ico sm")),
            h("div", { class: "look-main" }, h("strong", null, h("span", { class: "num" }, `${r.n}× `), h("span", null, "your usual")), h("small", { class: "num" }, h("span", null, r.c ? r.c.name : ""), " · ", h("span", null, "usually"), ` ${money(r.usual, { show: true })}`)),
            h("div", { class: "look-btns" }, btn("It's right", () => { f.okBig = r.key; paintLook(); }, true)));
        }
        if (f.lookSeen !== key) { f.lookSeen = key; look.classList.add("in"); if (navigator.vibrate) navigator.vibrate([6, 40, 6]); }
      };
      const refresh = () => {
        display.set(f.amount);
        if (heroEl && lastAmt !== null && lastAmt !== f.amount && !RM.matches) { heroEl.classList.remove("pulse"); void heroEl.offsetWidth; heroEl.classList.add("pulse"); }
        lastAmt = f.amount;
        const v = parseAmt(f.amount);
        if (v && cross && !f.toTouched) { const d = curDec(to.currency), n = convertFor(v, cur, to.currency); f.toAmount = d ? n.toFixed(d) : String(n); toInput.value = f.toAmount; }
        const conv = !v || cur === mainCur() ? "" : `≈ ${money(toMain(v, cur), { show: true })}`;
        preview.textContent = conv || "\u00a0";
        if (xf) {
          const fb = baseBal(a.id);
          xf.from.replaceChildren(fmt(fb, cur, { show: true }), ...(v ? [h("i", null, " → "), h("b", { class: fb - v < 0 ? "neg" : "" }, fmt(fb - v, cur, { show: true }))] : []));
          if (to) {
            const tb = baseBal(to.id), tv = cross ? parseAmt(f.toAmount) || 0 : v;
            xf.to.replaceChildren(fmt(tb, to.currency, { show: true }), ...(tv ? [h("i", null, " → "), h("b", { class: "up" }, fmt(tb + tv, to.currency, { show: true }))] : []));
          }
          afterEl.hidden = true;
        } else if (f.kind !== "loan" && (!x || f.kind === "expense" || f.kind === "income")) {
          const cb = baseBal(a.id), sign = f.kind === "income" ? 1 : -1, ch = chgOf(a), mv = ch && v ? roundCur(Math.max(0, v - ch.same), cur) : v;
          afterEl.hidden = false;
          afterEl.replaceChildren(...[h("span", null, tr(v ? "Balance after" : "Balance")), v ? h("b", { class: "nx" + (cb + sign * mv < 0 ? " neg" : "") }, fmt(cb + sign * mv, cur, { show: true })) : h("b", null, fmt(cb, cur, { show: true }))]);
        } else afterEl.hidden = true;
        const ch = chgOf(a), cost = ch && v ? roundCur(v - ch.same - ch.otherVal, cur) : null;
        for (const [k, el] of Object.entries(chgEls)) { const t = k === "same" ? f.chgSame : f.chgOther; el.textContent = t ? fmtTyped(t) : "0"; el.classList.toggle("empty", !t); }
        display.classList.toggle("dim", !!f.chgField);
        if (chgSum) chgSum.replaceChildren(...(!ch ? [h("span", null, "Tap a box, then type on the pad.")]
          : !v ? [h("span", null, "Type what you paid on the pad first.")]
          : cost <= 0 ? [h("b", { class: "neg" }, "The change is more than what you paid.")]
          : [h("span", null, "You spent"), " ", h("b", null, fmt(cost, cur, { show: true })), ch.oa ? h("small", null, ` · ${fmt(ch.other, ch.oa.currency, { show: true })} ≈ ${fmt(ch.otherVal, cur, { show: true })}`) : null]));
        const verb = { expense: "Save", income: "Save", transfer: "Transfer", loan: "Save" }[f.kind];
        const need = (f.kind === "expense" || f.kind === "income") && !f.category ? (f.kind === "expense" ? "Pick what it was for" : "Pick where it came from")
          : f.kind === "loan" && !loanPerson() ? "Pick who it's with"
          : f.kind === "transfer" && !f.to ? "Choose where it goes"
          : needsNote() && !f.note.trim() ? "Add a note to save" : null;
        const big = bigMove();
        saveBtn.textContent = !v ? tr("Enter an amount") : need ? tr(need) : `${tr(big ? "Hold to transfer" : verb)} ${fmt(cost > 0 ? cost : v, cur, { show: true })}`;
        saveBtn.className = "btn tx-save" + (!v ? " waiting" : need ? " next" : "");
        saveBtn.__holdSync();
        paintLook();
      };
      const padCur = f.chgField === "other" ? acc(f.chgTo).currency : cur;
      const pad = amountPad(padCur, () => f.chgField === "same" ? f.chgSame : f.chgField === "other" ? f.chgOther : f.amount, v => { if (f.chgField === "same") f.chgSame = v; else if (f.chgField === "other") f.chgOther = v; else f.amount = v; }, refresh);
      const yest = ymd(new Date(Date.now() - 864e5));
      const dateText = f.date === today() ? "Today" : f.date === yest ? "Yesterday" : dayLabel(f.date);
      const lp = loanPerson();
      const needNote = noteRule(f) && !x && f.kind !== "transfer";
      const noteHint = f.kind === "expense" ? "Add a note, like what you bought" : f.kind === "income" ? "Add a note, like who sent it" : f.kind === "loan" ? "What is it for?" : "Add a note";
      const open = k => { err.textContent = ""; const ae = document.activeElement; if (ae && ae.id === "f-note") { ae.blur(); body.classList.remove("noting"); } panel = panel === k ? "none" : k; draw(); };
      const accDot = o => h("span", { class: "tx-dot k-" + (KIND_ICON[o.kind] ? o.kind : "cash") }, icon(KIND_ICON[o.kind] || "cash", "ico sm"));
      const accList = (value, onPick, exclude) => h("div", { class: "pick-list" }, accounts.filter(o => o.id !== exclude).map(o =>
        h("button", { type: "button", class: "pick-row", "aria-pressed": String(o.id === value), on: { click: () => onPick(o.id) } },
          accDot(o), h("span", { class: "pick-name" }, o.name), h("span", { class: "pick-end num" }, fmt(bal.get(o.id) || 0, o.currency)))));
      let panelEl = null;
      if (panel === "acc") panelEl = accList(f.account, id => { f.account = id; f.toTouched = false; panel = "none"; draw(); });
      else if (panel === "to" && f.kind === "transfer") panelEl = accList(f.to, id => { f.to = id; f.toTouched = false; panel = "none"; draw(); }, f.account);
      else if (panel === "date") {
        const day = (label, d) => h("button", { type: "button", class: "pick-row", "aria-pressed": String(f.date === d), on: { click: () => { f.date = d; panel = "none"; draw(); } } }, h("span", { class: "pick-name" }, label));
        panelEl = h("div", { class: "pick-list" }, day("Today", today()), day("Yesterday", yest),
          h("label", { class: "pick-row date-row", "aria-pressed": String(f.date !== today() && f.date !== yest) }, h("span", { class: "pick-name" }, "Another day"),
            h("input", { id: "f-date", class: "input", type: "date", value: f.date, max: ymd(new Date(Date.now() + 366 * 864e5)), "aria-label": "Pick another date", on: { change: e => { if (DATE_RE.test(e.target.value)) { f.date = e.target.value; panel = "none"; draw(); } } } })));
      } else if (panel === "chg" && chgOn()) {
        const others = chgAccs(cur), oa = acc(f.chgTo);
        const field = (k, c) => h("button", { type: "button", class: "chg-row chg-f" + (f.chgField === k ? " on" : ""), "aria-pressed": String(f.chgField === k), "aria-label": `Change back in ${c}`, on: { click: () => { f.chgField = k; draw(); } } },
          h("span", { class: "chg-k" }, h("span", null, "Back in"), ` ${c}`),
          h("span", { class: "chg-in" }, h("span", { class: "chg-cur" }, curSymbol(c)), chgEls[k] = h("span", { class: "chg-v num" })));
        panelEl = h("div", { class: "chg" },
          h("div", { class: "chg-head" }, h("strong", null, "Change back"), h("button", { type: "button", class: "tx-all-x", "aria-label": "Close", on: { click: () => open("chg") } }, icon("close", "ico sm"))),
          field("same", cur),
          oa ? field("other", oa.currency) : null,
          oa && others.length > 1 ? h("div", { class: "chg-to" }, h("small", null, `${tr("Goes into")}`), others.map(o => h("button", { type: "button", class: "tx-chip" + (o.id === f.chgTo ? " on" : ""), "aria-pressed": String(o.id === f.chgTo), on: { click: () => { f.chgTo = o.id; draw(); } } }, accDot(o), h("span", null, o.name))))
            : oa ? h("small", { class: "chg-into" }, h("span", null, "Goes into"), ` ${oa.name}`) : null,
          chgSum);
      } else if (panel !== "cats") panel = "none";

      const adj = !x && f.adjust ? acc(f.account) : null;
      const isLoan = f.kind === "loan", isMove = f.kind === "transfer";
      const top = adj
        ? h("div", { class: "adjust-note" + (f.kind === "income" ? " up" : " down") }, icon(f.kind === "income" ? "up" : "down", "ico sm"),
          h("span", null, h("strong", null, `${adj.name}: ${fmt(f.adjust.from, adj.currency, { show: true })} → ${fmt(f.adjust.to, adj.currency, { show: true })}`),
            h("small", null, f.kind === "income" ? "Pick where this money came from, then save." : "Pick what this money was used for, then save.")))
        : x ? null
        : h("div", { class: "tx-type", role: "tablist" },
          h("button", { type: "button", class: "tx-tab" + (f.kind === "expense" ? " on" : ""), role: "tab", "aria-selected": String(f.kind === "expense"), on: { click: () => setKind("expense") } }, "Spent"),
          h("button", { type: "button", class: "tx-tab" + (f.kind === "income" ? " on" : ""), role: "tab", "aria-selected": String(f.kind === "income"), on: { click: () => setKind("income") } }, "Received"),
          h("button", { type: "button", class: "tx-tab" + (isMove || isLoan ? " on" : "") + (typeMenu ? " open" : ""), "aria-expanded": String(typeMenu), on: { click: () => { typeMenu = !typeMenu; draw(); } } }, isMove ? "Transfer" : isLoan ? "Loan" : "More", icon("down", "ico sm")));
      const menuItem = (ic, title, sub, fn, disabled) => h("button", { type: "button", class: "tx-menu-item", disabled: !!disabled, on: { click: fn } }, h("span", { class: "tx-menu-ico" }, icon(ic, "ico sm")), h("span", null, h("strong", null, title), h("small", null, sub)));
      const menu = typeMenu ? h("div", { class: "tx-menu" },
        menuItem("swap", "Transfer between my accounts", "Like cash to the bank, or to savings", () => setKind("transfer"), accounts.length < 2),
        menuItem("coin", "Loan with a person", "You lent money, or borrowed it", () => setKind("loan")),
        menuItem("people", "Split a bill with friends", "Dinner, rent, a trip…", () => { closeSheet(); go("people"); setTimeout(newGroupSheet, 350); }),
        menuItem("bell", "A bill to pay every month", "Rent, internet, phone… with a reminder", () => { closeSheet(); setTimeout(() => billSheet(null), 350); }),
        menuItem("coin", "Gold, crypto or stocks", "Track what they're worth with live prices", () => { closeSheet(); setTimeout(() => holdingSheet(null), 350); })) : null;

      const chip = (k, lead, text) => h("button", { type: "button", class: "tx-chip" + (panel === k ? " on" : ""), "aria-expanded": String(panel === k), on: { click: () => open(k) } }, lead, h("span", null, text), icon("down", "ico sm"));
      const xfRow = (k, o, label, balEl) => h("button", { type: "button", class: "xf-row" + (panel === k ? " on" : ""), "aria-expanded": String(panel === k), on: { click: () => open(k) } },
        h("span", { class: "xf-k" }, label),
        o ? accDot(o) : h("span", { class: "tx-dot add" }, icon("plus", "ico sm")),
        h("span", { class: "xf-main" }, h("span", { class: "xf-name" }, o ? o.name : tr("Choose")), o ? balEl : null),
        icon("down", "ico sm"));
      const xfBox = xf ? h("div", { class: "xf" },
        xfRow("acc", a, "From", xf.from),
        h("button", { type: "button", class: "xf-swap", "aria-label": "Swap accounts", disabled: !to, on: { click: () => { if (!to) return; const t = f.account; f.account = f.to; f.to = t; f.toTouched = false; f.toAmount = ""; panel = "none"; draw(); } } }, icon("swap", "ico sm")),
        xfRow("to", to, "To", xf.to),
        cross ? h("label", { class: "xf-recv" }, h("span", { class: "xf-recv-t" }, h("span", null, "Receives"), h("small", { class: "num" }, `1 ${cur} = ${fmt(convert(1, cur, to.currency), to.currency, { show: true })}`)), h("span", { class: "xf-recv-in" }, h("span", { class: "xf-cur" }, curSymbol(to.currency)), toInput)) : null) : null;
      const repeatChip = !x && !adj && (f.kind === "expense" || f.kind === "income")
        ? h("button", { type: "button", class: "tx-chip tx-rep" + (f.repeat ? " on" : ""), "aria-pressed": String(f.repeat), "aria-label": "Every month", title: "Every month", on: { click: () => { f.repeat = !f.repeat; f.repeatTouched = true; draw(); if (f.repeat) toast("Repeats every month on this day."); } } }, icon("repeat", "ico sm"), f.repeat ? h("span", null, "Monthly") : null)
        : null;
      const metas = xf ? h("div", { class: "tx-metas" }, chip("date", icon("cal", "ico sm"), dateText)) : h("div", { class: "tx-metas" },
        chip("acc", accDot(a), `${f.kind === "income" || (isLoan && !loanOut()) ? "Into" : "From"} ${a.name}`),
        chip("date", icon("cal", "ico sm"), dateText),
        repeatChip,
        chgOn() ? h("button", { type: "button", class: "tx-chip tx-rep tx-chg" + (panel === "chg" || chgOf(a) ? " on" : ""), "aria-expanded": String(panel === "chg"), "aria-label": "Change back", title: "Change back", on: { click: () => { f.chgField = panel !== "chg" && parseAmt(f.amount) ? "same" : null; open("chg"); } } }, icon("coin", "ico sm")) : null);

      // One screen: categories (or people) always visible right above the number pad, tap any to switch.
      const pulse = () => { saveBtn.classList.remove("ready"); void saveBtn.offsetWidth; saveBtn.classList.add("ready"); };
      const focusNote = () => { if (!parseAmt(f.amount)) return; const n = document.getElementById("f-note"); if (n) n.focus(); };
      const pickCat = id => { if (id !== f.category) { f.sub = null; f.subNew = null; } f.category = id; attn = false; err.textContent = ""; catQ = ""; panel = "none"; draw(); if (needsNote() && !f.note.trim()) focusNote(); else pulse(); };
      const stripBox = (items, allBtn) => {
        const sc = h("div", { class: "tx-strip-scroll", on: { scroll: e => { stripX = e.currentTarget.scrollLeft; } } }, items);
        requestAnimationFrame(() => { sc.scrollLeft = stripX; });
        return h("div", { class: "tx-strip" + (attn ? " attn" : "") }, sc, allBtn);
      };
      let strip = null, allPanel = null, loanMode = null, newPerson = null, subRow = null;
      if (f.kind === "expense" || f.kind === "income") {
        const cats = rows("categories").filter(c => c.kind === f.kind).sort((p, q) => (usage.get(q.id) || 0) - (usage.get(p.id) || 0) || bySort(p, q));
        if (!stripIds || stripIds.kind !== f.kind) stripIds = { kind: f.kind, ids: cats.slice(0, 8).map(c => c.id) };
        if (f.category && !stripIds.ids.includes(f.category)) { stripIds.ids = [f.category, ...stripIds.ids.slice(0, 7)]; stripX = 0; }
        const top = stripIds.ids.map(id => cat(id)).filter(c => c && c.kind === f.kind);
        strip = stripBox(top.map(c => h("button", { type: "button", class: "tx-cat" + (c.id === f.category ? " on" : ""), style: { "--c": c.color }, "aria-pressed": String(c.id === f.category), on: { click: () => pickCat(c.id) } },
          h("span", { class: "tx-cat-ico" }, catGlyph(c, "ico sm")), h("span", { class: "tx-cat-name" }, c.name))),
          h("button", { type: "button", class: "tx-cat all" + (panel === "cats" ? " on" : ""), "aria-expanded": String(panel === "cats"), on: { click: () => { catQ = ""; open("cats"); } } },
            h("span", { class: "tx-cat-ico" }, icon("grid", "ico sm")), h("span", { class: "tx-cat-name" }, "All")));
        if (panel === "cats") {
          const q = catQ.trim().toLowerCase();
          const shown = q ? cats.filter(c => tr(c.name).toLowerCase().includes(q) || c.name.toLowerCase().includes(q)) : cats;
          const more = missingDefaultCats(f.kind).filter(d => !q || tr(d.name).toLowerCase().includes(q) || d.name.toLowerCase().includes(q));
          allPanel = h("section", { class: "tx-all" },
            h("div", { class: "tx-all-head" }, h("strong", null, f.kind === "expense" ? "What was it for?" : "Where did it come from?"),
              h("button", { type: "button", class: "tx-all-x", "aria-label": "Close", on: { click: () => open("cats") } }, icon("close", "ico sm"))),
            cats.length > 9 ? h("label", { class: "cat-search" }, icon("search", "ico sm"), h("input", { id: "f-catq", class: "note-input", type: "search", autocomplete: "off", enterkeyhint: "done", placeholder: "Search", value: catQ, "aria-label": "Search categories", on: { input: e => { catQ = e.target.value; draw(); }, keydown: e => { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } } } })) : null,
            shown.length ? h("div", { class: "cat-tiles" }, shown.map(c => h("button", { type: "button", class: "cat-tile bubble" + (c.id === f.category ? " on" : ""), style: { "--c": c.color }, "aria-pressed": String(c.id === f.category), on: { click: () => pickCat(c.id) } },
              h("span", { class: "bubble-ico" }, catGlyph(c, "ico")), h("span", { class: "bubble-name" }, c.name), c.id === f.category ? h("i", { class: "ct-check" }, icon("check", "ico sm")) : null))) : null,
            more.length ? h("div", { class: "cat-more" }, h("p", { class: "cat-more-h" }, "More categories"), h("div", { class: "cat-tiles" }, more.map(d => h("button", { type: "button", class: "cat-tile bubble add", style: { "--c": d.color }, "aria-label": `${tr("Add")} ${tr(d.name)}`, on: { click: () => {
              const c = addDefaultCat(d);
              toast(`${tr(d.name)} ${tr("added to your categories.")}`);
              pickCat(c.id);
            } } }, h("span", { class: "bubble-ico" }, catGlyph(d, "ico")), h("span", { class: "bubble-name" }, d.name), h("i", { class: "ct-plus" }, icon("plus", "ico sm")))))) : null,
            shown.length || more.length ? null : h("p", { class: "hint center" }, "No category with that name."));
        }
        const sc = cat(f.category);
        if (sc && f.subNew != null) {
          const addNew = () => {
            const res = addSub(sc, f.subNew);
            if (res.error) return fail(err, res.error, document.getElementById("f-subnew"));
            f.sub = res.id; f.subNew = null; err.textContent = "";
            clearTimeout(body.__noteT); body.classList.remove("noting");
            draw(); pulse();
          };
          subRow = h("div", { class: "tx-subnew", style: { "--c": sc.color } },
            h("input", { id: "f-subnew", class: "note-input", maxlength: String(SUB_LEN), autocomplete: "off", enterkeyhint: "done", placeholder: `${tr("New in")} ${tr(sc.name)}`, "aria-label": "New subcategory", value: f.subNew, on: {
              input: e => { f.subNew = e.target.value; err.textContent = ""; },
              keydown: e => { if (e.key === "Enter") { e.preventDefault(); addNew(); } },
              focus: () => { clearTimeout(body.__noteT); body.classList.add("noting"); },
              blur: () => { clearTimeout(body.__noteT); body.__noteT = setTimeout(() => body.classList.remove("noting"), 120); } } }),
            h("button", { type: "button", class: "tx-sub on", on: { mousedown: e => e.preventDefault(), click: addNew } }, "Add"),
            h("button", { type: "button", class: "tx-all-x", "aria-label": "Close", on: { mousedown: e => e.preventDefault(), click: () => { f.subNew = null; err.textContent = ""; body.classList.remove("noting"); draw(); } } }, icon("close", "ico sm")));
        } else if (sc) {
          const list = subsOf(sc);
          subRow = h("div", { class: "tx-subs", role: "group", "aria-label": "Subcategory", style: { "--c": sc.color }, on: { scroll: e => { subX = { id: sc.id, x: e.currentTarget.scrollLeft }; } } },
            list.map(o => h("button", { type: "button", class: "tx-sub" + (o.id === f.sub ? " on" : ""), "aria-pressed": String(o.id === f.sub), on: { click: () => { f.sub = o.id === f.sub ? null : o.id; draw(); } } }, o.name)),
            list.length < MAX_SUBS ? h("button", { type: "button", class: "tx-sub add", "aria-label": "New subcategory", on: { click: () => { f.subNew = ""; if (panel !== "none") panel = "none"; draw(); const n = document.getElementById("f-subnew"); if (n) n.focus(); } } }, icon("plus", "ico sm"), list.length ? "New" : "Subcategory") : null);
          const el = subRow;
          requestAnimationFrame(() => { el.scrollLeft = subX.id === sc.id ? subX.x : 0; });
        }
      } else if (isLoan) {
        const lb = loanBalances();
        const people = rows("people").filter(p => !(linkOf(p) && (LINKED.get(p.id) || {}).viewOnly)).sort((p, q) => Math.abs(toMain(lb.get(q.id) || 0, q.currency)) - Math.abs(toMain(lb.get(p.id) || 0, p.currency)) || bySort(p, q));
        strip = stripBox(people.map((p, i) => h("button", { type: "button", class: "tx-cat" + (p.id === f.person ? " on" : ""), style: { "--c": pColor(p, i) }, "aria-pressed": String(p.id === f.person), on: { click: () => { f.person = p.id; const la = loanAccount(p); if (la) f.account = la; attn = false; f.adding = false; err.textContent = ""; draw(); pulse(); } } },
          h("span", { class: "tx-cat-ico letter" }, p.name.charAt(0).toUpperCase()), h("span", { class: "tx-cat-name" }, p.name))),
          h("button", { type: "button", class: "tx-cat all" + (f.adding ? " on" : ""), "aria-expanded": String(!!f.adding), on: { click: () => { f.adding = !f.adding; err.textContent = ""; draw(); if (f.adding) { const n = document.getElementById("f-newp"); if (n) n.focus(); } } } },
            h("span", { class: "tx-cat-ico" }, icon("plus", "ico sm")), h("span", { class: "tx-cat-name" }, "New")));
        const choice = (mode, label) => h("button", { type: "button", class: "tx-tab" + (f.lmode === mode ? " on" : ""), on: { click: () => { f.lmode = mode; draw(); } } }, label);
        loanMode = lp && !f.adding ? h("div", { class: "tx-type small" }, choice("out", `${tr("I gave")} ${lp.name}`), choice("in", `${lp.name} ${tr("gave me")}`)) : null;
        newPerson = f.adding ? h("section", { class: "tx-all new-person" },
          h("div", { class: "tx-all-head" }, h("strong", null, "Someone new"), h("button", { type: "button", class: "tx-all-x", "aria-label": "Close", on: { click: () => { f.adding = false; draw(); } } }, icon("close", "ico sm"))),
          h("input", { id: "f-newp", class: "input", maxlength: "40", autocomplete: "off", placeholder: "Their name", value: f.newName || "", on: { input: e => { f.newName = e.target.value; } } }),
          h("div", { class: "two" }, [["owes_me", "I gave them"], ["i_owe", "They gave me"]].map(([dir, label]) => h("button", { type: "button", class: "btn alt sm", on: { click: () => {
            const name = String(f.newName || "").trim().replace(/\s+/g, " ").slice(0, 40);
            if (!name) return fail(err, "Type the person's name first.", document.getElementById("f-newp"));
            const p = { id: newId(), name, direction: dir, currency: a.currency, phone: null, share_token: null, sort: Math.max(-1, ...rows("people").map(r => r.sort || 0)) + 1 };
            put("people", p);
            f.person = p.id; f.lmode = dir === "owes_me" ? "out" : "in"; f.newName = ""; f.adding = false; attn = false; stripX = 0; draw(); pulse();
          } } }, label)))) : null;
      }

      const camBtn = f.kind !== "transfer" && !isLoan
        ? h("button", { type: "button", class: "tx-cam" + (f.blob || f.receipt ? " on" : ""), "aria-label": f.blob || f.receipt ? "Receipt attached" : "Scan or attach a receipt", disabled: scanning, on: { click: () => {
          if (f.blob) { f.blob = null; return draw(); }
          if (f.receipt) return receiptViewer(f.receipt, () => { f.receipt = null; draw(); });
          (!x && f.kind === "expense" ? scanInput : receiptInput).click();
        } } }, scanning ? h("span", { class: "spinner", "aria-hidden": "true" }) : icon(f.blob || f.receipt ? "check" : "cam", "ico sm"))
        : null;
      const noteRow = h("label", { class: "tx-note" + (needNote && !f.note.trim() ? " need" : "") }, icon("note", "ico sm"),
        h("input", { id: "f-note", class: "note-input", maxlength: "200", autocomplete: "off", enterkeyhint: "done", placeholder: needNote ? tr(noteHint) : `${tr(noteHint)} ${tr("(optional)")}`, value: f.note, "aria-label": "Note",
          on: { input: e => { f.note = e.target.value; if (f.note.trim()) err.textContent = ""; e.target.parentNode.classList.toggle("need", needNote && !f.note.trim()); refresh(); }, keydown: e => { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } },
            focus: () => { clearTimeout(body.__noteT); if (panel !== "none") { panel = "none"; draw(); } body.classList.add("noting"); },
            blur: () => { clearTimeout(body.__noteT); body.__noteT = setTimeout(() => body.classList.remove("noting"), 120); } } }),
        camBtn, scanInput, receiptInput);
      const sugs = (() => {
        if (f.kind === "transfer") return null;
        const cnt = new Map();
        for (const t of rows("transactions")) {
          if (!t.note || t.occurred_on < cutoff) continue;
          if (f.category ? t.category_id !== f.category : t.kind !== f.kind) continue;
          const n = String(t.note).trim(); if (!n || n.length > 40) continue;
          const k = n.toLowerCase(); const c = cnt.get(k); cnt.set(k, c ? { n: c.n, c: c.c + 1 } : { n, c: 1 });
        }
        const list = [...cnt.values()].sort((p, q) => q.c - p.c).slice(0, 8);
        if (!list.length) return null;
        return h("div", { class: "tx-sugs" }, list.map(o => { const pick = () => { const inp = document.getElementById("f-note"); f.note = o.n; if (inp) { inp.value = o.n; inp.parentNode.classList.remove("need"); } err.textContent = ""; refresh(); }; return h("button", { type: "button", class: "tx-sug", on: {
          pointerdown: e => { e.preventDefault(); e.currentTarget.__p = { x: e.clientX, y: e.clientY, sl: e.currentTarget.parentNode.scrollLeft }; },
          pointercancel: e => { e.currentTarget.__p = null; },
          pointerup: e => { const p = e.currentTarget.__p; e.currentTarget.__p = null; if (!p || Math.abs(e.clientX - p.x) > 8 || Math.abs(e.clientY - p.y) > 8 || Math.abs(e.currentTarget.parentNode.scrollLeft - p.sl) > 2) return; pick(); },
          mousedown: e => e.preventDefault(),
          click: e => { e.preventDefault(); if (e.detail === 0) pick(); } } }, o.n); }));
      })();

      const orbC = selOrb();
      const hero = h("div", { class: "tx-hero" + (xf ? " xfer" : ""), style: { "--orb": orbC } }, h("span", { class: "tx-orb", "aria-hidden": "true" }), h("div", { class: "tx-amount", on: { click: () => { if (panel === "chg" && f.chgField) { f.chgField = null; draw(); } else if (panel !== "none" && panel !== "chg") { panel = "none"; draw(); } } } }, display, preview), xf ? null : afterEl, xfBox, metas);
      heroEl = hero;
      const sh = body.closest(".sheet");
      if (sh) sh.dataset.tk = f.kind;
      const kids = [
        h("div", { class: "hhead tx-head" }, top, menu, hero),
        look,
        panelEl ? h("div", { class: "panel list inline" }, panelEl) : null,
        allPanel || panel === "chg" ? null : strip,
        allPanel || panel === "chg" ? null : subRow,
        loanMode,
        allPanel || newPerson || panel === "chg" ? null : noteRow,
        allPanel || newPerson || panel === "chg" ? null : sugs,
        scanning ? h("small", { class: "hint" }, "Reading the receipt…") : null,
        err,
        allPanel || newPerson || h("div", { class: "panel tx-pad" }, pad)
      ];
      body.dataset.step = "amt";
      keepFocus(() => body.replaceChildren(...kids.filter(Boolean)));
      refresh();
    };

    let saving = false;
    body.addEventListener("submit", async ev => {
      ev.preventDefault();
      if (saving) return;
      err.textContent = "";
      const a = acc(f.account);
      const amount = parseAmt(f.amount);
      if (!amount) { panel = "none"; f.adding = false; draw(); fail(null, "Type the amount on the number pad first.", body.querySelector(".amount-display")); return; }
      if ((f.kind === "expense" || f.kind === "income") && !f.category) { attn = true; catQ = ""; panel = "cats"; draw(); return; }
      if (f.kind === "loan" && !loanPerson()) { attn = true; draw(); fail(err, "Pick who it's with.", body.querySelector(".tx-strip")); return; }
      if (!DATE_RE.test(f.date)) { fail(err, "Pick a date."); return; }
      if (noteRule(f) && !x && f.kind !== "transfer" && !f.note.trim()) { fail(err, f.adjust ? (f.kind === "income" ? "Write where this money came from." : "Write what this money was used for.") : "Write a short note so you remember what it was."); const n = document.getElementById("f-note"); if (n) n.focus(); return; }
      if (f.adjust && !x && !f.category) { attn = true; draw(); fail(err, f.kind === "income" ? "Pick what kind of money this is." : "Pick what it was spent on."); return; }
      if (f.kind === "loan") {
        const p = loanPerson();
        if (!p) return;
        const owed = loanBalances().get(p.id) || 0;
        const loanAmt = roundCur(convert(amount, a.currency, p.currency), p.currency);
        const delta = loanAmt * (loanOut() ? 1 : -1) * (owesMe(p) ? 1 : -1);
        const id = linkOf(p) ? sharedId() : newId(), now = new Date().toISOString(), note = f.note.trim().slice(0, 200) || null;
        const out = loanOut();
        saveLoan(p, { id, person_id: p.id, amount: delta, note, occurred_on: f.date, created_at: now }, [
          { t: "transactions", r: { id: `ln-${id}`, kind: out ? "loan_out" : "loan_in", amount: roundCur(amount, a.currency), currency: a.currency, rate: rateOf(a.currency), account_id: a.id, to_account_id: null, to_amount: null, category_id: null, note, occurred_on: f.date, rule_id: null, receipt: null, created_at: now } }]);
        store.set("lastAcc:loan", a.id);
        store.set("loanAcc:" + p.id, a.id);
        closeSheet();
        const next = owed + delta, nn = netMine(p, next);
        toast(Math.abs(next) < 0.005 ? `Saved. You and ${p.name} are settled.` : `Saved. ${nn > 0 ? `${p.name} owes you` : `You owe ${p.name}`} ${fmt(Math.abs(nn), p.currency, { show: true })}.`);
        return;
      }
      let toAmount = null;
      if (f.kind === "transfer") {
        const to = acc(f.to);
        if (!to || to.id === a.id) { fail(err, "Pick a different account to move money to."); return; }
        toAmount = to.currency === a.currency ? amount : parseAmt(f.toAmount);
        if (!toAmount) { fail(err, `Enter how much ${to.name} receives.`); return; }
      } else if (!f.category) return;
      const chg = chgOf(a);
      const cost = chg ? roundCur(amount - chg.same - chg.otherVal, a.currency) : amount;
      if (!(cost > 0)) { panel = "chg"; draw(); fail(err, "The change is more than what you paid."); return; }
      let receiptNote = null;
      if (f.blob && f.kind !== "transfer") {
        if (!navigator.onLine) receiptNote = "Saved without the photo. Connect to the internet to attach it.";
        else {
          saving = true; saveBtn.disabled = true;
          const path = `${S.uid}/${crypto.randomUUID()}.jpg`;
          let up = null;
          try { up = await sb.storage.from("receipts").upload(path, f.blob, { contentType: "image/jpeg", cacheControl: "3600" }); } catch { up = { error: true }; }
          saving = false; saveBtn.disabled = false;
          if (up.error) receiptNote = "Saved, but the photo couldn't be uploaded. Open the entry to try again.";
          else { if (x && x.receipt) dropReceipt(x.receipt); f.receipt = path; }
        }
      }
      if (x && x.receipt && !f.receipt) dropReceipt(x.receipt);
      const sameRate = x && x.currency === a.currency && Number(x.rate) > 0;
      const salM = !x && !f.adjust && f.salRule ? salaryMatch(f, a, roundCur(amount, a.currency)) : null;
      const salR = salM && salM.id === f.salRule ? salM : null;
      const row = {
        id: x ? x.id : salR ? `${salR.id}@${salR.next_on}` : newId(),
        kind: f.kind, amount: roundCur(cost, a.currency), currency: a.currency,
        rate: sameRate ? Number(x.rate) : rateOf(a.currency),
        account_id: a.id,
        to_account_id: f.kind === "transfer" ? f.to : null,
        to_amount: f.kind === "transfer" ? roundCur(toAmount, acc(f.to).currency) : null,
        category_id: f.kind === "transfer" ? null : f.category,
        sub: f.kind === "transfer" ? null : f.sub || null,
        note: f.note.trim().slice(0, 200) || null,
        occurred_on: f.date,
        receipt: f.kind === "transfer" ? null : f.receipt,
        rule_id: x ? x.rule_id || null : salR ? salR.id : null,
        created_at: x ? x.created_at : new Date().toISOString()
      };
      const items = [];
      if (salR) items.push({ t: "rules", r: { ...salR, next_on: nextMonthDay(salR.next_on, salR.day) } });
      else if (f.repeat && !x && f.kind !== "transfer") {
        const day = Math.min(28, Number(f.date.slice(8)) || 1);
        const ruleId = newId();
        row.rule_id = ruleId;
        items.push({ t: "rules", r: { id: ruleId, kind: f.kind, amount: row.amount, currency: row.currency, account_id: row.account_id, category_id: row.category_id, sub: row.sub, note: row.note, day, next_on: nextMonthDay(f.date, day), active: true } });
      }
      items.unshift({ t: "transactions", r: row });
      const chgRow = chg && chg.oa ? { id: `${row.id}~chg`, kind: "transfer", amount: roundCur(chg.otherVal, a.currency), currency: a.currency, rate: rateOf(a.currency), account_id: a.id, to_account_id: chg.oa.id, to_amount: roundCur(chg.other, chg.oa.currency), category_id: null, note: (row.note ? `Change · ${row.note}` : "Change").slice(0, 200), occurred_on: row.occurred_on, rule_id: null, receipt: null, created_at: row.created_at } : null;
      if (chgRow) items.push({ t: "transactions", r: chgRow });
      const paidBill = !x && f.bill ? S.data.rules.get(f.bill) : null;
      if (paidBill && DATE_RE.test(paidBill.next_on)) items.push({ t: "rules", r: { ...paidBill, next_on: nextMonthDay(paidBill.next_on, paidBill.day) } });
      store.set("lastAcc:" + f.kind, a.id);
      const before = f.kind === "expense" ? budgetState(row.category_id) : null;
      const inMonth = monthOf(row.occurred_on) === thisMonth();
      const safeBefore = inMonth ? safeToSpend() : null;
      const planBefore = inMonth ? planFor(thisMonth()) : null;
      putMany(items);
      closeSheet();
      const after = before ? budgetState(row.category_id) : null;
      const crossed = after && after.c
        ? (after.ratio >= 1 && before.ratio < 1 ? `${after.c.name} is now over its ${money(after.budget, { whole: true, show: true })} budget.`
          : after.ratio >= 0.8 && before.ratio < 0.8 ? `${after.c.name} has used ${Math.round(after.ratio * 100)}% of its budget.` : null)
        : null;
      const overPlan = after && after.left < 0 && before.left >= 0 ? "You're now over this month's plan." : null;
      if (receiptNote) return toast(receiptNote, "error");
      if (x || f.kind === "transfer") {
        if (crossed || overPlan) return toast(crossed || overPlan, "error");
        return toast(x ? "Entry updated." : `${{ expense: "Expense", income: "Income", transfer: "Transfer" }[f.kind]} saved · ${fmt(row.amount, row.currency, { show: true })}`);
      }
      const undoItems = [{ t: "transactions", r: row, del: true }];
      if (chgRow) undoItems.push({ t: "transactions", r: chgRow, del: true });
      if (salR) { undoItems.push({ t: "rules", r: salR }); track("add", "salary_early_add"); }
      else for (const it of items) if (it.t === "rules" && it.r.id === row.rule_id) undoItems.push({ t: "rules", r: it.r, del: true });
      if (paidBill) undoItems.push({ t: "rules", r: paidBill });
      saveIsland({ row, before, after, crossed, overPlan, safeBefore, safeAfter: inMonth ? safeToSpend() : null, planBefore, planAfter: inMonth ? planFor(thisMonth()) : null, undoItems });
    });

    draw();
    let headBtn = null;
    if (x) {
      headBtn = holdify(h("button", { type: "button", class: "head-del", "aria-label": "Hold to delete entry", on: { click: () => {
        const chgT = S.data.transactions.get(`${x.id}~chg`);
        removeRow("transactions", x); if (chgT && !chgT.deleted_at) removeRow("transactions", chgT); closeSheet(); toast("Entry deleted.");
      } } }, icon("trash", "ico sm"), h("span", null, "Hold")), undefined, "Hold the trash button to delete.");
    }
    openSheet(x ? "Edit entry" : "New entry", body, saveBtn, { fill: true, headBtn, cls: "hold-sheet tx-sheet" });
    body.closest(".sheet").dataset.tk = f.kind;
  }

  function balanceSheet(a) {
    const current = Math.round((balances().get(a.id) || 0) * 100) / 100;
    const f = { v: String(current) };
    const err = h("p", { class: "form-err", role: "alert" });
    const diffEl = h("p", { class: "hint num" });
    const showDiff = () => {
      const v = parseSigned(f.v);
      const d = v === null ? 0 : roundCur(v - current, a.currency);
      diffEl.textContent = v === null || !d ? tr("Type the amount the account has now.") : tr(d > 0 ? `That's ${fmt(d, a.currency, { show: true })} more. Next, you'll say where it came from.` : `That's ${fmt(-d, a.currency, { show: true })} less. Next, you'll say what it was used for.`);
    };
    const body = h("form", { class: "form", id: "bal-form", novalidate: true },
      h("p", { class: "hint" }, `${a.name} has ${fmt(current, a.currency, { show: true })} now. If that changed, enter the new amount and we'll record the difference as income or an expense, so your history stays right.`),
      h("label", { class: "field" }, h("span", null, `New balance (${curSymbol(a.currency)})`), h("input", { id: "f-newbal", class: "input num", inputmode: "decimal", autocomplete: "off", value: f.v, on: { input: e => { f.v = e.target.value; showDiff(); } } })),
      diffEl, err,
      h("button", { type: "button", class: "row-btn", on: { click: () => openingSheet(a) } }, "Change the starting balance instead"));
    showDiff();
    const btn = h("button", { type: "submit", class: "btn", form: "bal-form" }, "Continue");
    body.addEventListener("submit", ev => {
      ev.preventDefault();
      const v = parseSigned(f.v);
      if (v === null) return fail(err, "Enter the balance as a number, like 250 or -40.", document.getElementById("f-newbal"));
      const d = roundCur(v - current, a.currency);
      if (!d) { closeSheet(); return toast("No change. The balance is the same."); }
      txnSheet(null, { kind: d > 0 ? "income" : "expense", amount: String(Math.abs(d)), account: a.id, adjust: { from: current, to: roundCur(v, a.currency) } });
    });
    toneSheet([accTone(a), { sub: a.name, big: fmt(current, a.currency, { show: true }) }], "Change balance", body, btn);
  }

  function openingSheet(a) {
    const f = { v: String(Number(a.opening_balance) || 0) };
    const err = h("p", { class: "form-err", role: "alert" });
    const body = h("form", { class: "form", id: "open-form", novalidate: true },
      h("p", { class: "hint" }, `The money ${a.name} had when you started using the app. Changing it moves the balance by the same amount. No note or category needed.`),
      h("label", { class: "field" }, h("span", null, `Starting balance (${curSymbol(a.currency)})`), h("input", { id: "f-open", class: "input num", inputmode: "decimal", autocomplete: "off", value: f.v, on: { input: e => { f.v = e.target.value; } } })),
      err);
    const btn = h("button", { type: "submit", class: "btn", form: "open-form" }, "Save");
    body.addEventListener("submit", ev => {
      ev.preventDefault();
      const v = parseSigned(f.v);
      if (v === null) return fail(err, "Enter the balance as a number, like 250 or -40.", document.getElementById("f-open"));
      put("accounts", { ...a, opening_balance: roundCur(v, a.currency) });
      closeSheet();
      toast(`Starting balance saved. ${a.name} now has ${fmt((balances().get(a.id) || 0), a.currency, { show: true })}.`);
    });
    toneSheet(accTone(a), "Starting balance", body, btn);
  }

  function accountSheet(a) {
    const bal = balances();
    const used = a ? rows("transactions").some(x => x.account_id === a.id || x.to_account_id === a.id) : false;
    const current = a ? bal.get(a.id) || 0 : 0;
    const f = { name: a ? a.name : "", currency: a ? a.currency : mainCur(), kind: a ? a.kind : "bank", balance: a ? String(Number(a.opening_balance) || 0) : "", rate: "" };
    const body = h("form", { class: "form", novalidate: true });
    const err = h("p", { class: "form-err", role: "alert" });
    const draw = () => {
      const kids = [
        h("label", { class: "field" }, h("span", null, "Name"), h("input", { id: "f-aname", class: "input", maxlength: "60", autocomplete: "off", placeholder: "e.g. Cash, Bank Audi, Visa", value: f.name, on: { input: e => { f.name = e.target.value; } } })),
        h("div", { class: "field" }, h("span", { class: "label" }, "Currency"), curSelect("f-acur", f.currency, k => { f.currency = k; f.rate = ""; draw(); }, used), used ? h("p", { class: "hint" }, "The currency can't change once the account has entries.") : null),
        f.currency !== mainCur() ? h("label", { class: "field" }, h("span", null, `Exchange rate: 1 ${mainCur()} = ? ${f.currency}`), h("input", { id: "f-arate", class: "input num", inputmode: "decimal", autocomplete: "off", value: f.rate || String(+(rateOf(f.currency) / rateOf(mainCur())).toPrecision(6)), on: { input: e => { f.rate = e.target.value; } } }), h("p", { class: "hint" }, "Check this matches today's rate. You can change it later in Settings.")) : null,
        h("div", { class: "field" }, h("span", { class: "label" }, "Type"), h("div", { class: "chips wrap" }, Object.entries(KIND_LABEL).map(([k, l]) => h("button", { type: "button", class: "chip", "aria-pressed": String(f.kind === k), on: { click: () => { f.kind = k; draw(); } } }, l)))),
        h("p", { class: "hint" }, "Money moved into a Savings account counts toward your savings goal."),
        h("label", { class: "field" }, h("span", null, a ? `Starting balance (${curSymbol(f.currency)})` : `Balance now (${curSymbol(f.currency)})`), h("input", { id: "f-abal", class: "input num", inputmode: "decimal", autocomplete: "off", placeholder: "0", value: f.balance, on: { input: e => { f.balance = e.target.value; } } }), a ? h("p", { class: "hint" }, `What ${a.name} had when you started. Everything else is calculated from your entries. Now: ${fmt(current, a.currency, { show: true })}.`) : null),
        a ? h("button", { type: "button", class: "btn alt", on: { click: () => balanceSheet(a) } }, "The balance changed? Record it") : null,
        err,
        h("button", { type: "submit", class: "btn" }, a ? "Save account" : "Add account")
      ];
      if (a) {
        kids.push(h("button", { type: "button", class: "btn alt", on: { click: () => { put("accounts", { ...a, archived: !a.archived }); closeSheet(); toast(a.archived ? "Account shown again." : "Account hidden. Its history stays."); } } }, a.archived ? "Show this account again" : "Hide this account"));
        if (!used) kids.push(holdify(h("button", { type: "button", class: "btn danger", on: { click: () => { removeRow("accounts", a); closeSheet(); toast("Account deleted."); } } }, "Hold to delete account"), undefined, "Hold the button to delete."));
      }
      keepFocus(() => body.replaceChildren(...kids.filter(Boolean)));
    };
    body.addEventListener("submit", ev => {
      ev.preventDefault();
      const name = f.name.trim().replace(/\s+/g, " ");
      if (!name || name.length > 60) { fail(err, "Give the account a name."); return; }
      const wanted = parseSigned(f.balance);
      if (wanted === null) { fail(err, "Enter the balance as a number, like 250 or -40."); return; }
      const opening = Math.round(wanted * 100) / 100;
      if (f.currency !== mainCur() && f.rate.trim()) {
        const x = parseRate(f.rate);
        if (!x) return fail(err, "Enter the exchange rate as a number, like 0.92 or 89500.");
        setRate(f.currency, x);
      }
      const maxSort = Math.max(-1, ...rows("accounts").map(r => r.sort || 0));
      put("accounts", a ? { ...a, name, currency: used ? a.currency : f.currency, kind: f.kind, opening_balance: opening } : { id: newId(), name, currency: f.currency, kind: f.kind, opening_balance: opening, sort: maxSort + 1, archived: false });
      closeSheet();
      toast(a ? "Account saved." : "Account added.");
    });
    draw();
    toneSheet([a ? accTone(a) : "#3b74d0", a ? { sub: a.name, big: fmt(current, a.currency, { show: true }) } : null], a ? "Edit account" : "New account", body);
  }

  function categorySheet(c, kind) {
    const f = { name: c ? c.name : "", kind: c ? c.kind : kind || "expense", bucket: c ? groupOf(c) : groupOf(null), color: c ? c.color : COLORS[rows("categories").length % COLORS.length], budget: c && Number(c.budget) ? String(Number(c.budget)) : "", subs: subsOf(c).map(o => ({ ...o })), subNew: "" };
    const body = h("form", { class: "form", novalidate: true });
    const err = h("p", { class: "form-err", role: "alert" });
    const takeSub = () => {
      const name = subName(f.subNew);
      if (!name) return true;
      if (f.subs.some(o => sameName(subName(o.name), name))) { fail(err, "You already have a subcategory with that name.", document.getElementById("f-csub")); return false; }
      if (f.subs.length >= MAX_SUBS) { fail(err, "A category can have up to 20 subcategories."); return false; }
      f.subs.push({ id: newId().slice(0, 13), name });
      f.subNew = ""; err.textContent = "";
      return true;
    };
    const addTyped = () => { if (takeSub()) { draw(); const n = document.getElementById("f-csub"); if (n) n.focus(); } };
    const draw = () => {
      const kids = [h("label", { class: "field" }, h("span", null, "Name"), h("input", { id: "f-cname", class: "input", maxlength: "40", autocomplete: "off", value: f.name, on: { input: e => { f.name = e.target.value; } } }))];
      if (!c) kids.push(seg([["expense", "Spending"], ["income", "Income"]], f.kind, k => { f.kind = k; draw(); }, "Category type"));
      if (f.kind === "expense") {
        kids.push(
          h("div", { class: "field" }, h("span", { class: "label" }, "Part of your plan"), h("div", { class: "chips wrap" }, planGroups().map(g => h("button", { type: "button", class: "chip", "aria-pressed": String(f.bucket === g.id), on: { click: () => { f.bucket = g.id; draw(); } } }, h("span", { class: "swatch", style: { background: g.color } }), `${g.name} · ${g.pct}%`)))),
          h("label", { class: "field" }, h("span", null, `Monthly budget in ${curSymbol(mainCur())} (optional)`), h("input", { id: "f-cbudget", class: "input num", inputmode: "decimal", autocomplete: "off", placeholder: "No budget", value: f.budget, on: { input: e => { f.budget = e.target.value; } } })));
      }
      kids.push(h("div", { class: "field" }, h("span", { class: "label" }, "Subcategories (optional)"),
        h("div", { class: "sub-list", style: { "--c": f.color } },
          f.subs.map(o => h("div", { class: "sub-item" }, h("i", { "aria-hidden": "true" }),
            h("input", { id: `f-csub-${o.id}`, class: "note-input", maxlength: String(SUB_LEN), autocomplete: "off", "aria-label": "Subcategory name", value: o.name, on: { input: e => { o.name = e.target.value; }, keydown: e => { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } } } }),
            h("button", { type: "button", class: "tx-all-x", "aria-label": `${tr("Remove")} ${o.name}`, on: { click: () => { f.subs = f.subs.filter(k => k !== o); draw(); } } }, icon("close", "ico sm")))),
          f.subs.length < MAX_SUBS ? h("div", { class: "sub-item new" }, icon("plus", "ico sm"),
            h("input", { id: "f-csub", class: "note-input", maxlength: String(SUB_LEN), autocomplete: "off", enterkeyhint: "done", placeholder: "New subcategory", "aria-label": "New subcategory", value: f.subNew, on: { input: e => { f.subNew = e.target.value; err.textContent = ""; }, keydown: e => { if (e.key === "Enter") { e.preventDefault(); addTyped(); } } } }),
            h("button", { type: "button", class: "tx-sub on", on: { mousedown: e => e.preventDefault(), click: addTyped } }, "Add")) : null),
        h("p", { class: "hint" }, "They all count in this category's total and budget. If you remove one, its entries stay in the category.")));
      kids.push(h("div", { class: "field" }, h("span", { class: "label" }, "Color"), h("div", { class: "swatches" }, COLORS.map(col => h("button", { type: "button", "aria-label": `Color ${col}`, "aria-pressed": String(f.color === col), style: { background: col }, on: { click: () => { f.color = col; draw(); } } })))), err, h("button", { type: "submit", class: "btn" }, c ? "Save category" : "Add category"));
      if (c) kids.push(holdify(h("button", { type: "button", class: "btn danger", on: { click: () => { removeRow("categories", c); closeSheet(); toast("Category deleted. Its entries show as Uncategorized."); } } }, "Hold to delete category"), undefined, "Hold the button to delete."));
      keepFocus(() => body.replaceChildren(...kids.filter(Boolean)));
    };
    body.addEventListener("submit", ev => {
      ev.preventDefault();
      const name = f.name.trim().replace(/\s+/g, " ");
      if (!name || name.length > 40) { fail(err, "Give the category a name."); return; }
      let budget = null;
      if (f.kind === "expense" && f.budget.trim()) { budget = parseAmt(f.budget); if (!budget) { fail(err, "Enter the budget as a number, like 150."); return; } }
      if (!takeSub()) return;
      const names = f.subs.map(o => subName(o.name).toLowerCase());
      if (names.some(n => !n)) { fail(err, "Give the subcategory a name."); return; }
      if (new Set(names).size !== names.length) { fail(err, "You already have a subcategory with that name."); return; }
      const subs = cleanSubs(f.subs);
      const maxSort = Math.max(-1, ...rows("categories").map(r => r.sort || 0));
      put("categories", c ? { ...c, name, bucket: f.kind === "expense" ? f.bucket : null, color: f.color, budget, subs } : { id: newId(), name, kind: f.kind, subs, bucket: f.kind === "expense" ? f.bucket : null, color: f.color, budget, sort: maxSort + 1 });
      closeSheet();
      toast(c ? "Category saved." : "Category added.");
    });
    draw();
    toneSheet([c ? c.color : "#c9621d", c ? { sub: c.name, big: money(rows("transactions").filter(x => x.category_id === c.id && x.kind === c.kind && monthOf(x.occurred_on) === thisMonth()).reduce((t, x) => t + txMain(x), 0), { whole: true }), pill: "This month" } : null], c ? "Edit category" : "New category", body);
  }

  function ruleSheet(r) {
    const c = cat(r.category_id);
    const f = { amount: String(Number(r.amount)), day: String(r.day), note: r.note || "", active: r.active };
    const body = h("form", { class: "form", novalidate: true });
    const err = h("p", { class: "form-err", role: "alert" });
    const draw = () => {
      const kids = [
        h("p", { class: "hint" }, `${c ? c.name : "Entry"} from ${(acc(r.account_id) || {}).name || "an account"}. Next on ${dayLabel(r.next_on)}.`),
        h("label", { class: "field" }, h("span", null, `Amount (${curSymbol(r.currency)})`), h("input", { id: "f-ramt", class: "input num", inputmode: "decimal", autocomplete: "off", value: f.amount, on: { input: e => { f.amount = e.target.value; } } })),
        h("label", { class: "field" }, h("span", null, "Day of the month (1 to 28)"), h("input", { id: "f-rday", class: "input num", inputmode: "numeric", autocomplete: "off", value: f.day, on: { input: e => { f.day = e.target.value; } } })),
        h("label", { class: "field" }, h("span", null, "Note"), h("input", { id: "f-rnote", class: "input", maxlength: "200", autocomplete: "off", value: f.note, on: { input: e => { f.note = e.target.value; } } })),
        h("label", { class: "check" }, h("input", { id: "f-ractive", type: "checkbox", checked: f.active, on: { change: e => { f.active = e.target.checked; } } }), "Add it automatically every month"),
        err,
        h("button", { type: "submit", class: "btn" }, "Save"),
        holdify(h("button", { type: "button", class: "btn danger", on: { click: () => { removeRow("rules", r); closeSheet(); toast("Repeat stopped. Past entries are kept."); } } }, "Hold to stop repeating"), undefined, "Hold the button to stop it.")
      ];
      keepFocus(() => body.replaceChildren(...kids.filter(Boolean)));
    };
    body.addEventListener("submit", ev => {
      ev.preventDefault();
      const amount = parseAmt(f.amount);
      const day = Number(f.day);
      if (!amount) { fail(err, "Enter an amount."); return; }
      if (!Number.isInteger(day) || day < 1 || day > 28) { fail(err, "Pick a day from 1 to 28."); return; }
      let next = r.next_on;
      if (day !== r.day) {
        const t = today();
        const candidate = `${t.slice(0, 7)}-${pad(day)}`;
        next = candidate > t ? candidate : nextMonthDay(candidate, day);
      }
      put("rules", { ...r, amount: roundCur(amount, r.currency), day, note: f.note.trim().slice(0, 200) || null, active: f.active, next_on: next });
      closeSheet();
      toast("Changes saved.");
    });
    draw();
    toneSheet([r.kind === "income" ? "#17936a" : "#7a5cd2", { sub: r.note || (c ? c.name : "Repeating entry"), big: fmt(Number(r.amount), r.currency, { whole: true }) }], "Monthly entry", body);
  }

  async function shareFile(name, text, type) {
    const file = new File([text], name, { type });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
    const url = URL.createObjectURL(file);
    const a = h("a", { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const b64uToBytes = v => Uint8Array.from(atob(v.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((v.length + 3) % 4)), c => c.charCodeAt(0));
  const deviceId = () => {
    let id = store.get("device", null);
    if (typeof id === "string" && ID_RE.test(id)) return id;
    let g = null, owner = null;
    try { g = localStorage.getItem("wallet:device"); owner = localStorage.getItem("wallet:deviceOwner"); } catch { }
    if (g && ID_RE.test(g) && (!owner || owner === S.uid)) { id = g; try { localStorage.setItem("wallet:deviceOwner", S.uid); } catch { } }
    else id = "dev-" + newId();
    store.set("device", id);
    return id;
  };
  const PUSH = { state: null, time: null, extra: [], busy: false, loading: false };

  async function loadPushState() {
    if (PUSH.loading) return;
    PUSH.loading = true;
    const known = store.get("pushState", null);
    let state = known && known.state ? known.state : "off", time = PUSH.time || (known && known.time) || "21:00";
    try {
      if (!pushSupported()) state = /iPhone|iPad|iPod/.test(navigator.userAgent) && !isStandalone() ? "install" : "unsupported";
      else if (Notification.permission === "denied") state = "denied";
      else if (Notification.permission !== "granted") state = "off";
      else {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        if (reg && !sub) state = "off";
        else if (sub) {
          const { data, error } = await sb.from("push_subs").select("enabled, remind_at, extra_times").eq("id", deviceId()).maybeSingle();
          if (!error) {
            if (data && data.remind_at) time = String(data.remind_at).slice(0, 5);
            if (data && Array.isArray(data.extra_times)) PUSH.extra = data.extra_times.filter(t => /^\d{2}:\d{2}$/.test(t)).slice(0, 3);
            state = data && data.enabled ? "on" : "off";
          }
        }
      }
    } catch { }
    if (state === "on" || state === "off") store.set("pushState", { state, time, extra: PUSH.extra || [] });
    PUSH.state = state; PUSH.time = time; PUSH.loading = false;
    if (S.view === "settings" || S.view === "home") render();
  }

  async function enablePush(time) {
    if (PUSH.busy) return;
    if (!navigator.onLine) return toast("Connect to the internet to turn on reminders.", "error");
    PUSH.busy = true; render();
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { PUSH.state = perm === "denied" ? "denied" : "off"; return toast("Notifications weren't allowed. Turn them on in iPhone Settings → Notifications → Wallet.", "error"); }
      let { data: key, error } = await sb.rpc("push_public_key");
      if (error) return toast("Reminders are unavailable right now. Try again later.", "error");
      if (!key) {
        const init = await sb.functions.invoke("send-reminder", { body: { init: true } });
        if (init.error) {
          return toast("Reminders are unavailable right now. Try again later.", "error");
        }
        ({ data: key } = await sb.rpc("push_public_key"));
        if (!key) return toast("Reminders are unavailable right now. Try again later.", "error");
      }
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      const appKey = b64uToBytes(key);
      try {
        if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey });
      } catch {
        if (sub) await sub.unsubscribe();
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey });
      }
      const j = sub.toJSON();
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Beirut";
      await sb.from("push_subs").delete().eq("endpoint", j.endpoint).neq("id", deviceId());
      const { error: e2 } = await sb.from("push_subs").upsert({ id: deviceId(), user_id: S.uid, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, remind_at: time, extra_times: (PUSH.extra || []).filter(t => t !== time).slice(0, 3), tz, enabled: true, last_sent: null }, { onConflict: "id" });
      if (e2) return toast("Couldn't save the reminder. Try again.", "error");
      PUSH.state = "on"; PUSH.time = time; store.set("pushState", { state: "on", time });
      toast(`Reminder set for ${time} every day.`);
    } catch {
      toast("Couldn't turn on notifications. Make sure BudgetSplit is opened from your Home Screen.", "error");
    } finally {
      PUSH.busy = false; render();
    }
  }

  async function disablePush() {
    if (PUSH.busy) return;
    PUSH.busy = true; render();
    try {
      await sb.from("push_subs").update({ enabled: false }).eq("id", deviceId());
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (sub) await sub.unsubscribe();
      PUSH.state = "off"; store.set("pushState", { state: "off", time: PUSH.time });
      toast("Daily reminder turned off.");
    } catch {
      toast("Couldn't turn it off. Try again.", "error");
    } finally {
      PUSH.busy = false; render();
    }
  }

  async function setPushTime(time) {
    if (!/^\d{2}:\d{2}$/.test(time)) return;
    PUSH.time = time;
    if (PUSH.state !== "on") return;
    const { error } = await sb.from("push_subs").update({ remind_at: time, last_sent: null }).eq("id", deviceId());
    toast(error ? "Couldn't change the time. Try again." : `Reminder moved to ${time}.`, error ? "error" : undefined);
  }

  async function setPushExtra(list) {
    const next = [...new Set(list.filter(t => /^\d{2}:\d{2}$/.test(t) && t !== (PUSH.time || "21:00")))].sort().slice(0, 3);
    const prev = PUSH.extra || [];
    PUSH.extra = next;
    render();
    if (PUSH.state !== "on") return;
    const { error } = await sb.from("push_subs").update({ extra_times: next }).eq("id", deviceId());
    if (error) { PUSH.extra = prev; render(); toast("Couldn't save the reminder. Try again.", "error"); }
    else toast(next.length ? `${tr("Reminders at")} ${[PUSH.time || "21:00", ...next].sort().join(", ")}.` : tr("One reminder a day."));
  }

  async function testPush() {
    if (PUSH.busy) return;
    PUSH.busy = true; render();
    try {
      const { data, error } = await sb.functions.invoke("send-reminder", { body: { test: true } });
      if (error || !data || !data.sent) toast("The test notification couldn't be sent. Try again in a moment.", "error");
      else toast("Test sent. It should arrive in a few seconds.");
    } catch {
      toast("The test notification couldn't be sent. Check your connection.", "error");
    } finally {
      PUSH.busy = false; render();
    }
  }

  const parseRate = raw => {
    const t = String(raw || "").replace(/[,\s]/g, "");
    if (!/^\d+(\.\d{1,8})?$/.test(t)) return null;
    const v = Number(t);
    return v > 0 && v < 1e9 ? v : null;
  };

  const setRate = (cur, x) => {
    const m = mainCur();
    if (cur === m || !(x > 0)) return;
    const rates = { ...settings().rates };
    if (cur === "USD") rates[m] = 1 / x; else rates[cur] = x * rateOf(m);
    saveSettings({ rates });
  };

  function setMainCurrency(next) {
    const old = mainCur();
    if (!CUR_RE.test(next) || next === old) return;
    const factor = rateOf(next) / rateOf(old);
    const items = rows("categories").filter(c => Number(c.budget) > 0).map(c => ({ t: "categories", r: { ...c, budget: roundCur(Number(c.budget) * factor, next) } }));
    const st = settings();
    items.push({ t: "settings", r: { id: settingsId(), data: { ...storedSettings(), main: next, rates: st.rates, income: st.income ? roundCur(st.income * factor, next) : 0, incomeByMonth: Object.fromEntries(Object.entries(st.incomeByMonth).map(([k, v]) => [k, roundCur(v * factor, next)])), incomeSteps: Object.fromEntries(Object.entries(st.incomeSteps).map(([k, v]) => [k, roundCur(v * factor, next)])) } } });
    putMany(items);
    toast(`Totals are now shown in ${next}. Budgets and income were converted.`);
  }

  function curSelect(id, value, onPick, disabled) {
    const used = usedCurrencies();
    const opt = c => h("option", { value: c, selected: c === value }, `${c} · ${curInfo(c).name}`);
    const others = Object.keys(CURRENCIES).filter(c => !used.includes(c));
    const sel = h("select", { id, class: "input cur-select", disabled: !!disabled, "aria-label": "Currency", on: { change: e => onPick(e.target.value) } },
      h("optgroup", { label: "Your currencies" }, used.map(opt)),
      others.length ? h("optgroup", { label: "All currencies" }, others.map(opt)) : null);
    sel.value = value;
    return sel;
  }

  function currencyGroup(group) {
    const m = mainCur();
    const st = settings();
    const manual = st.manualRates.filter(c => usedCurrencies().includes(c));
    const rateRows = usedCurrencies().filter(c => c !== m).map(c => {
      const shown = +(rateOf(c) / rateOf(m)).toPrecision(6);
      const input = h("input", { id: `s-rate-${c}`, class: "input num rate-input", inputmode: "decimal", autocomplete: "off", value: shown.toLocaleString("en-US", { maximumFractionDigits: 6 }), "aria-label": `${c} for 1 ${m}`,
        on: { change: e => { const x = parseRate(e.target.value); if (!x) { toast("Enter a rate like 0.92 or 89,500.", "error"); e.target.value = shown.toLocaleString("en-US", { maximumFractionDigits: 6 }); return; } setRate(c, x); saveSettings({ manualRates: [...new Set([...settings().manualRates, c])] }); toast(`Rate saved: 1 ${m} = ${x.toLocaleString("en-US", { maximumFractionDigits: 6 })} ${c}.`); } } });
      return h("div", { class: "row" }, h("span", { class: "dot neutral" }, curTag(c)), h("span", { class: "row-main" }, h("span", { class: "row-title" }, `1 ${m} =`), h("span", { class: "row-sub" }, st.autoRates && !st.manualRates.includes(c) ? "Automatic" : "Set by you")), input, h("span", { class: "rate-code" }, c));
    });
    return group("Currency",
      h("div", { class: "row" }, h("span", { class: "dot gold" }, curTag(m)), h("span", { class: "row-main" }, h("span", { class: "row-title" }, "Main currency"), h("span", { class: "row-sub wrap" }, "Totals, budgets and insights are shown in it")), curSelect("s-main", m, setMainCurrency)),
      ...rateRows,
      h("div", { class: "row" }, h("span", { class: "dot neutral" }, icon("sync", "ico sm")),
        h("span", { class: "row-main" }, h("span", { class: "row-title" }, "Update rates automatically"), h("span", { class: "row-sub wrap" }, st.autoRates ? (st.ratesAt ? `Last updated ${dayLabel(st.ratesAt).toLowerCase()}` : "Once a day, from a public rate service") : "Rates stay as you set them")),
        h("button", { type: "button", class: "switch", role: "switch", "aria-checked": String(st.autoRates), "aria-label": "Update rates automatically", on: { click: () => { saveSettings({ autoRates: !st.autoRates, ratesAt: "" }); if (!st.autoRates) refreshRates(true); } } }, h("span", { class: "knob" }))),
      st.autoRates && manual.length ? h("button", { type: "button", class: "row-btn", on: { click: () => { saveSettings({ manualRates: [], ratesAt: "" }); refreshRates(true).then(ok => toast(ok ? "Rates updated." : "Rates will update when you're online.")); } } }, `Use automatic rates for ${manual.join(", ")}`) : null,
      h("p", { class: "row-sub", style: { padding: "4px 16px 14px", whiteSpace: "normal" } }, "Add an account in any currency from Settings, Accounts. A rate you type yourself stays until you switch it back to automatic."));
  }

  function reminderGroup(group) {
    if (PUSH.state === null) loadPushState();
    const st = PUSH.state;
    const on = st === "on";
    const time = PUSH.time || "21:00";
    const sw = h("button", { type: "button", class: "switch", role: "switch", "aria-checked": String(on), "aria-label": "Daily reminder", disabled: PUSH.busy || st === null || st === "install" || st === "unsupported",
      on: { click: () => on ? disablePush() : enablePush(document.getElementById("s-remind").value || time) } }, h("span", { class: "knob" }));
    const timeIn = h("input", { id: "s-remind", class: "input time-input", type: "time", value: time, "aria-label": "Reminder time", on: { change: e => setPushTime(e.target.value) } });
    const sub = st === null ? "Checking…"
      : on ? `${tr("Every day at")} ${[time, ...(PUSH.extra || [])].sort().join(", ")}. ${tr("Tells you if nothing is logged yet.")}`
      : st === "install" ? "Add BudgetSplit to your Home Screen first, then open it from there."
      : st === "denied" ? "Notifications are blocked. Allow them in iPhone Settings → Notifications → Wallet."
      : st === "unsupported" ? "This browser can't show notifications."
      : "Get a notification to log what you spent.";
    return group("Daily reminder",
      h("div", { class: "row" }, setIco("bell", "#b07d12"), h("span", { class: "row-main" }, h("span", { class: "row-title" }, "Remind me every day"), h("span", { class: "row-sub wrap" }, sub)), sw),
      h("div", { class: "row" }, setIco("cal", "#5b7083"), h("span", { class: "row-main" }, h("span", { class: "row-title" }, (PUSH.extra || []).length ? "First reminder" : "Time")), timeIn),
      (PUSH.extra || []).map((t, i) => h("div", { class: "row" }, setIco("bell", "#5b7083"), h("span", { class: "row-main" }, h("span", { class: "row-title" }, "Also at")),
        h("input", { class: "input time-input", type: "time", value: t, "aria-label": `${tr("Reminder")} ${i + 2}`, on: { change: e => { const l = [...PUSH.extra]; l[i] = e.target.value; setPushExtra(l); } } }),
        h("button", { type: "button", class: "icon-btn", "aria-label": "Remove this reminder", on: { click: () => setPushExtra(PUSH.extra.filter((_, k) => k !== i)) } }, icon("close", "ico sm")))),
      (PUSH.extra || []).length < 3 && st !== "install" && st !== "unsupported" ? h("button", { type: "button", class: "row-btn", disabled: PUSH.busy, on: { click: () => { const used = new Set([time, ...(PUSH.extra || [])]); const pick = ["09:00", "13:00", "18:00", "22:00", "07:30"].find(t => !used.has(t)) || "12:00"; setPushExtra([...(PUSH.extra || []), pick]); } } }, icon("plus", "ico sm"), "Add another reminder") : null,
      on ? h("button", { type: "button", class: "row-btn", disabled: PUSH.busy, on: { click: testPush } }, PUSH.busy ? "Sending…" : "Send a test notification") : null);
  }

  function exportCsv() {
    const cell = v => {
      let s = v == null ? "" : String(v);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const lines = [["Date", "Type", "Amount", "Currency", `In ${mainCur()}`, "Account", "To account", "Received", "Category", "Subcategory", "Plan group", "Note"].map(cell).join(",")];
    for (const x of rows("transactions").sort(byRecent)) {
      const c = cat(x.category_id), a = acc(x.account_id), b = acc(x.to_account_id);
      lines.push([x.occurred_on, x.kind, x.amount, x.currency, Math.round(txMain(x) * 100) / 100, a && a.name, b && b.name, x.to_amount, c && c.name, (subOf(x) || {}).name, c && c.bucket, x.note].map(cell).join(","));
    }
    shareFile(`wallet-${today()}.csv`, "﻿" + lines.join("\r\n"), "text/csv");
  }

  function exportBackup() {
    const data = { app: "my-wallet", version: 1, exported_at: new Date().toISOString() };
    for (const t of TABLES) data[t] = rows(t).map(r => ({ ...clean(t, r), ...(r.subs ? { subs: r.subs } : null), ...(r.sub ? { sub: r.sub } : null) })).map(({ user_id, ...rest }) => rest);
    shareFile(`wallet-backup-${today()}.json`, JSON.stringify(data, null, 1), "application/json");
  }

  const VALID = {
    accounts: r => typeof r.name === "string" && r.name.length > 0 && r.name.length <= 60 && CUR_RE.test(String(r.currency)) && Object.keys(KIND_LABEL).includes(r.kind),
    categories: r => typeof r.name === "string" && r.name.length > 0 && r.name.length <= 40 && ["expense", "income"].includes(r.kind),
    transactions: r => ["expense", "income", "transfer", "loan_out", "loan_in", "invest"].includes(r.kind) && Number(r.amount) > 0 && CUR_RE.test(String(r.currency)) && Number(r.rate) > 0 && DATE_RE.test(String(r.occurred_on)) && typeof r.account_id === "string",
    rules: r => ["expense", "income"].includes(r.kind) && Number(r.amount) > 0 && CUR_RE.test(String(r.currency)) && Number.isInteger(r.day) && r.day >= 1 && r.day <= 28 && DATE_RE.test(String(r.next_on)),
    settings: r => !!r.data && typeof r.data === "object" && !Array.isArray(r.data),
    people: r => typeof r.name === "string" && r.name.length > 0 && r.name.length <= 40 && ["owes_me", "i_owe"].includes(r.direction) && CUR_RE.test(String(r.currency)) && (r.phone == null || PHONE_RE.test(r.phone)) && (r.share_token == null || TOKEN_RE.test(r.share_token)),
    loan_entries: r => typeof r.person_id === "string" && Number(r.amount) !== 0 && Number.isFinite(Number(r.amount)) && DATE_RE.test(String(r.occurred_on))
  };

  async function onRestoreFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 20e6) return toast("That file is too big to be a wallet backup.");
    try {
      const json = JSON.parse(await file.text());
      const items = [];
      for (const t of TABLES) {
        for (const r of Array.isArray(json[t]) ? json[t] : []) {
          if (!r || typeof r !== "object" || !ID_RE.test(String(r.id)) || !VALID[t](r)) continue;
          const row = Object.fromEntries(COLS[t].filter(c => c !== "user_id" && c !== "deleted_at").map(c => [c, r[c] ?? DEFAULTS[c] ?? null]));
          if (t === "settings") row.id = settingsId();
          if (t === "categories") row.subs = cleanSubs(r.subs);
          if (t === "transactions" || t === "rules") row.sub = SUB_ID.test(String(r.sub || "")) ? String(r.sub) : null;
          if (t === "transactions" && row.receipt && !String(row.receipt).startsWith(S.uid + "/")) row.receipt = null;
          items.push({ t, r: row });
        }
      }
      if (!items.length) return toast("No wallet records found in that file.");
      S.restore = items;
      render();
    } catch {
      toast("That file isn't a wallet backup.");
    }
  }

  const passField = (id, placeholder, auto) => {
    const input = h("input", { id, class: "input", type: "password", autocomplete: auto, maxlength: "72", placeholder, "aria-label": placeholder });
    return input;
  };

  function renderNewPassword() {
    shell = null;
    const err = h("p", { class: "form-err", role: "alert" });
    const input = passField("np-pass", "10+ characters", "new-password");
    const btn = h("button", { class: "btn login-go", type: "submit" }, "Save new password");
    const title = h("h1", { class: "start-title" }, "Choose a new password");
    const panel = h("form", { class: "start-panel", novalidate: true },
      h("p", { class: "start-note" }, S.email),
      h("div", { class: "start-fields" }, startField("np-pass", "lock", "New password", input)),
      err, btn);
    panel.addEventListener("submit", async ev => {
      ev.preventDefault();
      const v = input.value;
      if (v.length < 10) return fail(err, "Use a password of at least 10 characters.", panel.querySelector(".start-field"));
      btn.disabled = true;
      const { error } = await sb.auth.updateUser({ password: v });
      btn.disabled = false;
      if (error) return fail(err, /same|different/i.test(error.message || "") ? "Choose a password you haven't used here before." : /weak|pwned/i.test(error.message || "") ? "That password is too weak. Try a longer one." : "Couldn't save the password. Request a new link and try again.");
      if (VAULT.raw) await rewrapVault("wrapped_pw", v);
      else { const unlocked = await unlockVault(v); if (unlocked.need) S.unlockNeed = "recovery"; }
      toast("Password changed. You're signed in.");
      render();
      recoverySheet();
      sync();
    });
    startPage(title, panel);
    input.focus();
  }

  function passwordSheet() {
    const err = h("p", { class: "form-err", role: "alert" });
    const cur = passField("cp-cur", "Current password", "current-password");
    const next = passField("cp-new", "New password (10+ characters)", "new-password");
    const btn = h("button", { type: "submit", class: "btn", form: "cp-form" }, "Change password");
    const body = h("form", { class: "form", id: "cp-form", novalidate: true },
      h("label", { class: "field" }, h("span", null, "Current password"), cur),
      h("label", { class: "field" }, h("span", null, "New password"), next),
      err);
    body.addEventListener("submit", async ev => {
      ev.preventDefault();
      if (!navigator.onLine) return fail(err, "Connect to the internet to change your password.");
      if (!cur.value) return fail(err, "Enter your current password.", cur);
      if (next.value.length < 10) return fail(err, "Use a new password of at least 10 characters.", next);
      if (next.value === cur.value) return fail(err, "Choose a password different from the current one.", next);
      btn.disabled = true;
      const check = await sb.auth.signInWithPassword({ email: S.email, password: cur.value });
      if (check.error || !check.data.session) { btn.disabled = false; return fail(err, check.error && check.error.status === 429 ? "Too many attempts. Wait a minute and try again." : "The current password isn't correct.", cur); }
      setSession(check.data.session);
      const { error } = await sb.auth.updateUser({ password: next.value });
      btn.disabled = false;
      if (error) return fail(err, /weak|pwned/i.test(error.message || "") ? "That password is too weak. Try a longer one." : "Couldn't change the password. Try again.");
      if (!(await rewrapVault("wrapped_pw", next.value))) { closeSheet(); return toast("Password changed, but your data key wasn't updated. Change the password again while online.", "error"); }
      closeSheet();
      toast("Password changed.");
    });
    toneSheet("#5f7085", "Change password", body, btn);
  }

  const LOCK = { el: null, hiddenAt: 0, busy: false };
  const lockSupported = () => !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext);
  const lockCfg = () => { const c = store.get("lock", null); return c && typeof c.id === "string" ? c : null; };
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = str => Uint8Array.from(atob(str), c => c.charCodeAt(0));

  async function verifyDevice() {
    const cfg = lockCfg();
    if (!cfg) return true;
    try {
      const got = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname, allowCredentials: [{ type: "public-key", id: unb64(cfg.id), transports: ["internal"] }], userVerification: "required", timeout: 60000 } });
      return !!got;
    } catch { return false; }
  }

  async function enableLock() {
    if (!lockSupported()) return toast("This device can't lock the app with Face ID or a passcode.", "error");
    try {
      const cred = await navigator.credentials.create({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rp: { name: "BudgetSplit", id: location.hostname },
        user: { id: new TextEncoder().encode(S.uid).slice(0, 64), name: S.email || "BudgetSplit", displayName: "BudgetSplit" },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
        timeout: 60000, attestation: "none" } });
      if (!cred) throw new Error("none");
      store.set("lock", { id: b64(cred.rawId) });
      toast("App lock is on. You'll be asked to unlock when you open the app.");
    } catch {
      toast("App lock wasn't turned on.", "error");
    }
    render();
  }

  async function disableLock() {
    if (!(await verifyDevice())) return toast("Unlock first to turn off the app lock.", "error");
    try { localStorage.removeItem(lsKey("lock")); } catch { }
    toast("App lock turned off.");
    render();
  }

  function showLock() {
    if (LOCK.el || !lockSupported()) return;
    const tryUnlock = async () => {
      if (LOCK.busy) return;
      LOCK.busy = true;
      const ok = await verifyDevice();
      LOCK.busy = false;
      if (!ok) return;
      LOCK.el.remove(); LOCK.el = null; LOCK.hiddenAt = 0; paintBar();
    };
    LOCK.el = h("div", { class: "lock start full", role: "dialog", "aria-modal": "true", "aria-label": "BudgetSplit is locked" }, ringMark(),
      h("div", { class: "start-low" },
        h("h2", { class: "start-title" }, "BudgetSplit is locked"),
        h("p", null, "Unlock with Face ID, Touch ID or your device passcode."),
        h("button", { type: "button", class: "start-btn main", on: { click: tryUnlock } }, icon("lock", "ico"), "Unlock"),
        h("button", { type: "button", class: "start-btn", on: { click: () => { LOCK.el.remove(); LOCK.el = null; signOut(); } } }, "Sign out instead")));
    document.querySelectorAll(".overlay").forEach(o => o.remove());
    document.body.classList.remove("locked");
    document.body.append(LOCK.el);
    paintBar();
    tryUnlock();
  }

  function privacySheet() {
    const part = (t, d) => h("div", { class: "prose-part" }, h("h3", null, t), h("p", null, d));
    toneSheet("#7a5cd2", "Privacy and your data", h("div", { class: "prose" },
      part("What is stored", "Your accounts, entries, categories, plan, the people you track and their balances, your settings, and your email address for signing in. Your data is never sold."),
      part("Usage", "The app records which screens and features are used, the device type and the app version, to fix problems and improve the app. These records never include amounts, names or notes."),
      part("Gio, the AI assistant", "Only when you ask Gio a question, the question and a short summary of your numbers are sent to Groq, an AI service, to write the answer. The app does not store the conversation."),
      part("Where it lives", "Your data is kept in the app's database and a copy stays on this device so the app works offline. It travels encrypted between your device and the server."),
      part("Who can see it", "Only you. Names, amounts, notes, balances, your plan and your settings are encrypted on your device with a key made from your password before they are saved, so the database holds only unreadable text. The app's administrator cannot read them and sees only your email, sign-in dates and record counts."),
      part("What is not encrypted", "Dates, currencies, which entry belongs to which account or category (as codes, not names) and receipt photos. Receipt photos are private to your account but stored as normal images."),
      part("If you forget your password", "You can reset it by email and keep your data, because the server holds a locked copy of your key that it releases only to your signed-in account. For maximum privacy, turn off “Reset password by email” in Security: the server then keeps no copy, and only your recovery key can restore your data."),
      part("Private pages", "A private page you create for a person shows only that person's balance and history, to anyone who has the link. Turn the link off at any time and it stops working."),
      part("Receipts and exchange rates", "Receipt photos are stored privately under your account and only you can open them. Exchange rates come from a public rate service; nothing about you is sent to it."),
      part("Notifications", "If you turn on the daily reminder, this device's notification address is stored so the reminder can be delivered. Turning it off removes it."),
      part("Your control", "Export your entries or a full backup at any time from Settings. Deleting your account removes it and all of its data permanently."),
      legalLinks("sheet-legal")));
  }

  function deleteAccountSheet() {
    const err = h("p", { class: "form-err", role: "alert" });
    const pass = passField("da-pass", "Your password", "current-password");
    const word = h("input", { id: "da-word", class: "input", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", placeholder: "DELETE", "aria-label": "Type DELETE to confirm" });
    const btn = h("button", { type: "submit", class: "btn danger sure", form: "da-form", disabled: true }, "Delete my account and all data");
    word.addEventListener("input", () => { btn.disabled = word.value.trim().toUpperCase() !== "DELETE"; });
    const body = h("form", { class: "form", id: "da-form", novalidate: true },
      h("p", { class: "hint" }, "This permanently removes your account and every entry, account, person, private page and reminder in it. It can't be undone. Download a backup first if you want to keep a copy."),
      isOAuth() ? null : h("label", { class: "field" }, h("span", null, "Password"), pass),
      h("label", { class: "field" }, h("span", null, "Type DELETE to confirm"), word),
      err);
    body.addEventListener("submit", async ev => {
      ev.preventDefault();
      if (!navigator.onLine) return fail(err, "Connect to the internet to delete your account.");
      if (!isOAuth() && !pass.value) return fail(err, "Enter your password.", pass);
      btn.disabled = true;
      const res = await sb.functions.invoke("account", { body: { action: "delete", confirm: "DELETE", password: pass.value } });
      if (res.error) {
        btn.disabled = false;
        let msg = "Couldn't delete the account. Check your connection and try again.";
        try { const r = res.error.context; if (r && typeof r.json === "function") { const j = await r.json(); if (j && j.error) msg = j.error; } } catch { }
        return fail(err, msg);
      }
      closeSheet();
      await signOut();
      toast("Your account and all its data were deleted.");
    });
    toneSheet("#c94a48", "Delete account", body, btn);
  }

  const VAULT = { key: null, raw: null };
  const te = new TextEncoder(), td = new TextDecoder();
  const rand = n => crypto.getRandomValues(new Uint8Array(n));
  const b64u8 = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
  const toUrl = s => s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const fromUrl = s => s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const aesKey = raw => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  async function sealWith(key, obj) {
    const iv = rand(12);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, te.encode(JSON.stringify(obj))));
    const out = new Uint8Array(12 + ct.length);
    out.set(iv); out.set(ct, 12);
    return "v1." + b64u8(out);
  }
  async function openWith(key, str) {
    if (typeof str !== "string" || !str.startsWith("v1.")) throw new Error("format");
    const raw = unb64(str.slice(3));
    return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.subarray(0, 12) }, key, raw.subarray(12))));
  }
  async function kdf(secret, salt) {
    const base = await crypto.subtle.importKey("raw", te.encode(secret), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: unb64(salt), iterations: 310000 }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  const SECRET = {
    accounts: { name: "•", opening_balance: 0 },
    categories: { name: "•", budget: null, subs: null },
    transactions: { amount: 1, to_amount: null, rate: 1, note: null, sub: null },
    rules: { amount: 1, note: null, sub: null },
    settings: { data: {} },
    people: { name: "•", phone: null, color: null, emoji: null, photo: null },
    loan_entries: { amount: 1, note: null, pays: null }
  };
  const shareKeys = new Map();
  const shareKey = async skey => {
    if (!shareKeys.has(skey)) shareKeys.set(skey, await aesKey(unb64(fromUrl(skey))));
    return shareKeys.get(skey);
  };
  async function sealRow(t, row, src) {
    const secret = {};
    for (const [k, placeholder] of Object.entries(SECRET[t])) {
      secret[k] = row[k] === undefined ? src[k] ?? null : row[k];
      if (COLS[t].includes(k)) row[k] = k === "to_amount" && row[k] != null ? 1 : placeholder;
      else delete row[k];
    }
    row.senc = undefined;
    if (t === "people") {
      secret.skey = src.skey || null;
      secret.link = src.link || null;
      row.senc = !src.deleted_at && src.share_token && src.skey ? await sealWith(await shareKey(src.skey), { name: secret.name, currency: row.currency, direction: row.direction, from: settings().name || "" }) : null;
    }
    if (t === "loan_entries") {
      const p = S.data.people.get(src.person_id);
      row.senc = !src.deleted_at && p && p.share_token && p.skey ? await sealWith(await shareKey(p.skey), { id: row.id, amount: secret.amount, note: secret.note, pays: secret.pays || null, date: row.occurred_on, at: src.created_at || null }) : null;
    }
    if (row.senc === undefined) delete row.senc;
    row.enc = await sealWith(VAULT.key, secret);
    return row;
  }
  async function openRow(t, r) {
    if (!r.enc) { delete r.enc; delete r.senc; return true; }
    try {
      const secret = await openWith(VAULT.key, r.enc);
      for (const k of Object.keys(SECRET[t])) if (k in secret) r[k] = secret[k];
      if (t === "people") { r.skey = typeof secret.skey === "string" ? secret.skey : null; r.link = typeof secret.link === "string" ? secret.link : null; }
      delete r.enc; delete r.senc;
      return true;
    } catch { return false; }
  }
  async function setVaultKey(raw) {
    VAULT.raw = raw;
    VAULT.key = await aesKey(raw);
    store.set("dk", b64u8(raw));
  }
  async function loadVaultKey() {
    VAULT.key = null; VAULT.raw = null;
    const saved = store.get("dk", null);
    if (typeof saved !== "string") return;
    try { const raw = unb64(saved); if (raw.length === 32) { VAULT.raw = raw; VAULT.key = await aesKey(raw); } } catch { VAULT.key = null; VAULT.raw = null; }
  }
  const newRecovery = () => { const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; return [...rand(24)].map(x => a[x % 32]).join("").replace(/(.{4})/g, "$1-").slice(0, -1); };
  const normRecovery = s => String(s || "").toUpperCase().replace(/[^A-Z2-9]/g, "");
  const wrapKey = async (secret, salt) => sealWith(await kdf(secret, salt), { k: b64u8(VAULT.raw) });

  async function escrow(action, extra) {
    try {
      const res = await sb.functions.invoke("account", { body: { action, ...(extra || {}) } });
      return res.error ? null : res.data || null;
    } catch { return null; }
  }
  async function ensureEscrow() {
    if (!VAULT.raw || !navigator.onLine || settings().strictVault || store.get("escrow", 0) === 1) return;
    const res = await escrow("escrow-put", { k: b64u8(VAULT.raw) });
    if (res && res.ok) store.set("escrow", 1);
  }

  async function unlockVault(password, recovery) {
    let row = null;
    try {
      const res = await sb.from("vault").select("salt, wrapped_pw, wrapped_rc").eq("user_id", S.uid).maybeSingle();
      if (res.error) return { error: "network" };
      row = res.data;
    } catch { return { error: "network" }; }
    if (!row) {
      const raw = rand(32);
      const salt = b64u8(rand(16));
      const code = newRecovery();
      const k = b64u8(raw);
      const wrapped_rc = await sealWith(await kdf(normRecovery(code), salt), { k });
      const ins = await sb.from("vault").insert({ user_id: S.uid, salt, wrapped_pw: password ? await sealWith(await kdf(password, salt), { k }) : wrapped_rc, wrapped_rc });
      if (ins.error) return ins.error.code === "23505" ? unlockVault(password, recovery) : { error: "network" };
      await setVaultKey(raw);
      S.recoveryCode = code;
      if (!password) await ensureEscrow();
      S.fullPull = true; S.last = {};
      try { await pull(); } catch { }
      const items = [];
      for (const t of TABLES) for (const r of S.data[t].values()) items.push({ t, r });
      if (items.length) putMany(items);
      return { ok: true };
    }
    let raw = null;
    if (password) { try { raw = unb64((await openWith(await kdf(password, row.salt), row.wrapped_pw)).k); } catch { raw = null; } }
    if (!raw && !recovery) {
      const kept = await escrow("escrow-get");
      if (kept && typeof kept.k === "string") {
        try { const got = unb64(kept.k); if (got.length === 32) { raw = got; VAULT.raw = raw; if (password) await sb.from("vault").update({ wrapped_pw: await wrapKey(password, row.salt), updated_at: new Date().toISOString() }).eq("user_id", S.uid); } } catch { raw = null; }
      }
    }
    if (!raw && recovery) {
      try { raw = unb64((await openWith(await kdf(normRecovery(recovery), row.salt), row.wrapped_rc)).k); } catch { return { error: "recovery" }; }
      VAULT.raw = raw;
      if (password) {
        const up = await sb.from("vault").update({ wrapped_pw: await wrapKey(password, row.salt), updated_at: new Date().toISOString() }).eq("user_id", S.uid);
        if (up.error) return { error: "network" };
      }
    }
    if (!raw || raw.length !== 32) return { need: "recovery" };
    await setVaultKey(raw);
    S.fullPull = true; S.last = {};
    return { ok: true };
  }
  async function rewrapVault(field, secret) {
    if (!VAULT.raw) return false;
    try {
      const { data: row } = await sb.from("vault").select("salt").eq("user_id", S.uid).maybeSingle();
      if (!row) return false;
      const { error } = await sb.from("vault").update({ [field]: await wrapKey(secret, row.salt), updated_at: new Date().toISOString() }).eq("user_id", S.uid);
      return !error;
    } catch { return false; }
  }

  function recoverySheet() {
    const code = S.recoveryCode;
    if (!code) return;
    S.recoveryCode = null;
    toneSheet("#d39a1c", "Save your recovery key", h("div", { class: "form" },
      h("p", { class: "hint" }, "Your data is now encrypted, so nobody else can read it in the database. If you forget your password you can reset it by email. This key is a second way to get your data back, and the only way if you turn off reset by email in Settings. Keep it somewhere safe."),
      h("p", { class: "recovery-code num" }, code),
      h("button", { type: "button", class: "btn alt", on: { click: () => copyText(code) } }, "Copy the key")),
      h("button", { type: "button", class: "btn", on: { click: () => { closeSheet(); setTimeout(render, 400); } } }, "I've saved it"));
  }
  async function newRecoveryKey() {
    if (!navigator.onLine) return toast("Connect to the internet to create a recovery key.", "error");
    const code = newRecovery();
    if (!(await rewrapVault("wrapped_rc", normRecovery(code)))) return toast("Couldn't create a recovery key. Try again.", "error");
    S.recoveryCode = code;
    recoverySheet();
  }

  function renderUnlock() {
    shell = null;
    const oauth = isOAuth();
    const needRecovery = S.unlockNeed === "recovery" || oauth;
    const err = h("p", { class: "form-err", role: "alert" });
    const pass = passField("ul-pass", "Your password", "current-password");
    const rec = needRecovery ? h("input", { id: "ul-rec", class: "input", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", placeholder: "XXXX-XXXX-XXXX-XXXX-XXXX-XXXX", "aria-label": "Recovery key" }) : null;
    const btn = h("button", { class: "btn login-go", type: "submit" }, "Unlock");
    const title = h("h1", { class: "start-title" }, "Unlock your data");
    const panel = h("form", { class: "start-panel", novalidate: true },
      h("p", { class: "start-note" }, oauth ? "Reset by email is turned off for this account, so your recovery key is needed to open your encrypted data on this device." : needRecovery ? "Your password was changed by email, so your recovery key is needed once to open your encrypted data." : "Your data is encrypted with your password. Enter it once on this device."),
      h("div", { class: "start-fields" }, oauth ? null : startField("ul-pass", "lock", "Password", pass), rec ? startField("ul-rec", "shield", "Recovery key", rec) : null),
      err, btn,
      h("button", { type: "button", class: "link-btn login-link center", on: { click: signOut } }, "Sign out"));
    panel.addEventListener("submit", async ev => {
      ev.preventDefault();
      if (!oauth && !pass.value) return fail(err, "Enter your password.", panel.querySelector(".start-field"));
      if (rec && normRecovery(rec.value).length !== 24) return fail(err, "Enter the 24-character recovery key.", rec);
      if (!navigator.onLine) return fail(err, "Connect to the internet to unlock your data.");
      btn.disabled = true;
      if (!oauth) {
        const check = await sb.auth.signInWithPassword({ email: S.email, password: pass.value });
        if (check.error || !check.data.session) { btn.disabled = false; return fail(err, check.error && check.error.status === 429 ? "Too many attempts. Wait a minute and try again." : "Incorrect password."); }
        setSession(check.data.session);
      }
      const res = await unlockVault(oauth ? null : pass.value, rec ? rec.value : null);
      btn.disabled = false;
      if (res.need) { S.unlockNeed = "recovery"; return renderUnlock(); }
      if (res.error) return fail(err, res.error === "recovery" ? "That recovery key isn't correct." : "Couldn't unlock. Check your connection and try again.");
      S.unlockNeed = null;
      render();
      recoverySheet();
      sync();
    });
    startPage(title, panel);
    (oauth ? rec : pass).focus();
  }

  async function signOut() {
    S.armed = null;
    stopLive();
    try { await sb.auth.signOut({ scope: "local" }); } catch { }
    const gone = S.uid;
    if (gone) { saveProfiles(profiles().filter(x => x.uid !== gone)); wipeLocal(gone); }
    try {
      localStorage.removeItem("wallet:lastUser");
      localStorage.removeItem("wallet:oauth");
    } catch { }
    const next = profiles().find(x => parked(x.uid));
    if (next) {
      try { localStorage.setItem("wallet-auth", parked(next.uid)); localStorage.setItem("wallet:lastUser", next.uid); } catch { }
      setOAuth(!!next.oauth);
      location.reload();
      return;
    }
    S.session = null; S.uid = null; S.offline = false; S.outbox = []; S.last = {};
    VAULT.key = null; VAULT.raw = null; S.unlockNeed = null; S.recoveryCode = null;
    ADMIN.allowed = null; ADMIN.data = null;
    for (const t of TABLES) S.data[t] = new Map();
    shell = null;
    S.view = "home";
    render();
  }

  function setSession(session) {
    const changed = S.uid !== session.user.id;
    S.session = session;
    try { localStorage.setItem("wallet:known", "1"); localStorage.removeItem("wallet:sess:" + session.user.id); localStorage.removeItem("wallet:adding"); } catch { }
    S.email = session.user.email || "";
    S.offline = false;
    if (changed) {
      S.uid = session.user.id;
      try { localStorage.setItem("wallet:lastUser", S.uid); } catch { }
      loadCache();
      shell = null;
    }
    rememberProfile();
  }

  async function recover() {
    if (!sb) return;
    let session = null;
    try { const { data } = await sb.auth.getSession(); session = data.session; } catch { session = null; }
    if (session) { setSession(session); render(); sync(); }
    else if (S.offline && navigator.onLine) { S.offline = false; render(); }
  }

  async function start() {
    applyLang();
    try {
      const seen = localStorage.getItem("wallet:version");
      if (!localStorage.getItem("wallet:changesSeen")) localStorage.setItem("wallet:changesSeen", seen && cmpVer(seen, VERSION) < 0 ? seen : VERSION);
      localStorage.setItem("wallet:version", VERSION);
    } catch { }
    S.month = thisMonth();
    if (!CFG.supabaseUrl || !CFG.supabaseAnonKey || !window.supabase) return render();
    sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "wallet-auth" }
    });
    const groupJoin = location.hash.match(/^#group=([A-Za-z0-9_-]{32,64}\.[A-Za-z0-9_-]{43})$/);
    if (groupJoin) { try { localStorage.setItem("wallet:joinGroup", groupJoin[1]); } catch { } history.replaceState(null, "", location.pathname); }
    const shared = location.hash.match(/^#share=(.+)$/);
    if (shared) return renderShared(shared[1]);
    const hp = new URLSearchParams(location.hash.slice(1));
    if (hp.get("type") === "recovery" && hp.get("access_token") && hp.get("refresh_token")) {
      history.replaceState(null, "", location.pathname);
      let res = null;
      try { res = await sb.auth.setSession({ access_token: hp.get("access_token"), refresh_token: hp.get("refresh_token") }); } catch { res = null; }
      if (res && !res.error && res.data.session) { setSession(res.data.session); await loadVaultKey(); return renderNewPassword(); }
      S.notice = "That reset link has expired. Request a new one.";
    } else if (hp.get("access_token") && hp.get("refresh_token")) {
      history.replaceState(null, "", location.pathname);
      let res = null;
      try { res = await sb.auth.setSession({ access_token: hp.get("access_token"), refresh_token: hp.get("refresh_token") }); } catch { res = null; }
      if (res && !res.error && res.data.session) {
        setOAuth(true);
        setSession(res.data.session);
        await loadVaultKey();
        if (!VAULT.key) { const unlocked = await unlockVault(null); if (unlocked.need) S.unlockNeed = "recovery"; }
      } else S.notice = "Sign-in didn't complete. Try again.";
    } else if (hp.get("error_code") || hp.get("error")) {
      history.replaceState(null, "", location.pathname);
      S.notice = /recovery|otp/i.test(hp.get("error_code") || "") ? "That reset link has expired or was already used. Request a new one." : "Sign-in didn't complete. Try again.";
    }
    sb.auth.onAuthStateChange((event, session) => {
      if (session && (event === "TOKEN_REFRESHED" || event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
        if (S.uid === session.user.id) S.session = session;
      }
    });
    let last = null;
    try { last = localStorage.getItem("wallet:lastUser"); } catch { last = null; }
    if (last) {
      S.uid = last;
      S.booting = true;
      loadCache();
      render();
    }
    let session = null;
    try { const { data } = await sb.auth.getSession(); session = data.session; } catch { session = null; }
    S.booting = false;
    if (session) { setSession(session); await loadVaultKey(); }
    else if (last && !navigator.onLine) { S.offline = true; }
    else if (last) { S.uid = null; shell = null; }
    render();
    if (S.session && lockCfg()) showLock();
    if (S.session && VAULT.key) recoverySheet();
    if (S.session) { sync(); track("open", "start"); track("lang", LANG); setTimeout(checkAdmin, 4000); }
    if (S.session && location.hash === "#add") { history.replaceState(null, "", location.pathname); txnSheet(null); }
    if (S.session && location.hash === "#gio") { history.replaceState(null, "", location.pathname); assistantSheet(); }
    if (S.session && location.hash === "#split") { history.replaceState(null, "", location.pathname); go("people"); }
    let reopen = null;
    try { reopen = sessionStorage.getItem("wallet:reopen"); sessionStorage.removeItem("wallet:reopen"); } catch { }
    if (S.session && reopen === "appearance") { go("settings"); settingsOpen("appearance"); }
    let view = null;
    try { view = sessionStorage.getItem("wallet:view"); sessionStorage.removeItem("wallet:view"); } catch { }
    if (S.session && view && view !== "home" && !reopen && /^(activity|insights|people|settings|plan|admin)$/.test(view)) go(view);
  }

  window.addEventListener("online", () => { if (S.offline || !S.session) recover(); else sync(); renderStatus(); });
  window.addEventListener("offline", renderStatus);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") { LOCK.hiddenAt = Date.now(); flushTrack(); return; }
    if (S.session && LOCK.hiddenAt && Date.now() - LOCK.hiddenAt > 30 * 60000) track("open", "resume");
    if (S.uid && lockCfg() && LOCK.hiddenAt && Date.now() - LOCK.hiddenAt > 60000) showLock();
    if (S.offline) recover(); else sync();
    loadInbox(true);
  });
  setInterval(() => { if (document.visibilityState === "visible" && S.session) sync(); }, 120000);
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false, wantsReload = false;
    const busy = () => !!document.querySelector(".overlay, .viewer") || (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName));
    const bootAt = Date.now();
    let touched = false, awayAt = 0;
    for (const ev of ["pointerdown", "keydown"]) addEventListener(ev, () => { touched = true; }, { capture: true, passive: true, once: true });
    const applyUpdate = () => {
      if (reloaded || !wantsReload || busy()) return;
      reloaded = true;
      location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController) return;
      wantsReload = true;
      if (!touched && Date.now() - bootAt < 6000) applyUpdate();
    });
    navigator.serviceWorker.register("sw.js").then(reg => {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") { awayAt = Date.now(); return; }
        if (wantsReload && awayAt && Date.now() - awayAt > 10 * 60000) return applyUpdate();
        if (!awayAt || Date.now() - awayAt > 60000) reg.update().catch(() => { });
      });
    }).catch(() => { });
  }

  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  applyTheme();
  const IOS_APP = navigator.standalone === true && /iPhone|iPad|iPod/.test(navigator.userAgent);
  const LOADED_DARK = themeIsDark(themePref());
  let schemeT = 0;
  const schemeCheck = () => {
    clearTimeout(schemeT);
    if (!IOS_APP || document.visibilityState !== "visible" || themeIsDark(themePref()) === LOADED_DARK) return;
    if (document.querySelector(".overlay, .viewer") || (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))) { schemeT = setTimeout(schemeCheck, 1500); return; }
    try { sessionStorage.setItem("wallet:view", S.view || "home"); } catch { }
    clearTimeout(persistTimer);
    try { persist(); } catch { }
    location.reload();
  };
  if (darkQuery.addEventListener) darkQuery.addEventListener("change", () => { applyTheme(); schemeCheck(); });
  document.addEventListener("visibilitychange", schemeCheck);
  window.addEventListener("hashchange", () => { if (location.hash !== "#add" && location.hash !== "#split" && location.hash !== "") location.reload(); });
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", e => {
    if (!e.data || !S.session) return;
    if (e.data.type === "open-add") txnSheet(null);
    if (e.data.type === "open-split") { closeSheet(); go("people"); }
    if (e.data.type === "open-home") { closeSheet(); loadInbox(true); go("home"); }
  });
  let dockRaf = 0;
  window.addEventListener("scroll", () => { if (!shell) return; shell.top.classList.toggle("scrolled", window.scrollY > 4); if (!dockRaf) dockRaf = requestAnimationFrame(() => { dockRaf = 0; dockCheck(); }); }, { passive: true });
  (() => {
    let y0 = null, dy = 0;
    window.addEventListener("touchstart", e => {
      y0 = null;
      if (!shell || !S.session || window.scrollY > 0 || document.querySelector(".overlay") || e.touches.length !== 1) return;
      y0 = e.touches[0].clientY; dy = 0;
    }, { passive: true });
    window.addEventListener("touchmove", e => {
      if (y0 == null) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      const d = Math.min(80, dy * 0.45);
      shell.ptr.style.transform = `translate(-50%, ${d}px) rotate(${d * 4}deg)`;
      shell.ptr.style.opacity = String(Math.min(1, d / 55));
      shell.ptr.classList.toggle("ready", d >= 55);
    }, { passive: true });
    window.addEventListener("touchend", () => {
      if (y0 == null) return;
      if (dy * 0.45 >= 55) sync();
      shell.ptr.style.transform = ""; shell.ptr.style.opacity = ""; shell.ptr.classList.remove("ready");
      y0 = null;
    });
  })();
  initSwipe();
  initSettingsSwipe();
  start();
})();
