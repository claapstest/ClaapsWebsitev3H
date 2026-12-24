/**
 * Client-side PII redaction helper shared by ChatbotWidget and OperationsConsole.
 * Executed before storing or displaying any user input in React state.
 */
export function redactPii(input: string): {
  sanitized: string;
  didRedact: boolean;
} {
  let text = input;
  let didRedact = false;

  const replaceWithFlag = (pattern: RegExp, replacement: string) => {
    text = text.replace(pattern, () => {
      didRedact = true;
      return replacement;
    });
  };

  // Emails
  replaceWithFlag(
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    "[email redacted]"
  );

  // Common API-key / token prefixes and secret-like strings
  replaceWithFlag(
    /\b(?:sk-[A-Za-z0-9_-]{12,}|pk_(?:live|test)_[A-Za-z0-9]{10,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{20,}|ghp_[0-9A-Za-z]{20,}|xox[baprs]-[0-9A-Za-z-]{12,}|Bearer\s+[A-Za-z0-9._-]{16,})\b/gi,
    "[api key redacted]"
  );

  // Card-like digit sequences (13 to 19 digits with optional spaces or dashes)
  replaceWithFlag(/\b(?:\d[ -]*?){13,19}\b/g, "[card redacted]");

  // Phone numbers (international or local with 7–15 digits)
  text = text.replace(
    /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}\b/g,
    (match: string) => {
      const digitsOnly = match.replace(/\D/g, "");
      if (digitsOnly.length >= 7 && digitsOnly.length <= 15) {
        didRedact = true;
        return "[phone redacted]";
      }
      return match;
    }
  );

  return { sanitized: text, didRedact };
}
