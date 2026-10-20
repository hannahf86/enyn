// Studio dashboard placeholder data
// Static stand-in content so the Studio overview matches the design while the
// Supabase tables (projects, tasks, clients, invoices, time entries) are built
// out. Replace each export with a real query when the schema lands.

export type Metric = {
  label: string;
  value: number;
  hint: string;
  tone: "lime" | "grape" | "plain";
};

export const metrics: Metric[] = [
  { label: "Overdue tasks", value: 4, hint: "A little focus goes a long way", tone: "lime" },
  { label: "Active builds", value: 5, hint: "1 discovery · 1 design · 3 dev", tone: "grape" },
  { label: "Clients", value: 5, hint: "Good people, great projects", tone: "plain" },
  { label: "Live sites", value: 3, hint: "3 monthly retainers", tone: "plain" },
];

export type Task = {
  title: string;
  client: string;
  due: string;
  overdue?: boolean;
  done?: boolean;
};

export const tasksDue: Task[] = [
  { title: "Confirm conversion flow", client: "Northline Studio", due: "30 Oct", overdue: true },
  { title: "Review homepage copy", client: "You Will Be CIC", due: "16 Oct", overdue: true },
  { title: "Connect enquiry form", client: "Dr Sarah Feehan", due: "16 Oct", overdue: true },
  { title: "Finish accessibility checks", client: "York Cycle Works", due: "19 Oct", overdue: true },
  { title: "Resources template", client: "Dr Sarah Feehan", due: "Today" },
  { title: "Finalise design tokens", client: "Field & Form", due: "Fri 25 Oct" },
];

export type AgendaItem = {
  time: string;
  title: string;
  meta: string;
  confirmed?: boolean;
};

export const agenda: AgendaItem[] = [
  { time: "09:30", title: "Resources template", meta: "Dr Sarah Feehan · 60 min" },
  { time: "13:00", title: "Design review call", meta: "You Will Be CIC · 45 min", confirmed: true },
  { time: "16:00", title: "Invoice follow-up", meta: "Studio admin · 15 min" },
];

export const weekDays = [
  { label: "Mo", date: 19 },
  { label: "Tu", date: 20, today: true },
  { label: "We", date: 21 },
  { label: "Th", date: 22 },
  { label: "Fr", date: 23 },
  { label: "Sa", date: 24 },
  { label: "Su", date: 25 },
];

export type Project = {
  name: string;
  kind: string;
  phase: "Discovery" | "Design" | "Development" | "Testing" | "Live";
  progress: number;
};

export const pipeline: Project[] = [
  { name: "Dr Sarah Feehan", kind: "Resources build", phase: "Development", progress: 65 },
  { name: "You Will Be CIC", kind: "Site build", phase: "Design", progress: 40 },
  { name: "York Cycle Works", kind: "Website build", phase: "Testing", progress: 80 },
  { name: "Field & Form", kind: "Portfolio website", phase: "Development", progress: 55 },
  { name: "Northline Studio", kind: "Brand & website", phase: "Discovery", progress: 15 },
];

export type Invoice = {
  client: string;
  status: "Overdue" | "Due" | "Confirm payment" | "Issued";
  amount: number;
};

export const invoices: Invoice[] = [
  { client: "Northline Studio", status: "Overdue", amount: 1800 },
  { client: "Dr Sarah Feehan", status: "Due", amount: 1080 },
  { client: "You Will Be CIC", status: "Confirm payment", amount: 600 },
  { client: "Field & Form", status: "Issued", amount: 720 },
  { client: "York Cycle Works", status: "Issued", amount: 480 },
];

export const invoiceTotal = invoices.reduce((sum, i) => sum + i.amount, 0);

export type Approval = {
  title: string;
  client: string;
  state: "Waiting" | "Queued";
};

export const approvals: Approval[] = [
  { title: "Homepage direction", client: "You Will Be CIC", state: "Waiting" },
  { title: "Resources layout", client: "Dr Sarah Feehan", state: "Waiting" },
  { title: "Can we use these images commercially?", client: "Field & Form", state: "Queued" },
];

export const clientNote = {
  file: "Resources copy.docx",
  from: "Sarah Feehan",
  at: "Today, 08:42",
  body: "Final copy attached. Please use the updated external link on page two.",
  context: "Dr Sarah Feehan · Resources build",
};

export type TimeEntry = { client: string; used: number; budget: number };

export const timeEntries: TimeEntry[] = [
  { client: "You Will Be CIC", used: 6, budget: 8 },
  { client: "Field & Form", used: 2, budget: 5 },
];
