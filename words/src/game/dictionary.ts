// Standard 2-letter playable word supplement so classic hooks like QI, ZA, XI always pass
const ESSENTIAL_TWO_LETTER_WORDS = [
  'AA', 'AB', 'AD', 'AE', 'AG', 'AH', 'AI', 'AL', 'AM', 'AN', 'AR', 'AS', 'AT', 'AW', 'AX', 'AY',
  'BA', 'BE', 'BI', 'BO', 'BY',
  'DA', 'DE', 'DO',
  'ED', 'EF', 'EH', 'EL', 'EM', 'EN', 'ER', 'ES', 'ET', 'EW', 'EX',
  'FA', 'FE',
  'GI', 'GO',
  'HA', 'HE', 'HI', 'HM', 'HO',
  'ID', 'IF', 'IN', 'IS', 'IT',
  'JO',
  'KA', 'KI',
  'LA', 'LI', 'LO',
  'MA', 'ME', 'MI', 'MM', 'MO', 'MU', 'MY',
  'NA', 'NE', 'NO', 'NU',
  'OD', 'OE', 'OF', 'OH', 'OI', 'OK', 'OM', 'ON', 'OP', 'OR', 'OS', 'OW', 'OX', 'OY',
  'PA', 'PE', 'PI', 'PO',
  'QI',
  'RE',
  'SH', 'SI', 'SO',
  'TA', 'TI', 'TO',
  'UH', 'UM', 'UN', 'UP', 'US', 'UT',
  'WE', 'WO',
  'XI', 'XU',
  'YA', 'YE', 'YO',
  'ZA',
];

let cachedDict: Set<string> | null = null;
let loadingPromise: Promise<Set<string>> | null = null;

export function isDictionaryLoaded(): boolean {
  return cachedDict !== null;
}

export function getCachedDictionary(): Set<string> | null {
  return cachedDict;
}

/**
 * Lazily loads the complete ~275k English word dictionary into an uppercase Set
 * (chunk-split by Vite so initial render is instant and cached offline by SW).
 */
export async function loadDictionary(): Promise<Set<string>> {
  if (cachedDict) return cachedDict;
  if (loadingPromise) return loadingPromise;

  loadingPromise = import('an-array-of-english-words').then((mod) => {
    const rawList: string[] = Array.isArray(mod.default) ? mod.default : [];
    const set = new Set<string>();
    for (let i = 0; i < rawList.length; i++) {
      const w = rawList[i];
      if (w && w.length >= 2 && w.length <= 15 && /^[a-z]+$/i.test(w)) {
        set.add(w.toUpperCase());
      }
    }
    for (const w of ESSENTIAL_TWO_LETTER_WORDS) {
      set.add(w);
    }
    cachedDict = set;
    return set;
  });

  return loadingPromise;
}

export function isValidWord(word: string, dict: Set<string> | null): boolean {
  const upper = word.trim().toUpperCase();
  if (upper.length < 2) return false;
  if (!dict) return true;
  return dict.has(upper);
}
