import { asInput, categories, DEMO_MONTH, newMonth, parseMoney } from "./budget.js";
import { activity, ahead, escape, overview, plan } from "./views.js";
import { download, loadBudget, saveBudget, transactionCSV, validMonth, verifyBudget } from "./storage.js";

const view = document.querySelector("#view");
const monthInput = document.querySelector("#month");
const dialog = document.querySelector("#editor");
const status = document.querySelector("#status");
const routes = { overview, plan, activity, ahead };
const groups = { transaction: "items", bill: "bills", goal: "goals" };
let budget = loadBudget();
let filter = "all";
let toastTimer;

const current = () => budget.months[budget.active];
const route = () => Object.hasOwn(routes, location.hash.slice(1)) ? location.hash.slice(1) : "overview";
const uniqueId = () => globalThis.crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16)).join("-");

function notice(message) {
  clearTimeout(toastTimer);
  status.textContent = message;
  status.classList.add("visible");
  toastTimer = setTimeout(() => status.classList.remove("visible"), 3500);
}

function render() {
  const page = route();
  monthInput.value = budget.active;
  document.querySelector("#data-label").textContent = budget.sample ? "SAMPLE HOUSEHOLD" : "YOUR HOUSEHOLD";
  view.innerHTML = routes[page](current(), budget.active, filter);
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === `#${page}`) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (budget.sample && page === "overview") {
    view.insertAdjacentHTML("beforeend", `<p class="sample-note">You’re exploring a sample budget. <button class="quiet" data-action="fresh">Start my own budget</button></p>`);
  }
}

function commit(message) {
  try {
    saveBudget(budget);
    notice(message);
  } catch {
    notice("Updated for this session. Browser storage is unavailable; export a backup to keep it.");
  }
  render();
}

function modal(title, fields, saveLabel, remove = false) {
  dialog.innerHTML = `<form id="dialog-form"><div class="panel-head"><h2>${title}</h2><button type="button" aria-label="Close dialog" class="quiet close">×</button></div>
    <div class="dialog-fields">${fields}</div><p id="dialog-error" role="alert"></p>
    <div class="dialog-actions">${remove ? '<button type="button" class="quiet danger" id="remove">Delete</button>' : ""}
    <button type="button" class="button close">Cancel</button><button class="button primary" type="submit">${saveLabel}</button></div></form>`;
  for (const close of dialog.querySelectorAll(".close")) close.onclick = () => dialog.close();
  dialog.showModal();
  return dialog.querySelector("form");
}

function lastDay(month) {
  const [year, number] = month.split("-").map(Number);
  const last = new Date(0);
  last.setUTCFullYear(year, number, 0);
  return last.toISOString().slice(0, 10);
}

function edit(kind, id) {
  const group = current()[groups[kind]];
  const item = group.find(row => row.id === id);
  const isGoal = kind === "goal";
  const isTransaction = kind === "transaction";
  const date = item?.date ?? `${budget.active}-01`;
  const money = (name, title, cents, min) => `<label>${title}<input name="${name}" type="number" step=".01" min="${min}" max="99999999" value="${cents === undefined ? "" : asInput(cents)}" required></label>`;
  const options = (isTransaction ? ["", ...categories.map(([name]) => name)] : categories.map(([name]) => name))
    .map(name => `<option value="${escape(name)}" ${name === item?.category ? "selected" : ""}>${escape(name || "Income")}</option>`).join("");
  const form = modal(`${item ? "Edit" : "Add"} ${kind}`, `
    <label>${kind === "transaction" ? "Description" : "Name"}<input name="name" maxlength="100" value="${escape(item?.name ?? "")}" required autofocus></label>
    ${isGoal ? money("target", "Target amount", item?.target, ".01") + money("saved", "Saved so far", item?.saved ?? 0, "0")
    : `<label>${isTransaction ? "Date" : "Due date"}<input name="date" type="date" min="${budget.active}-01" max="${lastDay(budget.active)}" value="${date}" required></label>
      <label>Category<select name="category">${options}</select></label>${money("amount", "Amount", item?.amount, ".01")}`}`, "Save", Boolean(item));
  if (item) dialog.querySelector("#remove").onclick = () => {
    group.splice(group.indexOf(item), 1);
    dialog.close();
    commit("Deleted.");
  };
  form.onsubmit = event => {
    event.preventDefault();
    const input = new FormData(form);
    const name = input.get("name").trim();
    if (!name) {
      dialog.querySelector("#dialog-error").textContent = "Enter a name or description.";
      return;
    }
    const next = { id: item?.id ?? uniqueId(), name };
    if (isGoal) Object.assign(next, { target: parseMoney(input.get("target")), saved: parseMoney(input.get("saved")) });
    else Object.assign(next, { amount: parseMoney(input.get("amount")), date: input.get("date"), category: input.get("category") });
    if (item) group[group.indexOf(item)] = next;
    else group.push(next);
    dialog.close();
    commit("Saved.");
  };
}

