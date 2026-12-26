import fs from 'fs'; import {createHash} from 'crypto';
const R=f=>fs.readFileSync(f,'utf8'), out=process.argv[2]||'dist';
fs.mkdirSync(out+'/page',{recursive:true});
const chess=`/* chess.js 1.4.0, BSD-2-Clause, (c) Jeff Hlywa, https://github.com/jhlywa/chess.js */\nconst {Chess}=(()=>{\n${R('src/chess.mjs').replace(/^export /gm,'').replace(/\/\/# sourceMapping.*/,'')}\nreturn {Chess}})();`;
// Optional, kept out of the public repo: src/mine.json {"user","games"} and src/reviews.json put one player's own games in the private builds.
const has=f=>fs.existsSync(f), own=has('src/mine.json'), {user,games}=own?JSON.parse(R('src/mine.json')):{user:'',games:[]}, reviews=own?JSON.parse(R('src/reviews.json')):{};
// To swap the engine: put ID.js and ID.wasm (a single-threaded build) in engines/, set LIGHT and ENGINES in src/core.js, redo src/reviews.json with pre.mjs.
const LIGHT=/const LIGHT = '([^']+)'/.exec(R('src/core.js'))[1], NAME=new RegExp(`'${LIGHT}': \\{ name: '([^']+)'`).exec(R('src/core.js'))[1];
const engine=JSON.stringify([{src:R(`engines/${LIGHT}.js`),wasm:fs.readFileSync(`engines/${LIGHT}.wasm`).toString('base64')}]);
// The full engine, for PCs only: raw parts beside the page. The one-file copy fetches them from the live site. Not in the Android app.
const FID='19-full', LIVE_SITE='https://arshanalikhan.github.io/chess-review/', PART=24<<20;
const partsIn=has('../engine-full')?fs.readdirSync('../engine-full').sort((a,b)=>parseInt(a)-parseInt(b)).map(f=>fs.readFileSync('../engine-full/'+f)):[];
const fw=has(`engines/${FID}.wasm`)?fs.readFileSync(`engines/${FID}.wasm`):Buffer.concat(partsIn), parts=Math.ceil(fw.length/PART);
const full=kind=>kind==='app'||!fw.length?null:{src:R(`engines/${FID}.js`),size:fw.length,sha:createHash('sha256').update(fw).digest('hex'),parts,from:(kind==='file'?LIVE_SITE:'')+'engine-full/'};
const safe=s=>s.replace(/<\/(script)/gi,'<\\/$1').replace(/<!--/g,'<\\!--');
const data=`const DATA=${JSON.stringify({user,engine:LIGHT,games,reviews,book:JSON.parse(R('src/book.json'))}).replace(/</g,'\\u003c')};`;
const blank=`const DATA=${JSON.stringify({user:'',games:[],engine:LIGHT,reviews:{},book:JSON.parse(R('src/book.json'))}).replace(/</g,'\\u003c')};`;
const SITE_HEAD=`<meta name="description" content="Review your chess.com games move by move with Stockfish, in your browser.">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="theme-color" content="#0e3d49">`;
// kind: page (private copy that can't call chess.com), file (one file, all inside), site (GitHub Pages), app (Android)
const page=kind=>{const live=kind!=='page';return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Chess game review</title>
${kind==='page'&&has('src/private-head.html')?R('src/private-head.html'):''}${kind==='site'?SITE_HEAD:''}
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..112,400..800&display=swap">
<style>
${R('src/style.css')}</style></head><body>
${R('src/body.html').replace('{{ENGINE}}',NAME)}
${kind==='file'?`<script type="application/json" id="engine-data">${engine.replace(/</g,'\\u003c')}</script>`:''}
<script>
${kind==='site'?'window.SITE=true;':''}
const LIVE=${live}, ENGINE_SIZE=${engine.length}, FULL=${JSON.stringify(full(kind)).replace(/</g,'\\u003c')};
${safe(R('pieces.js'))}
${kind==='site'?blank:data}
${safe(chess)}
</script>
<script>
${safe(R('src/core.js'))}
${safe(R('src/app.js'))}
</script>
<script>
${safe(R('src/lessons.js'))}
${safe(R('src/learn.js'))}
</script></body></html>`};
for(const [k,f] of [['site','site/index.html'],...(own?[['page','page/index.html'],['file','Chess game review.html'],['app','app/index.html']]:[])]){fs.mkdirSync(out+'/'+f.replace(/[^/]*$/,''),{recursive:true});fs.writeFileSync(out+'/'+f,page(k));if(k!=='file')fs.writeFileSync(out+'/'+f.replace('index.html','engine.json'),engine);console.log(f,(fs.statSync(out+'/'+f).size/1e6).toFixed(2)+' MB')}
for(const f of fs.readdirSync('site'))fs.copyFileSync('site/'+f,out+'/site/'+f);
for(const k of parts?['page','site']:[]){if(!has(`${out}/${k}`))continue;const d=`${out}/${k}/engine-full`;fs.mkdirSync(d,{recursive:true});for(let i=0;i<parts;i++)fs.writeFileSync(`${d}/${i}.bin`,fw.subarray(i*PART,(i+1)*PART))}
