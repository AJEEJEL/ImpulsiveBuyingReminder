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
  for (const field of FIELDS) profile[field] = Number(byId(field).value);
  await chrome.storage.local.set({ profile });

  const free = profile.income - profile.fixed - profile.savings;
  byId("result").textContent = `Saved! Free money: Rp${free.toLocaleString("id-ID")}`;
});

chrome.storage.local.get("profile").then(({ profile }) => {
  if (!profile) return;
  for (const field of FIELDS) byId(field).value = profile[field];
  for (const box of boxes) box.checked = profile.needs.includes(box.value);
});

byId("savePassword").addEventListener("click", async () => {
  const { lock } = await chrome.storage.local.get("lock");
  const message = byId("passwordResult");
  if (lock && !(await checkPassword(byId("oldPassword").value, lock))) {
    message.textContent = "Current password is wrong.";
    return;
  }
  const password = byId("newPassword").value;
  if (password.length < 4) {
    message.textContent = "Use at least 4 characters.";
    return;
  }
  const salt = crypto.randomUUID();
  await chrome.storage.local.set({ lock: { salt, hash: await hashPassword(password, salt) } });
  byId("oldPassword").value = byId("newPassword").value = "";
  message.textContent = "Password saved!";
});