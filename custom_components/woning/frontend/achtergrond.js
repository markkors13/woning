// Achtergrond van het paneel Woning: Het eigen huis; donker met de lampen aan.
// Een foto uit Home Assistant (/config/www/woning), of anders een getekende
// afbeelding (SVG), achter de kop en de tabbladen. Loopt onderaan over in de
// achtergrondkleur en schuift mee met de inhoud.

const VOORVOEGSEL = "wo";
// Vanaf deze x staat het onderwerp; op een smal scherm is alleen dat deel te zien.
const FOCUS = 520;
const LICHT = {base:'#eef0e8',sky:['#86b9e4','#bcd9ee','#eef5f6']};
const DONKER = {base:'#10171a',sky:['#0d1730','#22345c','#5a5f86']};

// De tekening is 1180 breed; de grond (y = 300) komt vlak boven de eerste kaart.
const BREEDTE = 1180;
const GROND = 300;
// Hoogte van de tekening die onder de tabbladen zichtbaar blijft.
const ZICHTBAAR = 240;

// De foto's staan alleen in Home Assistant, niet in deze (openbare) repository.
// Ontbreekt er een, dan komt de tekening. Browsers bewaren /local lang: hoog v= op
// als een foto wijzigt.
const FOTO = { licht: "/local/woning/dag.jpg?v=1", donker: "/local/woning/avond.jpg?v=1" };
// Plaats van het huis op de foto, bij een breedte van 1493.
const HUIS = { breedte: 1493, nok: 182, grond: 522, midden: 752 };

const laadFoto = (donker) => new Promise((klaar) => {
  const foto = new Image();
  foto.alt = "";
  foto.onload = () => klaar(foto);
  const adres = donker ? FOTO.donker : FOTO.licht;
  foto.onerror = async () => {
    // Browsers onthouden ook dat een foto ontbrak: vraag het eenmaal opnieuw aan HA.
    foto.onerror = () => klaar(null);
    const antwoord = await fetch(adres, { cache: "reload" }).catch(() => null);
    if (antwoord?.ok) foto.src = URL.createObjectURL(await antwoord.blob());
    else klaar(null);
  };
  foto.src = adres;
});

// -- tekenhulpjes -----------------------------------------------------------

