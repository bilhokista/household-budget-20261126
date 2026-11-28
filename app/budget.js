export const DEMO_MONTH = "2026-11";
export const categories = [
  ["Home & utilities", 195000, "#34685b"],
  ["Food & groceries", 72000, "#c36246"],
  ["Transport", 42000, "#487994"],
  ["Lifestyle", 38000, "#ad7830"],
  ["Health & essentials", 31000, "#756394"],
  ["Savings", 65000, "#61906a"],
];

const demo = [
  ["01", "Salary · Maya", "", 420000],
  ["01", "Salary · Eli", "", 155000],
  ["01", "Rent", "Home & utilities", 165000],
  ["03", "Internet", "Home & utilities", 6500],
  ["04", "Transit passes", "Transport", 18000],
  ["05", "Emergency fund transfer", "Savings", 40000],
  ["06", "Weekly groceries", "Food & groceries", 13645],
  ["07", "Utilities", "Home & utilities", 12400],
  ["09", "Pharmacy & supplies", "Health & essentials", 8460],
  ["13", "Weekly groceries", "Food & groceries", 15210],
  ["14", "Family dinner", "Lifestyle", 9450],
  ["16", "Fuel & parking", "Transport", 7450],
  ["18", "Home supplies", "Health & essentials", 6540],
  ["19", "Books & outings", "Lifestyle", 12450],
  ["20", "Weekly groceries", "Food & groceries", 15865],
  ["22", "Fresh market", "Food & groceries", 14980],
];

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const wholeDollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const dates = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
export const cash = (cents, rounded = false) => (rounded ? wholeDollars : dollars).format(cents / 100);
export const monthName = month => dates.format(new Date(`${month}-01T00:00:00Z`));
export const asInput = cents => (cents / 100).toFixed(2);
export const percent = (part, total) => total ? Math.round(part / total * 100) : 0;

export function newMonth() {
  return { expected: 0, limits: Object.fromEntries(categories.map(([name]) => [name, 0])), items: [], bills: [], goals: [] };
}

export function sampleBudget() {
  return {
    sample: true,
    active: DEMO_MONTH,
    months: {
      [DEMO_MONTH]: {
        expected: 575000,
        limits: Object.fromEntries(categories.map(([name, limit]) => [name, limit])),
        items: demo.map(([day, name, category, amount], i) => ({ id: `sample-${i}`, date: `${DEMO_MONTH}-${day}`, name, category, amount })),
        bills: [
          { id: "power", name: "Electricity", date: "2026-11-24", amount: 11800, category: "Home & utilities" },
          { id: "car", name: "Car insurance", date: "2026-11-26", amount: 14500, category: "Transport" },
          { id: "mobile", name: "Mobile plan", date: "2026-11-28", amount: 6200, category: "Home & utilities" },
        ],
        goals: [
          { id: "emergency", name: "Emergency fund", target: 1000000, saved: 640000 },
          { id: "travel", name: "Family trip", target: 180000, saved: 78000 },
          { id: "home", name: "Home repairs", target: 240000, saved: 92000 },
        ],
      },
    },
  };
}

export function totals(month) {
  const spent = Object.fromEntries(categories.map(([name]) => [name, 0]));
  let income = 0;
  for (const item of month.items) {
    if (item.category) spent[item.category] += item.amount;
    else income += item.amount;
  }
  const outflow = Object.values(spent).reduce((sum, value) => sum + value, 0);
  const planned = Object.values(month.limits).reduce((sum, value) => sum + value, 0);
  const upcoming = month.bills.filter(bill => !bill.payment).reduce((sum, bill) => sum + bill.amount, 0);
  return { income, spent, outflow, planned, upcoming, balance: income - outflow };
}

export function parseMoney(value) {
  return Math.round(Number(value) * 100);
}
