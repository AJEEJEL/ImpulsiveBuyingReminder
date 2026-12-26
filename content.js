function injectReminderStyles() {
  if (document.getElementById("impulse-reminder-style")) return;
  const style = document.createElement("style");
  style.id = "impulse-reminder-style";
  style.textContent = `
    #impulse-reminder::backdrop {
      background: rgba(9, 9, 11, 0.5);
    }
    #impulse-reminder {
      padding: 0;
      border: 1px solid #e4e4e7;
      border-radius: 10px;
      background: #ffffff;
      color: #18181b;
      width: 360px;
      max-width: calc(100vw - 32px);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 13.5px;
      line-height: 1.5;
    }
    #impulse-reminder * {
      box-sizing: border-box;
      font-family: inherit;
    }
    #impulse-reminder .ir-body {
      padding: 20px;
    }
    #impulse-reminder .ir-kicker {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #71717a;
      margin: 0 0 4px;
    }
    #impulse-reminder .ir-title {
      display: block;
      font-size: 17px;
      font-weight: 600;
      letter-spacing: -0.02em;
      color: #09090b;
      margin: 0 0 12px;
    }
    #impulse-reminder .ir-message {
      margin: 0 0 16px;
      padding: 10px 12px;
      border-left: 3px solid #d97706;
      background: #fafafa;
      color: #27272a;
      font-size: 13px;
      line-height: 1.45;
    }
    #impulse-reminder .ir-input {
      width: 100%;
      padding: 9px 10px;
      border: 1px solid #d4d4d8;
      border-radius: 6px;
      font-size: 13px;
      color: #18181b;
      background: #ffffff;
      outline: none;
    }
    #impulse-reminder .ir-input:focus {
      border-color: #18181b;
    }
    #impulse-reminder .ir-error {
      margin: 6px 0 10px;
      min-height: 18px;
      font-size: 12px;
      color: #dc2626;
    }
    #impulse-reminder .ir-btn-primary {
      width: 100%;
      padding: 9px 12px;
      background: #18181b;
      color: #ffffff;
      border: 1px solid #18181b;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }
    #impulse-reminder .ir-btn-primary:hover {
      background: #27272a;
    }
    #impulse-reminder .ir-btn-secondary {
      width: 100%;
      margin-top: 8px;
      padding: 8px 12px;
      background: #ffffff;
      color: #18181b;
      border: 1px solid #d4d4d8;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }
    #impulse-reminder .ir-btn-secondary:hover {
      background: #f4f4f5;
    }
  `;
  document.head.appendChild(style);
}

function showReminder(title, message, lock) {
  document.getElementById("impulse-reminder")?.remove();
  injectReminderStyles();

  const box = document.createElement("dialog");
  box.id = "impulse-reminder";

  const body = document.createElement("div");
  body.className = "ir-body";

  const kicker = document.createElement("p");
  kicker.className = "ir-kicker";
  kicker.textContent = "Impulse Buying Reminder";

  const heading = document.createElement("strong");
  heading.className = "ir-title";
  heading.textContent = title;

  const text = document.createElement("p");
  text.className = "ir-message";
  text.textContent = message;

  const form = document.createElement("form");
  const input = document.createElement("input");
  input.type = "password";
  input.className = "ir-input";
  input.placeholder = "Checkout password";
  input.autocomplete = "off";

  const error = document.createElement("p");
  error.className = "ir-error";

  const button = document.createElement("button");
  button.className = "ir-btn-primary";
  button.textContent = lock ? "Unlock checkout" : "Got it";

  const back = document.createElement("button");
  back.type = "button";
  back.className = "ir-btn-secondary";
  back.textContent = "Back to cart";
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

  body.append(kicker, heading, text, form);
  box.append(body);
  document.body.append(box);
  box.showModal();
}