/* ECFFL 2026: scores are integer hundredths; no external services. */
(function (root) {
  'use strict';
  function standings(data, picks = []) {
    const rows = Object.fromEntries(data.teams.map(t => [t.id, {...t, wins:0, losses:0, points:0, dw:0, dl:0, h:{}, results:[]} ]));
    function add(a,b,winner,sa,sb,completed) {
      const loser=winner===a?b:a;
      rows[winner].wins++; rows[loser].losses++;
      for (const [t,o] of [[a,b],[b,a]]) {
        rows[t].h[o] ||= {w:0,l:0};
        rows[t].h[o][winner===t?'w':'l']++;
        if(rows[t].division===rows[o].division) rows[t][winner===t?'dw':'dl']++;
        if(completed) rows[t].results.push(winner===t?'W':'L');
      }
      if(completed) { rows[a].points+=sa; rows[b].points+=sb; }
    }
    for(const g of data.games) add(g.a,g.b,g.sa>g.sb?g.a:g.b,g.sa,g.sb,true);
    data.remaining.forEach((g,i)=>{if(picks[i]) add(g.a,g.b,picks[i],0,0,false);});
    return rows;
  }
  function acyclic(edges) {
    const next={}; for(const [a,b] of edges) (next[a] ||= []).push(b);
    const active=new Set(),done=new Set();
    function visit(a) { if(active.has(a)) return false; if(done.has(a)) return true; active.add(a);
      for(const b of next[a]||[]) if(!visit(b)) return false;
      active.delete(a); done.add(a); return true;
    }
    return Object.keys(next).every(visit);
  }
  function hrecord(id,group,rows) {
    let w=0,l=0; for(const other of group) {const h=rows[id].h[other]; if(h){w+=h.w;l+=h.l;}}
    return {w,n:w+l};
  }
  function best(group,cmp) {
    let out=[group[0]];
    for(const id of group.slice(1)) {const c=cmp(id,out[0]); if(c>0)out=[id];else if(c===0)out.push(id);}
    return out;
  }
  function top(group,division,rows,edges,notes,projected) {
    if(group.length===1)return [{id:group[0],edges,notes}];
    let tied=best(group,(a,b)=>rows[a].wins-rows[b].wins);
    if(tied.length<group.length) return top(tied,division,rows,edges,notes,projected);
    const rec=Object.fromEntries(tied.map(id=>[id,hrecord(id,tied,rows)]));
    const h=best(tied,(a,b)=>rec[a].w*(rec[b].n||1)-rec[b].w*(rec[a].n||1));
    if(h.length<tied.length) return top(h,division,rows,edges,notes,projected);
    if(division) {
      const d=best(tied,(a,b)=>rows[a].dw*(rows[b].dw+rows[b].dl)-rows[b].dw*(rows[a].dw+rows[a].dl));
      if(d.length<tied.length) return top(d,division,rows,edges,notes,projected);
    }
    if(projected) {
      const p=best(tied,(a,b)=>projected[a]-projected[b]);
      if(p.length!==1) throw new Error('Give tied teams different projected final point totals.');
      return [{id:p[0],edges,notes}];
    }
    return tied.flatMap(id=>{
      const extra=tied.filter(x=>x!==id).map(x=>[id,x]);
      const all=edges.concat(extra);
      if(!acyclic(all))return [];
      return [{id,edges:all,notes:notes.concat([{winner:id,over:tied.filter(x=>x!==id),type:division?'division':'overall'}])}];
    });
  }
  function rank(group,rows,state,projected) {
    if(!group.length)return [{...state,seeds:[]}];
    return top(group,false,rows,state.edges,state.notes,projected).flatMap(w=>
      rank(group.filter(id=>id!==w.id),rows,w,projected).map(r=>({...r,seeds:[w.id,...r.seeds]})));
  }
  function outcomes(data,picks,projected=null) {
    if(picks.length!==data.remaining.length || picks.some((p,i)=>p!==data.remaining[i].a && p!==data.remaining[i].b))
      throw new Error('Select a winner for all 12 games.');
    const rows=standings(data,picks);
    let states=[{champs:[],edges:[],notes:[]}];
    for(const div of ['South','Central','North']) {
      const group=data.teams.filter(t=>t.division===div).map(t=>t.id);
      states=states.flatMap(s=>top(group,true,rows,s.edges,s.notes,projected).map(w=>({...w,champs:s.champs.concat(w.id)})));
    }
    return states.flatMap(s=>{
      const pool=data.teams.map(t=>t.id).filter(id=>!s.champs.includes(id));
      return top(pool,false,rows,s.edges,s.notes,projected).flatMap(w=>
        rank(s.champs,rows,w,projected).map(r=>({champs:s.champs,wildcard:w.id,seeds:r.seeds.concat(w.id),edges:r.edges,notes:r.notes})));
    });
  }
  function enumerate(data) {
    const out=[];
    for(let mask=0;mask<2**data.remaining.length;mask++) {
      const picks=data.remaining.map((g,i)=>(mask>>i)&1?g.b:g.a);
      out.push({mask,picks,outcomes:outcomes(data,picks)});
    }
    return out;
  }
  const api={standings,outcomes,enumerate,acyclic,hrecord};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.ECFFL=api;
})(globalThis);
