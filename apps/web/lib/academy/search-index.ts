import { TRADING_BOOKS } from "./books-data";
import { CANDLESTICK_PATTERNS } from "./candlesticks-data";
import { LAB_EXERCISES } from "./lab-data";
import { MATH_CALCULATORS } from "./math-calculators";
import { ROADMAP_LEVELS } from "./roadmap-data";
import type { AcademySection } from "@/types";

export interface GlobalSearchHit {
  id: string;
  section: AcademySection;
  itemId: string;
  secondaryId?: string;
  category: string;
  title: string;
  subtitle: string;
}

export function searchAcademyCatalog(rawQuery: string, limit = 16): GlobalSearchHit[] {
  const q = rawQuery.trim().toLowerCase();
  if (q.length < 2) return [];

  const hits: GlobalSearchHit[] = [];

  for (const level of ROADMAP_LEVELS) {
    for (const topic of level.topics) {
      const text = `${topic.title} ${topic.simpleExplanation} ${topic.terminology.map((t) => t.term).join(" ")}`.toLowerCase();
      if (text.includes(q)) {
        hits.push({
          id: `topic-${topic.id}`,
          section: "roadmap",
          itemId: topic.id,
          secondaryId: level.id,
          category: `Roadmap · Level ${level.number}`,
          title: topic.title,
          subtitle: topic.simpleExplanation.slice(0, 95),
        });
      }
    }
  }

  for (const book of TRADING_BOOKS) {
    if (`${book.category} ${book.title} ${book.subtitle}`.toLowerCase().includes(q)) {
      hits.push({
        id: `book-${book.id}`,
        section: "books",
        itemId: book.id,
        category: "Knowledge Book",
        title: `${book.category}: ${book.title}`,
        subtitle: book.subtitle.slice(0, 95),
      });
    }
    for (const ch of book.chapters) {
      const text = `${ch.title} ${ch.subtopics.join(" ")} ${ch.simpleExplanation}`.toLowerCase();
      if (text.includes(q)) {
        hits.push({
          id: `ch-${ch.id}`,
          section: "books",
          itemId: book.id,
          secondaryId: ch.id,
          category: `Book · ${book.category}`,
          title: `Ch ${ch.number}: ${ch.title}`,
          subtitle: ch.subtopics.join(" · "),
        });
      }
    }
  }

  for (const pattern of CANDLESTICK_PATTERNS) {
    const text = `${pattern.name} ${pattern.category} ${pattern.bias} ${pattern.signalType} ${pattern.structure}`.toLowerCase();
    if (text.includes(q)) {
      hits.push({
        id: `cs-${pattern.id}`,
        section: "candlesticks",
        itemId: pattern.id,
        category: `Candlestick · ${pattern.category}`,
        title: pattern.name,
        subtitle: `${pattern.bias.toUpperCase()} · ${pattern.signalType}`,
      });
    }
  }

  for (const calc of MATH_CALCULATORS) {
    if (`${calc.name} ${calc.category} ${calc.formulaDisplay}`.toLowerCase().includes(q)) {
      hits.push({
        id: `calc-${calc.id}`,
        section: "math",
        itemId: calc.id,
        category: `Calculator · ${calc.category}`,
        title: calc.name,
        subtitle: calc.formulaDisplay,
      });
    }
  }

  for (const lab of LAB_EXERCISES) {
    if (`${lab.title} ${lab.categoryLabel} ${lab.prompt}`.toLowerCase().includes(q)) {
      hits.push({
        id: `lab-${lab.id}`,
        section: "lab",
        itemId: lab.id,
        category: `Learning Lab · ${lab.categoryLabel}`,
        title: lab.title,
        subtitle: lab.scenarioLabel,
      });
    }
  }

  return hits.slice(0, limit);
}
