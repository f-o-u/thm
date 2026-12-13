import type { SourceSentence } from '../shared/types.ts';

const ABBREVIATIONS = new Set([
  'e.g.',
  'i.e.',
  'etc.',
  'vs.',
  'dr.',
  'mr.',
  'mrs.',
  'ms.',
  'prof.',
  'sr.',
  'jr.',
  'inc.',
  'ltd.',
  'co.',
  'approx.',
  'fig.',
  'no.',
  'st.',
]);

const NON_CLIENT_BLOCK_HEADERS =
  /^(?:#{1,6}\s*)?(?:expected\s+outputs?|expected\s+results?|expected\s+classification|expected\s+response|test\s+description|test\s+case(?:\s+\d+)?\s*(?:notes?|description|expected)?|evaluation\s+(?:criteria|rubric|notes?)|grading\s+(?:criteria|rubric|notes?)|ai\s+instructions?|system\s+instructions?|prompt\s+instructions?|sample\s+output|answer\s+key|verification\s+rules?|do\s+not\s+include)\s*:?\s*$/i;

const CLIENT_SECTION_RESUME_HEADERS =
  /^(?:#{1,6}\s*)?(?:client\s+request|client\s+message|user\s+request|original\s+message|project\s+request|message|request)\s*:?\s*$/i;

const STANDALONE_HEADING_OR_LABEL =
  /^(?:#{1,6}\s+.+|[-=*_]{3,}|(?:client\s+request|client\s+message|project\s+description|project\s+brief|project\s+overview|requirements|functional\s+requirements|non-functional\s+requirements|deliverables|features|constraints|timeline|budget|background|overview|summary|notes?|input|prompt|test\s+case(?:\s+\d+)?|sample\s+input)\s*:)$/i;

const INLINE_LABEL_PREFIX =
  /^(?:client\s+request|client\s+message|project\s+description|original\s+message|input|prompt|message|request)\s*:\s+/i;

const NON_CLIENT_INLINE_PREFIX =
  /^(?:expected\s+output|expected\s+result|test\s+description|instruction|note\s+to\s+(?:ai|tester|evaluator)|acceptance\s+test)\s*:\s+/i;

function isAbbreviationAt(text: string, dotIndex: number): boolean {
  let start = dotIndex;
  while (start > 0 && /[a-zA-Z.]/.test(text[start - 1])) {
    start--;
  }
  const token = text.slice(start, dotIndex + 1).toLowerCase();
  if (ABBREVIATIONS.has(token)) {
    return true;
  }
  if (/^[a-z]\.([a-z]\.)*$/i.test(token)) {
    return true;
  }
  return false;
}

function isDecimalPoint(text: string, dotIndex: number): boolean {
  const prev = dotIndex > 0 ? text[dotIndex - 1] : '';
  const next = dotIndex + 1 < text.length ? text[dotIndex + 1] : '';
  return /\d/.test(prev) && /\d/.test(next);
}

export function isHeadingOrLabelLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (STANDALONE_HEADING_OR_LABEL.test(trimmed)) return true;
  if (NON_CLIENT_BLOCK_HEADERS.test(trimmed)) return true;
  if (NON_CLIENT_INLINE_PREFIX.test(trimmed)) return true;
  // Short title-like line ending with colon and no sentence punctuation
  if (/^[A-Za-z0-9\s/&-]{1,45}:$/.test(trimmed)) return true;
  return false;
}

function splitLineIntoSpans(
  lineText: string,
  lineStartOffset: number
): Array<{ start: number; end: number }> {
  const spans: Array<{ start: number; end: number }> = [];
  let currentStart = 0;

  for (let i = 0; i < lineText.length; i++) {
    const ch = lineText[i];
    if (ch === '.' || ch === '!' || ch === '?') {
      if (ch === '.') {
        if (isDecimalPoint(lineText, i) || isAbbreviationAt(lineText, i)) {
          continue;
        }
        if (lineText[i + 1] === '.') {
          continue;
        }
      }

      let endIdx = i + 1;
      while (endIdx < lineText.length && /["')\]]/.test(lineText[endIdx])) {
        endIdx++;
      }

      if (endIdx >= lineText.length || /\s/.test(lineText[endIdx])) {
        spans.push({
          start: lineStartOffset + currentStart,
          end: lineStartOffset + endIdx,
        });
        currentStart = endIdx;
        i = endIdx - 1;
      }
    }
  }

  if (currentStart < lineText.length) {
    spans.push({
      start: lineStartOffset + currentStart,
      end: lineStartOffset + lineText.length,
    });
  }

  return spans;
}

/**
 * Deterministically filters out pasted headings, labels, instructions, expected outputs,
 * and test descriptions, then splits actual client-message content into indexed sentences (S1..Sn).
 * Invariant: normalizedText.slice(sentence.start, sentence.end) === sentence.text
 */
export function splitIntoSentences(rawText: string): {
  normalizedText: string;
  sentences: SourceSentence[];
  ignoredNonClientLines: string[];
} {
  const normalizedText = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalizedText) {
    return { normalizedText: '', sentences: [], ignoredNonClientLines: [] };
  }

  const sentences: SourceSentence[] = [];
  const ignoredNonClientLines: string[] = [];

  let inNonClientBlock = false;
  let offset = 0;
  let counter = 1;

  const lines = normalizedText.split('\n');

  for (const rawLine of lines) {
    const lineLen = rawLine.length;
    const trimmed = rawLine.trim();

    if (!trimmed) {
      // Blank line closes a non-client meta block only if followed later by client content;
      // keep standard blank-line separation
      inNonClientBlock = false;
      offset += lineLen + 1;
      continue;
    }

    if (CLIENT_SECTION_RESUME_HEADERS.test(trimmed)) {
      inNonClientBlock = false;
      ignoredNonClientLines.push(trimmed);
      offset += lineLen + 1;
      continue;
    }

    if (NON_CLIENT_BLOCK_HEADERS.test(trimmed)) {
      inNonClientBlock = true;
      ignoredNonClientLines.push(trimmed);
      offset += lineLen + 1;
      continue;
    }

    if (inNonClientBlock || isHeadingOrLabelLine(trimmed)) {
      ignoredNonClientLines.push(trimmed);
      offset += lineLen + 1;
      continue;
    }

    // Strip inline label prefix (e.g. "Client Request: I need a site.") or list bullet ("- ")
    let leadingTrim = rawLine.length - rawLine.trimStart().length;
    let contentStartInLine = leadingTrim;
    let effectiveSlice = rawLine.slice(contentStartInLine);

    const inlineMatch = effectiveSlice.match(INLINE_LABEL_PREFIX);
    if (inlineMatch) {
      ignoredNonClientLines.push(inlineMatch[0].trim());
      contentStartInLine += inlineMatch[0].length;
      effectiveSlice = rawLine.slice(contentStartInLine);
    }

    const bulletMatch = effectiveSlice.match(/^(?:[-*•]|\d+[.)])\s+/);
    if (bulletMatch) {
      contentStartInLine += bulletMatch[0].length;
      effectiveSlice = rawLine.slice(contentStartInLine);
    }

    const spans = splitLineIntoSpans(effectiveSlice, offset + contentStartInLine);
    for (const span of spans) {
      let start = span.start;
      let end = span.end;

      while (start < end && /\s/.test(normalizedText[start])) {
        start++;
      }
      while (end > start && /\s/.test(normalizedText[end - 1])) {
        end--;
      }

      const slice = normalizedText.slice(start, end);
      if (!slice || /^[-*•\d.)]+$/.test(slice) || isHeadingOrLabelLine(slice)) {
        continue;
      }

      sentences.push({
        id: `S${counter}`,
        text: slice,
        start,
        end,
      });
      counter++;
    }

    offset += lineLen + 1;
  }

  return { normalizedText, sentences, ignoredNonClientLines };
}
