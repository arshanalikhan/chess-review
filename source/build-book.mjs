import fs from 'fs'; import vm from 'vm';
const ctx={console,Map,Math}; vm.createContext(ctx);
export function loadCore(){ const ch=fs.readFileSync('src/chess.mjs','utf8').replace(/^export /gm,'').replace(/\/\/# sourceMapping.*/,'');
 vm.runInContext(`const {Chess}=(()=>{${ch}\nreturn {Chess}})();\n`+fs.readFileSync('src/core.js','utf8')+'\nglobalThis.C={Chess,posKey,setBook,openingOf,gameFromLine,gameFromPgn,gamesFromText,finishGame,judge,headline,LABELS,Engine,winPct}',ctx); return ctx.C;}
if(process.argv[1].endsWith('build-book.mjs')){
 const C=loadCore(), names=[], keys=new Map();
 for(const l of 'abcde') for(const r of fs.readFileSync('op/'+l+'.tsv','utf8').trim().split('\n').slice(1)){
  const [eco,name,pgn]=r.split('\t'), c=new C.Chess(); let k;
  for(const t of pgn.split(' ')) if(!/^\d+\.$/.test(t)){ c.move(t); k=C.posKey(c.fen()); if(!keys.has(k)) keys.set(k,-1); }
  names.push(eco+'\t'+name); keys.set(k,names.length-1);
 }
 fs.writeFileSync('src/book.json',JSON.stringify({names,keys:[...keys].map(([k,n])=>n<0?k:k+':'+n.toString(36)).join(' ')}));
 console.log(names.length,keys.size,fs.statSync('src/book.json').size);
}
