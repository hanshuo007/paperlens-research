export type ReadingLens = 'intuition' | 'arch' | 'deep';
export type ReadingPosition = {
  id: string;
  section: number;
  fraction: number;
  percent: number;
  lens: ReadingLens;
  large: boolean;
};
const KEY = 'paperlens.reading.v1';

export function lastPosition(): ReadingPosition | undefined {
  try {
    const m = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    if (
      m &&
      typeof m.id === 'string' &&
      Number.isInteger(m.section) &&
      m.section >= 0 &&
      m.section <= 3 &&
      ['intuition', 'arch', 'deep'].includes(m.lens) &&
      Number.isFinite(m.fraction) &&
      m.fraction >= 0 &&
      m.fraction <= 1 &&
      typeof m.large === 'boolean' &&
      Number.isInteger(m.percent) &&
      m.percent >= 0 &&
      m.percent <= 100
    )
      return m;
  } catch {
    // A private session may disable storage.
  }
}

export function rememberPosition(mark: ReadingPosition) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(mark));
  } catch {
    // Reading does not require storage.
  }
}
