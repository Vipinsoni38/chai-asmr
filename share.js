// Sharing the finished cup: a few warm words with the link. X opens with them already written;
// Facebook and Instagram do not accept words from a link, so those are copied, ready to paste.
const LINK = 'https://vipinsoni38.github.io/chai-asmr/';
function caption() {
  const n = taste(S).total;
  const how = n >= 95 ? `It came out ${n}/100, just how chai should be 🥹💛` : n >= 70 ? `It came out ${n}/100, and my heart feels a little warmer 💛` : `It came out ${n}/100, but it was warm, and so am I 🤗💛`;
  return `Slowed down and made myself a cup of chai while it rained outside ☕🌧️\n\n${how}\n\nCome, make yours. Headphones on 🎧✨\n${LINK}\n\n#ChaiASMR #Chai`;
}
const NETS = {
  x: () => 'https://x.com/intent/post?text=' + encodeURIComponent(caption()),
  facebook: () => 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(LINK),
  instagram: () => 'https://www.instagram.com/'
};
let note = '', noteTill = 0;
const say = text => { note = text; noteTill = T + 9; };
const shareLinks = document.querySelectorAll('#share a');
const dressShare = () => { for (const a of shareLinks) a.href = NETS[a.dataset.net](); };
for (const a of shareLinks) a.addEventListener('click', () => {
  if (a.dataset.net === 'x') return;
  const copying = navigator.clipboard?.writeText(caption()); if (copying) copying.then(() => say('Words copied, paste them in'), () => {});
});
