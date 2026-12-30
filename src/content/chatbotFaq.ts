import { buildSiteKnowledgeBase } from "@/content/siteKnowledgeBase";
import type { ChatbotFaqItem } from "@/types/solution";

export const chatbotFaqs: ChatbotFaqItem[] = buildSiteKnowledgeBase();

export const chatbotSuggestedIds = [
  "ai-solutions-overview",
  "voice-agents-overview",
  "rag-knowledge-search",
  "workflow-automation-overview",
  "demo-request",
  "security-privacy-data",
];

export const chatbotGreeting =
  "Hi! I’m Sandesh, your CLAAPS AI Assistant. Ask anything about our website—AI solutions, capabilities, industries, case studies, delivery process, tech stack, security, or contact details.";

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "am",
  "of",
  "to",
  "in",
  "for",
  "and",
  "or",
  "with",
  "on",
  "at",
  "by",
  "from",
  "as",
  "it",
  "its",
  "this",
  "that",
  "these",
  "those",
  "me",
  "my",
  "you",
  "your",
  "yours",
  "i",
  "we",
  "us",
  "our",
  "ours",
  "can",
  "could",
  "do",
  "does",
  "did",
  "will",
  "would",
  "should",
  "have",
  "has",
  "had",
  "please",
  "tell",
  "give",
  "show",
  "know",
  "more",
  "about",
  "some",
  "any",
  "what",
  "which",
  "how",
  "there",
  "here",
]);

/**
 * Maps common user phrasings & typos to canonical concepts present
 * in the CLAAPS website knowledge base.
 */
const SYNONYM_GROUPS: string[][] = [
  ["hello", "hi", "hey", "namaste", "greetings", "morning", "afternoon", "evening"],
  ["thanks", "thank", "bye", "goodbye", "appreciate"],
  ["address", "location", "located", "office", "headquarters", "hq", "texas", "katy", "where"],
  ["email", "mail", "reach", "write", "inbox"],
  ["phone", "telephone", "mobile", "hotline", "whatsapp", "dial"],
  ["price", "pricing", "cost", "budget", "fee", "rate", "charge", "quote", "estimate", "retainer", "expensive", "cheap"],
  ["timeline", "duration", "schedule", "weeks", "days", "long", "rollout", "launch", "fast", "quick"],
  ["deliverable", "deliverables", "include", "included", "receive", "output", "artifacts"],
  ["tech", "technology", "stack", "framework", "language", "tools", "ecosystem"],
  ["healthcare", "hospital", "clinic", "patient", "medical", "pharma", "diagnostic", "diagnostics"],
  ["finance", "banking", "bank", "fintech", "kyc", "accounting", "reconciliation", "audit"],
  ["manufacturing", "factory", "plant", "shopfloor", "grn", "production"],
  ["retail", "ecommerce", "commerce", "store", "shop", "sku", "inventory", "stockout", "replenishment"],
  ["logistics", "shipping", "supply", "carrier", "waybill", "manifest", "customs", "freight"],
  ["saas", "software", "onboarding", "ticket", "ticketing", "portal"],
  ["voice", "calling", "inbound", "outbound", "telephony", "ivr", "appointment"],
  ["chatbot", "chat", "assistant", "support", "bot", "messaging"],
  ["rag", "knowledge", "search", "sop", "manual", "citation", "citations", "retrieval", "semantic"],
  ["workflow", "automation", "automate", "triage", "routing", "approval", "orchestration"],
  ["document", "invoice", "invoices", "pdf", "scan", "ocr", "extract", "extraction", "parsing", "contract"],
  ["predictive", "analytics", "forecast", "forecasting", "churn", "anomaly", "kpi", "dashboard", "bi"],
  ["security", "privacy", "safe", "secure", "pii", "redact", "redaction", "mask", "masking", "owasp", "rbac", "gdpr", "hipaa", "zod"],
  ["ownership", "own", "lockin", "vendor", "contract", "handover", "code"],
  ["client", "clients", "company", "companies", "logo", "logos", "worked", "brands", "partner", "partners"],
  ["case", "study", "studies", "scenario", "scenarios", "example", "examples", "portfolio"],
  ["draft", "illustrative", "tbd", "placeholder", "template", "sample"],
  ["demo", "book", "consultation", "workshop", "discovery", "meeting"],
];

const SYNONYM_MAP = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
  for (const term of group) {
    SYNONYM_MAP.set(term, group);
  }
}

function stemLight(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("ing") && word.length > 5) return word.slice(0, -3);
  if (word.endsWith("ed") && word.length > 4) return word.slice(0, -2);
  if (word.endsWith("es") && word.length > 4) return word.slice(0, -2);
  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) {
    return word.slice(0, -1);
  }
  return word;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9@.\-/\s]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ""))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function expandTokens(tokens: string[]): { raw: string; expanded: Set<string> }[] {
  return tokens.map((raw) => {
    const stem = stemLight(raw);
    const expanded = new Set<string>([raw, stem]);
    const rawGroup = SYNONYM_MAP.get(raw);
    const stemGroup = SYNONYM_MAP.get(stem);
    if (rawGroup) {
      for (const s of rawGroup) {
        expanded.add(s);
        expanded.add(stemLight(s));
      }
    }
    if (stemGroup) {
      for (const s of stemGroup) {
        expanded.add(s);
        expanded.add(stemLight(s));
      }
    }
    return { raw, expanded };
  });
}