function changePayment(action, id) {
  const month = current();
  const bill = month.bills.find(item => item.id === id);
  if (!bill) return;
  if (action === "pay" && !bill.payment) {
    bill.payment = uniqueId();
    month.items.push({ id: bill.payment, billId: bill.id, name: bill.name, date: bill.date, category: bill.category, amount: bill.amount });
  } else if (action === "unpay" && bill.payment) {
    month.items = month.items.filter(item => item.id !== bill.payment);
    delete bill.payment;
  } else return;
  commit(action === "pay" ? "Bill paid and recorded." : "Payment undone.");
}

function restore() {
  const form = modal("Restore a budget backup",
    '<p>Restoring replaces all months on this device. Export your current backup first if you want to keep it.</p><label>Common Cents JSON backup<input name="backup" type="file" accept=".json,application/json" required></label>', "Replace budget");
  form.onsubmit = async event => {
    event.preventDefault();
    try {
      const file = new FormData(form).get("backup");
      if (file.size > 8000000) throw new Error();
      const restored = JSON.parse(await file.text());
      if (!verifyBudget(restored)) throw new Error();
      budget = restored;
      dialog.close();
      commit("Backup restored.");
    } catch {
      dialog.querySelector("#dialog-error").textContent = "Choose a valid Common Cents backup under 8 MB.";
    }
  };
}

function startFresh() {
  const form = modal("Start your own budget", "<p>This replaces the sample and any edits you made to it on this device. Download a backup first to keep those edits.</p>", "Start fresh");
  form.onsubmit = event => {
    event.preventDefault();
    const active = budget.active || DEMO_MONTH;
    budget = { sample: false, active, months: { [active]: newMonth() } };
    dialog.close();
    commit("New household budget started.");
  };
}

view.addEventListener("click", event => {
  const control = event.target.closest("button[data-action]");
  if (!control) return;
  const { action, id } = control.dataset;
  if (Object.hasOwn(groups, action)) edit(action, id);
  else if (action === "pay" || action === "unpay") changePayment(action, id);
  else if (action === "csv") download(`transactions-${budget.active}.csv`, "text/csv", transactionCSV(current().items));
  else if (action === "backup") download("common-cents-backup.json", "application/json", JSON.stringify(budget, null, 2));
  else if (action === "restore") restore();
  else if (action === "fresh") startFresh();
});

view.addEventListener("submit", event => {
  if (event.target.id !== "plan-form") return;
  event.preventDefault();
  const values = new FormData(event.target);
  current().expected = parseMoney(values.get("expected"));
  current().limits = Object.fromEntries(categories.map(([name], i) => [name, parseMoney(values.get(`limit-${i}`))]));
  commit("Monthly plan saved.");
});

view.addEventListener("change", event => {
  if (event.target.id === "filter") {
    filter = event.target.value;
    render();
    view.querySelector("#filter").focus();
  }
});

monthInput.addEventListener("change", () => {
  const month = monthInput.value;
  if (!validMonth(month)) {
    monthInput.value = budget.active;
    notice("Choose a valid month between years 0001 and 9999.");
    return;
  }
  budget.active = month;
  budget.months[month] ??= newMonth();
  commit("Budget month changed.");
});
document.querySelector(".skip").addEventListener("click", event => {
  event.preventDefault();
  document.querySelector("#content").focus();
});
window.addEventListener("hashchange", () => {
  render();
  window.scrollTo(0, 0);
  const heading = view.querySelector("h1");
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
});
render();
