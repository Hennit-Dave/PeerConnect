/** A group's count as the chip shows it and as a screen reader says it. */
export type CountLabel = {
  label: string;
  spokenLabel: string;
};

/** The word after a number: "1 session", "3 sessions". */
export type CountNoun = {
  one: string;
  other: string;
};

/**
 * "3", or "25+" when the list was cut at its cap. A capped list may hold more than it shows,
 * so it never claims an exact number.
 */
export function formatCount(count: number, isCapped: boolean): string {
  return isCapped ? `${count}+` : String(count);
}

/** "3 sessions", "1 session", or "25 or more sessions" when the list was cut at its cap. */
export function describeCount(count: number, isCapped: boolean, noun: CountNoun): string {
  if (isCapped) return `${count} or more ${noun.other}`;
  return `${count} ${count === 1 ? noun.one : noun.other}`;
}

export function countLabel(count: number, isCapped: boolean, noun: CountNoun): CountLabel {
  return {
    label: formatCount(count, isCapped),
    spokenLabel: describeCount(count, isCapped, noun),
  };
}
