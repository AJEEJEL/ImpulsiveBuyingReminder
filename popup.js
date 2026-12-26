const LABELS = {
  gaming: "Gaming", film_musik: "Movies & music", kecantikan: "Beauty",
  kamera: "Camera & audio", elektronik: "Electronics", handphone_tablet: "Phone & tablet",
  komputer_laptop: "Computer & laptop", buku: "Books",
  office_stationery: "Office & stationery", olahraga: "Sports",
  otomotif: "Automotive", fashion_anak: "Kids fashion", fashion_muslim: "Muslim fashion",
  fashion_dewasa: "Clothes, shoes & bags"
};
const FIELDS = ["income", "fixed", "savings"];
const byId = (id) => document.getElementById(id);

const parseNumber = (val) => Number(String(val).replace(/\D/g, "")) || 0;
const formatNumber = (val) => {
  const digits = String(val).replace(/\D/g, "");
  return digits ? Number(digits).toLocaleString("en-US") : "";
};

for (const field of FIELDS) {
  const input = byId(field);
  input.addEventListener("input", () => {
    input.value = formatNumber(input.value);
  });
}

for (const [category, text] of Object.entries(LABELS)) {
  const label = document.createElement("label");
  const box = document.createElement("input");
  box.type = "checkbox";
  box.value = category;
  label.append(box, " " + text);
  byId("needs").append(label);
}
const boxes = [...document.querySelectorAll("#needs input")];

byId("save").addEventListener("click", async () => {
  const profile = { needs: boxes.filter((b) => b.checked).map((b) => b.value) };
  for (const field of FIELDS) profile[field] = parseNumber(byId(field).value);
  await chrome.storage.local.set({ profile });

  const free = profile.income - profile.fixed - profile.savings;
  byId("result").textContent = `Saved. Free money: Rp${free.toLocaleString("en-US")}`;
});

chrome.storage.local.get("profile").then(({ profile }) => {
  if (!profile) return;
  for (const field of FIELDS) byId(field).value = formatNumber(profile[field]);
  for (const box of boxes) box.checked = profile.needs.includes(box.value);
});

byId("savePassword").addEventListener("click", async () => {
  const { lock } = await chrome.storage.local.get("lock");
  const message = byId("passwordResult");
  if (lock && !(await checkPassword(byId("oldPassword").value, lock))) {
    message.style.color = "#dc2626";
    message.textContent = "Current password is wrong.";
    return;
  }
  const password = byId("newPassword").value;
  if (password.length < 4) {
    message.style.color = "#dc2626";
    message.textContent = "Use at least 4 characters.";
    return;
  }
  const salt = crypto.randomUUID();
  await chrome.storage.local.set({ lock: { salt, hash: await hashPassword(password, salt) } });
  byId("oldPassword").value = byId("newPassword").value = "";
  message.style.color = "#059669";
  message.textContent = "Password saved.";
});