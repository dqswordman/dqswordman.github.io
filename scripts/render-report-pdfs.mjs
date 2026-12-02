import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
});

const style = `
@page { size:A4; margin:0 }
* { box-sizing:border-box }
html,body { margin:0; padding:0; color:#142e2a; background:white }
body { font:10.2pt/1.45 "Segoe UI",Arial,"Microsoft YaHei",sans-serif; -webkit-print-color-adjust:exact; print-color-adjust:exact }
body:lang(zh) { font:10.2pt/1.61 "Microsoft YaHei","Noto Sans CJK SC",sans-serif; line-break:strict }
.sheet { width:210mm;height:297mm;padding:15mm 17mm 12mm;display:flex;flex-direction:column;break-after:page }
.sheet:last-child { break-after:auto }
header,footer { flex:0 0 auto;display:flex;align-items:center;justify-content:space-between; gap:8mm;color:#47605b;font-size:8pt }
header { padding:0 0 3mm;border-bottom:.4mm solid #246959;margin-bottom:5mm }
footer { padding-top:2.4mm;margin-top:4mm;border-top:.2mm solid #cad6d2 }
.body { flex:1;min-height:0;display:flow-root }
h1 { margin:0 0 3mm;font:normal 25pt/1.12 Georgia,"Microsoft YaHei",serif; color:#142f29; text-wrap:balance }
:lang(zh) h1 { font-family:"Microsoft YaHei",sans-serif; font-size:22pt;line-height:1.28;font-weight:600 }
.by { font-size:9pt;color:#47605b;margin:0 0 4mm }
.summary { border-left:2pt solid #347663;padding-left:3mm;margin-bottom:4mm }
h2 { margin:0 0 1.5mm; font:600 14pt/1.25 "Segoe UI","Microsoft YaHei",sans-serif;color:#1d5648; text-wrap:pretty }
.atom + .section { padding-top:3mm }
p { margin:0 0 2.2mm; orphans:2;widows:2 }
a { color:#145d4d;text-decoration:underline;text-underline-offset:1.3pt }
figure { margin:1.5mm 0 3mm; }
figure img { display:block;max-width:100%;width:auto;height:auto;max-height:67mm;margin:0 auto 1.6mm }
.caption { font-size:8.7pt;line-height:1.38;color:#344f49;margin-bottom:1.5mm }
table { width:100%;border-collapse:collapse;font-size:8.5pt;line-height:1.35;margin:0 0 3mm }
th,td { text-align:left;vertical-align:top;padding:1.7mm 1.6mm;border-bottom:.2mm solid #d6dfdc;overflow-wrap:anywhere }
th { background:#edf3f0;font-weight:600;color:#214d40 }
pre { white-space:pre-wrap;overflow-wrap:anywhere;background:#eff4f2;padding:2.4mm 3mm;font:8.5pt/1.45 Consolas,monospace;margin:0 0 2mm }
.step { margin:0 0 2mm } .formula { font-family:Consolas,"Microsoft YaHei",monospace }
.links,.ref { font-size:9pt;line-height:1.5;margin:0 0 1.4mm }
`;
const fileList = (await fs.readdir(path.join(root, 'content/technical-reports'))).filter(f => f.endsWith('.json')).sort();
try {
  for (const file of fileList) {
    const id = path.basename(file, '.json');
    const report = JSON.parse(await fs.readFile(path.join(root, 'content/technical-reports', file), 'utf8'));
    const figures = {};
    for (const section of report.sections) {
      for (const block of section.blocks ?? []) {
        if (block.type === 'figure') {
          const bytes = await fs.readFile(path.join(root, 'public', block.file));
          figures[block.file] = 'data:image/png;base64,' + bytes.toString('base64');
        }
      }
    }
    for (const lang of ['en', 'zh']) {
      if (report.article.authorPdfLocale === lang) continue;
      const page = await browser.newPage();
      try {
        await page.setContent('<!doctype html><html lang="' + lang + '"><head><meta charset="utf-8"><style>' + style + '</style></head><body></body></html>');
        const pages = await page.evaluate(async ({ report, figures, lang, id }) => {
          const loc = v => typeof v === 'object' ? v[lang] : String(v);
          const zh = lang === 'zh';
          const el = (tag, text, cls) => {
            const n = document.createElement(tag);
            if (text !== undefined) n.textContent = text;
            if (cls) n.className = cls;
            return n;
          };
          const anchor = (label, url) => { const n = el('a',label); n.href = url; return n; };
          const atoms = [];
          function atom(...items) { const n = el('div',undefined,'atom'); n.append(...items); atoms.push(n); return n; }
          const title = report.locales[lang].title;
          const url = 'https://dqswordman.github.io/' + (zh ? 'zh/' : '') + 'technical-reports/' + id + '/';
          document.title = title;
          atom(el('h1',title),el('div','Wenzhang Du  ·  v' + report.article.version + '  ·  ' + report.article.updated,'by'),el('p',report.locales[lang].summary,'summary'));
          const assetSource = b => b.source ? anchor(zh?'来源':'Source',b.source) : null;
          const caption = (b,tag='div') => {
            const n = el(tag,loc(b.caption),'caption');
            if (b.source) n.append('  ',assetSource(b));
            return n;
          };
          function block(b) {
            switch (b.type) {
              case 'figure': {
                const f = el('figure'); const img = el('img'); img.src = figures[b.file]; img.alt = loc(b.alt);
                f.append(img,caption(b,'figcaption')); atom(f); break;
              }
              case 'table': {
                const t = el('table'); const head = t.createTHead().insertRow();
                for (const v of b.columns) head.append(el('th',loc(v)));
                const body=t.createTBody();
                for (const row of b.rows) { const tr=body.insertRow(); for (const v of row) tr.append(el('td',loc(v))); }
                atom(caption(b),t); break;
              }
              case 'code': atom(el('pre',b.code)); break;
              case 'links': {
                const n=el('div',undefined,'links');
                b.items.forEach((v,i)=>{ if(i) n.append('  ·  '); n.append(anchor(loc(v.label),v.url)); });
                atom(n); break;
              }
              case 'steps':
                for (const step of b.steps) {
                  const n=el('div',undefined,'step'); n.append(el('strong',loc(step.title)), '  ',loc(step.text));
                  if (step.formula) n.append('  ',el('span',step.formula,'formula')); atom(n);
                }
                break;
              default: throw Error('Unknown report block ' + b.type);
            }
          }
          for (const s of report.sections) {
            const p=s.paragraphs[lang]; const first=atoms.length;
            for(let i=0;i<=p.length;i++){
              if(i) atom(el('p',p[i-1]));
              for(const b of s.blocks ?? []) if ((b.afterParagraph ?? p.length) === i) block(b);
            }
            const start=atoms[first]; start.prepend(el('h2',loc(s.title))); start.classList.add('section');
          }
          report.sources.forEach((s,i)=>{
            const n=el('div',undefined,'ref'); n.append(anchor(loc(s.label),s.url)); const a=atom(n);
            if (!i) { a.prepend(el('h2',zh?'引用与材料':'References and materials')); a.classList.add('section'); }
          });
          // Decode figures and load both language fonts before measuring page breaks.
          const measure=el('div'); measure.style.visibility='hidden'; measure.style.position='absolute';
          measure.append(...atoms); document.body.append(measure);
          await Promise.all([...measure.querySelectorAll('img')].map(i=>i.decode())); await document.fonts.ready;
          const sheets=[];
          function sheet(){
            const s=el('article',undefined,'sheet'),h=el('header'),body=el('main',undefined,'body'),f=el('footer');
            h.append(el('span','Wenzhang Du'),el('span',zh?'技术报告':'Technical report'));
            f.append(anchor(zh?'在线报告与数据':'Online report and data',url),el('span'));
            s.append(h,body,f);document.body.append(s);sheets.push(s);return body;
          }
          let body=sheet();
          for(const a of atoms){
            body.append(a);
            if(body.scrollHeight>body.clientHeight+1){
              if(body.children.length===1) throw Error('Oversize content: '+a.innerText.slice(0,90));
              body=sheet();body.append(a);
              if(body.scrollHeight>body.clientHeight+1) throw Error('Oversize content: '+a.innerText.slice(0,90));
            }
          }
          // Keep the closing argument and its references together on a short final page.
          if (sheets.length > 1) {
            const last = sheets.at(-1).querySelector('main');
            const previous = sheets.at(-2).querySelector('main');
            const used = n => n.lastElementChild.getBoundingClientRect().bottom - n.getBoundingClientRect().top;
            const target = last.clientHeight * 0.48;
            while (used(last) < target && previous.children.length > 1) {
              const group = [...previous.children];
              let cut = group.findLastIndex(n => n.classList.contains('section'));
              if (cut <= 0 || group.slice(cut).reduce((sum,n)=>sum+n.offsetHeight,0) + used(last) > last.clientHeight * 0.88)
                cut = group.length - 1;
              if (group.slice(cut).reduce((sum,n)=>sum+n.offsetHeight,0) > used(previous) * 0.48) break;
              last.prepend(...group.slice(cut));
            }
          }
          measure.remove();
          sheets.forEach((s,i)=>s.querySelector('footer span').textContent=(i+1)+' / '+sheets.length);
          return sheets.length;
        }, { report, figures, lang, id });
        const dest=path.join(root,'public',report.article.downloads[lang]);
        await fs.mkdir(path.dirname(dest),{recursive:true});
        await page.pdf({path:dest,preferCSSPageSize:true,printBackground:true,tagged:true});
        console.log(id,lang,pages);
      } finally { await page.close(); }
    }
  }
} finally { await browser.close(); }
