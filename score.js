// The cup is judged once, at the end, on four things only.
// Pouring, stirring and crushing skill are never marked.
const NEEDED = { water: 4, tea: 18, milk: 12, sugar: 6 };

// Water and milk are stored as shares of 200 ml. The pan makes one 150 ml cup, with a little room to spare.
const ML = 200, CUP = 150, MAX = 210, CAP = { water: .6, milk: 1 };
const ml = s => (s.water + s.milk) * ML;
const share = s => clamp(ml(s) / CUP, .2, 1); // how full the glass gets
const strength = s => clamp(s.infuse * 3.2 / Math.max(ml(s) / CUP, .4), 0, 1.4); // leaves per cup

// What makes a good cup: about 100 ml of water, two parts milk to three of water, a spoon of leaves.
const SPOON = .21;
const goodMilk = s => Math.min(s.water * 2 / 3, MAX / ML - s.water);
const goodTea = s => SPOON * clamp((s.water + Math.max(s.milk, goodMilk(s))) * ML / CUP, .5, 1.4);
const GOOD = { water: () => .5, milk: goodMilk, tea: goodTea };

// How deep the colour is: more leaves per cup and more boils deepen it, milk softens it.
const depth = s => clamp(strength(s) * (1.25 - .75 * s.milk / Math.max(s.water + s.milk, .01)) * (.75 + .083 * Math.min(s.brew, 5)));

function taste(s) {
  const missing = Object.keys(NEEDED).filter(k => !s[k]);
  const n = s.rises, d = depth({ ...s, brew: s.rises }), others = s.spices.filter(k => k !== 'crush').length, base = s.spices.includes('crush');
  const colour = !s.tea ? 0 : !s.milk ? 4 : 20 * clamp(1 - Math.max(.48 - d, d - .8, 0) / .4);
  const rows = [
    ['Ingredients', 40 - missing.reduce((a, k) => a + NEEDED[k], 0), 40, missing.length ? 'No ' + missing.join(' or ') : 'Water, tea, milk, sugar'],
    ['Boils', Math.max(0, 20 - Math.abs(n - 3) * 7), 20, n === 3 ? 'Three, just right' : !n ? 'It never rose, three is best' : n < 3 ? `Only ${n}, three is best` : `${n}, three is best`],
    ['Colour', Math.round(colour), 20, !s.tea ? 'No tea to colour it' : !s.milk ? 'Black tea' : d < .48 ? 'A little pale' : d > .8 ? 'Very dark' : 'Warm caramel'],
    ['Fragrance', (s.tea ? 1 : .5) * ((base ? 8 + Math.min(4, s.pounds) : 0) + Math.min(2, others) * 4), 20,
      !base && !others ? 'Plain, no spices' : !base ? 'Missing the crushed ginger' : s.pounds < 4 ? 'Crush the ginger more' : !s.tea ? 'Spices, but no tea' : others > 1 ? 'Full and warm' : 'Soft, room for more spice']
  ];
  const total = rows.reduce((a, r) => a + r[1], 0);
  return { rows, total, line: total >= 95 ? 'Just how chai should be.' : total >= 70 ? 'A lovely, comforting cup.' : total >= 45 ? 'A gentle cup, still finding itself.' : 'Not quite chai yet, but it is warm.' };
}
function showTaste() {
  const t = taste(S);
  $('taste').replaceChildren(...t.rows.map(([name, got, max, note]) => {
    const li = document.createElement('li');
    for (const x of [name, note, `${got}/${max}`]) { const e = document.createElement('span'); e.textContent = x; li.append(e); }
    if (name === 'Colour') { const i = document.createElement('i'); i.style.background = rgb(liquidColour(S)); li.children[1].prepend(i); }
    return li;
  }));
}
