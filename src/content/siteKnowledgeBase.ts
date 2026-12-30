import {
  capabilities,
  caseStudies,
  industries,
  techEcosystem,
} from "@/content/capabilities";
import { SOLUTION_CATEGORIES, solutions } from "@/content/solutions";
import type { ChatbotFaqItem } from "@/types/solution";

/**
 * ADD NEW / APPROVED COMPANY FACTS HERE.
 * Whenever new info is added to the website or confirmed by the team
 * (e.g., approved phone number, pricing bands, new client metrics),
 * add an entry to `customKnowledgeEntries` below — it is indexed
 * immediately at runtime by Sandesh and the Home Operations Console
 * at $0 cost.
 */
export const customKnowledgeEntries: ChatbotFaqItem[] = [
  {
    id: "app-demos-overview",
    question: "What AI applications or live demo previews are on the website?",
    answer:
      "CLAAPS showcases interactive previews of three flagship AI applications on the AI Solutions page: ASK Veyra (Oracle Fusion Roles, Privileges and Risk Analytics AI Bot), Calling AI Agent (inbound and outbound voice calling from contact lists), and Claaps Recruit AI (AI resume scanning, scoring, and candidate filtering).",
    category: "AI Solutions",
    relatedIds: [],
    keywords: [
      "app",
      "apps",
      "application",
      "applications",
      "flagship",
      "preview",
      "previews",
      "demos",
      "developed",
      "built",
      "showcase",
      "products",
    ],
    followUpHref: "/ai-solutions#app-demos",
    followUpLabel: "Try App Previews",
  },
  {
    id: "app-ask-veyra",
    question: "What is ASK Veyra?",
    answer:
      "ASK Veyra is a CLAAPS AI application that retrieves Oracle Fusion Roles Catalog, Privileges, and Risk Management details (including Segregation of Duties conflicts) and displays them graphically and analytically inside a custom AI bot dashboard.",
    category: "AI Solutions",
    relatedIds: [],
    keywords: [
      "ask veyra",
      "veyra",
      "oracle",
      "fusion",
      "roles",
      "catalog",
      "privileges",
      "risk",
      "sod",
      "segregation of duties",
      "audit",
      "dashboard",
    ],
    followUpHref: "/ai-solutions?demo=ask-veyra#app-demos",
    followUpLabel: "Preview ASK Veyra",
  },
  {
    id: "app-calling-ai-agent",
    question: "What is the Calling AI Agent application?",
    answer:
      "The CLAAPS Calling AI Agent is a voice calling application that manages both inbound and outbound calls. It can dial out sequentially from a structured list of contacts or receive incoming calls with live transcripts, intent tracking, and automated call summaries.",
    category: "Voice Agents",
    relatedIds: [],
    keywords: [
      "calling ai agent",
      "calling agent",
      "outbound list",
      "contact list",
      "inbound queue",
      "dial",
      "receive calls",
      "transcript",
      "voice app",
    ],
    followUpHref: "/ai-solutions?demo=calling-ai-agent#app-demos",
    followUpLabel: "Preview Calling AI Agent",
  },
  {
    id: "app-claaps-recruit-ai",
    question: "What is Claaps Recruit AI?",
    answer:
      "Claaps Recruit AI scans incoming resumes automatically, extracts skills and experience, scores candidate fit, and provides fast filtering options so recruiters can shortlist experienced, well-matched candidates in seconds.",
    category: "AI Solutions",
    relatedIds: [],
    keywords: [
      "claaps recruit ai",
      "recruit ai",
      "recruit",
      "recruiting",
      "recruitment",
      "resume",
      "resumes",
      "cv",
      "candidate",
      "candidates",
      "hiring",
      "hr",
      "screening",
      "shortlist",
      "filter",
    ],
    followUpHref: "/ai-solutions?demo=claaps-recruit-ai#app-demos",
    followUpLabel: "Preview Claaps Recruit AI",
  },
];

/**
 * Dynamic entries synced directly from `src/content/solutions.ts` so edits
 * to any solution page automatically update chatbot answers.
 */
