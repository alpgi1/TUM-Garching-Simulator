// Store only small indices. New colours and options append to these lists.
export const fabrics = {
  coat: ['193959', 'a93d28', 'e39a2e', 'f2dcb2', '246259', '477eab', '693956', '29272a'],
  jeans: ['293443', '425e7f', '776048', 'd7c498', '494f36', '4b3640', '807f84', '191d20'],
  scarf: ['a84b2a', 'ecc47c', 'efdcc0', '85b4b1', '335a77', '813353', 'd96f24', '2d292b'],
  bag: ['e39a2e', 'b74a34', '366055', '313f58', 'ad896c', '792d47', 'e6d9bb', '2c2d30'],
  skin: ['c38963', 'f4ceb2', 'e6b18c', 'd3956c', 'a76542', '834f39', '643b2d', '472b23'],
  hair: ['241d1c', '493124', '7c4629', 'a65b32', 'd3a469', 'd2c8bc', '783958', '324867'],
};
export const cuts = {
  jacket: ['Puffer', 'Parka', 'Chore coat'],
  head: ['Curls', 'Knit hat', 'Ball cap', 'Braid'],
  gear: ['Headphones', 'Glasses', 'Both', 'Neither'],
};
export const choices = { ...fabrics, ...cuts, trim: [0, 1] };
export const collection = [
  ['Isar', 0, 0, 0, 0, 0, 0, 0],
  ['Ember', 1, 7, 2, 3, 1, 1, 1],
  ['Pine', 4, 3, 1, 4, 2, 2, 3],
  ['Iris', 6, 1, 3, 6, 0, 3, 2],
  ['Summit', 4, 0, 1, 1, 0, 1, 0, 1],
];
export function outfit(value) {
  return Object.fromEntries(
    Object.entries(choices).map(([field, options]) => {
      const n = value?.[field];
      return [field, Number.isInteger(n) && n >= 0 && n < options.length ? n : 0];
    }),
  );
}
export function palette(style) {
  return ['coat', 'jeans', 'hair', 'scarf', 'bag', 'skin'].map(k => parseInt(fabrics[k][style[k]], 16));
}
export function preset([, coat, jeans, scarf, bag, jacket, head, gear, trim = 0], previous) {
  return outfit({ ...previous, coat, jeans, scarf, bag, jacket, head, gear, trim });
}
const key = 'garching.outfit.1';
export function readOutfit() {
  try {
    return outfit(JSON.parse(localStorage.getItem(key)));
  } catch {
    return outfit();
  }
}
export function saveOutfit(value) {
  try {
    localStorage.setItem(key, JSON.stringify(outfit(value)));
    return true;
  } catch {
    return false;
  }
}
