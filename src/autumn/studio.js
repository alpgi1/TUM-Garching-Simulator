import { printRoom } from './artprint.js';
import { tasks } from './journal.js';
import { alpinePrint } from './alps.js';
import { el } from '../ui/panel.js';
import { deskPanel } from './desk.js';
import { refit } from './students.js';
import { portrait } from './portrait.js';
import { fabrics, choices, collection, preset, outfit, saveOutfit } from './outfits.js';

const names = {
  coat: 'Jacket',
  jeans: 'Trousers',
  scarf: 'Scarf',
  bag: 'Daypack',
  skin: 'Skin tone',
  hair: 'Hair',
  jacket: 'Cut',
  head: 'Style',
  gear: 'Accessories',
};
const colors = {
  coat: 'Marine,Chilli,Amber,Oat,Pine,Lake,Plum,Carbon',
  jeans: 'Ink,Blue,Chestnut,Sand,Moss,Port,Stone,Black',
  scarf: 'Clay,Honey,Oat,Ice,Denim,Berry,Orange,Coal',
  bag: 'Sunflower,Paprika,Spruce,Navy,Tan,Cherry,Linen,Black',
  hair: 'Black,Coffee,Chestnut,Copper,Wheat,Silver,Mulberry,Indigo',
};
export function studio(app, pack, initial) {
  const canvas = el('canvas', { 'aria-label': 'Drag to turn the student' });
  const status = el('p', { role: 'status' }, 'Preparing preview…');
  const preview = portrait(pack, canvas, status);
  let saved = initial,
    draft,
    mode = 0;
  const rowList = [];
  function row(field) {
    const swatches = fabrics[field];
    const options = choices[field].map((value, i) => {
      const label = swatches ? (colors[field]?.split(',')[i] ?? 'Tone ' + (i + 1)) : value;
      const button = el(
        'button',
        {
          'aria-label': names[field] + ' · ' + label,
          title: label,
          onclick: () => {
            draft = { ...draft, [field]: i };
            if (field === 'bag') focusView(1);
            else if (mode === 0 && angle === 1) focusView(0);
            refresh();
          },
        },
        swatches ? '' : label,
      );
      if (swatches) button.style.backgroundColor = '#' + value;
      return button;
    });
    rowList.push([field, options]);
    return el(
      'div.fabric',
      {},
      el('label', {}, names[field]),
      el(swatches ? 'div.swatches' : 'div.cuts', { role: 'group', 'aria-label': names[field] }, options),
    );
  }
  const pages = [
    el('div.fabrics', {}, ['jacket', 'coat', 'jeans', 'scarf', 'bag'].map(row)),
    el('div.fabrics', {}, ['skin', 'hair', 'head', 'gear'].map(row)),
  ];
  const looks = collection.map(set =>
    el(
      'button',
      {
        onclick: () => {
          draft = preset(set, draft);
          choose(0);
          if (draft.trim) focusView(1);
        },
      },
      el(
        'i',
        {},
        ['coat', 'scarf', 'bag'].map((field, i) => el('span', { style: 'background:#' + fabrics[field][set[[1, 3, 4][i]]] })),
      ),
      set[0],
    ),
  );
  function refresh() {
    rowList.forEach(([field, options]) => options.forEach((b, i) => b.setAttribute('aria-pressed', String(i === draft[field]))));
    looks.forEach((b, i) =>
      b.setAttribute('aria-pressed', String(JSON.stringify(draft) === JSON.stringify(preset(collection[i], draft)))),
    );
    preview.show(draft);
  }
  const tabs = ['Outfit', 'Face & hair'].map((label, i) => el('button', { onclick: () => choose(i) }, label));
  let angle = 0;
  const views = ['Front', 'Back', 'Portrait'].map((label, i) => el('button', { onclick: () => focusView(i) }, label));
  function focusView(i) {
    angle = i;
    views.forEach((b, n) => b.setAttribute('aria-pressed', String(i === n)));
    preview.view(i === 2, i === 1);
  }
  function choose(i) {
    mode = i;
    tabs.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    pages.forEach((p, n) => (p.hidden = n !== i));
    focusView(i === 0 ? 0 : 2);
    refresh();
  }
  const shuffle = el(
    'button.shuffle',
    {
      onclick: () => {
        draft = { ...draft };
        for (const key of ['coat', 'jeans', 'scarf', 'bag', 'gear', 'jacket', 'head'])
          draft[key] = Math.floor(Math.random() * choices[key].length);
        refresh();
      },
    },
    'Shuffle',
  );
  const wear = el(
    'button.apply',
    {
      onclick: () => {
        saved = outfit(draft);
        refit(app.avatar, pack, saved);
        if (!saveOutfit(saved)) trigger.title = 'Outfit applied for this session only';
        panel.close();
      },
    },
    'Wear outfit',
  );
  const poster = el('button.poster', { onclick: () => showPrint(draft) }, 'Art print ↗');
  const content = el(
    'div.panel',
    {},
    el(
      'section.stand',
      {},
      alpinePrint(),
      el('div.shadow'),
      canvas,
      status,
      el('div.angles', {}, views),
      el('small', {}, '←  Drag to turn  →'),
    ),
    el(
      'section.fitting',
      {},
      el('header', {}, el('div', {}, el('small', {}, 'GARCHING    /    FALL COLLECTION'), el('h2', {}, 'Student studio')), shuffle),
      el('div.looks', {}, looks),
      el('div.tabs', {}, tabs),
      ...pages,
      el('footer', {}, el('button', { onclick: () => panel.close() }, 'Cancel'), poster, wear),
    ),
  );
  const { panel, trigger } = deskPanel(app, {
    id: 'studio',
    title: 'Student studio',
    key: 'K',
    label: 'Style',
    content,
    onOpen() {
      looks.at(-1).hidden = !saved.trim && app.passport?.book.earned.size !== tasks.length;
      draft = saved;
      choose(0);
    },
    onKey(e) {
      if (['ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
        preview.rotate(e.code === 'ArrowRight' ? 0.24 : -0.24);
      }
    },
  });
  const showPrint = printRoom(app, panel, poster);
  return {
    panel,
    get style() {
      return { ...saved };
    },
  };
}
