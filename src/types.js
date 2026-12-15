// One source for every hair type: the strand's shape, the colours and the words.
// The 3D field, the loading screen, the type chart and the page text all read from here.

import { shop, shopNote } from './shop.js';

const s = (...n) => `<sup>${n.map((x) => `<a href="#src-${x}" aria-label="Source ${x}">${x}</a>`).join(', ')}</sup>`;

// kind: how the strand moves. turns: bends from root to tip. amp: how wide. len: height. thick: strand radius.
// gap: spacing between strands. lean: how far it falls over. hue: the page's colour.
export const TYPES = {
  '1a': { name: 'Straight', hue: 262, kind: 'straight', turns: 0, amp: 0, len: 1.45, thick: 0.026, gap: 0.2, lean: 0.34,
    title: 'Pin straight, fine and shiny', text: 'It lies flat, feels soft and has a clear shine. It is hard to curl, even with heat.' },
  '1b': { name: 'Straight', hue: 245, kind: 'straight', turns: 0.5, amp: 0.03, len: 1.35, thick: 0.034, gap: 0.21, lean: 0.24,
    title: 'Straight with more body', text: 'Still straight, but each strand is thicker than 1A. It can hold a curl if you style one in.' },
  '1c': { name: 'Straight', hue: 228, kind: 'wave', turns: 1, amp: 0.04, len: 1.25, thick: 0.044, gap: 0.23, lean: 0.16,
    title: 'Straight, coarse and full', text: 'The coarsest of the straight types. It has plenty of volume and rarely goes frizzy.' },
  '2a': { name: 'Wavy', hue: 200, kind: 'wave', turns: 1.5, amp: 0.075, len: 1.3, thick: 0.03, gap: 0.24, lean: 0.18,
    title: 'Loose, fine waves', text: 'A soft S shape in fine, thin hair. It is easy to style either straight or curly.' },
  '2b': { name: 'Wavy', hue: 175, kind: 'wave', turns: 2.5, amp: 0.1, len: 1.22, thick: 0.034, gap: 0.26, lean: 0.12,
    title: 'Clear waves with some frizz', text: 'Gentle waves with more volume than 2A and a little frizz. It curls with some help.' },
  '2c': { name: 'Wavy', hue: 150, kind: 'wave', turns: 3.5, amp: 0.12, len: 1.15, thick: 0.041, gap: 0.28, lean: 0.08,
    title: 'Thick waves that stay put', text: 'Thicker waves that stay curly when they air-dry. The most frizz-prone and hardest to style of the wavy types.' },
  '3a': { name: 'Curly', hue: 82, kind: 'coil', turns: 2.5, amp: 0.135, len: 1.15, thick: 0.034, gap: 0.31, lean: 0.06,
    title: 'Big, loose curls', text: 'Loose S-shaped curls. They frizz in humid weather but are easy to calm with styling products.' },
  '3b': { name: 'Curly', hue: 62, kind: 'coil', turns: 4, amp: 0.11, len: 1.08, thick: 0.034, gap: 0.3, lean: 0.05,
    title: 'Springy corkscrews', text: 'Tighter spirals that hold their place once styled. They can frizz and dry out with the weather.' },
  '3c': { name: 'Curly', hue: 42, kind: 'coil', turns: 5.5, amp: 0.09, len: 1.0, thick: 0.033, gap: 0.29, lean: 0.04,
    title: 'Tight, full corkscrews', text: 'Very tight corkscrews with a lot of volume, and some frizz to go with it.' },
  '4a': { name: 'Coily', hue: 18, kind: 'coil', turns: 7, amp: 0.07, len: 0.92, thick: 0.026, gap: 0.28, lean: 0.03,
    title: 'Small, springy coils', text: 'Well-defined, tightly coiled and springy. Stretch one out and it makes an S.' },
  '4b': { name: 'Coily', hue: 352, kind: 'zig', turns: 6, amp: 0.075, len: 0.84, thick: 0.028, gap: 0.265, lean: 0.03,
    title: 'Sharp zigzags', text: 'It bends at sharp angles, like a Z. It can look fuller when wet, then shrink as it dries.' },
  '4c': { name: 'Coily', hue: 325, kind: 'kink', turns: 9, amp: 0.05, len: 0.72, thick: 0.017, gap: 0.235, lean: 0.2,
    title: 'The smallest, tightest coils', text: 'The tightest of all the types, in a mix of shapes. It grows outward instead of down.' },
};
export const DEFAULT = '1a';
export const label = (id) => id.toUpperCase();

