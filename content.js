const CHECKOUT_URL = /(^|[\/.\-_])(checkouts?|shipment|shipping|place-?order|confirm-?order|trade\/confirm|gp\/buy)([\/.\-_]|$)/i;
const IGNORED_URL = /thank|success|order-received|purchase|order-?list|\/orders?(\/|$)|polic|\/help/i;
const PAY_BUTTON = /^(buat pesanan|bayar( sekarang)?|pilih pembayaran|lanjut(kan)? (ke )?pembayaran|place (your )?order|pay now|complete (order|purchase)|confirm and pay)\b/i;
const TOTAL_LABEL = /(total (pembayaran|tagihan|belanja|payment)|grand total|order total)/i;
const PRICE = /^Rp\s?[\d.]+$/;
const EXTRA = /learn more|pelajari|protection|proteksi/i;
const EXPENSIVE = 0.3;
const toNumber = (text) => Number(text.replace(/\D/g, ""));
const rupiah = (value) => "Rp" + value.toLocaleString("id-ID");

function hasPayButton() {
  return [...document.querySelectorAll("button, [role=button], input[type=submit], a")].some((el) => {
    const text = (el.value || el.textContent).replace(/\s+/g, " ").trim();
    return text.length < 40 && PAY_BUTTON.test(text) && el.getClientRects().length > 0;
  });
}

function isCheckout() {
  if (IGNORED_URL.test(location.pathname)) return false;
  const signs = [
    CHECKOUT_URL.test(location.hostname + location.pathname),
    hasPayButton(),
    TOTAL_LABEL.test(document.body.innerText)
  ];
  return signs.filter(Boolean).length >= 2;
}

function showReminder(title, message, lock) {
  document.getElementById("impulse-reminder")?.remove();
  const box = document.createElement("dialog");
  box.id = "impulse-reminder";
  box.style.cssText = "width:340px;padding:24px;background:#fff;color:#1e293b;border:2px solid #0f766e;border-radius:12px;font:14px/1.5 sans-serif";

  const heading = document.createElement("strong");
  heading.textContent = title;
  heading.style.fontSize = "18px";
  const text = document.createElement("p");
  text.textContent = message;
  text.style.margin = "8px 0 16px";

  const form = document.createElement("form");
  const input = document.createElement("input");
  input.type = "password";
  input.placeholder = "Checkout password";
  input.autocomplete = "off";
  input.style.cssText = "width:100%;box-sizing:border-box;padding:10px;border:1px solid #94a3b8;border-radius:8px";
  const error = document.createElement("p");
  error.style.cssText = "margin:4px 0;min-height:20px;color:#b91c1c";
  const button = document.createElement("button");
  button.textContent = lock ? "Unlock checkout" : "Got it";
  button.style.cssText = "width:100%;padding:10px;background:#0f766e;color:#fff;border:0;border-radius:8px;cursor:pointer";
  const back = document.createElement("button");
  back.type = "button";
  back.textContent = "Back to cart";
  back.style.cssText = "width:100%;margin-top:8px;padding:10px;background:#fff;color:#0f766e;border:1px solid #0f766e;border-radius:8px;cursor:pointer";
  back.onclick = () => location.assign("/cart");

  form.onsubmit = async (event) => {
    event.preventDefault();
    if (!lock || (await checkPassword(input.value, lock))) return box.remove();
    error.textContent = "Wrong password. Try again.";
    input.value = "";
  };
  if (lock) {
    box.addEventListener("cancel", (event) => event.preventDefault());
    const reopen = () => box.isConnected && !box.open && box.showModal();
    new MutationObserver(reopen).observe(box, { attributeFilter: ["open"] });
    form.append(input, error, button, back);
  } else {
    form.append(button);
  }

  box.append(heading, text, form);
  document.body.append(box);
  box.showModal();
}

function readShopee(lines) {
  const start = lines.findIndex((l) => /^(produk dipesan|products? ordered)/i.test(l));
  if (start < 0) return [];

  const items = [];
  for (let i = start + 1; i < lines.length - 2; i++) {
    if (!PRICE.test(lines[i]) || !/^\d+$/.test(lines[i + 1]) || !PRICE.test(lines[i + 2])) continue;
    let n = i - 1;
    while (n > start && (PRICE.test(lines[n]) || /^(variasi|variation)/i.test(lines[n]))) n--;
    if (n > start && !EXTRA.test(lines[n])) items.push(lines[n]);
  }
  return items;
}

function readTokopedia(lines) {
  const items = [];
  lines.forEach((l, i) => {
    if (!/^\d+\s*x\s*Rp\s?[\d.]+$/i.test(l)) return;
    const above = lines.slice(Math.max(0, i - 2), i).filter((t) => !EXTRA.test(t) && !/Rp\s?\d/.test(t));
    const name = above.sort((a, b) => b.length - a.length)[0];
    if (name) items.push(name);
  });
  return items;
}

function readCheckout() {
  const lines = document.body.innerText.split("\n").map((l) => l.trim()).filter(Boolean);
  const items = location.hostname.endsWith("tokopedia.com") ? readTokopedia(lines) : readShopee(lines);

  let total = 0;
  lines.forEach((l, i) => {
    if (/^total (payment|pembayaran|tagihan)/i.test(l) && PRICE.test(lines[i + 1] || "")) total = toNumber(lines[i + 1]);
  });
  return { items, total };
}

async function remind({ items, total }) {
  const { profile, lock } = await chrome.storage.local.get(["profile", "lock"]);
  if (!profile) return showReminder("Set up your reminder", "Click the extension icon and enter your budget first.");

  const results = items.map((name) => ({ name, group: personalGroup(classifyItem(name), profile.needs, name) }));
  const namesOf = (group) => results.filter((r) => r.group === group).map((r) => r.name.slice(0, 60)).join(", ");
  const wants = namesOf("want");
  const unsure = namesOf("unsure");
  const free = profile.income - profile.fixed - profile.savings;
  const expensive = free <= 0 || total / free >= EXPENSIVE;

  const messages = [];
  if (wants) messages.push(`This looks like a want: ${wants}.`);
  if (unsure) messages.push(`Do you really need this? ${unsure}.`);
  if (free <= 0) messages.push("You have no free money left this month.");
  else if (messages.length || expensive) messages.push(`${rupiah(total)} is ${Math.round((total / free) * 100)}% of your free money this month.`);
  if (messages.length) showReminder(wants || expensive ? "Think twice before you pay" : "Quick check before you pay", messages.join(" "), lock);
}

let remindedUrl = null;
setInterval(() => {
  const url = location.origin + location.pathname;
  if (url === remindedUrl) return;
  remindedUrl = null;
  document.getElementById("impulse-reminder")?.remove();
  if (!isCheckout()) return;

  const checkout = readCheckout();
  if (!checkout.items.length || !checkout.total) return;
  remindedUrl = url;
  remind(checkout);
}, 1500);