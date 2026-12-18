import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=name=>JSON.parse(readFileSync('data/'+name+'.json','utf8'));
const {people}=read('people'),{claims}=read('claims'),journal=read('party-reviews');
const names=[...new Set(people.map(p=>p.party).filter(n=>n&&!/^(Non précisé|Sans étiquette|Ancien )/.test(n)))];
const now=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
for(const r of journal){
 assert(names.includes(r.party)&&new URL(r.url).protocol==='https:'&&r.note);
 assert(/^\d{4}-\d\d-\d\d$/.test(r.checkedAt)&&r.checkedAt<=now&&new Date(r.checkedAt).toISOString().startsWith(r.checkedAt));
 assert(['integre','a_revoir','sans_fiche','bloque'].includes(r.result));
 assert(Array.isArray(r.claimIds)&&(r.result==='integre')===(r.claimIds.length>0));
 for(const id of r.claimIds)assert(claims.some(c=>c.id===id&&people.find(p=>p.id===c.personId)?.party===r.party));
}
const rows=names.map(party=>{
 const authors=people.filter(p=>p.party===party).map(p=>p.id);
 const group=claims.filter(c=>authors.includes(c.personId));
 const log=journal.filter(r=>r.party===party);
 const distinct=items=>new Set(items.map(r=>r.url)).size;
 const pending=group.filter(c=>c.status==='attente').sort((a,b)=>a.date.localeCompare(b.date));
 return {party,lastAttempt:log.map(r=>r.checkedAt).sort().at(-1)||'',documentsRead:distinct(log.filter(r=>r.result!=='bloque')),blockedAttempts:log.filter(r=>r.result==='bloque').length,claims:group.length,pending:pending.length,oldestPending:pending[0]?.id||null};
});
rows.sort((a,b)=>a.lastAttempt.localeCompare(b.lastAttempt)||a.claims-b.claims||a.party.localeCompare(b.party,'fr'));
console.log(JSON.stringify(rows,null,2));
