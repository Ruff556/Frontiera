import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const vectorOnly = args.includes('--svg-only');
const supplied = args.filter(x => !x.startsWith('--'));
const input = resolve(supplied[0] ?? join(root, 'matrice.json'));
const out = resolve(supplied[1] ?? join(root, 'matrice-sea-denial'));
const require = createRequire(import.meta.url);
const d = JSON.parse(readFileSync(input, 'utf8'));
const palette = {
  bassa: { fill: '#deebef', ink: '#163747' },
  media: { fill: '#9ebfce', ink: '#142f3f' },
  alta: { fill: '#30637b', ink: '#ffffff' },
  ignoto: { fill: '#faf2e2', ink: '#79501e', stroke: '#c69a54' },
};
const ink = '#112d3d';
const levels = ['bassa', 'media', 'alta'];
const check = (v, message) => { if (!v) throw new Error(message); };
const ids = d.dimensioni.map(x => x.id);
check(ids.length === 5 && new Set(ids).size === 5, 'Attese cinque dimensioni univoche.');
check(d.casi.length === 6 && new Set(d.casi.map(x => x.id)).size === 6, 'Attesi sei casi univoci.');
for (const c of d.casi) {
  check(Object.keys(c.dimensioni).length === ids.length, 'Dimensioni mancanti o in eccesso: ' + c.id);
  check(c.nome.length <= 2 && c.rapporto.dicitura.length <= 3 && c.rapporto.fonti.length, 'Nome o rapporto non validi: ' + c.id);
  for (const id of ids) {
    const v = c.dimensioni[id];
    check(v && (v.rilevanza === null || levels.includes(v.rilevanza)), 'Rilevanza non valida: ' + c.id + '/' + id);
    check(typeof v.circoscritto === 'boolean' && !(v.rilevanza === null && v.circoscritto), 'Qualificazione incompatibile: ' + c.id + '/' + id);
    check(v.motivazione?.length > 15 && v.fonti?.length, 'Attribuzione priva di evidenza: ' + c.id + '/' + id);
  }
}
const esc = s => String(s).replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
const width = 1000;
const height = 767;
const css = [500,600,700,800].map(w => {
  const b64 = readFileSync(require.resolve(`@fontsource/archivo/files/archivo-latin-${w}-normal.woff2`)).toString('base64');
  return `@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${b64}) format('woff2');font-weight:${w}}`;
}).join('\n');
const desc = d.casi.map(c => [
  c.nome.join(' ').replace('el- Mandeb','el-Mandeb'),
  c.rapporto.motivazione,
  ...d.dimensioni.map(x => {
    const v = c.dimensioni[x.id];
    return `${x.intestazione.join(' ').replace('Riproduci- bilità','Riproducibilità')}: ${v.rilevanza ?? 'evidenza insufficiente'}${v.circoscritto ? ', riscontro circoscritto' : ''}`;
  })
].join('. ')).join('. ');
const a = [`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="titolo descrizione">
<title id="titolo">${esc(d.titolo)}: ${esc(d.sottotitolo)}</title>
<desc id="descrizione">${esc(desc)}</desc>
<style>${css}
text{font-family:Archivo,"DejaVu Sans",sans-serif;font-kerning:normal}
</style>`];
function rect(x,y,w,h,fill,r=0,stroke='',sw=1) {
  a.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}/>`);
}
function text(x,y,label,{size=26,weight=600,fill=ink,anchor='start',bounds}={}) {
  check(label, 'Testo vuoto.');
  a.push(`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${bounds ? ` data-bounds="${bounds.join(',')}"` : ''}>${esc(label)}</text>`);
}
function multiline(x,cy,strings,step,opts) {
  const size=opts.size ?? 26;
  for (const [i,s] of strings.entries()) text(x,cy+size*.33+(i-(strings.length-1)/2)*step,s,opts);
}
function approx(cx,cy,color,scale=1) {
  a.push(`<path d="M-8 -3 Q-4 -6 0 -3 T8 -3 M-8 3 Q-4 0 0 3 T8 3" transform="translate(${cx} ${cy}) scale(${scale})" fill="none" stroke="${color}" stroke-width="2.3" stroke-linecap="round"/>`);
}
function tile(x,y,w,h,v) {
  const p = palette[v.rilevanza ?? 'ignoto'];
  rect(x,y,w,h,p.fill,9,p.stroke,2);
  if (v.rilevanza === null) text(x+w/2,y+h/2+12,'?',{size:35,weight:800,fill:p.ink,anchor:'middle'});
  if (v.circoscritto) approx(x+w/2,y+h/2,p.ink,1.05);
}
const headers = [['Caso'],['Rapporto di forze'],['Estens.'],['Persist.'],['Effetti'],['Riprod.'],['Onere']];
const headerTitles = ['Caso storico','Rapporto di forze',...d.dimensioni.map(x => x.intestazione.join(' ').replace('Riproduci- bilità','Riproducibilità'))];
const bounds = [[25,163],[194,228],[428,104],[538,104],[648,104],[758,104],[868,104]];
rect(0,0,width,height,'#eef4f7',18);
text(31,67,d.titolo,{size:60,weight:800});
text(33,112,d.sottotitolo,{size:33,weight:500,fill:'#35596a'});
for (let i=0; i<headers.length; i++) {
  const [x,w]=bounds[i];
  a.push(`<g><title>${esc(headerTitles[i])}</title>`);
  rect(x,140,w,57,'#d7e7ec',11);
  multiline(i<1?x+12:x+w/2,168,headers[i],24,{size:i<2?25:22,weight:800,anchor:i<1?'start':'middle',bounds:[x+4,143,x+w-4,193]});
  a.push('</g>');
}
const rowStart=209, rowHeight=65, lastRowEnd=rowStart+d.casi.length*rowHeight;
const legendStart=lastRowEnd+32;
check(legendStart>lastRowEnd && legendStart+123<height, 'Legenda fuori dal suo riquadro.');
for (const [i,c] of d.casi.entries()) {
  const y=rowStart+i*rowHeight;
  const [caseX,caseW]=bounds[0], [forceX,forceW]=bounds[1];
  a.push(`<g><title>${esc(c.nome.join(' '))} · ${esc(c.attore)} · ${esc(c.periodo)}</title>`);
  if (c.id==='ucraina') rect(19,y-1,962,61,'#e3eff4',10,'#a8c8d6',1.25);
  else a.push(`<path d="M25 ${y+59}H972" stroke="#d8e6ec"/>`);
  multiline(caseX+9,y+29,c.nome,25,{size:25,weight:700,bounds:[caseX+3,y,caseX+caseW-3,y+58]});
  a.push(`<g><title>${esc(c.rapporto.motivazione)}</title>`);
  multiline(forceX+7,y+29,c.rapporto.dicitura,17,{size:c.rapporto.dicitura.length===3 ? 20 : 21,weight:500,fill:'#2b4d60',bounds:[forceX+3,y,forceX+forceW-4,y+59]});
  a.push('</g>');
  for (let j=0;j<ids.length;j++) {
    const v=c.dimensioni[ids[j]], [x,w]=bounds[j+2];
    a.push(`<g data-rilevanza="${v.rilevanza ?? 'ignoto'}" data-circoscritto="${v.circoscritto}"><title>${esc(headerTitles[j+2])}: ${esc(v.motivazione)}</title>`);
    tile(x,y+3,w,51,v);
    a.push('</g>');
  }
  a.push('</g>');
}
a.push(`<path d="M25 ${legendStart-19}H972" stroke="#c7dce5"/>`);
text(31,legendStart+24,'Rilevanza nel caso',{size:29,weight:800,bounds:[25,legendStart-2,315,legendStart+32]});
for (const [i,k] of levels.entries()) {
  const x=336+i*200;
  tile(x,legendStart,43,32,{rilevanza:k,circoscritto:false});
  text(x+55,legendStart+25,k[0].toUpperCase()+k.slice(1),{size:27,weight:600});
}
approx(48,legendStart+66,'#244d62',1.14);
text(76,legendStart+73,'Riscontro circoscritto',{size:26,weight:800,bounds:[73,legendStart+48,488,legendStart+87]});
text(76,legendStart+106,'Solo per una fase o un aspetto',{size:22,weight:500,fill:'#34576a',bounds:[73,legendStart+87,488,legendStart+115]});
text(528,legendStart+73,'?',{size:35,weight:800,fill:palette.ignoto.ink,anchor:'middle'});
text(554,legendStart+73,'Evidenza insufficiente',{size:26,weight:800,bounds:[550,legendStart+47,973,legendStart+86]});
text(554,legendStart+106,'Nessun livello attribuibile',{size:22,weight:500,fill:'#34576a',bounds:[550,legendStart+87,973,legendStart+115]});
a.push('</svg>');
const svg = a.join('\n') + '\n';
writeFileSync(out + '.svg', svg);
if (!vectorOnly) {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  try {
    const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:2.4});
    await page.setContent('<!doctype html><meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>'+svg);
    await page.evaluate(() => document.fonts.ready);
    const invalid=await page.locator('[data-bounds]').evaluateAll(nodes=>nodes.flatMap(node=>{
      const b=node.getBBox(), [l,t,r,d]=node.dataset.bounds.split(',').map(Number);
      return (b.x<l || b.y<t || b.x+b.width>r || b.y+b.height>d) ? [[node.textContent,b.x,b.y,b.width,b.height,l,t,r,d]] : [];
    }));
    check(invalid.length===0,'Testo fuori griglia: '+JSON.stringify(invalid));
    await page.locator('svg').screenshot({path:out+'.png',omitBackground:true});
    execFileSync('convert',[out+'.png','-define','webp:lossless=true','-define','webp:method=6',out+'.webp']);
    console.log(`Verificati 6 rapporti di forze, 30 celle e ingombri del testo. SVG, PNG e WebP: ${out}`);
  } finally { await browser.close(); }
}
