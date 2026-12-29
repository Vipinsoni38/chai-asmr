// Sharing the finished cup: X opens with a few warm words and the link already written.
const LINK = 'https://vipinsoni38.github.io/chai-asmr/';
function caption() {
  const n = taste(S).total;
  const how = n >= 95 ? `It came out ${n}/100, just how chai should be 🥹💛` : n >= 70 ? `It came out ${n}/100, and my heart feels a little warmer 💛` : `It came out ${n}/100, but it was warm, and so am I 🤗💛`;
  return `Slowed down and made myself a cup of chai while it rained outside ☕🌧️\n\n${how}\n\nCome, make yours. Headphones on 🎧✨\n${LINK}\n\n#ChaiASMR #Chai`;
}
const dressShare = () => { document.querySelector('#share a:not(.by)').href = 'https://x.com/intent/post?text=' + encodeURIComponent(caption()); };
