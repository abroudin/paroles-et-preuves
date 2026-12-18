"""Public link discovery only. No speaker attribution, transcripts or verdicts."""
import json, re, time, urllib.request, urllib.parse, xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

OUT = Path("data/watch-inbox.json")
def read(name):
    return json.loads(Path("data", name + ".json").read_text())

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
    def handle_starttag(self, tag, attrs):
        if tag == 'a' and (href := dict(attrs).get('href')):
            self.links.append(href)

def parse(url, body):
    if 'youtube.com/feeds/' in url:
        root = ET.fromstring(body)
        expected = url.split('=')[-1]
        def matches(value):
            return value.strip() in (expected, expected.removeprefix('UC'))
        entries = root.findall('{*}entry')
        root_id = root.findtext('{*}channelId') or ''
        # Some feeds omit the UC prefix at feed level. Check each entry too.
        if root_id and not matches(root_id):
            raise ValueError('unexpected channel')
        ids = []
        for entry in entries:
            cid = entry.findtext('{*}channelId') or root_id
            if not matches(cid):
                raise ValueError('unexpected video channel')
            ids.append(entry.findtext('{*}videoId'))
        return ['https://www.youtube.com/watch?v='+v for v in ids if v and re.fullmatch(r'[\w-]{11}', v)]
    parser = Links()
    parser.feed(body.decode('utf8', errors='replace'))
    links = []
    for raw in parser.links:
        u = urllib.parse.urlsplit(urllib.parse.urljoin(url, raw))
        if u.scheme != 'https' or u.netloc != urllib.parse.urlsplit(url).netloc:
            continue
        if len(u.path) < 10 or len(u.path) > 400 or re.search(r'\.(jpg|png|svg|zip|webp)$', u.path, re.I):
            continue
        link = u._replace(query='', fragment='').geturl()
        if link != url and link not in links:
            links.append(link)
    return links

def fetch(url):
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent':'ParolesEtPreuves/1.0 (+https://github.com/abroudin/paroles-et-preuves)'})
            with urllib.request.urlopen(req, timeout=10) as response:
                links = parse(url if 'youtube.com/feeds/' in url else response.geturl(), response.read(3000000))
            if links:
                return links, None
            error = 'no_links'
        except Exception as exc:
            error = type(exc).__name__ + str(getattr(exc,'code',''))
            if getattr(exc,'code',0) in (401,403,404,410):
                break
        if attempt < 2:
            time.sleep(2**attempt)
    return [], error

def sources():
    targets = {s['url'] for p in read('people')['people'] for s in p.get('officialSources',[]) if s['url'].startswith('https://') and not s['url'].startswith('https://x.com/')}
    targets.update('https://'+v[0]+'/' for v in read('party-sources').values() if v[0])
    targets.add('https://www2.assemblee-nationale.fr/instances/fiche/OMC_PO845407')
    for c in read('youtube-channels')['channels']:
        match = re.fullmatch(r'https://www.youtube.com/channel/(UC[\w-]{22})',c['url'])
        if match:
            targets.add('https://www.youtube.com/feeds/videos.xml?channel_id='+match[1])
    return sorted(targets)

def collect(state, targets, now, get=fetch):
    state['checkedAt'] = now
    entries = state.setdefault('links', {})
    checks = state.setdefault('sources', {})
    good = 0
    with ThreadPoolExecutor(5) as pool:
        for url,(links,error) in zip(targets,pool.map(get,targets)):
            check = checks.setdefault(url,{})
            check.update(attempt=now, error=error, count=len(links))
            if error:
                continue
            good += 1
            check['lastSuccess'] = now
            for link in links:
                entries.setdefault(link,dict(firstSeen=now,source=url))
    state['successful'] = good
    state['attempted'] = len(targets)
    return good

if __name__ == '__main__':
    state = json.loads(OUT.read_text()) if OUT.exists() else {}
    ok = collect(state,sources(),datetime.now(timezone.utc).isoformat(timespec='seconds'))
    tmp = OUT.with_suffix('.tmp')
    tmp.write_text(json.dumps(state,ensure_ascii=False,indent=2)+'\n')
    tmp.replace(OUT)
    print(f"{ok}/{state['attempted']} sources accessibles, {len(state['links'])} liens cumulés")
    if ok < state['attempted']:
        print('::warning::Couverture incomplète. Voir data/watch-inbox.json')
    if not ok:
        raise SystemExit(1)
