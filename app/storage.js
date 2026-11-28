import { categories, sampleBudget } from "./budget.js";

const KEY = "common-cents-budget-v1";
const names = categories.map(([name]) => name);
export const validMonth = month => /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && !String(month).startsWith("0000");
const amount = v => Number.isSafeInteger(v) && v >= 0 && v <= 9999999900;
const label = v => typeof v === "string" && v.trim().length > 0 && v.length <= 100;
const records = rows => Array.isArray(rows) && rows.length <= 10000
  && rows.every(row => row && label(row.id) && label(row.name))
  && new Set(rows.map(row => row.id)).size === rows.length;
const dateIn = (date, month) => typeof date === "string" && /^\d{4}-\d\d-\d\d$/.test(date)
  && date.slice(0, 7) === month && Number.isFinite(Date.parse(date))
  && new Date(date).toISOString().slice(0, 10) === date;

export function verifyBudget(data) {
  if (!data || typeof data.sample !== "boolean" || !validMonth(data.active)
      || !data.months || typeof data.months !== "object" || !Object.hasOwn(data.months, data.active)) return false;
  return Object.entries(data.months).every(([month, entry]) => validMonth(month) && entry && amount(entry.expected)
    && entry.limits && Object.keys(entry.limits).length === names.length && names.every(name => amount(entry.limits[name]))
    && records(entry.items) && entry.items.every(item => dateIn(item.date, month)
      && (item.category === "" || names.includes(item.category)) && amount(item.amount) && item.amount > 0)
    && records(entry.goals) && entry.goals.every(goal => amount(goal.saved) && amount(goal.target) && goal.target > 0)
    && records(entry.bills) && entry.bills.every(bill => dateIn(bill.date, month) && names.includes(bill.category)
      && amount(bill.amount) && bill.amount > 0 && (!bill.payment || entry.items.some(item =>
        item.id === bill.payment && item.billId === bill.id && item.amount === bill.amount && item.category === bill.category)))
    && entry.items.every(item => !item.billId || entry.bills.some(bill => bill.id === item.billId && bill.payment === item.id)));
}

export function loadBudget() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (verifyBudget(saved)) return saved;
  } catch {
    // The sample remains available when browser storage is disabled.
  }
  return sampleBudget();
}

export const saveBudget = data => localStorage.setItem(KEY, JSON.stringify(data));

export function download(name, type, value) {
  const url = URL.createObjectURL(new Blob([value], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function transactionCSV(items) {
  const quote = value => {
    const text = String(value);
    return `"${(/^[\s]*[=+@\-\t\r]/.test(text) ? "'" + text : text).replaceAll('"', '""')}"`;
  };
  return ["Date,Description,Category,Direction,Amount USD", ...items.map(item =>
    [item.date, quote(item.name), quote(item.category || "Income"), item.category ? "Outflow" : "Income",
      (item.amount / 100).toFixed(2)].join(","))].join("\r\n");
}
