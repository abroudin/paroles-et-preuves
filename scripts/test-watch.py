import runpy
from pathlib import Path
m = runpy.run_path(str(Path(__file__).with_name('collect-watch.py')))
a,b = 'https://example.org/', 'https://example.org/2'
links = m['parse'](a,b'<a href="/news/2026/12/18?a=1"><a href="/news/2026/12/18#b"><a href="https://elsewhere.org/news/2026/12/18">')
assert links == ['https://example.org/news/2026/12/18']
feed = 'https://www.youtube.com/feeds/videos.xml?channel_id=UCtest'
assert m['parse'](feed,b'<feed xmlns:yt="urn:yt"><yt:channelId>UCtest</yt:channelId><entry><yt:videoId>abcdefghijk</yt:videoId></entry></feed>') == ['https://www.youtube.com/watch?v=abcdefghijk']
s = {}
for date in ['1','2']:
    assert m['collect'](s,[a,b],date,lambda u: (links,None) if u==a else ([], 'HTTPError403')) == 1
assert not m['collect'](s,[a,b],'3',lambda u:([],'TimeoutError'))
assert len(s['links']) == 1 and s['links'][links[0]]['firstSeen']=='1'
assert s['sources'][a]['lastSuccess']=='2' and 'lastSuccess' not in s['sources'][b]
assert m['collect'](s,[a,b],'4',lambda u:(links,None)) == 2
assert s['sources'][b]['error'] is None
print('OK')
short = b'<feed xmlns:yt="urn:yt"><yt:channelId>test</yt:channelId><entry><yt:channelId>UCtest</yt:channelId><yt:videoId>abcdefghijk</yt:videoId></entry></feed>'
assert len(m['parse'](feed,short)) == 1
try:
    m['parse'](feed,short.replace(b'UCtest',b'UCother'))
except ValueError:
    pass
else:
    raise AssertionError('foreign channel accepted')
targets=set(m['sources']())
for domain,*_ in m['read']('party-sources').values():
    if domain:
        assert 'https://'+domain+'/' in targets
assert 'https://www2.assemblee-nationale.fr/instances/fiche/OMC_PO845407' in targets
