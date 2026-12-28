// Shortest surface walk, in metres, on a 4 m cardinal grid. No game/build I/O.
import { layout } from './network-map.mjs';
const STEP = 4;
class Heap {
  a = [];
  push(v) { let i=this.a.length; this.a.push(v); while(i) { const p=(i-1)>>1; if(this.a[p][0]<=v[0]) break; this.a[i]=this.a[p]; i=p; } this.a[i]=v; }
  pop() { const first=this.a[0], last=this.a.pop(); if(this.a.length) { let i=0; while(2*i+1<this.a.length) { let c=2*i+1; if(c+1<this.a.length && this.a[c+1][0]<this.a[c][0]) c++; if(last[0]<=this.a[c][0]) break; this.a[i]=this.a[c]; i=c; } this.a[i]=last; } return first; }
}
export function surfaceGrid(d) {
  // Deliberately per invocation: callers may edit a design between checks.
  const L=layout(d), nx=Math.floor(d.extent.x*2/STEP)+1, ny=Math.floor(d.extent.y*2/STEP)+1;
  const point = k => [-d.extent.x+(k%nx)*STEP, -d.extent.y+Math.floor(k/nx)*STEP];
  const heights=Float64Array.from({length:nx*ny},(_,k)=>L.height(...point(k)));
  const index = p => {
    if (!p || p.some((v,i)=>!Number.isFinite(v) || Math.abs(v)>(i?d.extent.y:d.extent.x))) return -1;
    return Math.round((p[1]+d.extent.y)/STEP)*nx+Math.round((p[0]+d.extent.x)/STEP);
  };
  return { L,nx,ny,point,heights,index };
}
export function surfaceRoute(d, from, to, { grid=surfaceGrid(d), slope=.62, allowed=()=>true }={}) {
  const {nx,ny,point,heights,index,L}=grid, start=index(from), end=index(to);
  const bad = k => k<0 || k>=nx*ny || !allowed(point(k));
  if(bad(start)||bad(end)) return {distance:Infinity,path:[]};
  // Sample each edge at 1 m: an endpoint average must not hide a doorway cliff.
  const segment = (a,b) => {
    const run=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.max(1,Math.ceil(run));
    let z=L.height(...a), distance=0;
    for(let i=1;i<=n;i++) { const p=a.map((v,k)=>v+(b[k]-v)*i/n), h=L.height(...p), dx=run/n;
      if(!allowed(p) || Math.abs(h-z)>slope*dx+1e-6) return Infinity;
      distance+=Math.hypot(dx,h-z); z=h;
    }
    return distance;
  };
  const head=segment(from,point(start)), tail=segment(point(end),to);
  if(!Number.isFinite(head+tail)) return {distance:Infinity,path:[]};
  const dist=new Float64Array(nx*ny).fill(Infinity), prev=new Int32Array(nx*ny).fill(-1), heap=new Heap();
  dist[start]=0; heap.push([0,start]);
  while(heap.a.length) {
    const [cost,k]=heap.pop(); if(cost!==dist[k]) continue;
    if(k===end) { const path=[]; for(let v=k;v!==-1;v=prev[v]) path.push(point(v)); return {distance:head+cost+tail,path:[from,...path.reverse(),to]}; }
    for(const q of [k%nx? k-1:-1,k%nx<nx-1?k+1:-1,k>=nx?k-nx:-1,k+nx<nx*ny?k+nx:-1]) {
      if(bad(q) || Math.abs(heights[q]-heights[k])>STEP*slope+1e-6) continue;
      const next=cost+segment(point(k),point(q));
      if(next<dist[q]) { dist[q]=next; prev[q]=k; heap.push([next,q]); }
    }
  }
  return {distance:Infinity,path:[]};
}
export function travel(design,from,to) { return surfaceRoute(design,from,to).distance; }
