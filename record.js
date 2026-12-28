import {names} from './body.js';
const limb=['state','press','t','from','to','n','high','T','way'],f=v=>v.toFixed(2);
export const rate=60;
export const photo=(b,n)=>{ const T=b.tree; return {n,t:b.t,view:{...b.view},tree:T.save(),V:Array.from(T.V),W:Array.from(T.W),warm:[...b.warm],limbs:b.limbs.map(l=>Object.fromEntries(limb.map(k=>[k,l[k]])))}; };
export const show=(b,s)=>{ s=JSON.parse(JSON.stringify(s)); const T=b.tree; b.t=s.t; b.view=s.view; T.load(s.tree); T.V.set(s.V); T.W.set(s.W); b.warm=new Map(s.warm); b.limbs.forEach((l,i)=>Object.assign(l,s.limbs[i])); b.sense(); b.look(b.touch,1/rate); return s.n; };
export class Record{
  constructor(b){ this.b=b; this.n=0; this.restart(); }
  restart(){ this.pages=[]; this.page(); }
  page(){ const p=this.pages; if (p.length>20){ p.shift(); } const s=photo(this.b,this.n); show(this.b,s); p.push({photo:s,acts:[]}); this.seen={...this.b.view}; }
  add(...a){ this.pages.at(-1).acts.push([this.n,...a]); }
  look(){ const v=this.b.view; if (v.yaw!==this.seen.yaw || v.pitch!==this.seen.pitch){ this.add('look',v.yaw,v.pitch); this.seen={...v}; } }
  act(kind,i){ if (kind!=='press' && this.b.limbs[i].press===null){ return; } this.look(); this.add(kind,i); this.b[kind](i); }
  step(){ this.look(); this.b.step(1/rate); this.n++; if (this.n%rate===0){ this.page(); } }
  async text(){
    const b=this.b,acts=this.pages.flatMap(p=>p.acts),bytes=new Uint8Array(await new Response(new Blob([JSON.stringify({start:this.pages[0].photo,acts,end:photo(b,this.n)})]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    return ['mountain merchant 3 state',`body ${b.c.map(f)}, view yaw ${f(b.view.yaw)} pitch ${f(b.view.pitch)}`,...b.limbs.map(l=>`${names[l.i]} ${l.state} at ${l.at.map(f)}`),'keys '+acts.filter(a=>a[1]!=='look').slice(-16).map(([n,k,i])=>`${f((n-this.n)/rate)} ${k} ${names[i]}`).join(', '),'begin',btoa(Array.from(bytes,c=>String.fromCharCode(c)).join('')),'end'].join('\n');
  }
}
export const read=async text=>{ const bytes=Uint8Array.from(atob(text.match(/begin\s+([A-Za-z0-9+/=\s]+?)\s+end/)[1].replace(/\s/g,'')),c=>c.charCodeAt(0)); return JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()); };
export const replay=(b,{start,acts,end},each=()=>{})=>{ let n=show(b,start),i=0; for (;;){ while (acts[i]?.[0]===n){ const [,k,x,y]=acts[i++]; if (k==='look'){ b.view={yaw:x,pitch:y}; } else { b[k](x); } } if (n===end.n){ return; } b.step(1/rate); n++; if (n%rate===0){ show(b,photo(b,n)); } each(n); } };
