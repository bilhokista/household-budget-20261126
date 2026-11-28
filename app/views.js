import { asInput, cash, categories, monthName, percent, totals } from "./budget.js";

export const escape = text => String(text).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);
const button = (label, action, extra = "", cls = "button") => `<button class="${cls}" type="button" data-action="${action}" ${extra}>${label}</button>`;
const empty = text => `<p class="empty">${text}</p>`;
const shortDate = date => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
const bar = (used, limit, color) => {
  const fill = limit ? Math.min(100, used / limit * 100) : (used > 0 ? 100 : 0);
  return `<div class="meter" aria-hidden="true"><i style="width:${fill}%;background:${color}"></i></div>`;
};

function heading(number, title, subtitle, actions = "") {
  return `<section class="page-title"><div><p class="kicker">${number} <span></span> YOUR MONEY, IN FOCUS</p><h1>${title}</h1><p>${subtitle}</p></div><div class="page-actions">${actions}</div></section>`;
}

function categoryBars(month, summary) {
  return categories.map(([name, , color]) => {
    const used = summary.spent[name];
    const limit = month.limits[name];
    return `<div class="category"><div><span><i style="background:${color}"></i>${name}</span><strong>${cash(used, true)} <small>/ ${cash(limit, true)}</small></strong></div>${bar(used, limit, color)}</div>`;
  }).join("");
}

function billRows(bills, full = false) {
  if (!bills.length) return empty("No bills here. Add a due date to see it in this month’s budget.");
  return bills.slice().sort((a, b) => a.date.localeCompare(b.date)).map(bill => `<div class="list-row">
    <span class="day">${shortDate(bill.date)}</span><div><strong>${escape(bill.name)}</strong><small>${bill.payment ? "Paid · recorded in Transactions" : escape(bill.category)}</small></div>
    <strong class="amount">${cash(bill.amount)}</strong>
    ${full ? `<div class="row-actions">${bill.payment ? `<span class="tag">Paid</span>${button("Undo", "unpay", `data-id="${escape(bill.id)}"`, "quiet")}` : `${button("Mark paid", "pay", `data-id="${escape(bill.id)}"`, "quiet")}${button("Edit", "bill", `data-id="${escape(bill.id)}"`, "quiet")}`}</div>` : ""}
  </div>`).join("");
}

function goalRows(goals, full = false) {
  if (!goals.length) return empty("Give your next savings goal a name and a target.");
  return goals.map(goal => `<div class="goal"><div><strong>${escape(goal.name)}</strong><b>${Math.min(100, percent(goal.saved, goal.target))}%</b></div>
    ${bar(goal.saved, goal.target, "#61906a")}<div><small>${cash(goal.saved, true)} of ${cash(goal.target, true)} saved</small>${full ? button("Update", "goal", `data-id="${escape(goal.id)}"`, "quiet") : ""}</div></div>`).join("");
}

export function overview(month, active) {
  const s = totals(month);
  const forecast = s.balance - s.upcoming;
  const comparison = s.planned ? `${percent(s.outflow, s.planned)}% of your category plan used` : "Set category limits in Monthly plan";
  return `${heading("01 / OVERVIEW", "Your month, in balance.", `A shared view of what came in, what went out, and what’s next for ${monthName(active)}.`, button("+ Add transaction", "transaction", "", "button primary"))}
    <div class="overview-grid">
      <section class="balance panel">
        <p class="eyebrow"><span aria-hidden="true">◈</span> AVAILABLE AFTER BILLS</p>
        <p class="big-number ${forecast < 0 ? "shortfall" : ""}">${cash(forecast)}</p>
        <p>Cash on hand minus unpaid bills for this month.</p>
        <div class="balance-parts"><div><span>Income received</span><strong>${cash(s.income)}</strong></div><div><span>Outflows logged</span><strong>${cash(s.outflow)}</strong></div><div><span>Unpaid bills</span><strong>${cash(s.upcoming)}</strong></div></div>
      </section>
      <section class="panel spending"><div class="panel-head"><div><p class="eyebrow">THE MONTHLY PLAN</p><h2>Spending by category</h2></div><a href="#plan">Edit plan ↗</a></div><p class="sub">${comparison}</p>${categoryBars(month, s)}</section>
    </div>
    <div class="overview-grid lower">
      <section class="panel"><div class="panel-head"><div><p class="eyebrow">ON THE CALENDAR</p><h2>Upcoming bills</h2></div><a href="#ahead">All bills ↗</a></div>${billRows(month.bills.filter(bill => !bill.payment).sort((a,b) => a.date.localeCompare(b.date)).slice(0, 3))}</section>
      <section class="panel"><div class="panel-head"><div><p class="eyebrow">LOOKING AHEAD</p><h2>Savings goals</h2></div><a href="#ahead">View goals ↗</a></div>${goalRows(month.goals.slice(0, 2))}</section>
    </div>`;
}

