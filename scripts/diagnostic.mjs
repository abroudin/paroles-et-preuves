import {readFileSync,readdirSync,existsSync} from 'node:fs';
const read=n=>JSON.parse(readFileSync('data/'+n+'.json','utf8'));
const date=d=>d.toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
const now=new Date(),day=date(now);
const {claims}=read('claims'), {items}=read('collection-queue');
const inbox=read('watch-inbox'), log=read('youtube-review-log');
const pending=claims.filter(c=>c.status==='attente'), added=claims.filter(c=>c.createdAt===day);
const lots=existsSync('data/incoming')?readdirSync('data/incoming').filter(n=>n.endsWith('.json')):[];
const videos=Object.keys(inbox.links).filter(u=>u.startsWith('https://www.youtube.com/watch?v='));
const known=new Set(log.entries.map(e=>e.videoId).filter(Boolean));
const report={
  jour:day, ajouts:added.length, personnes:new Set(added.map(c=>c.personId)).size,
  total:claims.length, aVerifier:pending.length, lotsEnAttente:lots,
  pistesOuvertes:items.filter(i=>['a_authentifier','a_verifier'].includes(i.status)).length,
  collecte:inbox.checkedAt, sourcesEnErreur:inbox.attempted-inbox.successful,
  videosSansIdDansJournal:videos.filter(v=>!known.has(new URL(v).searchParams.get('v'))).length
};
console.log(JSON.stringify(report,null,2));
if(!added.length)console.error('::error::Aucune fiche créée ce jour. Examiner les lots refusés, les pistes attribuables et la dernière exécution de la veille.');
if(lots.length)console.error('::error::Des lots ne sont pas publiés. Voir les erreurs de validation.');
const stale=!(Date.parse(inbox.checkedAt)>now.getTime()-86400000);
if(stale)console.error('::error::Collecte manquante ou ancienne de plus de 24 h.');
if(stale||!added.length||lots.length)process.exitCode=1;
