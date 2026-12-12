'use strict';
const assert=require('node:assert/strict'),E=require('./engine'),d=require('./data.json');
const base=E.standings(d),all=E.enumerate(d);
assert.equal(d.games.length,78);assert.equal(all.length,4096);
assert.equal(base.rebels.points,150045);assert.equal(base.chubble.points,120695);assert.equal(base.booze.points,102015);
const relevant=['rastas','cmc','smooth','goose','rebels','joe'];
let branches=0;
for(const s of all){
 const r=E.standings(d,s.picks);for(const id of Object.keys(r))assert.equal(r[id].wins+r[id].losses,15);
 assert(s.outcomes.length>0);branches+=s.outcomes.length;
 for(const o of s.outcomes){
  assert.equal(new Set(o.seeds).size,4);assert.equal(o.seeds[3],o.wildcard);assert(o.seeds.includes('rastas'));assert(o.seeds.every(id=>relevant.includes(id)));assert(E.acyclic(o.edges));
  assert.equal(new Set(o.champs.map(id=>r[id].division)).size,3);assert(o.seeds.slice(0,3).every(id=>o.champs.includes(id)));
  for(let i=0;i<2;i++)assert(r[o.seeds[i]].wins>=r[o.seeds[i+1]].wins);
  if(r[o.wildcard].wins===9)assert(['rebels','joe'].includes(o.wildcard));
 }
 if(s.picks[5]==='goose'||s.picks[9]==='goose')assert(s.outcomes.every(o=>o.seeds.includes('goose')));
 if(s.picks[1]==='rebels')assert(s.outcomes.every(o=>o.seeds.includes('rebels')&&!o.seeds.includes('joe')));
 if(s.picks[6]==='cmc')assert(s.outcomes.every(o=>o.champs.includes('cmc')&&!o.seeds.includes('smooth')));
 if(s.picks[1]==='joe'&&s.picks[8]==='joe'&&s.picks[5]==='bear'&&s.picks[9]==='rebels'){
  assert(s.outcomes.every(o=>o.champs.includes('joe')));assert.equal(r.joe.dw,4);assert.equal(r.goose.dw,3);assert.equal(r.rebels.dw,3);
 }
 if(s.picks[0]==='cmc'&&s.picks[3]==='booze')assert(s.outcomes.every(o=>o.champs.includes('cmc')));
}
assert.equal(branches,6976);
assert(all.some(s=>s.outcomes.some(o=>o.wildcard==='cmc')));
assert(all.some(s=>s.outcomes.some(o=>o.wildcard==='smooth')));
assert(all.some(s=>s.outcomes.some(o=>!o.seeds.includes('goose'))));
assert.equal(E.acyclic([['a','b'],['b','c'],['c','a']]),false);
assert.throws(()=>E.outcomes(d,[]),/12 games/);
// Each symbolic branch has a concrete, internally consistent points witness.
for(const s of all){for(const o of s.outcomes){
 const ids=d.teams.map(t=>t.id),ordered=[];
 while(ordered.length<ids.length){const id=ids.find(id=>!ordered.includes(id)&&o.edges.every(([a,b])=>b!==id||ordered.includes(a)));assert(id);ordered.push(id);}
 const points=Object.fromEntries(ordered.map((id,i)=>[id,300000-i*1000]));
 const actual=E.outcomes(d,s.picks,points);assert.equal(actual.length,1);assert.deepEqual(actual[0].seeds,o.seeds);
}}
console.log(`Passed: 4,096 result combinations, ${branches.toLocaleString()} points branches and ${branches.toLocaleString()} concrete points witnesses; all clinch and elimination invariants.`);
