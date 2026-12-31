export interface ProductEntry {
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  category: string;
  status: "Draft" | "Pilot-Ready";
  iconName: "PhoneCall" | "BrainCircuit";
  imageSrc: string;
  imageAlt: string;
  highlights: string[];
  outcomes: { label: string; value: string }[];
  relatedSolutionSlug: string;
}

/**
 * NOTE: Entries below are draft / illustrative product specifications.
 * Confirm final naming, feature lists, and pricing with team leadership before launch.
 */
export const products: ProductEntry[] = [
  {
    slug: "calling-ai-agent",
    name: "Calling AI Agent",
    tagline: "Automated inbound & outbound voice workflows with human handoff",
    summary:
      "Handle routine phone calls, appointment confirmations, structured intake, and lead qualification with clear transcripts, CRM sync, and safe escalation rules.",
    category: "Voice AI Product",
    status: "Draft",
    iconName: "PhoneCall",
    imageSrc: "/images/solutions/voice-agents.jpg",
    imageAlt: "Business telephone against a dark slate backdrop representing Calling AI Agent",
    highlights: [
      "Inbound FAQ routing and business-hours awareness",
      "Outbound appointment reminders & confirmation capture",
      "Structured call summaries synced to CRM or ticketing queues",
      "Warm transfer to human agents with full context",
    ],
    outcomes: [
      { label: "Call deflection", value: "TBD (pilot)" },
      { label: "Rollout scope", value: "Scoped per team" },
      { label: "Ownership", value: "Full source" },
    ],
    relatedSolutionSlug: "ai-calling-voice-agents",
  },
  {
    slug: "claaps-recruit-ai",
    name: "CLAAPS Recruit AI",
    tagline: "Structured candidate screening, intake & recruiter coordination",
    summary:
      "Accelerate hiring pipelines by organizing resumes, standardizing role-fit checklists, scheduling initial screening calls, and keeping hiring managers aligned in one clean workflow.",
    category: "Talent & HR AI Product",
    status: "Draft",
    iconName: "BrainCircuit",
    imageSrc: "/images/solutions/workflow-automation.jpg",
    imageAlt: "Team collaborating over laptops representing CLAAPS Recruit AI hiring workflows",
    highlights: [
      "Resume parsing & structured skill-matrix extraction",
      "Consistent role-rubric screening summaries for recruiters",
      "Automated interview coordination & candidate status updates",
      "Human-in-the-loop review before every hiring decision",
    ],
    outcomes: [
      { label: "Screening speed", value: "TBD (pilot)" },
      { label: "Rollout scope", value: "Scoped per team" },
      { label: "Governance", value: "Human-reviewed" },
    ],
    relatedSolutionSlug: "ai-workflow-automation",
  },
];
