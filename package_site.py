"""Collect only public blog pages and the generated profile, with offline link checks."""
from html.parser import HTMLParser
from pathlib import Path
from shutil import copyfile
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree as ET
import json

from content import HOME, HOME_CHARTS

output=Path('dist')
output.mkdir(exist_ok=True)
pages={'index','notes','projects','lab','about'} | {p.stem for p in Path('posts').glob('*.md')}
published={name+'.html' for name in pages}
published.update(('feed.xml','style.css','site.js','instrument.css','instrument.js','framework.css',
                  'framework.js','circuit.js','padding.js','sequence.js','sequence.css'))
published.update('assets/'+name+'.svg' for name in ('day','night','mark','vision','phase','labels'))
for name in sorted(published):
    src=Path('site')/name
    dst=output/name
    dst.parent.mkdir(exist_ok=True,parents=True)
    if src.is_symlink() or not src.is_file():
        raise ValueError(name)
    copyfile(src,dst)
    if dst.suffix in ('.xml','.svg'):
        ET.parse(dst)
for p in output.rglob('*'):
    if p.is_file() and p.relative_to(output).as_posix() not in published:
        raise ValueError(f'Unexpected output file {p}. Use a fresh build directory.')

class Links(HTMLParser):
    def handle_starttag(self,tag,attrs):
        for key,val in attrs:
            if key not in ('href','src','srcset') or not val:
                continue
            url=urlsplit(val)
            if url.scheme in ('https','http'):
                if not val.startswith(HOME):
                    continue
                url=urlsplit(val[len(HOME):] or 'index.html')
            if url.scheme or url.netloc or (url.path and unquote(url.path) not in published):
                raise ValueError(f'Broken link {val} in {filename}')
for name in sorted(pages):
    filename=output/(name+'.html')
    Links().feed(filename.read_text(encoding='utf8'))

for p in Path('projects').glob('*.json'):
    if json.loads(p.read_text(encoding='utf-8-sig')).get('status') not in ('featured','listed'):
        raise ValueError('Keep unfinished projects outside the public repository')
root=Path('assets')
root.mkdir(exist_ok=True)
profile=Path('profile/README.md').read_text(encoding='utf8')
for name in ('day','night','stats-day','stats-night','mark','vision','labels','phase','l0.035','l0.050','l0.060'):
    relative='assets/'+name+'.svg'
    if relative in profile:
        ET.parse(Path('profile')/relative)
        copyfile(Path('profile')/relative,relative)
Path('README.md').write_text(profile,encoding='utf8')
print(len(published),'website files ready')
