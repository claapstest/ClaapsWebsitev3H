export type AppDemoId =
  | "ask-veyra"
  | "calling-ai-agent"
  | "claaps-recruit-ai";

export interface AppDemoMeta {
  id: AppDemoId;
  name: string;
  tagline: string;
  category: string;
  urlPath: string;
  summary: string;
  highlights: string[];
  iconName: "ShieldCheck" | "PhoneCall" | "Users";
}

export const APP_DEMOS: AppDemoMeta[] = [
  {
    id: "ask-veyra",
    name: "ASK Veyra",
    tagline: "Oracle Fusion Roles, Privileges & Risk Analytics AI Bot",
    category: "Enterprise Risk & Analytics",
    urlPath: "preview.claaps.internal/ask-veyra",
    summary:
      "Retrieves Oracle Fusion Roles Catalog, privileges, and Segregation of Duties (SoD) risk data into a custom AI bot dashboard with graphical and analytical insights.",
    highlights: [
      "Oracle Fusion Roles & Privileges catalog lookup",
      "Automated SoD conflict & risk scoring",
      "Graphical & analytical AI bot dashboard",
      "Interactive role drill-down by module & severity",
    ],
    iconName: "ShieldCheck",
  },
  {
    id: "calling-ai-agent",
    name: "Calling AI Agent",
    tagline: "Inbound & Outbound Voice Calling Automation",
    category: "Voice AI Agents",
    urlPath: "preview.claaps.internal/calling-ai-agent",
    summary:
      "Manages automated inbound and outbound phone calls—dialing sequentially from uploaded contact lists or answering incoming calls with live transcripts and summaries.",
    highlights: [
      "Outbound dialing directly from structured lead lists",
      "Automated inbound call greeting & routing",
      "Real-time transcript & intent extraction",
      "Structured call summaries with CRM sync",
    ],
    iconName: "PhoneCall",
  },
  {
    id: "claaps-recruit-ai",
    name: "Claaps Recruit AI",
    tagline: "AI Resume Scanning, Scoring & Candidate Filtering",
    category: "HR & Talent AI",
    urlPath: "preview.claaps.internal/recruit-ai",
    summary:
      "Scans every incoming resume, extracts skills and experience automatically, ranks qualified candidates, and gives recruiters fast precision filtering.",
    highlights: [
      "Automated resume parsing & skill extraction",
      "AI fit-score ranking against target roles",
      "Filter by experience, role, skills & score",
      "One-click candidate shortlisting & summary view",
    ],
    iconName: "Users",
  },
];

/* -------------------------------------------------------------------------- */
/* ASK Veyra — Illustrative Sample Data (No live Oracle credentials/data)     */
/* -------------------------------------------------------------------------- */

export type RiskLevel = "Critical" | "High" | "Medium" | "Low";

export interface VeyraRoleRecord {
  id: string;
  roleCode: string;
  roleName: string;
  module: "Payables" | "General Ledger" | "Procurement" | "Security";
  privileges: number;
  dutyRoles: number;
  sodConflicts: number;
  riskScore: number;
  riskLevel: RiskLevel;
  keyPrivileges: string[];
  riskSummary: string;
}