// Facts that hold for a whole family. Nobody has good evidence that splits them by letter, so the page does not either.
const FAMILY = {
  1: {
    root: `Straight hair grows from a straight follicle. The shape is set at the bulb, before the hair leaves your skin.${s(12)}`,
    care: [
      ['Wash', `If your scalp is oily, shampooing every day is fine.${s(7)}`],
      ['Condition the ends', `On fine or straight hair, keep conditioner on the ends.${s(7)}`],
      ['Let it dry, then comb', `Wet hair is delicate. Let straight hair dry a little before you comb it.${s(7)}`],
      ['Why it gets oily', `Oil slides easily down a straight shaft. That is the shine, and the greasy roots.${s(10)}`],
      ['Adding volume', `It does little on its own. Layers give it some movement.${s(10)}`],
      ['Heat', `Too much heat damages every hair type. Protect it first.${s(7)}`]],
    rate: ['Quick on average, not for everyone', `One review puts Asian hair at about 5.9 inches a year and Caucasian hair at about 5.3.${s(14)} Those studies sort people by ancestry, not by 1A or 1C, and people vary a lot, so treat it as a rough guide.${s(11)}`],
    traction: `Tight ponytails and buns pull on straight hair too. Caught early it can recover. Left too long, the loss can be permanent.${s(16)}`,
    myths: [['Washing straight hair every day ruins it.', `With straight hair and an oily scalp, daily shampoo can be the right call.${s(7)}`],
      ['Conditioner goes on from root to tip.', `For fine or straight hair, dermatologists say to put it on the ends.${s(7)}`]],
  },
  2: {
    root: `A wave is not something styling puts in. Hair shape is set at the bulb, before the hair leaves your skin.${s(12)}`,
    care: [
      ['Wash', `Wash by how oily it gets. Once every three days suits many people with waves.${s(7, 10)}`],
      ['Keep it light', `Light, hydrating products and a leave-in conditioner help waves bounce.${s(10)}`],
      ['Comb, do not brush', `Wet hair is delicate. Use a wide-tooth comb and start at the ends.${s(7)}`],
      ['Frizz', `Humid weather brings it out. A gel made for frizz gives waves some structure.${s(10)}`],
      ['The balanced one', `Wavy hair tends to hold a balanced amount of oil, so it is easier to style than most.${s(10)}`],
      ['Dry it gently', `Press water out with a towel or T-shirt. Rough rubbing does damage.${s(7)}`]],
    rate: ['No one has timed your waves', `Scalp hair grows about 4 to 6 inches a year.${s(4)} Studies compare people by ancestry, not by 2A or 2C, so no honest source can give you a number for your type.${s(11)}`],
    traction: `Any style that pulls all day can do it, waves included. Caught early it can recover. Left too long, the loss can be permanent.${s(16)}`,
    myths: [['Wavy hair is just messy straight hair.', `It has its own S shape, and 2C stays curly when it air-dries.${s(10)}`],
      ['A good brush is best for wet hair.', `Wet hair is delicate. A wide-tooth comb is gentler.${s(7)}`]],
  },
  3: {
    root: `Curly follicles are curved under the skin, with a bulb bent like a golf club. The curl is made there.${s(12)}`,
    care: [
      ['Wash', `Only when it needs it, but at least every two to three weeks.${s(8)}`],
      ['Condition all of it', `Cover the whole length, not just the ends. Then add oil or a leave-in.${s(8)}`],
      ['Detangle wet', `Use fingers or a wide-tooth comb on wet, conditioned hair, in sections.${s(8)}`],
      ['Why it gets dry', `Scalp oil struggles to travel down a curl, so the ends miss out.${s(10)}`],
      ['Shape', `Curls can weigh themselves down. Layers on the top and sides lighten them.${s(10)}`],
      ['Between washes', `A shower cap keeps the water off and the curls in.${s(8)}`]],
    rate: ['Longer than it looks', `Scalp hair grows about 4 to 6 inches a year.${s(4)} A curl hides some of that length. Studies compare people by ancestry, not by 3A or 3C, so there is no honest number for your exact type.${s(11)}`],
    traction: `Slicked-back ponytails, cornrows and tight updos pull on the hairline. Caught early it can recover. Left too long, the loss can be permanent.${s(16)}`,
    myths: [['Washing more often calms the frizz.', `Washing curls too often leaves them dry, frizzy and harder to manage.${s(8)}`],
      ['Brush curls dry to smooth them.', `Dry brushing breaks curls and adds frizz. Detangle them wet.${s(8)}`]],
  },
  4: {
    root: `Coily follicles curve under the skin, with a bulb bent like a golf club. The coil is made there.${s(12)} One gene linked to tight curls is trichohyalin.${s(17)}`,
    care: [
      ['Wash', `Once a week or every other week. That clears product build-up, which is drying.${s(9)}`],
      ['Condition every time', `Coat the ends well. They are the oldest and most fragile part.${s(9)}`],
      ['Detangle wet', `Use fingers or a wide-tooth comb on wet, conditioned hair, in sections.${s(8)}`],
      ['Hot oil', `A hot oil treatment twice a month adds moisture and stretch.${s(9)}`],
      ['Heat and relaxers', `Press at most once a week on the lowest heat that works. Leave relaxer to a professional.${s(9)}`],
      ['Braids and weaves', `They should never hurt. If they do, ask for them to be redone.${s(9)}`]],
    rate: ['It is growing, just hiding', `One review puts African hair at about 4 inches a year, a little slower than other groups.${s(14)} Shrinkage hides much of it. Those studies sort people by ancestry, not by 4A or 4C, and people vary a lot.${s(11)}`],
    traction: `It affects about a third of women of African descent who wear pulling styles for a long time. Relaxed hair is at higher risk.${s(15)} Caught early it can recover.${s(16)}`,
    myths: [['Coily hair is the toughest hair.', `It looks thick, but it is many fine hairs packed together, so it breaks more easily.${s(10)}`],
      ['Braids have to hurt to look neat.', `Pain means damage. Ask the stylist to stop and redo them.${s(9)}`]],
  },
};

