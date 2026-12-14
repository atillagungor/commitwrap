/** Approximate GitHub language colors, used for the card's language bars. */
const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#ffd43b",
  Go: "#00add8",
  Rust: "#dea584",
  Java: "#b07219",
  "C#": "#178600",
  "C++": "#f34b7d",
  C: "#555555",
  Ruby: "#701516",
  PHP: "#4f5d95",
  Swift: "#f05138",
  Kotlin: "#a97bff",
  HTML: "#e34c26",
  CSS: "#7c5cff",
  Shell: "#89e051",
};

const FALLBACK_COLOR = "#8b949e";

export function languageColor(name: string): string {
  return LANGUAGE_COLORS[name] ?? FALLBACK_COLOR;
}
