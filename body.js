import {add,sub,mul,mad,dot,cross,len,dist,norm,lerp,clamp,limit,onPlane,up,sin,cos,atan2,asin} from './vec.js';
import {Tree,links,caps,selfPairs,limbs as chains,part,size,quat,dofs} from './tree.js';
import {Touch} from './contact.js';
import {System} from './system.js';
export const names=['left hand','right hand','left foot','right foot'];
export const tune={wide:0.42,ahead:0,slow:0.9,share:0.45,open:1.05,over:0.8,across:0.3,hip:24,fold:80,push:110,sweep:3,hips:200,shoulder:120,bend:100,short:2.2,cord:1000000,knee:-0.1,heave:120,pace:0.6,calm:0.6,damp:0.5,drag:0.05,soft:{waist:80,chest:80,upper:20,fore:5,hand:2,thigh:60,shin:60,foot:6},power:2000,hold:200,firm:900,slide:0.3,eyes:0.6,ease:0.3,apart:0.6,lean:350,roll:280,rub:0.8,lift:0.1,time:2.5};
const light=new Set(['upper','fore','hand','shin','foot']),axes=[[1,0,0],[0,1,0],[0,0,1]],skin=0.002,rest={waist:220,chest:220,head:15,upper:20,fore:3,hand:1.5,thigh:12,shin:6,foot:4};
const home=l=>l.hand?[l.side*tune.wide,tune.ahead]:[l.side*0.1,-0.6],pose=(l,i)=>l.name==='upper'?quat.exp(0.2,0,i===4?-tune.open:tune.open):l.name==='thigh'?quat.exp(0,0,i===10?-0.2:0.2):quat.exp(0,0,0);
const frame=(X,Y,Z)=>{ const [a,b,c]=[X[0],Y[1],Z[2]],s=[a+b+c,a-b-c,b-a-c,c-a-b],i=s.indexOf(Math.max(...s)),w=Math.sqrt(1+s[i])*2,x=Y[2]-Z[1],y=Z[0]-X[2],z=X[1]-Y[0],p=X[1]+Y[0],q=X[2]+Z[0],r=Y[2]+Z[1]; return quat.unit([[w/4,x/w,y/w,z/w],[x/w,w/4,p/w,q/w],[y/w,p/w,w/4,r/w],[z/w,q/w,r/w,w/4]][i]); };
const tendons=[[[size.hipSide,0.05,-0.06],[0,-size.thigh,-0.05],0.04,0,2.27],[[0.06,-0.04,0.05],[0,-size.thigh,0.04],-0.03,1.4,0]].map(([a,b,arm,hip,knee])=>[a,b,arm,dist(a,add([size.hipSide,0,0],quat.turn(quat.exp(hip,0,0),b)))+arm*knee]);
export class Body{
  constructor(soup,p,yaw){ Object.assign(this,{soup,tree:new Tree(),touch:new Touch(),next:new Touch(),warm:new Map(),t:0}); this.sys=new System(this.tree); this.place(p,yaw); }
  place(p,yaw){
    const T=this.tree; T.pos=[p[0],p[1]+0.16,p[2]]; T.rel=links.map(()=>[1,0,0,0]); T.angle.fill(0.12); T.rel[0]=quat.exp(0,yaw,0); T.V.fill(0); T.W.fill(0); this.view=quat.mul(quat.exp(0,yaw,0),quat.exp(-0.5,0,0)); this.warm.clear(); this.sit=true;
    this.limbs=chains.map((c,i)=>({i,hand:i<2,side:i%2?1:-1,root:c[0],mid:c[1],end:c[2],base:i<2?part.chest:part.pelvis,state:'loose',press:null,t:-9}));
    for (const l of this.limbs){ T.rel[l.root]=l.hand?quat.exp(0.3,0,l.side*0.35):quat.exp(1.5,0,l.side*0.15); T.angle[l.mid]=l.hand?0.5:0.3; } T.place();
    for (let k=0;k<200;k++){ this.look(this.touch,0); if (this.touch.min>0.001 && !this.sunk()){ break; } T.pos[1]+=0.005; T.place(); } this.sense();
  }
  hang(p,yaw,h,r){
    this.place(p,yaw); this.sit=false; const T=this.tree,some=k=>quat.exp(r()*k,r()*k,r()*k); T.rel=links.map(()=>some(0.08)); T.rel[0]=quat.mul(quat.exp(0,yaw,0),some(0.15)); for (const l of this.limbs){ T.rel[l.root]=quat.mul(quat.exp(0,0,l.side*(l.hand?1.45:0.12)),some(0.15)); } this.view=quat.exp(0,yaw,0);
    T.place(); T.pos[1]+=p[1]+h-Math.min(...T.ends.filter((_,i)=>i%3===1))+0.03; T.place(); this.sense(); this.look(this.touch,0);
  }
  sunk(){ const E=this.tree.ends; for (let i=0;i<E.length;i+=3){ if (this.soup.inside(E[i],E[i+1],E[i+2])){ return true; } } return false; }
  get eye(){ return this.tree.at(part.head,[0,0.155,-0.116]); }
  gaze(){ return quat.turn(this.view,[0,0,-1]); }
  ahead(){ const g=this.gaze(); return norm(onPlane(mad(g,quat.turn(this.view,up),-g[1]),up)); }
  turn(x,y){ const k=quat.turn(this.view,up)[1]<0?-1:1,p=asin(this.gaze()[1]); this.view=quat.unit(quat.mul(quat.mul(quat.exp(0,x*k,0),this.view),quat.exp(clamp(p+y,-1.5,1.5)-p,0,0))); }
  see(dt){
    const face=this.tree.dir(part.head,[0,0,-1]),g=this.gaze(),x=cross(g,face),s=len(x),far=atan2(s,dot(g,face))-tune.eyes; if (far>0){ this.view=quat.mul(quat.exp(...mul(x,far/(s||1))),this.view); }
    const a=quat.turn(this.view,[1,0,0])[1],b=quat.turn(this.view,up)[1],most=4*dt*Math.sqrt(a*a+b*b); this.view=quat.unit(quat.mul(this.view,quat.exp(0,0,-clamp(atan2(a,b),-most,most))));
  }
  tip(l){ return this.tree.at(l.end,l.hand?[0,-size.palm,0]:[0,-size.ankle,-0.05]); }
  sense(){ const m=this.tree.centre(); this.c=m.c; this.v=m.v; for (const l of this.limbs){ l.at=this.tip(l); } }
  press(i){ const l=this.limbs[i]; l.press=this.t; if (l.state==='hold'){ l.state='loose'; } }
  cancel(i){ this.limbs[i].press=null; }
  release(i){ const l=this.limbs[i],g=this.ghost(l); l.press=null; if (g){ Object.assign(l,{state:'reach',from:l.at,to:g.p,n:g.n,t:this.t,way:null,high:0,o:this.tree.joint(l.root),mean:this.middle(l)}); l.high=this.over(l); let far=l.high; for (let k=0;k<10;k++){ far+=dist(this.path(l,k/10),this.path(l,k/10+0.1)); } l.T=clamp(0.15+0.5*far,0.25,tune.slow); const {way,out}=this.ask(l); if (out<-tune.across-(l.hand?0:0.15)){ l.way=mul(way,-1); } } }
  ghost(l){
    if (l.press===null){ return null; } const hit=this.soup.ray(this.eye,this.gaze(),6),root=this.tree.joint(l.root),most=l.hand?0.95:0.92; let to=hit?hit.p:mad(this.eye,this.gaze(),3); const from=l.at,d=onPlane(sub(to,from),up),far=len(d),n=norm(d); let near=null;
    for (let s=Math.min(far,-0.12+tune.sweep*(this.t-l.press));s>-0.3;s-=0.03){ const q=this.beside(l,mad(from,n,s)),g=this.soup.supports(q[0],q[2]).filter(h=>h.y<root[1]+0.4).at(-1); if (g){ const p=[q[0],g.y,q[2]]; const o={p,n:g.n,far:dist(p,root)+(l.hand?0:10*Math.max(0,dot(sub(p,root),this.tree.dir(l.base,up))-tune.knee))}; if (o.far<most){ return o; } if (!near||o.far<near.far){ near=o; } } } return near;
  }
  beside(l,q){
    const E=this.tree.ends,T=this.tree,x=norm(onPlane(T.dir(l.base,[l.side,0,0]),up)); caps.forEach((c,i)=>{ if (c.link>part.head){ return; } for (let m=0;m<=4;m++){ const e=lerp([E[i*6],E[i*6+1],E[i*6+2]],[E[i*6+3],E[i*6+4],E[i*6+5]],m/4),r=c.r+0.08,a=dot(sub(q,e),x); if ((e[0]-q[0])**2+(e[2]-q[2])**2<r*r){ q=mad(q,x,(a<-r/2&&l.hand?-r:r)-a); } } }); return q;
  }
  middle(l){ const c=this.tree.dir(l.base,l.hand?[l.side,0,-0.5]:[l.side*0.6,-1,-0.6]); return norm(mad(c,up,Math.max(0,-c[1]))); }
  under(l){
    const E=this.tree.ends,T=this.tree,p=[l.at,...[0,0.25,0.5,0.75,1].map(u=>lerp(T.joint(l.end),T.joint(l.mid),u))]; return p.some(q=>caps.some((c,i)=>{ for (let m=0;c.link<part.head&&m<=4;m++){ const e=lerp([E[i*6],E[i*6+1],E[i*6+2]],[E[i*6+3],E[i*6+4],E[i*6+5]],m/4); if ((e[0]-q[0])**2+(e[2]-q[2])**2<(c.r+0.02)**2&&e[1]>q[1]){ return true; } } return false; }));
  }
  over(l){
    const E=this.tree.ends; let high=tune.lift; for (let k=1;k<10;k++){ const q=this.path(l,k/10); caps.forEach((c,i)=>{ if (c.link<=part.head||c.link===l.end||c.link===l.mid||c.link===l.root){ return; } for (let m=0;m<=4;m++){ const e=lerp([E[i*6],E[i*6+1],E[i*6+2]],[E[i*6+3],E[i*6+4],E[i*6+5]],m/4); if ((e[0]-q[0])**2+(e[2]-q[2])**2<(c.r+0.06)**2){ high=Math.max(high,(e[1]+c.r+0.08-q[1])/sin(Math.PI*k/10)); } } }); } return Math.min(high,0.6);
  }
  swing(o,mean,A,B,s){ const turn=p=>{ const q=norm(p),k=onPlane(q,mean),n=len(k); return mul(k,n>1e-6?atan2(n,dot(q,mean))/n:0); },v=lerp(turn(A),turn(B),s),a=len(v),r=len(A)+(len(B)-len(A))*s; return add(o,mul(add(mul(mean,cos(a)),mul(v,a>1e-6?sin(a)/a:1)),r)); }
  path(l,u){ u=clamp(u,0,1); return mad(this.swing(l.o,l.mean,sub(l.from,l.o),sub(mad(l.to,l.n,0.01),l.o),u*u*(3-2*u)),up,l.high*sin(Math.PI*u)); }
  look(touch,h){
    const {tree:T,soup}=this,E=T.ends; touch.clear(); const fast=caps.map((c,i)=>{ const f=0.012+T.rush(i)*h*1.3; touch.world(soup,i,E,i*6,c.r,f,0); return f; });
    for (const [a,b] of selfPairs){ touch.both(a,E,a*6,caps[a].r,b,E,b*6,caps[b].r,fast[a]+fast[b],1); }
  }
  spent(l){ return l.state==='reach'&&this.t-l.t>l.T+0.5; }
  touches(l){ return this.touch.list.slice(0,this.touch.n).find(c=>c.kind===0&&caps[c.cap].link===l.end&&c.d<0.01); }
  step(dt){
    this.t+=dt; for (const l of this.limbs){ const age=this.t-l.t; if (l.state==='reach' && (age>l.T*0.7&&dist(l.at,l.to)<0.05 || this.spent(l))){ const h=this.touches(l); if (h){ this.sit=false; l.state='work'; l.t=this.t; l.n=[h.nx,h.ny,h.nz]; } else if (age>l.T+3){ l.state='loose'; } } else if (l.state==='work' && (age>tune.time || age>0.15&&len(this.ask(l).d)<0.05)){ l.state='hold'; } }
    let v=0; for (let i=0;i<caps.length;i++){ v=Math.max(v,this.tree.rush(i)); } const n=clamp(Math.ceil(v*dt/0.022),1,5); for (let i=0;i<n;i++){ this.advance(dt/n); } this.see(dt);
  }
  ask(l){
    const T=this.tree,p=l.state==='reach'?l.to:l.at,n=l.n,o=T.joint(l.base),d=onPlane(sub(p,o),n),[side,along]=home(l),x=T.dir(l.base,[1,0,0]),y=T.dir(l.base,up),lie=onPlane(y,n),s=len(lie)>0.3?norm(lie):norm(onPlane(mul(T.dir(l.base,[0,0,-1]),l.hand?-1:-1),n));
    const way=l.way||mul(norm(onPlane(x,n)),l.side); return {d:mad(mad(d,way,-clamp(dot(d,way),Math.abs(side),l.hand?Math.abs(side):tune.apart)),s,-along),axis:norm(cross(n,way)),turn:l.way?clamp(tune.over-dot(x,way)*l.side,0,1):0,s,way,out:dot(d,way)};
  }
  apart(){
    const {tree:T,sys}=this,h=1/240,least=this.touch.min,home=T.save(); sys.begin(h); sys.b.fill(0); this.contacts(h,true); this.stops(h,true); const u=sys.solve().slice();
    for (let k=1;k>0.01;k*=0.5){ T.move(u,h*k); this.look(this.next,1/60); if (this.next.min>least){ [this.touch,this.next]=[this.next,this.touch]; return; } T.load(home); }
  }
  advance(h){
    if (this.touch.min<skin/2){ this.apart(); } const {tree:T,sys,warm}=this; sys.begin(h); this.comfort(h); this.limbwork(h); const list=this.contacts(h); this.stops(h);
    sys.allow(tune.power); const u=sys.solve(); for (const c of list){ const r=c.row; if (sys.push[r]){ warm.set(c.key,[sys.push[r],sys.push[r+1],sys.push[r+2]]); } }
    const home=T.save(); T.carry(u); let top=0; for (let i=0;i<caps.length;i++){ top=Math.max(top,T.rush(i)); } let k=Math.min(1,0.024/(top*h+1e-9));
    for (let tries=0;;tries++){ T.move(u,h*k); this.look(this.next,h); if (this.next.min>1e-5){ break; } T.load(home); if (tries>5){ this.look(this.next,h); k=0; T.carry(u.fill(0)); warm.clear(); break; } k*=0.45; }
    if (k<1){ for (let i=0;i<T.V.length;i++){ T.V[i]*=k; T.W[i]*=k; } } this.part=k; [this.touch,this.next]=[this.next,this.touch]; this.sense();
  }
  comfort(h){
    const {tree:T,sys}=this,busy=this.limbs.filter(l=>(l.state==='reach'||l.state==='work')&&!this.spent(l)),tense=new Set(busy.flatMap(l=>[l.root,l.mid,l.end])),see=norm(mad(this.gaze(),T.dir(part.chest,[0,0,-1]),tune.ease)),face=T.dir(part.head,[0,0,-1]),x=cross(face,see),s=len(x),off=atan2(s,dot(face,see)),turn=mul(x,s>1e-6?clamp(off*12,0,8)/s:0),twist=mul(x,s>1e-6?clamp(off-0.35,0,1)*10/s:0);
    links.forEach((l,i)=>{
      if (i===0){ return; } const live=busy.length&&(i<=part.head||tense.has(i)),k=tune.soft[l.name],c=k*tune.calm+tune.damp,[want,B,give]=live?[1,rest[l.name]*h,0.002]:[k/(h*k+c),1e9,1/(h*(h*k+c))],put=(e,B)=>sys.add(e,-B,B,give)*dofs+l.dof;
      if (l.hinge){ const e=0.15-T.angle[i]; sys.J[put(live?clamp(e*2,-1,1):e*want,B)]=1; return; }
      const e=i===part.head?turn:quat.turn(T.world[l.parent],quat.log(quat.mul(pose(l,i),quat.back(T.rel[i])))),v=i===part.head?e:live?limit(mul(e,2),1):mul(e,want);
      axes.forEach((q,a)=>{ const n=T.dir(l.parent,q),still=this.sit&&l.name==='thigh'&&a===0,o=i===part.head||still?sys.add(still?0:dot(v,n),-(still?tune.hip:rest.head)*h,(still?tune.hip:rest.head)*h,0.002)*dofs+l.dof:put(dot(v,n)+(i<part.head?dot(twist,n):0),B); sys.J[o]=n[0]; sys.J[o+1]=n[1]; sys.J[o+2]=n[2]; });
    });
  }
  bend(l,q){
    const T=this.tree,o=T.joint(l.root),A=-links[l.mid].at[1],z=l.hand?0:0.05,y=-links[l.end].at[1]+(l.hand?size.palm:size.ankle),B=Math.sqrt(y*y+z*z),g=sub(q,o),r=clamp(len(g),Math.sqrt(A*A+B*B-2*A*B*cos(Math.PI-(l.hand?2.5:tune.short))),A+B-0.01),a=norm(g),c=(A*A+r*r-B*B)/(2*A*r),s=Math.sqrt(Math.max(0,1-c*c)),out=T.dir(l.base,l.hand?[l.side,0,0.4]:[l.side,0,-0.7]),pole=norm(onPlane(mad(out,l.n,Math.max(0,-dot(out,l.n))+(l.hand?0.3:0)),a)),k=l.hand?-1:1,down=add(mul(a,c),mul(pole,s)),front=add(mul(a,-s*k),mul(pole,c*k)),Y=mul(down,-1),Z=mul(front,-1),X=cross(Y,Z);
    return {hip:quat.log(quat.mul(frame(X,Y,Z),quat.back(T.world[l.root]))),knee:Math.min(l.hand?2.5:tune.short,Math.PI/2-asin(clamp((r*r-A*A-B*B)/(2*A*B),-1,1))+atan2(z,y))};
  }
  muscle(want,F,h){ return this.sys.add(want,-F*h,F*h,1/(F*h))*dofs; }
  limbwork(h){
    const {tree:T,sys}=this; for (const l of this.limbs){
      if (l.state==='loose' || l.state==='hold' || this.spent(l)){ continue; } if (l.state==='reach'&&this.under(l)){ const s=norm(onPlane(T.dir(l.base,up),l.n)),lift=T.dir(l.base,[l.side,0,0])[1]<0.25?1:0; T.angular(sys.J,this.muscle(lift,tune.heave,h),l.base,...mul(cross(T.dir(l.base,[l.side,0,0]),up),1/(len(cross(T.dir(l.base,[l.side,0,0]),up))||1)),1); } const p=l.at,on=l.state==='work',row=(o,n,at,a,b)=>{ if (a>=0){ T.linear(sys.J,o,a,...at,...n,1); } if (b>=0){ T.linear(sys.J,o,b,...at,...n,-1); } };
      const {d,axis,turn,s}=this.ask(l),v=limit(mul(d,1/0.3),tune.pace); for (const [i,w] of [[l.base,1],[part.chest-l.base,tune.share]]){ if (!on){ for (const n of [s,cross(l.n,s)]){ row(this.muscle(dot(v,n),w*tune.lean,h),n,T.joint(i),i,-1); } } T.angular(sys.J,this.muscle(2*turn,tune.roll/2,h),i,...axis,1); }
      const o0=T.joint(l.root),rest=sub(p,d),far=dist(p,rest),time=on?0.2:0.08,{hip,knee}=this.bend(l,on?this.swing(o0,this.middle(l),sub(p,o0),sub(rest,o0),clamp(tune.pace*time/(far+1e-6),0,1)):this.path(l,(this.t-l.t+time)/l.T)),w=sub(limit(mul(hip,1/time),6),on?[0,0,0]:T.spin(l.base)),F=l.hand?tune.shoulder:tune.hips,o=links[l.root].dof,e=clamp((knee-T.angle[l.mid])/time,-8,8);
      const along=norm(sub(p,o0)),aside=norm(cross(along,Math.abs(along[1])<0.8?up:[1,0,0])); [along,aside,cross(along,aside)].forEach((n,k)=>{ const r=this.muscle(dot(w,n)*(on&&!k?0.1:1),F*(on&&!k?0.1:1),h)+o; n.forEach((x,a)=>{ sys.J[r+a]=x; }); }); const flex=l.hand?tune.fold:T.angle[l.mid]<tune.short?tune.bend:0; sys.J[sys.add(e,-tune.push*h,flex*h,1/(tune.push*h))*dofs+links[l.mid].dof]=1;
    }
  }
  contacts(h,fix){
    const {tree:T,sys,touch,warm}=this,out=[],seen=new Map(),works=this.limbs.some(l=>l.state==='work'),grips=new Map(this.limbs.filter(l=>l.state==='work'||l.state==='hold').map(l=>[l.end,l.state==='work'?tune.firm:l.hand?tune.hold:0])),soft=new Set(this.limbs.filter(l=>l.state==='reach').flatMap(l=>[l.root,l.mid,l.end])); for (const c of touch.list.slice(0,touch.n).sort((a,b)=>a.d-b.d||a.key-b.key)){ const id=c.kind*1e6+c.cap*1e3+c.other+(c.s>0.5?0.5:0)+(c.so>0.5?0.25:0),had=seen.get(id)||[]; if (had.length>4 || had.some(q=>q.nx*c.nx+q.ny*c.ny+q.nz*c.nz>0.985)){ continue; } had.push(c); seen.set(id,had); out.push(c); }
    const list=[]; for (const c of out){
      if (sys.full()){ break; } list.push(c); const {nx,ny,nz}=c,w=warm.get(c.key),want=Math.min(fix?1:0,(skin-c.d)/h),mu=c.kind||soft.has(caps[c.cap].link)?0.1:works&&!(grips.get(caps[c.cap].link)>0)?tune.slide:!grips.has(caps[c.cap].link)&&light.has(links[caps[c.cap].link].name)?tune.drag:tune.rub,n=[nx,ny,nz],x=norm(Math.abs(ny)<0.8?cross(up,n):cross([1,0,0],n)),z=cross(n,x);
      const grip=!fix&&c.kind===0&&grips.has(caps[c.cap].link)?grips.get(caps[c.cap].link)*h:0; c.row=sys.add(want,c.d>skin?-grip:0,1e9,1e-5,-1,mu,w&&!fix?w[0]*0.9:0); sys.grip[c.row]=grip; this.pull(c.row,c,n); if (fix){ continue; } this.pull(sys.add(0,0,1e9,0,c.row,mu,w?w[1]*0.9:0),c,x); this.pull(sys.add(0,0,1e9,0,c.row,mu,w?w[2]*0.9:0),c,z);
    }
    if (!fix){ warm.clear(); } return list;
  }
  pull(r,c,n){ const {tree:T,sys}=this,o=r*dofs; T.linear(sys.J,o,caps[c.cap].link,c.px,c.py,c.pz,...n,1); if (c.kind){ T.linear(sys.J,o,caps[c.other].link,c.px,c.py,c.pz,...n,-1); } }
  stops(h,fix){
    const {tree:T,sys}=this; if (!fix){ for (const l of this.limbs.slice(2)){ for (const [a,b,arm,most] of tendons){ const p=T.at(l.base,[l.side*a[0],a[1],a[2]]),q=T.at(l.root,b),long=dist(p,q)+arm*T.angle[l.mid]-most; if (long<0){ continue; } const c=tune.cord*0.05,o=sys.add(-tune.cord*long/(h*tune.cord+c),-1e9,0,1/(h*(h*tune.cord+c)))*dofs,n=norm(sub(q,p)); T.linear(sys.J,o,l.root,...q,...n,1); T.linear(sys.J,o,l.base,...p,...n,-1); sys.J[o+links[l.mid].dof]+=arm; } } }
    const stop=(gap,put)=>put(sys.add(Math.min(fix?3:0,-gap/h),0,1e9,fix?1e-5:0.01)*dofs),both=(i,p,gap,v,k)=>stop(gap,o=>{ T.angular(sys.J,o,i,...v,k); T.angular(sys.J,o,p,...v,-k); });
    links.forEach((l,i)=>{
      const p=l.parent; if (l.hinge){ const a=T.angle[i]-l.range[0],b=l.range[1]-T.angle[i]; if (a<0.3){ stop(a,o=>{ sys.J[o+l.dof]=1; }); } if (b<0.3){ stop(b,o=>{ sys.J[o+l.dof]=-1; }); } return; } if (!l.ball){ return; }
      for (const c of l.cones){ const d=T.dir(i,c.of),a=T.dir(p,c.dir),x=cross(d,a),s=len(x),gap=atan2(s,dot(a,d))-c.angle; if (gap<0.3){ both(i,p,gap,mul(x,-1/(s||1)),1); } }
      const axis=T.about(i),{w,k,low,high}=T.twist(i),fold=k>0&&k<1?mul(cross(T.dir(i,up),T.dir(p,up)),-1/0.7):[0,0,0]; if (w-low<0.3){ both(i,p,w-low,mad(axis,fold,-l.more[0]),1); } if (high-w<0.3){ both(i,p,high-w,mad(axis,fold,-l.more[1]),-1); }
    });
  }
}