export const VEYRA_SAMPLE_ROLES: VeyraRoleRecord[] = [
  {
    id: "role-1",
    roleCode: "ORA_AP_PAYABLES_MANAGER",
    roleName: "Accounts Payable Manager",
    module: "Payables",
    privileges: 148,
    dutyRoles: 12,
    sodConflicts: 4,
    riskScore: 91,
    riskLevel: "Critical",
    keyPrivileges: [
      "Create Supplier Bank Account",
      "Approve Payable Invoices",
      "Process Payment Runs",
      "Override Invoice Holds",
    ],
    riskSummary:
      "Combines supplier maintenance with payment approval—review SoD mitigation controls.",
  },
  {
    id: "role-2",
    roleCode: "ORA_FND_IT_SECURITY_MGR",
    roleName: "IT Security Manager",
    module: "Security",
    privileges: 214,
    dutyRoles: 19,
    sodConflicts: 3,
    riskScore: 86,
    riskLevel: "Critical",
    keyPrivileges: [
      "Manage Role Hierarchy",
      "Assign User Roles",
      "Manage Audit Policies",
      "Export Security Console Data",
    ],
    riskSummary:
      "Super-user provisioning privilege detected alongside audit policy edit access.",
  },
  {
    id: "role-3",
    roleCode: "ORA_PO_BUYER_ADVANCED",
    roleName: "Senior Procurement Buyer",
    module: "Procurement",
    privileges: 96,
    dutyRoles: 8,
    sodConflicts: 2,
    riskScore: 72,
    riskLevel: "High",
    keyPrivileges: [
      "Create Purchase Orders",
      "Approve Supplier Sites",
      "Modify Blanket Agreements",
    ],
    riskSummary:
      "PO creation overlaps with supplier site edits; consider read-only vendor master.",
  },
  {
    id: "role-4",
    roleCode: "ORA_GL_FINANCIAL_CTRL",
    roleName: "Financial Controller",
    module: "General Ledger",
    privileges: 112,
    dutyRoles: 10,
    sodConflicts: 2,
    riskScore: 68,
    riskLevel: "High",
    keyPrivileges: [
      "Post Manual Journals",
      "Close Accounting Periods",
      "Manage Ledger Sets",
    ],
    riskSummary:
      "Manual journal posting paired with period close authority requires dual review.",
  },
  {
    id: "role-5",
    roleCode: "ORA_AP_INVOICE_SPECIALIST",
    roleName: "AP Invoice Specialist",
    module: "Payables",
    privileges: 54,
    dutyRoles: 5,
    sodConflicts: 1,
    riskScore: 47,
    riskLevel: "Medium",
    keyPrivileges: [
      "Enter Payable Invoices",
      "Validate Invoice Lines",
      "View Payment Schedules",
    ],
    riskSummary:
      "Routine invoice entry with minor overlap on supplier view access; low remediation effort.",
  },
  {
    id: "role-6",
    roleCode: "ORA_PO_REQUESTER_STD",
    roleName: "Procurement Requester",
    module: "Procurement",
    privileges: 28,
    dutyRoles: 3,
    sodConflicts: 0,
    riskScore: 18,
    riskLevel: "Low",
    keyPrivileges: [
      "Create Requisitions",
      "View Catalog Items",
      "Track Order Status",
    ],
    riskSummary: "No SoD conflicts detected. Follows least-privilege baseline.",
  },
  {
    id: "role-7",
    roleCode: "ORA_GL_INQUIRY_ANALYST",
    roleName: "GL Reporting Analyst",
    module: "General Ledger",
    privileges: 22,
    dutyRoles: 2,
    sodConflicts: 0,
    riskScore: 12,
    riskLevel: "Low",
    keyPrivileges: [
      "View Trial Balance",
      "Export OTBI Dashboards",
      "Read Journal Details",
    ],
    riskSummary: "Read-only analytical role. Fully compliant with audit baselines.",
  },
];

export const VEYRA_QUICK_PROMPTS = [
  {
    id: "sod",
    label: "Show Critical SoD conflicts",
    filterRisk: "Critical" as RiskLevel | "All",
    filterModule: "All",
    response:
      "Found 2 Critical Oracle Fusion roles with 7 combined SoD conflicts: Accounts Payable Manager (4 conflicts, risk score 91) and IT Security Manager (3 conflicts, risk score 86). Recommend separating payment execution from vendor bank setup.",
  },
  {
    id: "ap",
    label: "Analyze Payables privileges",
    filterRisk: "All" as RiskLevel | "All",
    filterModule: "Payables",
    response:
      "Payables roles hold 202 active privileges across 17 duty roles. Accounts Payable Manager accounts for 73% of privilege exposure and 4 of 5 SoD alerts.",
  },
  {
    id: "low",
    label: "Highlight compliant roles",
    filterRisk: "Low" as RiskLevel | "All",
    filterModule: "All",
    response:
      "2 roles meet least-privilege baselines with zero SoD conflicts: Procurement Requester (risk 18) and GL Reporting Analyst (risk 12).",
  },
  {
    id: "all",
    label: "Full security summary",
    filterRisk: "All" as RiskLevel | "All",
    filterModule: "All",
    response:
      "Indexed 7 sample Oracle Fusion roles across 4 modules (672 privileges, 59 duty roles, 12 SoD conflicts). Average risk score is 56/100.",
  },
];

/* -------------------------------------------------------------------------- */
/* Calling AI Agent — Illustrative Sample Lists & Transcripts                 */
/* -------------------------------------------------------------------------- */

