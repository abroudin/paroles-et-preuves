"""Cache source logos as inert PNG files. Only run when the source registry changes."""
import io, json, re, subprocess
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from concurrent.futures import ThreadPoolExecutor
import requests
from bs4 import BeautifulSoup
from PIL import Image

out=Path('assets/parties')
out.mkdir(parents=True,exist_ok=True)
manifest=out/'sources.json'
previous=json.loads(manifest.read_text()) if manifest.exists() else {}
registry=json.loads(Path('data/party-logos.json').read_text())
Image.MAX_IMAGE_PIXELS=25000000
def get(url):
    if not url.startswith('https://'): raise ValueError()
    with requests.get(url,timeout=10,stream=True,headers={'User-Agent':'ParolesPreuves/1.0 (+https://github.com/abroudin/paroles-et-preuves)'}) as r:
        r.raise_for_status()
        data=r.raw.read(5000000,decode_content=True)
        return r.url,data

def images(page,wiki):
    base,body=get(page)
    doc=BeautifulSoup(body,'html.parser')
    if wiki:
        nodes=doc.select('.infobox img, .infobox_v3 img, .infobox_v2 img, .infobox_v3 .entete img')[:3]
    else:
        nodes=doc.select('img,link[rel~="apple-touch-icon"],link[rel~="icon"]')
    options=[]
    for tag in nodes:
        src=tag.get('data-src') or tag.get('src') or tag.get('href') or ''
        url=urljoin(base,src)
        if not url.startswith('https://'): continue
        meta=(src+' '+str(tag.get('alt',''))+' '+str(tag.get('class',''))).lower()
        if wiki:
            if urlsplit(url).hostname!='upload.wikimedia.org' or not re.search('logo|logotype|embl[eè]me|convention',meta): continue
            if '/thumb/' in url: url=url.replace('/thumb/','/').rsplit('/',1)[0]
            options.append((0,url,'wikipedia'))
        elif tag.name=='img' and ('logo' in meta or tag.find_parent(class_=re.compile('logo',re.I))):
            if re.search('facebook|instagram|youtube|donation|linkedin|twitter|partenaire|mastodon|footer|tiktok|paypal',meta): continue
            options.append((1 if tag.find_parent('header') else 2,url,'site'))
        elif tag.name=='link':
            options.append((4 if 'apple-touch-icon' in tag['rel'] else 5,url,'icone'))
    return sorted(options,key=lambda o:o[0])

def download(item):
    key,entry=item
    target=out/(key+'.png')
    if entry:
        if target.exists() and previous.get(key) and previous[key]['source']==entry['source']:
            return key, previous[key]
        options=[(0,entry['source'],entry['type'],entry['page'])]
    else:
        options=[]
        for page,wiki in [('https://fr.wikipedia.org/wiki/La_Convention',True),('https://www.la-convention.fr/',False),('https://sengager.la-convention.fr/',False)]:
            try: options.extend((rank,url,kind,page) for rank,url,kind in images(page,wiki)[:4])
            except Exception: pass
    for _,url,kind,page in options:
        try:
            final,body=get(url)
            if b'<svg' in body[:2000]:
                if re.search(br'<!ENTITY|<!DOCTYPE[^>]*\[',body,re.I): continue
                body=subprocess.run(['rsvg-convert','-w','360','-h','360','-a'],input=body,capture_output=True,check=True,timeout=6).stdout
            im=Image.open(io.BytesIO(body)).convert('RGBA')
            if max(im.size)<24 or not im.getbbox():continue
            im.thumbnail((360,360),Image.Resampling.LANCZOS)
            im.save(target,'PNG')
            return key,{**(entry or {}),'source':url,'page':page,'type':kind,'width':im.width,'height':im.height}
        except Exception: continue
    return key,None
with ThreadPoolExecutor(4) as pool:
    entries=dict(pool.map(download,registry.items()))
manifest.write_text(json.dumps(entries,indent=2,ensure_ascii=False)+'\n')
print(sum(bool(v) for v in entries.values()),'/',len(entries))
