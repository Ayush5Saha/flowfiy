import { z } from "zod";

export const campaigns = {
  list: "Call a new list",
  no_answer: "Retry unanswered calls",
  busy: "Retry busy numbers",
};
export type Campaign = keyof typeof campaigns;

// History arrives newest first. A later successful call must supersede a missed one.
export function retryNumbers(
  calls: { to_number?: string | null; is_test?: boolean; dial_outcome?: string | null; status?: string | null }[],
  reason: "busy" | "no_answer",
) {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const c of calls) {
    if (c.is_test || !c.to_number) continue;
    const phone = numbersFor(c.to_number).numbers[0];
    if (!phone || seen.has(phone)) continue;
    seen.add(phone);
    if ((c.dial_outcome || c.status) === reason) result.push(phone);
  }
  return result.slice(0, 500);
}

type Row = {
  to_number?: string | null;
  created_at?: string | null;
  dial_outcome?: string | null;
  status?: string | null;
  state?: string | null;
  end_reason?: string | null;
  duration_seconds?: number | null;
  is_test?: boolean;
};

export function totals(calls: Row[]) {
  const seconds = calls.reduce((sum, c) => sum + (c.duration_seconds ?? 0), 0);
  return {
    answered: calls.filter((c) => c.dial_outcome === "answered").length,
    minutes: Math.round(seconds / 6) / 10,
  };
}

export function callsCsv(calls: Row[]) {
  const cell = (value: unknown) => '"' + String(value ?? "").replaceAll('"', '""') + '"';
  const rows = calls.map((c) => [
    c.to_number,
    c.created_at && new Date(c.created_at).toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }),
    c.dial_outcome || c.status || c.state,
    c.end_reason,
    c.duration_seconds ?? 0,
    c.is_test ? "yes" : "no",
  ]);
  return [["Phone", "Called at (IST)", "Outcome", "How it ended", "Seconds", "Test call"], ...rows]
    .map((row) => row.map(cell).join(","))
    .join("\r\n");
}

export const instructionLimit = 4000;

export const workflowSchema = z.object({
  name: z.string().trim().min(1).max(90),
  language: z.enum(["Hinglish", "English", "Hindi"]),
  instructions: z.string().trim().max(instructionLimit).optional(),
  greeting: z.string().trim().min(1).max(500),
  questions: z.array(z.string().trim().min(1).max(400)).min(1).max(8),
  routes: z
    .array(
      z.object({
        when: z.string().trim().min(1).max(120),
        action: z.string().trim().min(1).max(400),
      }),
    )
    .min(1)
    .max(6),
});
export type Workflow = z.infer<typeof workflowSchema>;

export function scriptFor(w: Workflow) {
  const instructions = w.instructions?.trim();
  return [
    "You are an AI phone assistant. Speak in " + w.language + ". Use the caller’s preferred language if possible.",
    "Purpose: " + w.name,
    ...(instructions ? ["Agent instructions", instructions] : []),
    "Opening: " + w.greeting,
    "Check it is a good time. If they decline, politely end the call. Respect requests not to call again. Never ask for passwords, OTPs or payment details.",
    "Ask one question at a time. Skip anything already answered.",
    ...w.questions.map((q, i) => i + 1 + ". " + q),
    "Follow the matching instruction:",
    ...w.routes.map((r) => "- If " + r.when + ": " + r.action),
    "If unsure, offer a human follow-up. Do not promise a booking, refund or any other action unless verified. Summarize the outcome, requested follow-up and any opt-out for staff.",
  ].join("\n");
}

export function matchesWorkflow(
  agent: { prompt?: string | null; first_message?: string | null; language?: string | null },
  workflow: Workflow,
) {
  const normalize = (text: string) => text.trim().replace(/\s+/g, " ");
  return (
    normalize(agent.prompt ?? "") === normalize(scriptFor(workflow)) &&
    normalize(agent.first_message ?? "") === normalize(workflow.greeting) &&
    agent.language?.toLowerCase() === workflow.language.toLowerCase()
  );
}