// Where the strand is at height t (0 root, 1 tip). Shared by the 3D hair and the drawings.
export function point({ kind, turns, amp, len }, t) {
  const grow = Math.min(1, t * 5);                        // every strand leaves the scalp straight
  const a = t * turns * Math.PI * 2;
  if (kind === 'coil') return [Math.cos(a) * amp * grow, t * len, Math.sin(a) * amp * grow];
  if (kind === 'zig') { const z = Math.abs(((t * turns * 2) % 2) - 1) * 2 - 1; return [z * amp * grow, t * len, z * amp * 0.35 * grow]; }
  if (kind === 'kink') return [(Math.cos(a) + 0.7 * Math.sin(a * 0.43)) * amp * grow, t * len + Math.sin(a * 0.7) * 0.02 * grow, (Math.sin(a) + 0.7 * Math.cos(a * 0.31)) * amp * grow];
  return [Math.sin(a) * amp * grow, t * len, 0];
}

// The same strand as a flat drawing, hanging down from the root.
export function drawing(id, w = 48, h = 96) {
  const t = TYPES[id], n = Math.max(24, Math.ceil(t.turns * 22)), k = (h - 8) / 1.45, out = [];
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = point(t, i / n);
    out.push(`${i ? 'L' : 'M'}${(w / 2 + x * k * 1.25).toFixed(1)} ${(4 + y * k + (t.kind === 'coil' || t.kind === 'kink' ? z * k * 0.45 : 0)).toFixed(1)}`);
  }
  return out.join('');
}

const row = ([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`;
const myth = ([a, b]) => `<div class="myth" role="row"><p role="cell">${a}</p><p role="cell">${b}</p></div>`;
const A = (id) => (id[0] === '4' ? 'coily' : TYPES[id].name.toLowerCase());

// Every part of the page that depends on the type, as HTML. Used at build time for the first paint and again on each switch.
export function content(id) {
  const t = TYPES[id], f = FAMILY[id[0]];
  return {
    lead: `This is type ${label(id)}, ${A(id)} hair. Pick yours and the page changes with it.`,
    'type-title': `${label(id)}: ${t.title.charAt(0).toLowerCase()}${t.title.slice(1)}`,
    'type-text': `${t.text}${s(10)}`,
    'type-root': f.root,
    'care-title': `What ${A(id)} hair needs`,
    care: f.care.map(row).join(''),
    'shop-title': `Worth having for ${A(id)} hair`,
    shop: shop(id[0]),
    'shop-note': shopNote,
    'rate-title': f.rate[0],
    'rate-text': f.rate[1],
    traction: f.traction,
    myths: f.myths.map(myth).join(''),
    chart: Object.keys(TYPES).map((k) => `<li><button class="strand" type="button" data-type="${k}" aria-pressed="${k === id}" aria-label="Type ${label(k)}, ${TYPES[k].name.toLowerCase()}: ${TYPES[k].title.toLowerCase()}" data-text="${TYPES[k].text}"><svg viewBox="0 0 48 96" aria-hidden="true"><path d="${drawing(k)}"/></svg><span>${label(k)}</span></button></li>`).join(''),
  };
}