const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const seed=(i,m)=>((i*7919+i*i*131)%m);
const stars=(n,c)=>rep(n,i=>`<circle cx="${6+seed(i+3,1168)}" cy="${seed(i+11,190)}" r="${i%5?1:1.8}" fill="${c}" opacity="${.35+(i%4)*.18}"></circle>`);
const grad=(id,a,b,c)=>`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"></stop>${c?`<stop offset=".6" stop-color="${b}"></stop>`:''}<stop offset="1" stop-color="${c||b}"></stop></linearGradient>`;
const R=(x,y,w,h,f,r=0,e='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}></rect>`;
const P=(d,f,e='')=>`<path d="${d}" fill="${f}" ${e}></path>`;
const L=(d,s,w=2,e='')=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}></path>`;
const C=(x,y,r,f,e='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}></circle>`;
const E=(x,y,a,b,f,e='')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}></ellipse>`;
const boom=(x,y,s,a,b)=>`<g transform="translate(${x} ${y}) scale(${s})">${R(-5,-50,10,50,'#5a4334',2)}${C(0,-88,40,a)}${C(-24,-66,28,a)}${C(26,-68,30,a)}${C(12,-98,24,b)}</g>`;

// -- tekening (d: donker) ---------------------------------------------------

function teken(d) {const st=d?'#74392f':'#a9513f',sv=d?'#642f27':'#964434',pl=d?'#3a2422':'#5a3a35',dak=d?'#272d35':'#4d5660',dk=d?'#1f242b':'#414953',dl=d?'#39414b':'#626c77',wit=d?'#c9cbd0':'#fbfbf8',gl=d?'#ffd27a':'#7f97a5',beuk=d?'#7a4326':'#c4713a',b2=d?'#935332':'#d98a4c',gr=d?'#24493b':'#55834a',tak=d?'#5b5148':'#9a8a72';
 const steen=(x,y,w,h)=>rep(Math.floor(h/12),i=>L(`M${x} ${y+6+i*12}h${w}`,sv,2));
 const raam=(x,y,w,h,n=2,bl=.28)=>R(x-6,y-6,w+12,h+12,wit)+R(x,y,w,h,gl)+(d?'':P(`M${x} ${y+h}L${x+w*.5} ${y}H${x+w*.8}L${x+w*.3} ${y+h}Z`,'#fff','opacity=".25"'))+rep(n-1,i=>R(x+w*(i+1)/n-2.5,y,5,h,wit))+(bl?R(x,y+h*bl,w,4,wit):'');
 const haag=(x,y,w,h)=>R(x,y,w,h,beuk,9)+R(x,y,w,13,b2,7)+rep(Math.floor(w/11),i=>C(x+8+i*11,y+20+seed(i+3,Math.max(8,h-28)),3.4,i%2?b2:(d?'#5f331d':'#a65a2b')));
 const lei=(x)=>R(x-5,480,10,160,tak,3)+[486,508,530].map((y,i)=>L(`M${x-58+i*4} ${y-3}Q${x} ${y+5} ${x+58-i*4} ${y-3}`,tak,5)).join('')+rep(9,i=>L(`M${x-48+i*12} ${486}v-${9+seed(i+2,9)}`,tak,2.4));
 const kaal=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})">${L('M0 0C-2 -50 3 -90 0 -150',tak,7)}${L('M0 -60C-18 -84 -32 -98 -42 -126M1 -78C18 -98 30 -110 40 -140M0 -104C-12 -122 -18 -140 -22 -166M0 -112C10 -130 14 -146 18 -170',tak,3.4)}${L('M-28 -100C-40 -106 -50 -108 -60 -120M24 -112C38 -118 48 -122 56 -134M-36 -114L-34 -138M34 -126L30 -150M0 -150L-6 -178M0 -150L8 -176',tak,1.8)}</g>`;
 return (d?stars(50,'#fff')+P('M322 89A24.3 24.3 0 1 0 353 120A22.5 22.5 0 0 1 322 89Z','#f7f0d8'):C(330,116,30,'#ffd95a')+[[200,120,.8],[1080,90,1],[470,112,.6]].map(([x,y,k])=>`<g transform="translate(${x} ${y}) scale(${k})">${P('M-60 20C-74 20 -74 -2 -56 -2C-54 -24 -22 -28 -14 -12C0 -26 26 -16 24 0C46 -4 52 20 36 20Z','#fff','opacity=".9"')}</g>`).join(''))
 +P('M-10 240C160 206 330 238 520 226S980 214 1190 238V300H-10Z',d?'#1c3038':'#b4ca9c')
 +boom(110,268,1.05,d?'#1d3b33':'#5f9e55',d?'#264a40':'#7bb56c')+boom(1112,268,1.1,d?'#1d3b33':'#5f9e55',d?'#264a40':'#7bb56c')+kaal(548,268,1.05)+kaal(250,262,.7)
 +P('M-10 264C300 258 800 268 1190 262V540H-10Z',d?'#1b2f2a':'#bcd1a0')
 +E(585,262,30,20,d?'#1d3b33':'#5c8750')
 +`<g transform="translate(459 -2) scale(.42)">`
 // garagevleugel: gevel, nok en goot recht van voren; het hoofddak loopt naar verdwijnpunt (319, 560)
 +R(362,526,380,114,st)+steen(362,526,380,114)+R(362,622,380,18,pl)
 +P('M411 640V562Q480 520 550 562V640Z',wit)+rep(5,i=>L(`M413 ${568+i*15}H548`,d?'#a4a7ad':'#d9dbd8',2))
 +R(586,538,70,102,wit)+R(591,544,11,90,gl)+R(640,544,11,90,gl)+R(606,544,30,92,d?'#dcdee0':'#ffffff')+[552,580,608].map(y=>R(610,y,9,20,gl)+R(623,y,9,20,gl)).join('')+`<circle cx="621" cy="566" r="9" fill="none" stroke="${d?'#6d5a3a':'#8a6b3c'}" stroke-width="5"></circle>`
 +`<clipPath id="gdak"><path d="M508 302H728L668 522H338Z"></path></clipPath>`+P('M508 302H728L668 522H338Z',dak)+`<g clip-path="url(#gdak)">${rep(13,i=>L(`M330 ${318+i*16}H740`,dl,2.4))}</g>`+L('M508 302L338 522',dl,7)+L('M508 302H714',dl,7)
 // linkerwang van de dakkapel
 +P('M530 402L508 420L530 464Z',dk)
 +R(528,398,84,66,wit)+raam(543,412,54,40,2,0)+P('M506 386H630V402H506Z',wit)+R(506,402,124,4,'#000',0,'opacity=".25"')
 // voorgevel met puntdak: symmetrisch om x = 916, de ramen dus ook
 +P('M916 188L742 506V640H1086V506Z',st)+`<clipPath id="gev"><path d="M916 188L742 506V640H1086V506Z"></path></clipPath><g clip-path="url(#gev)">${steen(740,190,350,450)}</g>`+R(742,622,344,18,pl)
 +`<clipPath id="hdak"><path d="M916 168L712 302L652 516L742 504Z"></path></clipPath>`+P('M916 168L712 302L652 516L742 504Z',dk)+`<g clip-path="url(#hdak)">${rep(15,i=>{const t=(i+1)/16;return L(`M${916-174*t} ${168+336*t}L319 560`,dl,2.2)})}</g>`+L('M916 170L712 303',dl,7)+R(708,402,9,40,d?'#15191e':'#33393f',2)
 +L('M916 172L1102 508',dk,16)+L('M916 188L746 502',wit,15)+L('M916 188L1086 502',wit,15)
 +P('M664 526L742 514V640H664Z','#000','opacity=".16"')
 +R(336,518,320,15,wit)+P('M650 512L772 500V514L650 528Z',wit)+R(1056,502,50,14,wit)
 +R(398,533,6,107,d?'#7b838b':'#a9b1b7')+R(728,514,6,126,d?'#7b838b':'#a9b1b7')
 +raam(910,284,12,50,1,0)+raam(840,402,58,54)+raam(934,402,58,54)+raam(992,540,32,74,1)
 +R(786,530,154,98,wit)+raam(800,540,128,74,4,.24)+R(768,516,200,15,wit)+R(768,531,200,4,'#000',0,'opacity=".25"')
 +R(1040,528,52,112,gr,14)+[540,560,582,604].map((y,i)=>C(1050+(i%2)*28,y,14,d?'#2f5a48':'#6b9a5c')).join('')
 +'</g>'
 +(d?E(720,262,34,14,'#ffd27a','opacity=".22"')+E(828,262,60,14,'#ffd27a','opacity=".2"'):'')
 // oprit, hagen, leibomen, lantaarn
 +P('M610 267H738L850 330H540Z',d?'#3d4243':'#a5a79f')+rep(4,i=>L(`M${604-i*13} ${273+i*8}H${747+i*14}`,d?'#4a5051':'#b7b8b0',2))
 +`<g transform="translate(459 -2) scale(.42)">`+R(380,604,30,42,d?'#2b3034':'#5a6166',4)+R(566,604,26,38,d?'#2b3034':'#5a6166',4)+C(395,598,16,gr)+C(579,598,14,gr)
 +R(760,632,420,26,gr,10)+lei(1034)+lei(1150)+lei(1262)+haag(690,640,250,58)+haag(975,634,440,64)+haag(262,612,84,78)+'</g>'
 +R(1033,150,5,140,d?'#8a9298':'#e4e7e8',2)+P('M1022 142H1049L1042 153H1029Z',d?'#ffe9b0':'#f4f1e6')+P('M1020 142Q1035.500 132 1051 142Z',d?'#7b838b':'#8f979c')+(d?C(1035,148,34,'#ffd27a','opacity=".2"'):'')}

