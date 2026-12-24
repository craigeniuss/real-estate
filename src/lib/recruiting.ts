export const RECRUITING_PROSPECT_STATUS = "Recruiting Prospect" as const;

export const RECRUITING_STAGES = [
  "New",
  "Contacted",
  "Interview Scheduled",
  "Offer",
  "Joined",
] as const;

export type RecruitingStage = (typeof RECRUITING_STAGES)[number];

export const RECRUITING_STAGE_COLORS: Record<RecruitingStage, string> = {
  New: "#579bfc",
  Contacted: "#fdab3d",
  "Interview Scheduled": "#a25ddc",
  Offer: "#007eb5",
  Joined: "#00c875",
};

export const RECRUITING_LICENSE_OPTIONS = [
  "Licensed agent",
  "Newly licensed",
  "In real estate school",
  "Exploring a career change",
] as const;

export const RECRUITING_MERGE_TAGS = [
  { tag: "{{first_name}}", label: "First name" },
  { tag: "{{full_name}}", label: "Full name" },
  { tag: "{{agent_name}}", label: "Your name" },
  { tag: "{{brokerage}}", label: "Brokerage" },
  { tag: "{{phone}}", label: "Prospect phone" },
  { tag: "{{email}}", label: "Prospect email" },
  { tag: "{{stage}}", label: "Pipeline stage" },
  { tag: "{{recruiting_url}}", label: "Recruiting page" },
] as const;

export type RecruitingMergeContext = {
  first_name: string;
  full_name: string;
  agent_name: string;
  brokerage: string;
  phone: string;
  email: string;
  stage: string;
  recruiting_url: string;
};

export type RecruitingTemplateDraft = {
  slug: string;
  name: string;
  subject: string;
  body: string;
};

export const DEFAULT_RECRUITING_TEMPLATES: RecruitingTemplateDraft[] = [
  {
    slug: "first-hello",
    name: "Recruiting: first hello",
    subject: "{{first_name}}, a quick conversation about joining {{brokerage}}",
    body: [
      "Hi {{first_name}},",
      "",
      "Thank you for your interest in {{brokerage}}. I would like to share how our commission split, coaching, and INVESTable tools help agents keep more of what they earn.",
      "",
      "Are you free for a 15-minute call this week?",
      "",
      "{{agent_name}}",
      "{{brokerage}}",
      "{{recruiting_url}}",
    ].join("\n"),
  },
  {
    slug: "interview-invite",
    name: "Recruiting: interview invitation",
    subject: "Interview with {{brokerage}}",
    body: [
      "Hi {{first_name}},",
      "",
      "I enjoyed learning about your experience and would like to invite you to interview with {{brokerage}}.",
      "",
      "Reply with a few times that work, and I will send a calendar hold.",
      "",
      "{{agent_name}}",
      "{{brokerage}}",
    ].join("\n"),
  },
  {
    slug: "interview-follow-up",
    name: "Recruiting: interview follow-up",
    subject: "Following up after our conversation",
    body: [
      "Hi {{first_name}},",
      "",
      "Thank you for meeting with us. I wanted to follow up, answer any remaining questions, and talk through next steps if {{brokerage}} still feels like the right fit.",
      "",
      "{{agent_name}}",
    ].join("\n"),
  },
  {
    slug: "offer",
    name: "Recruiting: offer conversation",
    subject: "Next step: joining {{brokerage}}",
    body: [
      "Hi {{first_name}},",
      "",
      "We would like to move forward. I can walk you through the offer, onboarding, and how we support agents in the first 90 days.",
      "",
      "{{agent_name}}",
      "{{brokerage}}",
    ].join("\n"),
  },
  {
    slug: "welcome",
    name: "Recruiting: welcome aboard",
    subject: "Welcome to {{brokerage}}",
    body: [
      "Hi {{first_name}},",
      "",
      "Welcome to {{brokerage}}. We are glad you joined. I will send onboarding details and introduce you to the people who will help you get started.",
      "",
      "{{agent_name}}",
    ].join("\n"),
  },
];

export function isRecruitingStage(value: string): value is RecruitingStage {
  return (RECRUITING_STAGES as readonly string[]).includes(value);
}

export function firstNameFrom(name: string) {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return first || "there";
}

export function applyRecruitingMergeTags(text: string, context: RecruitingMergeContext) {
  return text
    .replaceAll("{{first_name}}", context.first_name)
    .replaceAll("{{full_name}}", context.full_name)
    .replaceAll("{{agent_name}}", context.agent_name)
    .replaceAll("{{brokerage}}", context.brokerage)
    .replaceAll("{{phone}}", context.phone)
    .replaceAll("{{email}}", context.email)
    .replaceAll("{{stage}}", context.stage)
    .replaceAll("{{recruiting_url}}", context.recruiting_url);
}

export function recruitingMergeContext(input: {
  prospectName: string;
  prospectPhone?: string | null;
  prospectEmail?: string | null;
  stage?: string | null;
  agentName?: string | null;
  brokerage?: string | null;
  recruitingUrl?: string | null;
}): RecruitingMergeContext {
  return {
    first_name: firstNameFrom(input.prospectName),
    full_name: input.prospectName.trim() || "there",
    agent_name: input.agentName?.trim() || "the team",
    brokerage: input.brokerage?.trim() || "INVESTable",
    phone: input.prospectPhone?.trim() || "—",
    email: input.prospectEmail?.trim() || "—",
    stage: input.stage?.trim() || "New",
    recruiting_url: input.recruitingUrl?.trim() || "/recruiting",
  };
}

export function marketingBlocksFromRecruitingTemplate(template: RecruitingTemplateDraft) {
  return [
    { id: `${template.slug}-heading`, type: "heading", text: template.subject },
    { id: `${template.slug}-body`, type: "text", text: template.body },
    {
      id: `${template.slug}-button`,
      type: "button",
      label: "View recruiting page",
      url: "{{recruiting_url}}",
    },
  ];
}

export function isMissingRelation(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /does not exist|schema cache|could not find the table/i.test(message)
  );
}

export function isMissingFunction(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42883" ||
    error.code === "PGRST202" ||
    /could not find the function|does not exist/i.test(message)
  );
}
