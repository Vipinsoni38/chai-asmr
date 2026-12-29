// Sharing the finished cup: a picture made for posting, and a few words with the link.
const LINK = 'https://vipinsoni38.github.io/chai-asmr/';
const caption = () => `I just made a cup of chai by a rainy window ☕🌧️ It came out ${taste(S).total}/100.\n\nMake yours, best with headphones: ${LINK}\n\n#ChaiASMR #Chai`;
const NETS = {
  x: ['X', () => 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(caption())],
  facebook: ['Facebook', () => 'https://www.facebook.com/'],
  instagram: ['Instagram', () => 'https://www.instagram.com/']
};

// 1080 x 1350 suits all three. The scene is drawn on the game's own canvas between two frames,
// so nothing flickers; render() repaints it straight after.
let photo = null;
function takePhoto() {
  const w = 1080, h = 1350, base = 950, k = 2.3, cup = { ...S, glass: share(S) }, t = taste(S);
  cv.width = w; cv.height = h; c.setTransform(k, 0, 0, k, w / 2 - (GX + 40) * k, base - 104 * k);
  drawRoom(GX + 40 - w / 2 / k, GX + 40 + w / 2 / k, 104 - base / k); drawTray(4); drawGlass(cup, 0); drawScent(S.spices, GX, -140, 230, 1);
  c.setTransform(1, 0, 0, 1, 0, 0); box(0, base, w, h - base, 0, '#7a1c3d'); box(0, base, w, 14, 0, '#54102a');
  c.textAlign = 'center'; c.fillStyle = '#fff1da';
  c.font = '92px "Yatra One",Mukta,serif'; c.fillText(`My chai, ${t.total}/100`, w / 2, base + 142);
  c.font = '400 46px Mukta,system-ui,sans-serif'; c.fillText(t.line, w / 2, base + 222);
  c.font = '700 40px Mukta,system-ui,sans-serif'; c.fillText('Make yours at', w / 2, base + 304); c.fillText(LINK.slice(8, -1), w / 2, base + 354);
  const copy = document.createElement('canvas'); copy.width = w; copy.height = h; copy.getContext('2d').drawImage(cv, 0, 0);
  cv.width = W * D | 0; cv.height = H * D | 0;
  // Made ahead of time: phones only open the share sheet directly from a tap.
  photo = null; copy.toBlob(b => { photo = b && new File([b], 'my-chai.png', { type: 'image/png' }); }, 'image/png');
}

let note = '', noteTill = 0;
const say = text => { note = text; noteTill = T + 9; };
async function shareTo(net) {
  if (!photo) return; const [name, url] = NETS[net], text = caption(), data = { files: [photo], text };
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.(data)) {
    const copied = navigator.clipboard?.writeText(text).then(() => true, () => false) ?? Promise.resolve(false);
    say(`Choose ${name}`);
    try { await navigator.share(data); if (net !== 'x' && await copied) say('If your words are missing, paste them in'); else noteTill = 0; return; }
    catch (e) { if (e.name === 'AbortError') { noteTill = 0; return; } }
  }
  openPost(name, url(), net === 'x');
}

// On a computer no site accepts a picture from a link, so show it here, ready to paste.
const el = id => document.getElementById(id), MOD = /Mac/.test(navigator.platform) ? 'Cmd+V' : 'Ctrl+V';
let shown = '';
async function copyPicture() {
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': photo })]); return true; } catch { return false; }
}
async function openPost(name, url, filled) {
  URL.revokeObjectURL(shown); shown = URL.createObjectURL(photo);
  el('postpic').src = el('postsave').href = shown; el('postgo').href = url; el('postgo').textContent = 'Open ' + name;
  el('postwords').textContent = caption(); el('postcopy').hidden = filled; el('postcopy').textContent = 'Copy words';
  el('posthelp').textContent = ''; el('post').showModal();
  el('posthelp').textContent = name !== 'Instagram' && await copyPicture()
    ? `Picture copied. In your ${name} post, press ${MOD} to add it.` + (filled ? ' The words are already there.' : ' Then come back for the words.')
    : `Save the picture, then choose it in a new ${name} post.`;
}
el('postcopy').onclick = async () => { try { await navigator.clipboard.writeText(caption()); el('postcopy').textContent = 'Words copied'; } catch { el('postcopy').textContent = 'Select the words to copy'; } };
el('postclose').onclick = () => el('post').close();
for (const b of document.querySelectorAll('#share button')) b.onclick = () => shareTo(b.dataset.net);
if (window.claude) document.getElementById('share').hidden = true; // that viewer blocks sharing and downloads