function scoreEntry(item: ChatbotFaqItem, rawQuery: string): number {
  const normalized = rawQuery.toLowerCase().trim();
  if (!normalized) return 0;

  const qLower = item.question.toLowerCase();
  if (qLower === normalized) return 1000;

  const catLower = item.category.toLowerCase();
  const ansLower = item.answer.toLowerCase();
  const kwLowerList = item.keywords.map((k) => k.toLowerCase());

  const queryTokens = tokenize(normalized);
  if (queryTokens.length === 0) return 0;

  const expandedQuery = expandTokens(queryTokens);

  const titleTokenSet = new Set(
    tokenize(qLower).flatMap((t) => [t, stemLight(t)])
  );
  const kwTokenSet = new Set(
    kwLowerList.flatMap((k) =>
      tokenize(k).flatMap((t) => [t, stemLight(t)])
    )
  );
  const bodyTokenSet = new Set(
    tokenize(ansLower).flatMap((t) => [t, stemLight(t)])
  );

  let score = 0;

  // Exact substring / phrase boosts
  if (normalized.length >= 4 && qLower.includes(normalized)) score += 14;
  if (normalized.length >= 4 && catLower.includes(normalized)) score += 6;
  for (const kw of kwLowerList) {
    if (kw.includes(" ") && normalized.includes(kw)) {
      score += 11;
    } else if (kw.length >= 5 && normalized === kw) {
      score += 10;
    }
  }

  let matchedTokenCount = 0;

  for (const { raw, expanded } of expandedQuery) {
    const rawStem = stemLight(raw);
    let tokenBest = 0;

    // Direct match beats synonym match
    if (titleTokenSet.has(raw) || titleTokenSet.has(rawStem)) {
      tokenBest = Math.max(tokenBest, 7);
    }
    if (kwTokenSet.has(raw) || kwTokenSet.has(rawStem)) {
      tokenBest = Math.max(tokenBest, 6);
    }
    if (bodyTokenSet.has(raw) || bodyTokenSet.has(rawStem)) {
      tokenBest = Math.max(tokenBest, 3);
    }

    // Synonym match fallback
    if (tokenBest === 0) {
      for (const alt of expanded) {
        if (titleTokenSet.has(alt)) {
          tokenBest = Math.max(tokenBest, 4.5);
        }
        if (kwTokenSet.has(alt)) {
          tokenBest = Math.max(tokenBest, 4);
        }
        if (bodyTokenSet.has(alt)) {
          tokenBest = Math.max(tokenBest, 1.5);
        }
      }
    }

    // Substring match for domain terms like "info@claaps.com" or "postgres"
    if (tokenBest === 0 && raw.length >= 4) {
      if (qLower.includes(raw) || kwLowerList.some((k) => k.includes(raw))) {
        tokenBest = 3.5;
      } else if (ansLower.includes(raw)) {
        tokenBest = 1.5;
      }
    }

    if (tokenBest > 0) matchedTokenCount += 1;
    score += tokenBest;
  }

  // Reward high query coverage so multi-word specific questions hit specific answers
  const coverage = matchedTokenCount / queryTokens.length;
  score *= 0.65 + 0.35 * coverage;

  // Specific sub-intent tie-breakers
  const wantsDeliverables = /\b(deliverable|deliverables|timeline|week|weeks|duration|rollout|include|included)\b/.test(normalized);
  const wantsApproach = /\b(approach|problem|challenge|solve)\b/.test(normalized) || /\bhow (does|do)\b.*\bwork(s)?\b/.test(normalized);

  if (wantsDeliverables && item.id.endsWith("-deliverables")) score += 5;
  if (wantsApproach && item.id.endsWith("-approach")) score += 4;
  const industryBoosts: Record<string, RegExp> = {
    "kb-ind-healthcare": /\b(hospital|hospitals|clinic|clinics|patient|patients|healthcare|pharma|diagnostic|diagnostics)\b/,
    "kb-ind-finance-banking": /\b(finance|banking|bank|banks|fintech|kyc|accounting|reconciliation)\b/,
    "kb-ind-manufacturing": /\b(manufacturing|factory|plant|shop-floor|grn)\b/,
    "kb-ind-retail-ecommerce": /\b(retail|ecommerce|e-commerce|store|shop|sku|replenishment|stockout)\b/,
    "kb-ind-logistics": /\b(logistics|shipping|supply chain|carrier|waybill|manifest|customs|freight)\b/,
    "kb-ind-enterprise-saas": /\b(saas|enterprise it|onboarding)\b/,
  };
  if (industryBoosts[item.id]?.test(normalized)) {
    score += 12;
  }
  if (item.id === "kb-case-studies-overview" && /\b(case stud(y|ies)|example projects?|portfolio)\b/.test(normalized) && !/\b(draft|illustrative|tbd|placeholder|template|accounts payable|invoice|sop|inventory)\b/.test(normalized)) {
    score += 14;
  }
  if (item.id === "security-privacy-data" && /\b(pii|redact|redaction|mask|masking|privacy|security|owasp|rbac|gdpr|hipaa|safe|secure)\b/.test(normalized) && !/\b(console|tester|homepage|preview)\b/.test(normalized)) {
    score += 8;
  }
  if (item.id === "kb-greeting-hello" && /^(hi|hello|hey|namaste|good morning|good afternoon|good evening)\b/.test(normalized) && queryTokens.length <= 3) {
    score += 18;
  }
  if (item.id === "kb-greeting-thanks" && /\b(thanks|thank you|bye|goodbye)\b/.test(normalized) && queryTokens.length <= 4) {
    score += 18;
  }
  if (item.id === "kb-contact-phone" && /\b(phone|telephone|mobile|dial|whatsapp|number)\b/.test(normalized)) {
    score += 10;
  }
  if (item.id === "kb-contact-email-web" && /\b(email|e-mail|mail|website|url)\b/.test(normalized)) {
    score += 10;
  }
  if (item.id === "kb-contact-location" && /\b(where|address|office|located|location|texas|katy|hq|headquarters)\b/.test(normalized)) {
    score += 10;
  }
  if (item.id === "kb-pricing" && /\b(cost|price|pricing|how much|budget|fee|rate|retainer)\b/.test(normalized)) {
    score += 10;
  }
  if (item.id === "kb-tech-stack" && /\b(tech stack|stack|technologies|framework|nextjs|react|typescript|tailwind|docker|python|postgres)\b/.test(normalized) && !item.id.startsWith("kb-cap-")) {
    score += 6;
  }
  if (item.id === "kb-clients-list" && /\b(client|clients|companies|worked with|logos|brands|agilent|keysight|globalfoundries|cno|smiths|biogen|pearson|acwa|ocado|crown castle)\b/.test(normalized)) {
    score += 10;
  }
  if (item.id === "kb-about-principles" && /\b(principle|principles|ownership|lock-in|lockin|own the code|source code)\b/.test(normalized)) {
    score += 8;
  }
  if (item.id === "kb-agent-architecture" && /\b(architecture|diagram|prompt logic|validation & routing|business output)\b/.test(normalized)) {
    score += 8;
  }
  if (item.id === "kb-draft-notice" && /\b(draft|illustrative|tbd|placeholder|template)\b/.test(normalized)) {
    score += 8;
  }
  if (item.id === "kb-operations-console" && /\b(operations console|console|pii tester|redactpii)\b/.test(normalized)) {
    score += 9;
  }
  if (item.id === "app-ask-veyra" && /\b(veyra|oracle|fusion|privileges|sod|segregation of duties)\b/.test(normalized)) {
    score += 18;
  }
  if (item.id === "app-claaps-recruit-ai" && /\b(recruit|recruiting|recruitment|resume|resumes|cv|candidate|candidates|shortlist|hiring|hr)\b/.test(normalized)) {
    score += 18;
  }
  if (item.id === "app-calling-ai-agent" && /\b(calling ai agent|calling agent|contact list|dial|outbound list|receive calls)\b/.test(normalized)) {
    score += 16;
  }
  if (item.id === "app-demos-overview" && /\b(applications?|flagship|app previews?|live previews?|developed)\b/.test(normalized)) {
    score += 12;
  }
  if (item.id === "kb-zero-cost-architecture" && /\b(paid api|api key|zero cost|local mode|no cost|openai|llm)\b/.test(normalized)) {
    score += 9;
  }

  return score;
}

export function getSuggestedFaqs(): ChatbotFaqItem[] {
  return chatbotSuggestedIds
    .map((id) => chatbotFaqs.find((item) => item.id === id))
    .filter((item): item is ChatbotFaqItem => Boolean(item));
}

export function getRelatedFaqsByIds(ids: string[]): ChatbotFaqItem[] {
  return ids
    .map((id) => chatbotFaqs.find((item) => item.id === id))
    .filter((item): item is ChatbotFaqItem => Boolean(item));
}

export function filterRelatedFaqs(query: string, limit = 5): ChatbotFaqItem[] {
  const q = query.trim();
  if (!q) return getSuggestedFaqs().slice(0, limit);

  return chatbotFaqs
    .map((item) => ({ item, score: scoreEntry(item, q) }))
    .filter((entry) => entry.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.item);
}

export function matchChatbotReply(input: string): ChatbotFaqItem | null {
  const normalized = input.trim();
  if (!normalized) return null;

  let bestItem: ChatbotFaqItem | null = null;
  let bestScore = 0;

  for (const item of chatbotFaqs) {
    const score = scoreEntry(item, normalized);
    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  return bestScore >= 3.5 ? bestItem : null;
}