export const templates: Workflow[] = [
  {
    name: "Property viewing",
    language: "Hinglish",
    instructions:
      "Act as a friendly property consultant. Ask about the buyer’s preferred area, budget and home size. Offer a viewing without pressure. Only quote verified prices and availability.",
    greeting:
      "Namaste, main AI assistant hoon. Aapne ek flat ke liye enquiry ki thi. Kya abhi do minute baat kar sakte hain?",
    questions: [
      "Aap kis area mein ghar dekh rahe hain?",
      "Kitne bedrooms chahiye aur budget kya hai?",
      "Site visit ke liye kaunsa din aur time convenient hai?",
    ],
    routes: [
      {
        when: "the buyer wants a visit",
        action: "Repeat the preferred slot and ask the sales team to confirm availability in the call summary.",
      },
      {
        when: "they are still exploring",
        action: "Ask which details they would like to receive and record the preferred contact channel.",
      },
    ],
  },
  {
    name: "Clinic reminder",
    language: "English",
    instructions:
      "Speak calmly and keep the call brief. Confirm you are speaking to the intended person before discussing the appointment. Keep medical questions for clinic staff.",
    greeting: "Hello, I’m the clinic’s AI receptionist calling about a scheduled visit. Is this a good time?",
    questions: [
      "Am I speaking with the person who requested the appointment?",
      "Would you like to keep your appointment or move it?",
    ],
    routes: [
      {
        when: "the wrong person answers",
        action: "End the call without disclosing any patient or appointment details.",
      },
      {
        when: "the patient wants to reschedule",
        action: "Collect two preferred times for reception. Explain that the clinic will confirm the new slot.",
      },
      { when: "the patient confirms", action: "Thank them and note the confirmation for reception." },
    ],
  },
  {
    name: "Restaurant reservation",
    language: "English",
    instructions:
      "Sound like a welcoming host. Check the date, time and party size. Note seating requests for the host and avoid promising a particular table.",
    greeting:
      "Hi, I’m the restaurant’s AI host calling about your table request. Can we check a couple of details?",
    questions: [
      "Which day and time would you prefer?",
      "How many people will be joining you?",
      "Is there a seating preference or anything the host should know?",
    ],
    routes: [
      {
        when: "they want to go ahead",
        action: "Read back the party size and time, then request confirmation from the host in the summary.",
      },
      { when: "they no longer need a table", action: "Thank the guest and note that the request can be closed." },
    ],
  },
  {
    name: "Car service pickup",
    language: "Hinglish",
    instructions:
      "Act as a service coordinator. Confirm the vehicle, pickup area and preferred time. Record the owner’s concerns in their own words. Leave estimates and repair approvals to the service adviser.",
    greeting:
      "Hello, main service centre ka AI assistant hoon. Aapki pickup request ke baare mein baat kar sakte hain?",
    questions: [
      "Kaunsi gaadi ki service karwani hai?",
      "Pickup kis area se aur kis time chahiye?",
      "Regular service ke alawa kuch check karwana hai?",
    ],
    routes: [
      {
        when: "they request pickup",
        action: "Read back the requested window and list all checks for the service adviser.",
      },
      {
        when: "they ask for a quote",
        action: "Note the work requested and ask the adviser to call back before any repairs.",
      },
    ],
  },
  {
    name: "Order exchange",
    language: "English",
    instructions:
      "Acknowledge the problem before asking about a replacement. Confirm the item and preferred variant. Never guarantee stock, eligibility or a refund date without verification.",
    greeting:
      "Hi, I’m the store’s AI support assistant calling about your exchange request. Do you have a moment?",
    questions: [
      "Which item would you like to exchange?",
      "What size or colour would you prefer?",
      "When would a pickup work for you?",
    ],
    routes: [
      {
        when: "they request an exchange",
        action: "Read back the requested change and note a stock check for the support team.",
      },
      {
        when: "they prefer a refund",
        action: "Record the refund request for a human review. Do not ask for banking information.",
      },
    ],
  },
  {
    name: "Customer feedback",
    language: "Hindi",
    instructions:
      "Listen without interrupting. Ask for an honest rating without suggesting a score. Thank the customer for specific feedback and ask permission before arranging a follow-up.",
    greeting:
      "नमस्ते, मैं आपकी सेवा के बारे में राय लेने के लिए कॉल कर रहा एक एआई सहायक हूँ। क्या अभी बात कर सकते हैं?",
    questions: [
      "एक से पाँच तक आप हमारी सेवा को कितने अंक देंगे?",
      "आपके अनुभव को बेहतर बनाने के लिए हम क्या बदल सकते हैं?",
    ],
    routes: [
      {
        when: "they rate the service three or below",
        action: "Ask permission for a follow-up and summarize the issue for staff.",
      },
      { when: "they rate it four or five", action: "Thank them and record what they liked." },
    ],
  },
];

export const blank: Workflow = {
  name: "",
  language: "Hinglish",
  instructions: "",
  greeting: "",
  questions: [""],
  routes: [{ when: "", action: "" }],
};

export function numbersFor(raw: string) {
  const values = raw
    .split(/[,;\r\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const numbers = new Set<string>();
  const invalid: string[] = [];
  for (const value of values) {
    let n = value.replace(/[\s()-]/g, "");
    if (/^\d{10}$/.test(n)) n = "+91" + n;
    else if (/^91[6-9]\d{9}$/.test(n)) n = "+" + n;
    if (!/^\+[1-9]\d{6,14}$/.test(n) || (n.startsWith("+91") && n.length !== 13)) invalid.push(value);
    else numbers.add(n);
  }
  return { numbers: [...numbers], invalid, duplicates: values.length - invalid.length - numbers.size };
}