function svg(donker) {
  const { base, sky } = donker ? DONKER : LICHT;
  // Randen: een strookje van de buitenkant uitgerekt, voor brede schermen.
  const rand = (id, x, naar) =>
    `<clipPath id="${id}"><rect x="${x}" y="-600" width="2" height="1400"></rect></clipPath>
     <g transform="translate(${naar} 0) scale(600 1)"><g clip-path="url(#${id})"><use href="#scene"></use></g></g>`;
  return `<svg aria-hidden="true" preserveAspectRatio="none">
    <defs>${grad("lucht", ...sky)}<linearGradient id="weg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${base}" stop-opacity="0"></stop><stop offset="1" stop-color="${base}"></stop></linearGradient></defs>
    ${rand("links", 0, -1199)}${rand("rechts", BREEDTE - 2, BREEDTE - 1 - (BREEDTE - 2) * 600)}
    <mask id="midden" maskUnits="userSpaceOnUse" x="-1" y="-600" width="${BREEDTE + 2}" height="1400"><rect x="-0.5" y="-600" width="${BREEDTE + 1}" height="1400" fill="#fff"></rect></mask>
    <g mask="url(#midden)"><g id="scene">${R(-10, -600, 1200, 540, sky[0])}${R(-10, -61, 1200, 371, "url(#lucht)")}${teken(donker)}
      ${R(-10, GROND, 1200, 170, "url(#weg)")}${R(-10, 469, 1200, 331, base)}</g></g>
  </svg>`
    // Eigen voorvoegsel, zodat de id's niet botsen met die van het paneel.
    .replace(/id="/g, 'id="ag-').replace(/url\(#/g, "url(#ag-").replace(/href="#/g, 'href="#ag-');
}

const CSS = `
  :host { position: relative; background: var(--ag-basis); }
  .achtergrond { position: absolute; top: 0; left: 0; right: 0; bottom: 0; overflow: hidden; pointer-events: none; }
  .achtergrond > * { display: block; will-change: transform, opacity; }
  .achtergrond .foto { position: relative; overflow: hidden; }
  .achtergrond img { position: absolute; max-width: none; }
  .achtergrond .waas { position: absolute; inset: 0; }
  .kop, .tabs, .scroll { position: relative; }
  .kop { background: none; color: var(--primary-text-color); }
  .titel { font-weight: 500; }
  .tabs { background: none; border-bottom: none; }
  .tabs button, .kaart, .tegel { background: color-mix(in srgb, var(--${VOORVOEGSEL}-kaart) 94%, transparent); }
  main { padding-top: var(--ag-ruimte); }
  /* Staat op de tekening in plaats van op een kaart. */
  main > .tussenkop:first-child { color: var(--primary-text-color); }
`;

export class Achtergrond {
  // paneel: het paneel zelf, met kop, tabbladen en .scroll al in de shadow root.
  constructor(paneel) {
    this._paneel = paneel;
    const root = paneel.shadowRoot;
    this._scroll = root.querySelector(".scroll");
    const stijl = document.createElement("style");
    stijl.textContent = CSS;
    this._vak = document.createElement("div");
    this._vak.className = "achtergrond";
    root.querySelector(".kop").before(stijl, this._vak);
    this._scroll.addEventListener("scroll", () => this._schuif(), { passive: true });
    new ResizeObserver(() => this._maat()).observe(this._scroll);
  }

  async zetDonker(donker) {
    if (donker === this._donker) return;
    this._donker = donker;
    this._paneel.style.setProperty("--ag-basis", (donker ? DONKER : LICHT).base);
    // Alvast ruimte maken voor de foto, zodat de kaarten straks niet verspringen.
    if (!this._beeld) this._maat();
    const foto = await laadFoto(donker);
    if (donker !== this._donker) return; // Intussen weer gewisseld.
    this._foto = foto;
    if (foto) {
      this._beeld = document.createElement("div");
      this._beeld.className = "foto";
      this._waas = document.createElement("div");
      this._waas.className = "waas";
      this._beeld.append(foto, this._waas);
      this._vak.replaceChildren(this._beeld);
    } else {
      this._vak.innerHTML = svg(donker);
      this._beeld = this._vak.firstElementChild;
    }
    this._maat();
  }

  _maat() {
    const breedte = this._vak.clientWidth;
    const hoogte = this._vak.clientHeight;
    if (!breedte || !hoogte) return;
    if (this._beeld && !this._foto) this._maatTekening(breedte, hoogte);
    else this._maatFoto(breedte, hoogte);
    this._paneel.style.setProperty("--ag-ruimte", `${this._ruimte}px`);
    this._schuif();
  }

  // Het huis staat deels achter de tabbladen; dat scheelt hoogte.
  _maatFoto(breedte, hoogte) {
    const laag = Math.min(1, Math.max(0.4, hoogte / 750));
    const ruim = Math.min(1.25, Math.max(1, breedte / 1400));
    this._ruimte = Math.round(Math.min(breedte / 3, 240 * ruim) * laag);
    if (!this._foto) return;
    const schaal = Math.max(breedte / HUIS.breedte, Math.min(breedte / 600, 0.75));
    const begin = this._scroll.offsetTop;
    const kaart = begin + this._ruimte;
    const fotoBreed = HUIS.breedte * schaal;
    const fotoHoog = (fotoBreed * this._foto.naturalHeight) / this._foto.naturalWidth;
    // De grond vlak boven de eerste kaart, maar de nok blijft in beeld.
    const boven = Math.min(0, Math.max(kaart - HUIS.grond * schaal, 8 - HUIS.nok * schaal));
    const links = Math.min(0, Math.max(breedte - fotoBreed, breedte / 2 - HUIS.midden * schaal));
    const totaal = Math.min(kaart + 110, boven + fotoHoog);
    this._beeld.style.height = `${totaal}px`;
    Object.assign(this._foto.style, { left: `${links}px`, top: `${boven}px`, width: `${fotoBreed}px` });
    // Waas achter de titel, en onderaan de overgang naar de achtergrondkleur.
    const waas = (sterkte) => (this._donker ? `rgba(8,14,28,${sterkte})` : `rgba(255,255,255,${sterkte})`);
    this._waas.style.background =
      `radial-gradient(420px 130px at 0 0, ${waas(this._donker ? 0.6 : 0.75)}, transparent), ` +
      `linear-gradient(${waas(this._donker ? 0.4 : 0.45)}, transparent ${begin}px), ` +
      `linear-gradient(transparent ${kaart - 10}px, var(--ag-basis) ${totaal - 1}px)`;
  }

  _maatTekening(breedte, hoogte) {
    // Telefoon: 540 van de 1180 in beeld. Heel breed: iets groter. Laag scherm
    // (telefoon liggend): kleiner, zodat de kaarten in beeld blijven.
    const schaal = Math.min(
      breedte < 540 ? breedte / 540 : Math.min(1.25, Math.max(1, breedte / 1400)),
      Math.max(0.4, hoogte / 750),
    );
    const beeld = breedte / schaal;
    const links = beeld >= BREEDTE
      ? (BREEDTE - beeld) / 2
      : FOCUS * Math.min(1, (BREEDTE - beeld) / (BREEDTE - 540));
    const ruimte = Math.round(ZICHTBAAR * schaal);
    this._ruimte = ruimte;
    const grond = this._scroll.offsetTop + ruimte - 4 * schaal;
    const totaal = grond + 170 * schaal;
    this._beeld.setAttribute("width", breedte);
    this._beeld.setAttribute("height", totaal);
    this._beeld.setAttribute("viewBox", `${links} ${GROND - grond / schaal} ${beeld} ${totaal / schaal}`);
  }

  _schuif() {
    if (!this._beeld) return;
    const y = Math.max(0, this._scroll.scrollTop);
    this._beeld.style.transform = `translateY(${-y}px)`;
    // Vervaagt onderweg, zodat de titel en losse tekst leesbaar blijven.
    this._beeld.style.opacity = Math.max(0, 1 - y / (0.6 * this._ruimte)).toFixed(3);
  }
}