function buildSolutionEntries(): ChatbotFaqItem[] {
  const entries: ChatbotFaqItem[] = [];

  for (const sol of solutions) {
    const href = `/ai-solutions/${sol.slug}`;
    const baseKeywords = [
      sol.shortTitle.toLowerCase(),
      sol.title.toLowerCase(),
      sol.category.toLowerCase(),
      ...sol.slug.split("-"),
      ...sol.industries.flatMap((i) => i.toLowerCase().split(/[^a-z0-9]+/)),
    ].filter((w) => w.length >= 2);

    const faqCategory: ChatbotFaqItem["category"] =
      sol.category === "AI Calling / Voice Agents"
        ? "Voice Agents"
        : sol.category === "RAG & Enterprise Knowledge Search"
          ? "RAG & Knowledge Search"
          : sol.category === "AI Workflow Automation"
            ? "Workflow Automation"
            : "AI Solutions";

    // Core overview entry
    entries.push({
      id: `kb-sol-${sol.slug}`,
      question: `Tell me about ${sol.title}`,
      answer: `${sol.description} Target rollout: ${sol.timeline}${sol.isDraft ? " (Draft/Illustrative template, scoped per team)." : "."} Key capabilities include: ${sol.capabilities.join("; ")}.`,
      category: faqCategory,
      relatedIds: [],
      keywords: [
        ...baseKeywords,
        "overview",
        "details",
        "features",
        "handle",
        "capability",
        "capabilities",
      ],
      followUpHref: href,
      followUpLabel: `View ${sol.shortTitle}`,
    });

    // Problem & Approach entry
    entries.push({
      id: `kb-sol-${sol.slug}-approach`,
      question: `How does ${sol.title} work and what problem does it solve?`,
      answer: `Challenge: ${sol.problem} Our approach for ${sol.title}: ${sol.approach} Typical rollout target is ${sol.timeline}.`,
      category: faqCategory,
      relatedIds: [],
      keywords: [
        ...baseKeywords,
        "how",
        "work",
        "approach",
        "problem",
        "challenge",
        "solve",
        "architecture",
      ],
      followUpHref: href,
      followUpLabel: `How ${sol.shortTitle} works`,
    });

    // Deliverables & Timeline entry
    entries.push({
      id: `kb-sol-${sol.slug}-deliverables`,
      question: `What are the deliverables and timeline for ${sol.title}?`,
      answer: `For ${sol.title} (target rollout: ${sol.timeline}), deliverables include: ${sol.deliverables.join("; ")}. Commonly applied in ${sol.industries.join(", ")}.`,
      category: faqCategory,
      relatedIds: [],
      keywords: [
        ...baseKeywords,
        "deliverable",
        "deliverables",
        "timeline",
        "weeks",
        "duration",
        "rollout",
        "include",
        "included",
        "get",
        "receive",
      ],
      followUpHref: href,
      followUpLabel: `See ${sol.shortTitle} deliverables`,
    });
  }

  return entries;
}

/**
 * Dynamic entries synced from `src/content/capabilities.ts`.
 */
function buildCapabilityEntries(): ChatbotFaqItem[] {
  const entries: ChatbotFaqItem[] = [
    {
      id: "kb-capabilities-overview",
      question: "What are CLAAPS technical capabilities?",
      answer: `CLAAPS delivers six core capability areas: ${capabilities.map((c) => c.title).join(", ")}. We combine applied AI engineering with clean Next.js web platforms, reliable integrations, security defaults, and iterative weekly sprints.`,
      category: "AI Solutions",
      relatedIds: [],
      keywords: [
        "capability",
        "capabilities",
        "engineering",
        "services",
        "skills",
        "build",
        "offer",
        "spectrum",
      ],
      followUpHref: "/capabilities",
      followUpLabel: "Explore Capabilities",
    },
  ];

  for (const cap of capabilities) {
    entries.push({
      id: `kb-cap-${cap.id}`,
      question: `What is included in ${cap.title}?`,
      answer: `${cap.summary} Highlights: ${cap.highlights.join("; ")}. Technologies: ${cap.technologies.join(", ")}.`,
      category:
        cap.id === "security-governance" ? "Security & Privacy" : "AI Solutions",
      relatedIds: [],
      keywords: [
        ...cap.title.toLowerCase().split(/[^a-z0-9]+/),
        ...cap.id.split("-"),
        ...cap.technologies.flatMap((t) => t.toLowerCase().split(/[^a-z0-9]+/)),
        ...cap.highlights.flatMap((h) => h.toLowerCase().split(/[^a-z0-9]+/)).filter((w) => w.length >= 5),
      ].filter((w) => w.length >= 2),
      followUpHref: "/capabilities",
      followUpLabel: "See Capabilities",
    });
  }

  return entries;
}

