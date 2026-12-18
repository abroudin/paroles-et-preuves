import {mkdtempSync,cpSync,writeFileSync,readFileSync,rmSync,mkdirSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
const d=mkdtempSync(join(tmpdir(),'test-publication-'));
try{
  for(const name of ['scripts','index.html','data'])cpSync(name,join(d,name),{recursive:true});
  const dir=join(d,'data/incoming');
  rmSync(dir,{recursive:true,force:true});mkdirSync(dir);
  const state=()=>JSON.parse(readFileSync(join(d,'data/claims.json')));
  const run=()=>execFileSync(process.execPath,['scripts/publish.mjs'],{cwd:d,stdio:'pipe'});
  const put=(n,c)=>writeFileSync(join(dir,n+'.json'),JSON.stringify({additions:[c]}));
  const before=state(), sample=before.claims.find(c=>c.sourceAudit?.sourceType==='official_transcript');
  const c={...sample,id:'test-only',claim:'Essai isolé de publication </script> $&.',status:'attente',sourceAudit:{...sample.sourceAudit,independentEvidenceVerified:false}};
  put('a',{...c,id:'bad',sourceAudit:null});
  put('b',c);
  assert.throws(run);
  assert(existsSync(join(dir,'a.json'))&&!existsSync(join(dir,'b.json')));
  assert.equal(state().claims.length,before.claims.length+1);
  assert(!readFileSync(join(d,'index.html'),'utf8').includes(c.claim));
  rmSync(join(dir,'a.json'));
  put('c',c);run();assert.equal(state().claims.length,before.claims.length+1);
  put('d',{...c,id:'other'});assert.throws(run);
  rmSync(join(dir,'d.json'));
  put('e',{...c,id:'new-test',claim:'Autre fiche de contrôle',status:'confirme'});assert.throws(run);
  assert.equal(state().claims.length,before.claims.length+1);
  console.log('OK : isolation, reprise, doublons, HTML, refus du verdict direct');
}finally{rmSync(d,{recursive:true,force:true})}