export interface DemoCallRecord {
  id: string;
  direction: "outbound" | "inbound";
  contact: string;
  company: string;
  maskedPhone: string;
  purpose: string;
  initialStatus: "Queued" | "Waiting" | "Completed";
  transcript: { speaker: "ai" | "caller"; text: string }[];
  summary: string;
  sentiment: "Positive" | "Neutral";
  outcome: string;
}

export const CALLING_DEMO_RECORDS: DemoCallRecord[] = [
  {
    id: "call-out-1",
    direction: "outbound",
    contact: "Rohan Mehta",
    company: "Northstar Logistics",
    maskedPhone: "+91-98XXX-XX214",
    purpose: "Demo Confirmation Call",
    initialStatus: "Queued",
    transcript: [
      {
        speaker: "ai",
        text: "Hello Rohan, this is Sandesh calling from CLAAPS AI Solutions to confirm your workflow automation demo tomorrow at 11 AM.",
      },
      {
        speaker: "caller",
        text: "Yes, 11 AM works well. Can we also cover invoice parsing?",
      },
      {
        speaker: "ai",
        text: "Absolutely! I've added Document Parsing to the agenda and sent an updated calendar summary. Have a great day!",
      },
    ],
    summary:
      "Demo confirmed for tomorrow at 11:00 AM. Caller requested adding invoice parsing to the walkthrough agenda.",
    sentiment: "Positive",
    outcome: "Confirmed & Synced to CRM",
  },
  {
    id: "call-out-2",
    direction: "outbound",
    contact: "Priya Sharma",
    company: "Apex Diagnostics",
    maskedPhone: "+91-97XXX-XX840",
    purpose: "Lead Qualification",
    initialStatus: "Queued",
    transcript: [
      {
        speaker: "ai",
        text: "Hi Priya, thanks for your interest in CLAAPS Voice Agents. Roughly how many inbound patient calls does your desk handle weekly?",
      },
      {
        speaker: "caller",
        text: "Around 1,500 calls a week, mostly appointment checks and lab report timings.",
      },
      {
        speaker: "ai",
        text: "Got it—those are ideal for automated voice triage. I'll schedule a 20-minute scoping call with our solutions lead.",
      },
    ],
    summary:
      "Qualified lead (~1,500 weekly inbound calls). Primary need: appointment confirmations and lab timing FAQs.",
    sentiment: "Positive",
    outcome: "Qualified · Follow-up Scheduled",
  },
  {
    id: "call-out-3",
    direction: "outbound",
    contact: "Vikram Rao",
    company: "Crescent Mfg",
    maskedPhone: "+91-99XXX-XX109",
    purpose: "Feedback Follow-Up",
    initialStatus: "Completed",
    transcript: [
      {
        speaker: "ai",
        text: "Hello Vikram, checking in after our pilot review on Friday. Did the team have any open questions?",
      },
      {
        speaker: "caller",
        text: "Everything looked solid. We'll share approval by Thursday.",
      },
      {
        speaker: "ai",
        text: "Wonderful, thank you Vikram. I'll log that update for the delivery team.",
      },
    ],
    summary: "Pilot review feedback positive; client expects approval by Thursday.",
    sentiment: "Positive",
    outcome: "Logged in Pipeline",
  },
  {
    id: "call-in-1",
    direction: "inbound",
    contact: "Neha Verma",
    company: "Indus Retail Group",
    maskedPhone: "+91-96XXX-XX552",
    purpose: "Inbound Support Inquiry",
    initialStatus: "Waiting",
    transcript: [
      {
        speaker: "ai",
        text: "Thank you for calling CLAAPS. Are you calling for support, AI solutions info, or a live demo?",
      },
      {
        speaker: "caller",
        text: "Hi, I'm calling to check whether your RAG search works with PDF manuals.",
      },
      {
        speaker: "ai",
        text: "Yes! Our RAG Knowledge Search indexes PDFs, SOPs, and internal docs with inline citations. Connecting you to a specialist if you'd like a sample walkthrough.",
      },
    ],
    summary:
      "Inbound caller inquired about PDF manual indexing for RAG Knowledge Search. Escalated info summary to solutions desk.",
    sentiment: "Neutral",
    outcome: "Answered & Ticket Created",
  },
  {
    id: "call-in-2",
    direction: "inbound",
    contact: "Arjun Nair",
    company: "Helios Finance",
    maskedPhone: "+91-98XXX-XX307",
    purpose: "Oracle Risk Bot Callback",
    initialStatus: "Waiting",
    transcript: [
      {
        speaker: "ai",
        text: "Hello! Welcome to CLAAPS. How can I assist you today?",
      },
      {
        speaker: "caller",
        text: "We want a demo of ASK Veyra for Oracle Fusion role auditing.",
      },
      {
        speaker: "ai",
        text: "Great! I've captured your request for an ASK Veyra Oracle Fusion risk dashboard demo and notified our consulting lead.",
      },
    ],
    summary:
      "Inbound request for ASK Veyra Oracle Fusion role-audit demo. Assigned to Oracle Fusion consulting lead.",
    sentiment: "Positive",
    outcome: "Routed to Consulting Team",
  },
];