/**
 * Dynamic entries synced from `industries` in `src/content/capabilities.ts`.
 */
function buildIndustryEntries(): ChatbotFaqItem[] {
  const entries: ChatbotFaqItem[] = [
    {
      id: "kb-industries-overview",
      question: "Which industries does CLAAPS serve?",
      answer: `CLAAPS serves ${industries.map((i) => i.name).join(", ")}. We adapt proven AI workflows, document parsing, knowledge search, and forecasting blocks to match each sector's constraints.`,
      category: "AI Solutions",
      relatedIds: [],
      keywords: [
        "industry",
        "industries",
        "sector",
        "sectors",
        "vertical",
        "domain",
        "serve",
        "who",
        "customers",
      ],
      followUpHref: "/industries",
      followUpLabel: "View Industries",
    },
  ];

  for (const ind of industries) {
    const recTitles = ind.recommendedSlugs
      .map((slug) => solutions.find((s) => s.slug === slug)?.title)
      .filter((t): t is string => Boolean(t));

    entries.push({
      id: `kb-ind-${ind.id}`,
      question: `How does CLAAPS help ${ind.name}?`,
      answer: `${ind.name}: ${ind.summary} Typical challenges: ${ind.challenges.join("; ")}. Target outcomes: ${ind.outcomes.join("; ")}. Recommended solutions: ${recTitles.join(", ")}.`,
      category: "AI Solutions",
      relatedIds: [],
      keywords: [
        ...ind.name.toLowerCase().split(/[^a-z0-9]+/),
        ...ind.id.split("-"),
        "industry",
        "sector",
        "use",
        "case",
        "challenge",
        "outcome",
      ].filter((w) => w.length >= 2),
      followUpHref: "/industries",
      followUpLabel: `${ind.name} Solutions`,
    });
  }

  return entries;
}

/**
 * Dynamic entries synced from `caseStudies` in `src/content/capabilities.ts`.
 */
function buildCaseStudyEntries(): ChatbotFaqItem[] {
  const entries: ChatbotFaqItem[] = [
    {
      id: "kb-case-studies-overview",
      question: "Do you have case studies or example projects?",
      answer: `Yes — we publish ${caseStudies.length} illustrative draft scenarios demonstrating solution patterns: ${caseStudies.map((cs) => `${cs.title} (${cs.industry})`).join("; ")}. Note: Metrics are marked TBD / Illustrative until approved client references are added.`,
      category: "AI Solutions",
      relatedIds: [],
      keywords: [
        "case",
        "study",
        "studies",
        "example",
        "examples",
        "portfolio",
        "project",
        "projects",
        "scenario",
        "proof",
        "results",
      ],
      followUpHref: "/case-studies",
      followUpLabel: "View Case Studies",
    },
  ];

  for (const cs of caseStudies) {
    const linked = solutions.find((s) => s.slug === cs.solutionSlug);
    entries.push({
      id: `kb-cs-${cs.id}`,
      question: `Tell me about the ${cs.title} case study`,
      answer: `${cs.title} (${cs.clientType}, ${cs.industry}). Challenge: ${cs.challenge} Solution pattern: ${cs.solution} Status: Illustrative pilot template (metrics marked TBD).`,
      category: "AI Solutions",
      relatedIds: [],
      keywords: [
        ...cs.title.toLowerCase().split(/[^a-z0-9]+/),
        ...cs.id.split("-"),
        ...cs.industry.toLowerCase().split(/[^a-z0-9]+/),
        "case",
        "study",
        "scenario",
        "example",
        "distributor",
        "retail",
        "accounts",
        "payable",
        "sop",
      ].filter((w) => w.length >= 2),
      followUpHref: linked ? `/ai-solutions/${linked.slug}` : "/case-studies",
      followUpLabel: linked ? `Related: ${linked.shortTitle}` : "View Case Studies",
    });
  }

  return entries;
}

/**
 * Curated site-wide facts pulled from Home, About, Contact, Footer,
 * Hero Operations Console, and the AI Solutions Agent Architecture diagram.
 */