export function plan(month, active) {
  const s = totals(month);
  const unassigned = month.expected - s.planned;
  return `${heading("02 / MONTHLY PLAN", "Give every dollar a job.", `Set a plan for ${monthName(active)}. Compare your limits against what you’ve logged.`)}
    <div class="stats"><section><span>Expected take-home</span><strong>${cash(month.expected)}</strong></section><section><span>Planned outflows</span><strong>${cash(s.planned)}</strong></section><section><span>${unassigned < 0 ? "Overallocated" : "Still to assign"}</span><strong>${cash(Math.abs(unassigned))}</strong></section></div>
    <section class="panel"><div class="panel-head"><div><p class="eyebrow">SET YOUR LIMITS</p><h2>Monthly allocations</h2></div></div>
    <form id="plan-form"><label class="income-input">Expected take-home income <span class="money-input"><span>$</span><input aria-label="Expected take-home income" name="expected" type="number" min="0" max="99999999" step=".01" value="${asInput(month.expected)}" required></span></label>
    <div class="alloc-head"><span>Category</span><span>Planned limit</span><span>Logged</span><span>Remaining</span></div>
    ${categories.map(([name, , color], index) => `<div class="alloc"><label for="limit-${index}"><i style="background:${color}"></i>${name}</label><span class="money-input"><span>$</span><input id="limit-${index}" name="limit-${index}" type="number" min="0" max="99999999" step=".01" value="${asInput(month.limits[name])}" required></span><span class="logged">${cash(s.spent[name])}</span><strong class="${s.spent[name] > month.limits[name] ? "over" : ""}">${cash(month.limits[name] - s.spent[name])}</strong></div>`).join("")}
    <div class="form-foot"><p>Count savings transfers once, under Savings. Unpaid bills are already shown separately on Overview.</p><button type="submit" class="button primary">Save monthly plan</button></div></form></section>`;
}

export function activity(month, active, filter) {
  const items = month.items.filter(item => filter === "all" || (filter === "income" ? !item.category : item.category)).sort((a, b) => b.date.localeCompare(a.date));
  return `${heading("03 / TRANSACTIONS", "Follow the money.", `Record income, spending, and transfers for ${monthName(active)}.`, button("+ Add transaction", "transaction", "", "button primary"))}
    <section class="panel"><div class="panel-head"><div><p class="eyebrow">${items.length} ENTRIES SHOWN</p><h2>Transaction history</h2></div>
      <label class="filter">Show <select id="filter"><option value="all" ${filter === "all" ? "selected" : ""}>All activity</option><option value="income" ${filter === "income" ? "selected" : ""}>Income</option><option value="outflow" ${filter === "outflow" ? "selected" : ""}>Outflows</option></select></label></div>
    ${items.length ? `<div class="ledger">${items.map(item => `<div class="list-row"><span class="day">${shortDate(item.date)}</span><div><strong>${escape(item.name)}</strong><small>${escape(item.category || "Income")}</small></div><strong class="amount ${item.category ? "" : "positive"}">${item.category ? "−" : "+"}${cash(item.amount)}</strong>${item.billId ? `<a class="quiet" href="#ahead">Bill</a>` : button("Edit", "transaction", `data-id="${escape(item.id)}"`, "quiet")}</div>`).join("")}</div>` : empty("No matching transactions yet. Add one above or change the filter.")}
    <div class="form-foot"><p>CSV includes all transactions for this month. A JSON backup includes every month, bill, and goal.</p><div class="page-actions">${button("Export CSV", "csv")}${button("Backup JSON", "backup")}${button("Restore backup", "restore")}</div></div></section>`;
}

export function ahead(month, active) {
  return `${heading("04 / BILLS &amp; GOALS", "Make room for what’s next.", `See upcoming payments and track saving milestones in ${monthName(active)}.`)}
    <div class="overview-grid ahead-grid"><section class="panel"><div class="panel-head"><div><p class="eyebrow">${cash(totals(month).upcoming)} UNPAID</p><h2>Bill calendar</h2></div>${button("+ Add bill", "bill")}</div>
    <p class="sub">Marking a bill paid logs it as an outflow on its due date. Undo removes that transaction.</p>${billRows(month.bills, true)}</section>
    <section class="panel"><div class="panel-head"><div><p class="eyebrow">SAVINGS MILESTONES</p><h2>Goal tracker</h2></div>${button("+ Add goal", "goal")}</div>
    <p class="sub">Update the total saved as you go. Progress here doesn’t change your cash balance.</p>${goalRows(month.goals, true)}</section></div>`;
}
