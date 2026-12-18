import {readFileSync as read, writeFileSync as write, readdirSync, existsSync, unlinkSync, mkdtempSync, rmSync, mkdirSync, copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const today = new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
const json = p => JSON.parse(read(p,'utf8'));
const fmt = x => JSON.stringify(x,null,2)+'\n';
const cp='data/claims.json', qp='data/collection-queue.json', ip='index.html', dir='data/incoming';
const validate = cwd => execFileSync(process.execPath,[resolve('scripts/validate-claims.mjs')],{cwd,stdio:'inherit'});
const clean = s => s.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim();
const date = d => typeof d==='string' && /^\d{4}-\d\d-\d\d$/.test(d) && new Date(d).toISOString().slice(0,10)===d && d<=today;
const link = s => typeof s==='string' && new URL(s).protocol==='https:';
const text = s => typeof s==='string' && s.trim().length>0;
const key = c => JSON.stringify([c.personId,c.date,c.source,clean(c.claim)]);
validate('.');
function publish(path) {
  const bundle=json(cp), q=json(qp), rows=bundle.claims, batch=json(path);
  const additions=batch.additions??[], reviews=batch.reviews??[];
  assert(Array.isArray(additions)&&Array.isArray(reviews)&&additions.length+reviews.length>0,'lot vide');
  const ids=new Set(), revised=new Set();
  for (const input of additions) {
    const {id,personId,source,claim,sourceAudit:a}=input;
    assert(/^[a-z0-9][a-z0-9-]{2,100}$/.test(id)&&text(personId)&&text(input.theme)&&text(input.context)&&text(claim));
    assert(input.status==='attente'&&a?.independentEvidenceVerified===false&&a.conflictingSources?.length===0);
    assert(date(input.date)&&date(a.checkedAt)&&(!input.publicationDate||date(input.publicationDate)));
    assert(link(source)&&a.originalUrl===source&&a.wordingDisputed===false);
    assert(!ids.has(id),'identifiant en double');
    ids.add(id);
    const current=rows.find(c=>c.id===id);
    if(current){assert(key(current)===key(input),'collision d’identifiant');continue}
    assert(!rows.some(c=>key(c)===key(input)),'affirmation en double');
    const c={id,personId,date:input.date,publicationDate:input.publicationDate??null,theme:input.theme,
      claim,rawQuote:input.rawQuote||'',context:input.context,source,status:'attente',
      explanation:'Attribution documentée. La vérification indépendante du fond reste à faire.',
      evidence:'',evidenceLinks:[],reviewer:'Analyse documentaire préliminaire',reviewedAt:null,
      createdAt:today,history:[{at:today,action:'Attribution documentée. En attente de vérification.'}],sourceAudit:a};
    rows.push(c);
    let item=q.items.find(x=>x.url===source&&x.personId===personId);
    if(!item){
      item={personId,url:source,sourceType:a.sourceType,firstSeen:today,publicationDate:c.publicationDate,
        declarationDate:input.declarationDate??null,claimIds:[],access:'Source consultée'};
      q.items.push(item);
    }
    item.lastChecked=today;
    item.status='integre';
    item.reason='Fiches liées au document. Extraction non exhaustive, voir chaque fiche pour son statut.';
    item.claimIds=[...new Set([...(item.claimIds||[]),id])];
    q.updatedAt=today;
  }
  for(const r of reviews){
    const c=rows.find(x=>x.id===r.id);
    assert(c&&c.claim===r.claim&&c.source===r.source&&c.sourceAudit,'cible absente ou modifiée');
    assert(!revised.has(r.id)&&['confirme','nuance','contredit','indetermine'].includes(r.status));
    revised.add(r.id);
    assert(date(r.checkedAt)&&text(r.explanation)&&r.explanation.length>=35);
    assert(Array.isArray(r.evidenceLinks)&&r.evidenceLinks.length&&r.evidenceLinks.every(u=>link(u)&&u!==c.source));
    assert(text(r.method)&&r.method.length>=40&&r.independentEvidenceVerified===true);
    if(c.status!=='attente'){
      assert(c.status===r.status&&c.explanation===r.explanation&&JSON.stringify(c.evidenceLinks)===JSON.stringify(r.evidenceLinks),'verdict déjà modifié');
      continue;
    }
    Object.assign(c,{status:r.status,explanation:r.explanation,evidence:r.evidenceLinks[0],evidenceLinks:r.evidenceLinks,reviewedAt:r.checkedAt});
    Object.assign(c.sourceAudit,{independentEvidenceVerified:true,verificationMethod:c.sourceAudit.verificationMethod+' '+r.method});
    c.history.push({at:today,action:'Vérification du fond documentée. Statut retenu : '+r.status+'.'});
  }
  if(JSON.stringify(rows)!==JSON.stringify(json(cp).claims)){
    bundle.snapshotDate=today;
    bundle.lastUpdateDescription='Mise à jour des fiches et de leur historique le '+today+'.';
    const seed=JSON.stringify(rows).replaceAll('<','\\u003c');
    const label=new Date(today+'T12:00Z').toLocaleDateString('fr-FR',{dateStyle:'long',timeZone:'Europe/Paris'});
    const html=read(ip,'utf8').replace(/const SEED=\[[^\n]*\];/,()=> 'const SEED='+seed+';')
      .replace(/<time id="corpusDate"[^>]*>[^<]*<\/time>/,()=>'<time id="corpusDate" datetime="'+today+'">'+label+'</time>');
    const tmp=mkdtempSync(join(tmpdir(),'corpus-'));
    try{
      mkdirSync(join(tmp,'data'));
      for(const f of ['data/legacy-claim-ids.json','data/people.json'])copyFileSync(f,join(tmp,f));
      write(join(tmp,cp),fmt(bundle));write(join(tmp,ip),html);
      validate(tmp);
      write(cp,fmt(bundle));write(ip,html);write(qp,fmt(q));
    }finally{rmSync(tmp,{recursive:true,force:true})}
  }
  unlinkSync(path);
}
for(const name of (existsSync(dir)?readdirSync(dir):[]).sort()){
  if(!name.endsWith('.json'))continue;
  try {publish(join(dir,name))}
  catch(e){console.error('Lot conservé pour correction',name,e.message);process.exitCode=1}
}
validate('.');
