import {
  BarChart3,
  BellRing,
  CheckCheck,
  ClipboardCheck,
  Database,
  FileText,
  HandCoins,
  Inbox,
  ListChecks,
  Mail,
  MessagesSquare,
  PackageCheck,
  Send,
  ShoppingBag,
  UserPlus,
  Workflow,
} from "lucide-react";
import { SERVICES } from "./content";

// Illustrative events only. A demo never connects to a customer's tools.
const examples = {
  admin: {
    title: "Invoice processing",
    input: FileText,
    output: Database,
    events: [
      "An invoice PDF arrives in the accounts inbox.",
      "The supplier and total match the purchase order.",
      "The bill is recorded and the PDF is filed.",
    ],
  },
  finance: {
    title: "Payment reminders",
    input: HandCoins,
    output: BellRing,
    events: [
      "An unpaid invoice reaches its due date.",
      "A reminder goes out with the original invoice.",
      "The transfer matches the bill. Further reminders stop.",
    ],
  },
  operations: {
    title: "Order confirmation",
    input: ShoppingBag,
    output: PackageCheck,
    events: [
      "A customer requests a Friday delivery.",
      "Stock is available. The packing team gets the order.",
      "The customer receives a Friday confirmation.",
    ],
  },
  support: {
    title: "Customer support",
    input: MessagesSquare,
    output: CheckCheck,
    events: [
      "“Has my order shipped yet?”",
      "The shipping record shows a courier pickup.",
      "“It’s on the way. Here’s your tracking link.”",
    ],
  },
  hr: {
    title: "Team onboarding",
    input: UserPlus,
    output: ClipboardCheck,
    events: [
      "A new hire accepts an offer.",
      "The onboarding checklist opens and the document request goes out.",
      "The new hire receives a first-week schedule.",
    ],
  },
  reporting: {
    title: "Daily reporting",
    input: BarChart3,
    output: Mail,
    events: [
      "The morning reporting schedule starts.",
      "Orders and returns are grouped by location.",
      "The daily summary lands in the manager’s inbox.",
    ],
  },
  sales: {
    title: "Lead follow-up",
    input: Inbox,
    output: Send,
    events: [
      "“Can I book a product demo?”",
      "The assistant asks which day works best.",
      "The sales team receives the preferred date and full chat.",
    ],
  },
  custom: {
    title: "Custom workflows",
    input: ListChecks,
    output: Workflow,
    events: [
      "A purchase request arrives from the team.",
      "The request goes to the right approver under your rules.",
      "The decision is logged and the requester is notified.",
    ],
  },
} as const;

export const DEMOS = SERVICES.areas.map((area) => examples[area.id]);

export type DemoProps = {
  active: number;
  select: (index: number) => void;
};
