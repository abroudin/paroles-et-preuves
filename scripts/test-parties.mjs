import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const script=readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0];
const sandbox={assert,structuredClone,URL,URLSearchParams,window:{addEventListener(){}},document:{addEventListener(){}}};
runInNewContext(script.split('\nrender();')[0]+`
assert.equal(new Set(parties.map(x=>x.id)).size,parties.length);
assert(parties.every(g=>g.id&&g.authors.length));
assert(parties.every(g=>!g.authors.some(p=>p.candidacy==='institution')));
assert(partyView().includes('?party=lfi'));
assert.equal((partyView().match(/class="party-logo/g)||[]).length,parties.length);
assert(parties.every(g=>partyBrand(g).includes(partyMarks[g.id]?'assets/parties/'+g.id+'.png':'Initiales')));
partyQuery='bompard';
assert.equal((partyView().match(/class="party-card"/g)||[]).length,1);
for(const g of parties){
  partyId=g.id;authorFilter='all';stateFilter='all';
  const count=()=> (partyView().match(/class="claim-card"/g)||[]).length;
  assert.equal(count(),g.claims.length,g.name);
  for(const a of g.authors){
    authorFilter=a.id;assert.equal(count(),nPerson(a.id));
  }
  authorFilter='all';
  for(const state of Object.keys(STATUSES)){
    stateFilter=state;assert.equal(count(),g.claims.filter(c=>c.status===state).length);
  }
}
filterScope='candidats';
assert(!claims().includes('data-open="2026-manuel-bompard-arcom"'));
assert(!overview().includes('data-open="2026-collectif-lfi-accord"')||data.claims.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4).some(c=>c.id==='2026-collectif-lfi-accord'));
console.log(parties.length,parties.filter(g=>g.claims.length).length,parties.reduce((n,g)=>n+g.claims.length,0));
`,{...sandbox,console});