/* -------------------------------------------------------------------------- */
/* Claaps Recruit AI — Illustrative Sample Candidates                         */
/* -------------------------------------------------------------------------- */

export interface RecruitCandidate {
  id: string;
  name: string;
  initials: string;
  role:
    | "AI / ML Engineer"
    | "Full-Stack Developer"
    | "Oracle Fusion Consultant"
    | "Data Engineer";
  experienceYears: number;
  matchScore: number;
  location: string;
  education: string;
  skills: string[];
  highlight: string;
  recommendation: "Strong Fit" | "Shortlist" | "Review";
}

export const RECRUIT_INITIAL_CANDIDATES: RecruitCandidate[] = [
  {
    id: "cand-1",
    name: "Ananya Deshmukh",
    initials: "AD",
    role: "AI / ML Engineer",
    experienceYears: 6,
    matchScore: 95,
    location: "Bengaluru",
    education: "M.Tech, Computer Science",
    skills: ["Python", "RAG", "LangGraph", "PyTorch", "Vector DB"],
    highlight:
      "Built enterprise RAG pipelines with inline citation checks across 200k+ policy documents.",
    recommendation: "Strong Fit",
  },
  {
    id: "cand-2",
    name: "Karthik Subramanian",
    initials: "KS",
    role: "Oracle Fusion Consultant",
    experienceYears: 8,
    matchScore: 92,
    location: "Hyderabad",
    education: "B.Tech, Information Systems",
    skills: ["Oracle Fusion", "SoD Risk", "OTBI", "Security Console", "SQL"],
    highlight:
      "Led role redesign and Segregation of Duties remediation for 3 multi-region Fusion rollouts.",
    recommendation: "Strong Fit",
  },
  {
    id: "cand-3",
    name: "Meera Krishnan",
    initials: "MK",
    role: "Full-Stack Developer",
    experienceYears: 5,
    matchScore: 87,
    location: "Chennai",
    education: "B.E., Software Engineering",
    skills: ["Next.js", "TypeScript", "React", "PostgreSQL", "Tailwind"],
    highlight:
      "Shipped accessible SaaS portals and real-time analytics dashboards with strict TypeScript.",
    recommendation: "Shortlist",
  },
  {
    id: "cand-4",
    name: "Siddharth Jain",
    initials: "SJ",
    role: "Data Engineer",
    experienceYears: 4,
    matchScore: 79,
    location: "Pune",
    education: "B.Tech, Data Science",
    skills: ["Python", "SQL", "ETL", "PostgreSQL", "Docker"],
    highlight:
      "Automated daily ERP-to-warehouse ETL jobs cutting reporting latency from hours to minutes.",
    recommendation: "Shortlist",
  },
  {
    id: "cand-5",
    name: "Divya Reddy",
    initials: "DR",
    role: "AI / ML Engineer",
    experienceYears: 2,
    matchScore: 68,
    location: "Hyderabad",
    education: "B.Tech, AI & ML",
    skills: ["Python", "NLP", "FastAPI", "Scikit-learn"],
    highlight:
      "Developed prototype document classification APIs and evaluation scripts during internship.",
    recommendation: "Review",
  },
];

export const RECRUIT_EXTRA_RESUME: RecruitCandidate = {
  id: "cand-scanned-6",
  name: "Rahul Kulkarni",
  initials: "RK",
  role: "Full-Stack Developer",
  experienceYears: 7,
  matchScore: 91,
  location: "Bengaluru",
  education: "B.E., Computer Engineering",
  skills: ["Next.js", "TypeScript", "Node.js", "REST APIs", "Docker"],
  highlight:
    "Architected high-throughput customer support web apps and webhook automation pipelines.",
  recommendation: "Strong Fit",
};