const staticWebsiteEntries: ChatbotFaqItem[] = [
  // Greetings & Identity
  {
    id: "kb-greeting-hello",
    question: "Hello, who are you?",
    answer:
      "Hi! I’m Sandesh, the CLAAPS Technology & Services AI Assistant. I answer questions across our entire website—AI solutions, capabilities, industries, case studies, delivery process, tech stack, security, and contact details—in $0 local mode with Indian voice and PII masking.",
    category: "AI Solutions",
    relatedIds: [],
    keywords: [
      "hello",
      "hi",
      "hey",
      "good morning",
      "good afternoon",
      "good evening",
      "namaste",
      "sandesh",
      "who are you",
      "what are you",
      "introduce",
    ],
    followUpHref: "/ai-solutions",
    followUpLabel: "Explore AI Solutions",
  },
  {
    id: "kb-greeting-thanks",
    question: "Thank you",
    answer:
      "You’re welcome! Let me know if you’d like to explore any AI solution, capability, industry, or book a demo with the CLAAPS team.",
    category: "Demo Requests",
    relatedIds: [],
    keywords: ["thanks", "thank you", "awesome", "great", "bye", "goodbye", "appreciate"],
    followUpHref: "/contact",
    followUpLabel: "Book a demo",
  },

  // Primary Core Overview
  {
    id: "ai-solutions-overview",
    question: "Which AI solutions does CLAAPS offer?",
    answer: `CLAAPS Technology & Services builds practical AI solutions across five core categories: ${SOLUTION_CATEGORIES.join(", ")}. We also offer Document Parsing & Data Extraction under AI Workflow Automation, plus full-stack Next.js platforms and data pipelines.`,
    category: "AI Solutions",
    relatedIds: [],
    keywords: [
      "solution",
      "solutions",
      "ai",
      "offer",
      "service",
      "services",
      "claaps",
      "catalogue",
      "catalog",
      "overview",
      "products",
      "categories",
    ],
    followUpHref: "/ai-solutions",
    followUpLabel: "Explore AI Solutions",
  },

  // About / Mission / Principles / Ownership
  {
    id: "kb-about-company",
    question: "What is CLAAPS Technology & Services?",
    answer:
      "CLAAPS Technology & Services engineers practical AI automation, workflow pipelines, enterprise knowledge search, and modern web platforms. Our mission is to make high-quality AI accessible, transparent, and cost-effective—without bloated retainers or fragile demos.",
    category: "AI Solutions",
    relatedIds: [],
    keywords: [
      "about",
      "company",
      "claaps",
      "mission",
      "who",
      "what do you do",
      "business",
      "organization",
      "tagline",
      "how we work",
      "senior",
    ],
    followUpHref: "/about",
    followUpLabel: "About CLAAPS",
  },
  {
    id: "kb-about-principles",
    question: "What are CLAAPS engineering principles and ownership policy?",
    answer:
      "CLAAPS operates on four principles: 1) Outcome First—every sprint ties to saved time, fewer errors, or sharper decisions; 2) Simple, Durable Stacks—modern TypeScript, Next.js, and open standards; 3) Security by Default—Zod validation, security headers, minimal data exposure, zero hardcoded secrets; 4) Full Client Ownership—100% ownership of code, prompts, data schemas, and documentation with zero lock-in.",
    category: "Security & Privacy",
    relatedIds: [],
    keywords: [
      "principle",
      "principles",
      "values",
      "ownership",
      "own",
      "source code",
      "lock-in",
      "lockin",
      "vendor lock",
      "ip",
      "intellectual property",
      "contract",
      "handover",
      "open standards",
    ],
    followUpHref: "/about",
    followUpLabel: "Read our principles",
  },

  // Delivery Model & Timelines
  {
    id: "ai-solutions-timeline",
    question: "How long does it take to deploy an AI solution?",
    answer:
      "We follow a 5-step delivery model: 01 Discover → 02 Design → 03 Build → 04 Integrate → 05 Deploy & Improve. An inspectable prototype is shared within the first 10 business days. Target rollout timelines: AI Chatbots (2–4 weeks), Workflow Automation (3–5 weeks), Voice Agents / RAG Search / Document AI (4–6 weeks), and Predictive Analytics (6–8 weeks).",
    category: "AI Solutions",
    relatedIds: [],
    keywords: [
      "time",
      "timeline",
      "long",
      "weeks",
      "days",
      "prototype",
      "deploy",
      "duration",
      "schedule",
      "delivery",
      "launch",
      "rollout",
      "process",
      "steps",
      "discover",
      "design",
      "build",
      "integrate",
      "improve",
      "sprint",
      "agile",
    ],
    followUpHref: "/capabilities",
    followUpLabel: "See our delivery model",
  },

  // Tech Stack / Ecosystem
  {
    id: "kb-tech-stack",
    question: "What technology stack does CLAAPS use?",
    answer: `We use open, well-documented tools with zero vendor lock-in: ${techEcosystem.map((t) => `${t.name} (${t.group})`).join(", ")}.`,
    category: "AI Solutions",
    relatedIds: [],
    keywords: [
      "tech",
      "technology",
      "technologies",
      "stack",
      "ecosystem",
      "tools",
      "framework",
      "language",
      "nextjs",
      "next",
      "react",
      "typescript",
      "tailwind",
      "framer",
      "zod",
      "python",
      "postgres",
      "postgresql",
      "sql",
      "docker",
      "linux",
      "nginx",
      "github",
      "ci/cd",
      "rest",
      "webhook",
    ],
    followUpHref: "/capabilities",
    followUpLabel: "Explore Capabilities",
  },

  // AI Agent Workflow Architecture (AI Solutions hero diagram)
  {
    id: "kb-agent-architecture",
    question: "How does the CLAAPS AI Agent workflow architecture work?",
    answer:
      "Our AI Agent flow starts with a User Request → Validation & Routing → CLAAPS AI Agent → Business Output. The agent connects to Knowledge, Prompt Logic, and API Calls, which integrate with Webhooks, Automation pipelines, external APIs, and Databases.",
    category: "Workflow Automation",
    relatedIds: [],
    keywords: [
      "agent",
      "architecture",
      "diagram",
      "flow",
      "validation",
      "routing",
      "prompt",
      "logic",
      "api",
      "apis",
      "webhook",
      "webhooks",
      "database",
      "business output",
      "orchestration",
    ],
    followUpHref: "/ai-solutions",
    followUpLabel: "View AI Solutions",
  },

  // Clients / Companies Worked With
  {
    id: "kb-clients-list",
    question: "Which companies or teams has CLAAPS worked with?",
    answer:
      "The website’s Companies & Teams Worked With marquee lists: Agilent Technologies, Keysight Technologies, GlobalFoundries, CNO Financial Group, Smiths Medical, Biogen, Pearson, ACWA Power, Entertainment Partners, Ocado, and Crown Castle.",
    category: "AI Solutions",
    relatedIds: [],
    keywords: [
      "client",
      "clients",
      "company",
      "companies",
      "worked",
      "brands",
      "logos",
      "partner",
      "partners",
      "experience",
      "agilent",
      "keysight",
      "globalfoundries",
      "cno",
      "smiths",
      "medical",
      "biogen",
      "pearson",
      "acwa",
      "entertainment",
      "ocado",
      "crown",
      "castle",
    ],
    followUpHref: "/case-studies",
    followUpLabel: "View Case Studies",
  },

  // Voice Agents Overview (kept id for compatibility)
  {
    id: "voice-agents-overview",
    question: "What can AI Calling / Voice Agents handle?",
    answer:
      "Our Voice Agents automate routine inbound and outbound calls—appointment confirmations, rescheduling, FAQ handling, structured intake, and lead qualification—with live transcript summaries, CRM sync, opt-out compliance, and instant warm escalation to human staff. Target rollout: 4–6 weeks.",
    category: "Voice Agents",
    relatedIds: [],
    keywords: [
      "voice",
      "call",
      "calling",
      "phone call",
      "inbound",
      "outbound",
      "appointment",
      "telephony",
      "transcript",
      "ivr",
      "transfer",
      "handoff",
      "reminder",
      "lead qualification",
    ],
    followUpHref: "/ai-solutions/ai-calling-voice-agents",
    followUpLabel: "View Voice Agents",
  },

  // RAG Overview (kept id for compatibility)
  {
    id: "rag-knowledge-search",
    question: "How does RAG & Enterprise Knowledge Search work?",
    answer:
      "RAG (Retrieval-Augmented Generation) chunks and indexes your approved SOPs, manuals, contracts, and policy docs with hybrid keyword + semantic search. Teams ask questions in plain English and receive answers with inline source citations and role-based access scoping. Target rollout: 4–6 weeks.",
    category: "RAG & Knowledge Search",
    relatedIds: [],
    keywords: [
      "rag",
      "knowledge",
      "search",
      "document",
      "sop",
      "manual",
      "contract",
      "citation",
      "citations",
      "internal",
      "retrieval",
      "semantic",
      "chunking",
      "pdf",
      "wiki",
      "policy",
    ],
    followUpHref: "/ai-solutions/rag-enterprise-knowledge-search",
    followUpLabel: "View RAG Knowledge Search",
  },

  // Workflow Automation Overview (kept id for compatibility)
  {
    id: "workflow-automation-overview",
    question: "Which processes fit AI Workflow Automation best?",
    answer:
      "High-volume, rule-heavy operations fit best: invoice and PO extraction, email/form/ticket triage, vendor onboarding, approval routing, CSV/JSON/API sync, and scheduled KPI reporting—with human approval gates, retries, and full audit logs. Target rollout: 3–5 weeks (Document Parsing: 4–6 weeks).",
    category: "Workflow Automation",
    relatedIds: [],
    keywords: [
      "workflow",
      "automation",
      "automate",
      "invoice",
      "purchase order",
      "po",
      "ticket",
      "triage",
      "crm",
      "erp",
      "onboarding",
      "approval",
      "back-office",
      "copy paste",
      "csv",
      "batch",
      "extract",
      "ocr",
      "pdf",
    ],
    followUpHref: "/ai-solutions/ai-workflow-automation",
    followUpLabel: "View Workflow Automation",
  },

  // Contact / Email / Address / Phone / Response Time / Pricing
  {
    id: "demo-request",
    question: "How do I request a demo or scoped estimate?",
    answer:
      "Visit the Contact page and share a short overview of the workflow you want to automate, modernize, or evaluate. We typically reply within 1 business day with practical thoughts, a discovery call invite, and a clear pilot scope.",
    category: "Demo Requests",
    relatedIds: [],
    keywords: [
      "demo",
      "request",
      "book",
      "schedule",
      "discovery",
      "workshop",
      "contact",
      "quote",
      "estimate",
      "talk",
      "hire",
      "start",
      "get started",
      "next steps",
      "response time",
    ],
    followUpHref: "/contact",
    followUpLabel: "Request a Demo",
  },
  {
    id: "kb-pricing",
    question: "How much do CLAAPS AI solutions cost?",
    answer:
      "Fixed public prices are not listed on the website—each solution is scoped per team and workflow. CLAAPS prioritizes predictable operating costs, open stacks, zero unnecessary SaaS bloat, and zero-cost local architecture where appropriate. Share your workflow on the Contact page for a scoped estimate.",
    category: "Demo Requests",
    relatedIds: [],
    keywords: [
      "price",
      "pricing",
      "cost",
      "budget",
      "fee",
      "fees",
      "rate",
      "rates",
      "charge",
      "expensive",
      "cheap",
      "free",
      "how much",
      "quote",
      "retainer",
      "zero cost",
    ],
    followUpHref: "/contact",
    followUpLabel: "Request an estimate",
  },
  {
    id: "kb-contact-email-web",
    question: "What is CLAAPS’s email address and website?",
    answer:
      "You can reach CLAAPS Technology & Services by email at info@claaps.com or visit www.claaps.com. We typically respond within 1 business day.",
    category: "Demo Requests",
    relatedIds: [],
    keywords: [
      "email",
      "mail",
      "e-mail",
      "reach",
      "write",
      "message",
      "website",
      "url",
      "domain",
      "contact details",
      "info@claaps.com",
      "response",
    ],
    followUpHref: "/contact",
    followUpLabel: "Open Contact page",
  },
  {
    id: "kb-contact-location",
    question: "Where is CLAAPS located?",
    answer:
      "Our Contact page lists our address at 24285 Katy Freeway, Suite #300-102, Katy, TX 77494, and our footer highlights India • Global Delivery.",
    category: "Demo Requests",
    relatedIds: [],
    keywords: [
      "location",
      "address",
      "office",
      "where",
      "located",
      "city",
      "country",
      "texas",
      "katy",
      "tx",
      "usa",
      "india",
      "global",
      "headquarters",
      "hq",
    ],
    followUpHref: "/contact",
    followUpLabel: "View Contact info",
  },
  {
    id: "kb-contact-phone",
    question: "What is CLAAPS’s phone number?",
    answer:
      "The approved primary phone number is currently pending confirmation on our Contact page. In the meantime, please email info@claaps.com or submit the Contact form—we typically reply within 1 business day.",
    category: "Demo Requests",
    relatedIds: [],
    keywords: [
      "phone",
      "number",
      "telephone",
      "mobile",
      "call us",
      "hotline",
      "whatsapp",
      "dial",
    ],
    followUpHref: "/contact",
    followUpLabel: "Go to Contact page",
  },

  // Security / Privacy / PII Masking / Zero-Cost Mode
  {
    id: "security-privacy-data",
    question: "How does CLAAPS protect data security and privacy?",
    answer:
      "We apply defense-in-depth defaults from day one: server-side Zod schema validation, HTTP security headers, OWASP basics, role-based access control (RBAC), client-side PII redaction (emails, phone numbers, card numbers, and API keys masked locally), zero hardcoded secrets, and 100% client ownership of code and schemas.",
    category: "Security & Privacy",
    relatedIds: [],
    keywords: [
      "security",
      "privacy",
      "data",
      "safe",
      "secure",
      "pii",
      "redact",
      "redaction",
      "mask",
      "masking",
      "owasp",
      "rbac",
      "headers",
      "zod",
      "compliance",
      "confidential",
      "secret",
      "secrets",
      "gdpr",
      "hipaa",
      "encryption",
      "access",
    ],
    followUpHref: "/about",
    followUpLabel: "Read our principles",
  },

  // Operations Console & Draft Notice
  {
    id: "kb-operations-console",
    question: "What is the CLAAPS AI Operations Console on the homepage?",
    answer:
      "The interactive preview on the Home page includes 5 tabs: Workspace (Active Solution Blueprints: Inbound Call Triage, Internal SOP Assistant, Invoice & PO Routing), Voice Agents (3-step call-triage script), RAG Search (live local search over FAQs & solutions), Workflows (5-step delivery view), and Security (live browser-side PII redaction tester powered by redactPii()).",
    category: "AI Solutions",
    relatedIds: [],
    keywords: [
      "console",
      "operations console",
      "preview",
      "homepage",
      "workspace",
      "blueprint",
      "blueprints",
      "tester",
      "pii tester",
      "demo widget",
      "inbound call triage",
      "internal sop assistant",
      "invoice po routing",
    ],
    followUpHref: "/",
    followUpLabel: "Open Operations Console",
  },
  {
    id: "kb-draft-notice",
    question: "Why are some solutions or case studies marked Draft or Illustrative?",
    answer:
      "Entries marked Draft or Illustrative are editable catalogue templates stored locally in TypeScript so teams can review solution patterns before launch. Metrics, timelines, and case study numbers marked TBD will be replaced with approved client data during scoping or before public launch.",
    category: "AI Solutions",
    relatedIds: [],
    keywords: [
      "draft",
      "illustrative",
      "tbd",
      "template",
      "placeholder",
      "sample",
      "real",
      "approved",
      "metrics",
      "notice",
    ],
    followUpHref: "/case-studies",
    followUpLabel: "See Illustrative Case Studies",
  },
  {
    id: "kb-zero-cost-architecture",
    question: "Does this website or chatbot use paid APIs?",
    answer:
      "No. The website and Sandesh chatbot run entirely in $0 local mode using local TypeScript content, Next.js API routes with Zod validation, browser speech synthesis (Indian male voice preference), and client-side PII masking—no paid third-party form SaaS or LLM API keys required.",
    category: "Security & Privacy",
    relatedIds: [],
    keywords: [
      "paid",
      "api key",
      "zero cost",
      "local mode",
      "no cost",
      "saas",
      "third party",
      "openai",
      "llm",
      "billing",
      "subscription",
    ],
    followUpHref: "/contact",
    followUpLabel: "Learn more",
  },
];

/**
 * Unified, complete knowledge base for the entire CLAAPS website.
 */
export function buildSiteKnowledgeBase(): ChatbotFaqItem[] {
  return [
    ...customKnowledgeEntries,
    ...staticWebsiteEntries,
    ...buildSolutionEntries(),
    ...buildCapabilityEntries(),
    ...buildIndustryEntries(),
    ...buildCaseStudyEntries(),
  ];
}
