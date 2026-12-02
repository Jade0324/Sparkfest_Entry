// Colouring pages the child has painted, kept on this device per child:
// { [artKey]: { [region]: colour } }.
const storageKey = (childId) => `loro.colour.${childId}`;

export function loadColourings(childId) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(childId))) ?? {};
  } catch {
    return {};
  }
}

export function saveColouring(childId, word, fills) {
  const all = loadColourings(childId);
  if (fills && Object.keys(fills).length) all[word] = fills;
  else delete all[word];
  try {
    localStorage.setItem(storageKey(childId), JSON.stringify(all));
  } catch {
    // storage full or blocked: the picture just isn't kept
  }
  return all;
}

/** Crayon box: bright, easy to tell apart, and LORO's own colours. */
export const CRAYONS = [
  '#ff5a5f', '#ff9f1c', '#ffd84d', '#62c86f', '#2bb673', '#4fb3ff',
  '#1f7ae0', '#8b5cf6', '#ff8fa3', '#a0663b', '#9aa3b5', '#2b2d5c', '#ffffff',
];
