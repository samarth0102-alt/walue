/* Sam caricature stickers: hand-drawn ink, big swoopy hair, wire specs, lilac kurta. */
(function(){
const T=`fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"`;
const KURTA='#D8C2E6',STOLE='#FFFDF3',GOLD='#E7B53C';
/* head pieces, centred on (cx,cy), tilt in degrees */
function ears(cx,cy){return `<path d="M${cx-16} ${cy-2}q-7 -1 -6 7q1 6 6 5" fill="#fff" stroke="${INK}" stroke-width="2.8"/><path d="M${cx+16} ${cy-2}q7 -1 6 7q-1 6 -6 5" fill="#fff" stroke="${INK}" stroke-width="2.8"/>`}
function face(cx,cy){return `<path d="M${cx-16} ${cy-6}Q${cx-17} ${cy+14} ${cx-6} ${cy+20}Q${cx} ${cy+24} ${cx+6} ${cy+20}Q${cx+17} ${cy+14} ${cx+16} ${cy-6}Q${cx+14} ${cy-22} ${cx} ${cy-22}Q${cx-14} ${cy-22} ${cx-16} ${cy-6}Z" fill="#fff" stroke="${INK}" stroke-width="3"/>`}
function stubble(cx,cy){return [[-6,15],[-2,17],[3,17],[7,15],[-9,12],[10,12],[0,20],[-4,20],[4,20]].map(([x,y])=>`<circle cx="${cx+x}" cy="${cy+y}" r=".9" fill="${INK}" opacity=".55"/>`).join('')}
/* the hair: tall swoop, fringe sweeping left over the forehead */
function hair(cx,cy,wild){const w=wild||0;return `<path d="M${cx-19} ${cy-4}Q${cx-24} ${cy-24-w} ${cx-8} ${cy-34-w}Q${cx+6} ${cy-44-w*1.4} ${cx+20} ${cy-34-w}Q${cx+28} ${cy-26-w} ${cx+21} ${cy-10}Q${cx+18} ${cy-4} ${cx+16} ${cy-2}Q${cx+14} ${cy-14} ${cx+6} ${cy-14}Q${cx-4} ${cy-12} ${cx-12} ${cy-6}Q${cx-16} ${cy-4} ${cx-19} ${cy-4}Z" fill="${INK}"/>
  <path d="M${cx-18} ${cy-8}L${cx-19} ${cy-2}L${cx-15} ${cy-7}L${cx-13} ${cy-3}L${cx-9} ${cy-10}L${cx-6} ${cy-7}L${cx-2} ${cy-13}Z" fill="${INK}"/>
  <path d="M${cx-4} ${cy-30-w}q8 -6 18 -1M${cx-10} ${cy-24-w}q10 -7 22 -2" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".55"/>`}
/* thin wire glasses with rounded-hex lenses */
function lens(x,y,r){return `<path d="M${x-r} ${y-r*.35}Q${x-r} ${y-r} ${x-r*.4} ${y-r}H${x+r*.4}Q${x+r} ${y-r} ${x+r} ${y-r*.35}V${y+r*.25}Q${x+r} ${y+r} ${x+r*.3} ${y+r}H${x-r*.3}Q${x-r} ${y+r} ${x-r} ${y+r*.25}Z" ${T}/>`}
function specs(cx,cy,r,dy){r=r||6.6;dy=dy||0;return `${lens(cx-8,cy+dy,r)}${lens(cx+8,cy-dy,r)}<path d="M${cx-8+r} ${cy-1}Q${cx} ${cy-4} ${cx+8-r} ${cy-1}" ${T}/><path d="M${cx-8-r} ${cy-2+dy}L${cx-16} ${cy-3}M${cx+8+r} ${cy-2-dy}L${cx+16} ${cy-3}" ${T}/>`}
function kurta(cx,top,w){w=w||26;return `<path d="M${cx-w} 116Q${cx-w} ${top+4} ${cx} ${top}Q${cx+w} ${top+4} ${cx+w} 116Z" fill="${KURTA}" stroke="${INK}" stroke-width="3"/>
  <path d="M${cx-w+6} ${top+14}V114M${cx-w+12} ${top+8}V114M${cx+w-6} ${top+14}V114M${cx+w-12} ${top+8}V114" stroke="#fff" stroke-width="1.4" opacity=".7"/>
  <path d="M${cx-4} ${top+1}V114" stroke="${INK}" stroke-width="2"/><circle cx="${cx-4}" cy="${top+12}" r="1.4" fill="${INK}"/><circle cx="${cx-4}" cy="${top+20}" r="1.4" fill="${INK}"/>
  <path d="M${cx-14} ${top+3}L${cx-10} 116H${cx-17}L${cx-20} ${top+6}ZM${cx+14} ${top+3}L${cx+10} 116H${cx+17}L${cx+20} ${top+6}Z" fill="${STOLE}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`}
function watch(x,y){return `<rect x="${x-4.5}" y="${y-4.5}" width="9" height="9" rx="3" fill="${GOLD}" stroke="${INK}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`}
const SPARK=(x,y,s)=>`<path d="M${x} ${y-s}V${y+s}M${x-s} ${y}H${x+s}M${x-s*.6} ${y-s*.6}L${x+s*.6} ${y+s*.6}M${x+s*.6} ${y-s*.6}L${x-s*.6} ${y+s*.6}" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;

Object.assign(STICKERS,{
  /* 1. Big W: both arms up, mouth wide open, glasses bouncing */
  samCheer:()=>`${blob('#F38BA0')}${kurta(60,84,24)}
    <path d="M38 96L22 40M82 96L98 38" stroke="${KURTA}" stroke-width="9" stroke-linecap="round"/><path d="M38 96L22 40M82 96L98 38" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" opacity=".0"/>
    <path d="M33.5 98L18 41M42.5 95L27 39M78 95L93.5 37M86.5 97.5L102.5 39" ${T}/>
    <circle cx="22" cy="35" r="5.5" fill="#fff" stroke="${INK}" stroke-width="2.6"/><circle cx="98" cy="33" r="5.5" fill="#fff" stroke="${INK}" stroke-width="2.6"/>${watch(95.5,46)}
    ${ears(60,58)}${face(60,58)}${hair(60,58,4)}${specs(60,56,6.8,1.2)}
    <path d="M50 57q2-2.4 4 0M66 55q2-2.4 4 0" ${T}/>
    <path d="M51 66Q60 82 69 66Z" fill="${INK}"/><path d="M55 72q5 4 10 0" stroke="#F27C96" stroke-width="2.6" fill="none"/>
    ${CHEEK([47,64])}${CHEEK([73,63])}${SPARK(14,22,4)}${SPARK(106,20,4)}`,
  /* 2. The side-eye smirk (from the garden photo): looking off, hands clasped, watch on show */
  samSmirk:()=>`${blob('#F7B7C3')}${kurta(60,86,25)}
    <path d="M44 110Q52 100 60 104Q68 100 76 110" fill="#fff" stroke="${INK}" stroke-width="2.6"/>${watch(70,104)}
    <g transform="rotate(-10 60 58)">${ears(60,58)}${face(60,58)}${hair(60,58,1)}${specs(57,56,6.6,0)}
    <circle cx="47" cy="56.5" r="1.9" fill="${INK}"/><circle cx="63" cy="56.5" r="1.9" fill="${INK}"/>
    <path d="M44 48l7-1.5M60 47l7 1" ${T}/>
    <path d="M50 69Q57 72 64 66" ${L}/><path d="M64 66l2.5 -1.5" ${L}/></g>
    ${CHEEK([46,64])}${CHEEK([71,62])}${stubble(58,56)}
    <text x="92" y="30" font-family="Knewave,cursive" font-size="13" fill="${INK}" transform="rotate(12 92 30)">heh</text>`,
  /* 3. Shook: hands on cheeks, eyes huge behind the specs, hair standing straight up */
  samShook:()=>`${blob('#F49AA8')}${kurta(60,86,24)}
    <path d="M40 30l-5-9M50 24l-2-10M62 22l1-11M74 24l4-10M84 30l6-8" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
    ${ears(60,60)}${face(60,60)}${hair(60,60,7)}
    <circle cx="52" cy="58" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="68" cy="58" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="52" cy="58" r="1.6" fill="${INK}"/><circle cx="68" cy="58" r="1.6" fill="${INK}"/>
    ${specs(60,58,7.6,0)}
    <ellipse cx="60" cy="74" rx="4.5" ry="6" fill="${INK}"/>
    <path d="M36 92Q38 74 44 70M84 92Q82 74 76 70" stroke="${KURTA}" stroke-width="9" stroke-linecap="round"/><path d="M31.5 92Q33 74 40 68M40.5 92Q42 77 47 72M88.5 92Q87 74 80 68M79.5 92Q78 77 73 72" ${T}/>
    <ellipse cx="44" cy="69" rx="5.5" ry="7" fill="#fff" stroke="${INK}" stroke-width="2.6"/><ellipse cx="76" cy="69" rx="5.5" ry="7" fill="#fff" stroke="${INK}" stroke-width="2.6"/>
    <path d="M94 46q4 -6 0 -12M99 50q7 -10 0 -20" ${T}/><path d="M26 46q-4 -6 0 -12M21 50q-7 -10 0 -20" ${T}/>`,
  /* 4. Galaxy brain: chin scratch, one brow up, specs pushed up with one finger */
  samThink:()=>`${blob('#F7A8B8')}${kurta(60,86,25)}
    ${ears(58,58)}${face(58,58)}${hair(58,58,2)}${specs(58,57,6.6,-1.4)}
    <path d="M45 57h7" ${T}/><circle cx="66" cy="57" r="1.9" fill="${INK}"/><path d="M60 46q6 -5 12 -1" ${T}/><path d="M43 50l8 1" ${T}/>
    <path d="M51 70Q57 68 64 71" ${L}/>${stubble(58,58)}
    <path d="M74 112Q80 92 72 80" stroke="${KURTA}" stroke-width="9" stroke-linecap="round"/><path d="M78.5 112Q85 92 76 79M69.5 110Q75 93 68 82" ${T}/>
    <path d="M66 80Q64 74 68 72Q72 71 74 75L76 80Q72 84 66 80Z" fill="#fff" stroke="${INK}" stroke-width="2.6"/><path d="M67 75q-4 -3 -2 -7" ${T}/>${watch(75,95)}
    <circle cx="92" cy="30" r="9" fill="#fff" stroke="${INK}" stroke-width="2.4"/><circle cx="84" cy="44" r="3.4" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="80" cy="51" r="1.8" fill="#fff" stroke="${INK}" stroke-width="1.6"/>
    <text x="92" y="35" text-anchor="middle" font-family="Knewave,cursive" font-size="13" fill="${INK}">?</text>`,
  /* 5. Match point: racket up, wink, tongue out */
  samRacket:()=>`${blob('#F59AB0')}${kurta(56,86,24)}
    <path d="M78 98L88 56" stroke="${KURTA}" stroke-width="9" stroke-linecap="round"/><path d="M82.5 99L92.5 57M73.5 97L83.5 55" ${T}/><circle cx="88" cy="53" r="5.2" fill="#fff" stroke="${INK}" stroke-width="2.6"/>${watch(85,70)}
    <path d="M88 52L96 30" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><ellipse cx="100" cy="18" rx="10" ry="13" transform="rotate(20 100 18)" fill="#fff" stroke="${INK}" stroke-width="3"/>
    <path d="M94 10L108 24M91 15L104 29M97 6L111 19M100 6L93 29M104 8L97 31M96 8L90 27" stroke="${INK}" stroke-width="1" opacity=".55"/>
    <circle cx="22" cy="26" r="6.5" fill="#D9E84A" stroke="${INK}" stroke-width="2.4"/><path d="M16.5 23q5 3 11 0" stroke="#fff" stroke-width="1.6" fill="none"/><path d="M30 30q6 2 10 6M28 34q5 2 8 6" ${T} opacity=".6"/>
    ${ears(56,60)}${face(56,60)}${hair(56,60,3)}${specs(56,58,6.6,0)}
    <path d="M45 58q3 2.5 6 0" ${T}/><circle cx="64" cy="58" r="1.9" fill="${INK}"/><path d="M60 50l7 -1" ${T}/>
    <path d="M47 69Q56 77 65 68" ${L}/><path d="M53 72Q55 80 59 79Q62 78 61 72" fill="#F27C96" stroke="${INK}" stroke-width="2"/>
    ${CHEEK([44,65])}${CHEEK([69,64])}`,
  /* 6. Bobblehead selfie: giant head, tiny body, head tilt from the night selfie */
  samBobble:()=>`${blob('#F38BA0')}<path d="M48 116Q48 100 60 98Q72 100 72 116Z" fill="${KURTA}" stroke="${INK}" stroke-width="3"/><path d="M54 99L57 116M66 99L63 116" stroke="${STOLE}" stroke-width="3"/>
    <path d="M60 98V90" stroke="${INK}" stroke-width="2.4"/><path d="M57 91q3 -3 6 0q-3 3 -6 0" ${T}/>
    <g transform="translate(60 54) scale(1.32) rotate(14) translate(-60 -56)">${ears(60,58)}${face(60,58)}${hair(60,58,0)}${specs(60,56,6.4,0)}
    <path d="M49 57q3 -2 6 0M65 57q3 -2 6 0" ${T}/><path d="M52 67Q60 73 68 66" ${L}/>${CHEEK([47,63])}${CHEEK([73,62])}${stubble(60,57)}</g>
    <path d="M98 70q4 -2 6 2M96 78q6 -1 8 4" ${T}/><path d="M22 70q-4 -2 -6 2M24 78q-6 -1 -8 4" ${T}/>`
});
window.SAM_STICKERS=['samCheer','samSmirk','samShook','samThink','samRacket','samBobble'];
})();
/* Sam's own account (and his device's sign-in screen) gets his face; everyone else keeps the originals. */
(function(){
  const SAM_ID='e06b3a00-7c16-48cb-9773-cdaef0983813';
  const MAP={cheer:'samCheer',specs:'samBobble',smug:'samSmirk',curly:'samShook',cat:'samRacket'};
  const isSam=()=>{try{if(typeof S!=='undefined'&&S.user)return S.user.id===SAM_ID;return localStorage.getItem('walue-face')==='sam'}catch{return false}};
  const orig=sticker;
  sticker=function(k){if(isSam()&&MAP[k]){try{localStorage.setItem('walue-face','sam')}catch{}return orig(MAP[k])}return orig(k)};
})();
