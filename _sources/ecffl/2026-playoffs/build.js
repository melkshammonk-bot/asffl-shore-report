/* Build with Node.js; no package installation or network access required. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),E=require('./engine'),data=require('./data.json'),content=require('./content.json');
const dir=__dirname,rows=E.standings(data),read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const streak=id=>{const r=rows[id].results;let n=0;for(let i=r.length-1;i>=0&&r[i]===r.at(-1);i--)n++;return r.at(-1)+n;};
const fmt=n=>(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const cards=content.cards.map(c=>`<article class="card" id="team-${c.id}"><div class="top"><span class="team">${rows[c.id].name}</span><span class="record">${rows[c.id].wins}–${rows[c.id].losses} · ${streak(c.id)}</span></div><span class="tag ${c.id==='rastas'?'in':''}">${c.status}</span><h3>${c.headline}</h3><p>${c.body}</p><ul>${c.paths.map(p=>`<li>${p}</li>`).join('')}</ul></article>`).join('\n');
const eliminated=content.eliminated.map(c=>`<article><h3>${rows[c.id].name} · ${rows[c.id].wins}–${rows[c.id].losses}</h3><p>${c.text}</p></article>`).join('\n');
const standings=['South','Central','North'].map(div=>`<tr class="division"><td colspan="6">${div}</td></tr>`+data.teams.filter(t=>t.division===div).sort((a,b)=>rows[b.id].wins-rows[a.id].wins).map(t=>{
 const r=rows[t.id];return `<tr><td>${t.name}</td><td class="mono">${r.wins}–${r.losses}</td><td class="mono">${r.dw}–${r.dl}</td><td class="mono">${fmt(r.points)}</td><td class="mono">${streak(t.id)}</td><td>${t.id==='rastas'?'South champion':content.cards.some(c=>c.id===t.id)?'Alive':'Eliminated'}</td></tr>`;
}).join('')).join('\n');
let html=read('page.html');const replacements={__LOGO__:'data:image/png;base64,'+fs.readFileSync(path.join(dir,'logo.png')).toString('base64'),__DATA__:JSON.stringify(data),__ENGINE__:read('engine.js'),__CARDS__:cards,__ELIMINATED__:eliminated,__STANDINGS__:standings};
for(const [a,b] of Object.entries(replacements))html=html.replace(a,()=>b);
if(/__(LOGO|DATA|ENGINE|CARDS|ELIMINATED|STANDINGS)__/.test(html))throw new Error('Unreplaced template token');
const publicDir=path.resolve(dir,'../../../ecffl/2026-playoffs');
fs.mkdirSync(publicDir,{recursive:true});
fs.writeFileSync(path.join(publicDir,'index.html'),html);
fs.copyFileSync(path.join(dir,'logo.png'),path.join(publicDir,'logo.png'));
const all=E.enumerate(data),csv=v=>'"'+String(v).replace(/"/g,'""')+'"';
const header=['Combination','Points branch',...data.remaining.map(g=>`W${g.week}: ${rows[g.a].name} vs ${rows[g.b].name}`),'Seed 1','Seed 2','Seed 3','Wildcard / seed 4','Required final-points inequalities'];
const lines=[header.map(csv).join(',')];
for(const s of all)for(const [i,o] of s.outcomes.entries())lines.push([s.mask+1,i+1,...s.picks.map(id=>rows[id].name),...o.seeds.map(id=>rows[id].name),[...new Set(o.edges.map(([a,b])=>`${rows[a].name} > ${rows[b].name}`))].join('; ')||'No points tiebreaker'].map(csv).join(','));
fs.writeFileSync(path.join(dir,'ECFFL_All_Scenarios.csv'),lines.join('\n')+'\n');
let md='# ECFFL 2026 playoff picture\n\nSnapshot entering Week 14. Records and points through Week 13 only.\n\nThree division champions receive seeds 1–3; the wildcard is always seed 4. Division champions are seeded by overall record, head-to-head, then final total points.\n\n';
md+='## Verified starting position\n\nOnly Flying Rastas have clinched a division and playoff berth. RUN CMC, Smooth Operators, WarGoose, East Carolina Rebels and Commando Joe remain alive. The other six teams are eliminated. The wildcard can finish with 9, 10 or 11 wins.\n\n';
md+='| Team | Division | Record | Division record | Points through W13 | Streak |\n| --- | --- | --- | --- | --- | --- |\n';
for(const t of data.teams){const r=rows[t.id];md+=`| ${t.name} | ${t.division} | ${r.wins}–${r.losses} | ${r.dw}–${r.dl} | ${fmt(r.points)} | ${streak(t.id)} |\n`;}
for(const c of content.cards){md+=`\n## ${rows[c.id].name}\n\n${c.headline}  ${c.body}\n\n`;md+=c.paths.map(p=>'- '+p).join('\n')+'\n';}
md+='\n## Nine-win wildcard\n\nThe only possible nine-win wildcard teams are East Carolina Rebels and Commando Joe. This requires Commando to beat the Rebels, BearDown to beat Commando, Goose to beat the Rebels, and the Central runner-up to finish with no more than nine wins. If Smooth is the Central runner-up at nine wins, Rebels win the three-team head-to-head tiebreaker (Rebels 2–1, Smooth 1–1, Commando 1–2). If the runner-up is CMC at nine or Smooth at eight, Rebels and Commando split head-to-head and final points decide the wildcard.\n';
md+='\n## Eliminated teams\n\n'+content.eliminated.map(c=>`- **${rows[c.id].name}:** ${c.text}`).join('\n')+'\n';
md+='\n## Method and limitations\n\nAll 78 completed games were parsed from Kyle’s ECFFL notes. The 12 remaining games produce 4,096 win/loss combinations. Final points are unresolved variables, not extrapolations from current totals. Each points decision branches into every possible winner, with consistent point-order constraints carried into later decisions. A three-team head-to-head reduction restarts head-to-head among the remaining tied teams. The complete CSV contains 6,976 rows because some result combinations have multiple possible seedings depending on final points. These are possible outcomes, not weighted probabilities.\n\nFinal exact points ties are outside scope. Projected points are optional hypothetical full-season totals. The snapshot does not update from a live league service.\n\nThe supplied standings included partial Week 14 points for Chubble, BOOZEHOUNDS and Rebels. Those points were removed by reconstructing totals from Weeks 1–13. Correct totals: Chubble 1,206.95; BOOZEHOUNDS 1,020.15; Rebels 1,500.45.\n';
fs.writeFileSync(path.join(dir,'ECFFL_Playoff_Scenarios.md'),md);
console.log('Built standalone HTML, scenario report and full scenario CSV.');
