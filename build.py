"""Build the local blog and GitHub profile with a single command."""
import html
import json
import os
import re
from pathlib import Path
from datetime import date
from urllib.parse import quote
from xml.etree import ElementTree as ET

from markdown_it import MarkdownIt
from pygments import highlight
from pygments.formatters import HtmlFormatter
from pygments.lexers import PythonLexer, MatlabLexer
import artwork
from content import GH, HOME, HOME_CHARTS, ARCHIVE, FEATURE_LIMIT
from catalog import load_projects
from github_sync import cached_projects

os.chdir(Path(__file__).resolve().parent)
PROJECTS = load_projects('projects', cached_projects())
out = Path('site')
out.mkdir(exist_ok=True)
artwork.generate()
escape = html.escape
def highlight_block(code, language, *args):
    lexers = {'matlab':MatlabLexer, 'python':PythonLexer}
    if language not in lexers:
        return ''
    return highlight(code, lexers[language](), HtmlFormatter(nowrap=True))

md = MarkdownIt('commonmark', {'html': False,'highlight':highlight_block}).enable('table')
icons = {
    'arrow':'M5 12h14m-6-6 6 6-6 6',
    'up':'M6 18 18 6M6 6h12v12',
    'back':'M19 12H5m6 6-6-6 6-6',
    'menu':'M3 7h18M3 17h18',
    'style':'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 2a10 10 0 0 1 0 20Z',
    'rss':'M4 4a16 16 0 0 1 16 16M4 10a10 10 0 0 1 10 10M6 18a1.2 1.2 0 1 0 0 .1',
    'github':'M9 22v-3.4c-3.4 1.1-4.4-1.4-4.4-1.4S4 15.8 3 15.8M15.4 22v-3.8a3.6 3.6 0 0 0-1-2.6c3.5-.4 7-1.8 7-7a5.4 5.4 0 0 0-1.5-3.8 5.1 5.1 0 0 0-.2-3.6S18.4.8 15.6 2.8a13 13 0 0 0-7.1 0C5.6.8 4.4 1.2 4.4 1.2a5.3 5.3 0 0 0-.3 3.6 5.6 5.6 0 0 0-1.4 3.8c0 5.2 3.4 6.6 6.9 7A3 3 0 0 0 9 18.6'
}
def icon(name, size=17):
    return f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{icons[name]}"/></svg>'

def link(url, text, external=False):
    return f'<a href="{escape(url)}">{text}{icon("up",14) if external else ""}</a>'

themes = '''<div id="themes" hidden><span>外观</span>
    <button data-color="paper"><i></i>纸白</button><button data-color="night"><i></i>夜色</button>
    <button data-color="pine"><i></i>松绿</button><button data-color="auto"><i></i>跟随系统</button>
    <label><input id="serif" type="checkbox">正文用宋体</label></div>'''
toggle = f'<button id="toggle" aria-label="切换外观" title="切换外观" aria-expanded="false" aria-controls="themes">{icon("style",20)}</button>'
mark = f'<svg width="54" height="34" viewBox="0 0 62 38" aria-hidden="true">{artwork.MARK}</svg>'
panorama = '<span class="land"><img src="assets/day.svg" alt=""><img src="assets/night.svg" alt=""></span>'

def page(slug, title, body, active='', extras=''):
    nav = ''.join(f'<a href="{dest}.html"'+(' aria-current="page"' if dest==active else '')+f'>{label}</a>'
                  for dest,label in [('notes','文章'),('projects','项目'),('lab','实验室'),('about','关于')])
    head = f'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(title)}</title>
    <link rel="icon" href="assets/mark.svg"><link rel="alternate" href="feed.xml" type="application/rss+xml" title="Wenxing Lin">
    <script src="site.js"></script><link rel="stylesheet" href="style.css">{extras}</head>'''
    page_html = f'''{head}<body id="top"><header><a class="logo" aria-label="Wenxing Lin 首页" href="index.html">{mark}</a>
    <nav>{nav}</nav><aside>{toggle}{themes}</aside></header>
    <main class="{slug}">{body}</main>
    <footer><span>© Wenxing Lin</span><a href="{GH}">GitHub {icon("up",14)}</a><a href="feed.xml">RSS {icon("rss",14)}</a></footer>
    </body></html>'''
    (out/(slug+'.html')).write_text(page_html,encoding='utf8')

def section(title, dest, text):
    return f'<div class="heading"><h2>{title}</h2>{link(dest,text+icon("arrow"))}</div>'

notes=[]
feed=ET.Element('rss',version='2.0')
channel=ET.SubElement(feed,'channel')
for k,v in [('title','Wenxing Lin'),('link',HOME),('description','Wenxing Lin 的开发与研究手记')]:
    ET.SubElement(channel,k).text=v
for path in Path('posts').glob('*.md'):
    title,meta,content=path.read_text(encoding='utf-8-sig').strip().split('\n',2)
    day,tag,repo=meta.split(' | ')
    date.fromisoformat(day)
    if path.stem in {'index','about','lab','projects','notes','profile'} or not re.fullmatch('[a-z0-9-]+',path.stem):
        raise ValueError('请更换文章文件名 '+path.name)
    notes.append((day,path.stem,title.removeprefix('# '),tag,repo,content.strip()))
notes.sort(reverse=True,key=lambda p:(p[0],p[1]=='nioh3',p[1]))
rows=[]
front=[]
latest=[]
for day,slug,title,tag,repo,content in notes:
    extras=''
    if slug=='nioh3':
        snippet=("| 示例 | 第一段 | 第二段 | 第三段 | 总出手数 | 完整三连 |\n"
                 "| --- | --- | --- | --- | ---: | ---: |\n"
                 "| 一 | GAAAR | GAAAR | GAAAR | 9 | 3 |\n"
                 "| 二 | GAAR | GAAAAR | GAAAR | 9 | 1 |")
        portable = '# '+title+'\n\n'+content.replace('{{sequence}}',snippet)+'\n'
        Path('drafts').mkdir(exist_ok=True)
        Path('drafts/nioh3.md').write_text(portable,encoding='utf8')
    rendered=md.render(content)
    for name in ['circuit','padding','sequence']:
        if '{{'+name+'}}' in content:
            rendered=rendered.replace('<p>{{'+name+'}}</p>',f'<div id="{name}"></div>')
            if name=='sequence':
                extras+='<link rel="stylesheet" href="sequence.css">'
            extras+=f'<script defer src="{name}.js"></script>'
    for k,v in [('title',title),('link',HOME+slug+'.html'),('guid',HOME+slug+'.html'),('description',content.splitlines()[0])]:
        if k=='title': item=ET.SubElement(channel,'item')
        ET.SubElement(item,k).text=v
    date_text=day.replace('-','.')
    rows.append(f'<a class="note" href="{slug}.html"><span>{escape(title)}</span><em>{escape(tag)}</em><time datetime="{day}">{date_text}</time></a>')
    if slug not in ARCHIVE:
        latest.append(f'- [{title}]({HOME}{slug}.html)')
        front.append(f'<a class="front-entry" href="{slug}.html"><h3>{escape(title)}{icon("arrow",19)}</h3><p>{escape(content.splitlines()[0])}</p></a>')
    source_link=link(GH+"/"+repo,"项目仓库",True) if repo!='-' else link("about.html","关于作者")
    body=f'''<article><a class="back" href="notes.html">{icon("back")}文章</a>
        <h1>{escape(title)}</h1><div class="meta"><time datetime="{day}">{date_text}</time> · {escape(tag)}</div>
        <div class="prose">{rendered}</div><div class="after">{source_link}{link("notes.html","其他文章"+icon("arrow"))}</div></article>'''
    page(slug, title+' · Wenxing Lin',body,'notes',extras)
ET.ElementTree(feed).write(out/'feed.xml',encoding='utf-8',xml_declaration=True)

work=[]
project_list=[]
gh_projects=[]
models=[]
post_slugs={n[1] for n in notes}
for pr in PROJECTS:
    slug=pr['slug']
    name=escape(pr['name'])
    code=pr['url']
    badge=f'<img src="assets/{pr["icon"]}.svg" width="38" height="38" alt="">'
    if pr['status']=='featured' and len(work)<FEATURE_LIMIT:
        work.append(f'''<a class="project" href="projects.html#{slug}">{badge}
            <b>{name}</b><span>{escape(pr['summary'])}</span><em>{escape(pr['tech'])}</em>{icon("arrow")}</a>''')
        dest=code or HOME+'projects.html#'+slug
        md_title=escape(pr['name']).replace('[','&#91;').replace(']','&#93;')
        gh_projects.append(f'<img src="assets/{pr["icon"]}.svg" width="21" height="21" align="absmiddle" alt=""> <strong><a href="{escape(dest)}">{md_title}</a></strong> · {escape(pr["summary"]).replace("[","&#91;").replace("]","&#93;")}')
    title=link(code,name,True) if code else name
    refs=''.join(link(dest,escape(label),True) for label,dest in pr['refs'].items())
    if pr['post'] in post_slugs:
        refs+=link(pr['post']+'.html','读笔记'+icon('arrow',15))
    if pr.get('model'):
        models.append(dict(pr['model'],slug=slug))
        refs+=link('lab.html#model-'+slug,'模型结构图'+icon('arrow',15))
    project_list.append(f'''<section class="entry" id="{slug}">{badge}<div>
        <h2>{title}</h2><p>{escape(pr["details"] or pr["summary"])}</p><div class="refs">{refs}</div></div></section>''')
hero=f'''<section class="intro"><h1>Wenxing Lin</h1>
    <p>平时写代码，做计算机视觉和嵌入式开发。<br>最近在研究动作游戏里的连招和输入时机。</p>
    <div class="social">{link(GH,icon("github",18)+"GitHub")}{link("feed.xml",icon("rss",17)+"RSS")}</div>
    <a class="land-link" href="lab.html#wave" aria-label="进入波面实验" title="波面实验">{panorama}</a></section>'''
featured = section('精选项目','projects.html','全部项目')+''.join(work) if work else ''
recent = section('最近在写','notes.html','全部文章')+''.join(front[:3]) if front else ''
page('index','Wenxing Lin',hero+featured+recent)
page('notes','文章 · Wenxing Lin','<h1>文章</h1><div class="note-list">'+''.join(rows)+'</div>','notes')
page('projects','项目 · Wenxing Lin','<h1>项目</h1>'+''.join(project_list)+link(GH+'?tab=repositories','所有公开仓库',True),'projects')
model_data=json.dumps(models,ensure_ascii=False).replace('<',r'\u003c')
lab=f'<h1>实验室</h1><script id="models" type="application/json">{model_data}</script><div id="instrument"></div>'
page('lab','实验室 · Wenxing Lin',lab+'''
    <p class="lab-link">另一个交互实验　<a href="phase.html#circuit">三状态电路的相轨迹 →</a></p>''' if any(p[1]=='phase' for p in notes)
    else lab,'lab',
    '<link rel="stylesheet" href="instrument.css"><link rel="stylesheet" href="framework.css"><script defer src="framework.js"></script><script defer src="instrument.js"></script>')
page('about','关于 · Wenxing Lin',f'''<article><h1>关于我</h1><div class="prose">
    <p>你好，我是 Wenxing Lin，在 GitHub 上用 {link(GH,'@wenxing-Lin')} 这个名字。</p>
    <p>我做计算机视觉和嵌入式开发，闲下来也研究动作游戏。最近在琢磨一件事，如果把一套连招慢放，手指按下按键、角色起手、招式命中之间，分别隔了多久？</p>
    <p>这里的{link("notes.html","文章")}记录这些小实验，{link("projects.html","项目页")}整理了对应脚本、图表和 Notebook。想直接动手，可以试试{link("lab.html","实验室")}里的模型结构图和数值实验。</p>
    <h2>常用工具</h2><p>Python、PyTorch、OpenCV 和 MATLAB。</p>
    </div></article>''','about')

# Build both the native Markdown and an offline approximation for review.
profile=Path('profile/template.md').read_text(encoding='utf8').replace('{{url}}',HOME)
profile=profile.replace('{{recent}}','### 最近在写' if latest else '')
profile=profile.replace('{{posts}}','\n'.join(latest[:3])).replace('{{work}}',('### 公开项目\n\n'+'\n\n'.join(gh_projects)) if gh_projects else '')
if HOME_CHARTS and any(note[1]=='phase' for note in notes):
    cards = ''.join(f'<a href="{HOME}phase.html?L={v}#circuit"><img src="assets/l{v}.svg" width="32%" alt="L = {float(v):.3f} 的二维相图"></a>' for v in ('0.035','0.050','0.060'))
    profile=profile.replace('{{charts}}',f'改变电感 L，观察[电路相图]({HOME}phase.html#circuit)的变化。\n\n<div>'+cards+'</div>')
else:
    profile=profile.replace('{{charts}}','')
profile=re.sub(r'\n{3,}','\n\n',profile)
Path('profile/README.md').write_text(profile,encoding='utf8')
preview=profile.replace(HOME+'"','index.html"').replace(HOME+')','index.html)').replace(HOME,'')
preview=preview.replace('"assets/','"../profile/assets/')
render=MarkdownIt('commonmark',{'html':True}).render(preview)
(out/'profile.html').write_text(f'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>wenxing-Lin / README.md · 本地预览</title><link rel="stylesheet" href="profile.css"></head>
<body><main><div class="repo"><strong>wenxing-Lin</strong> / README<span>.md</span>
<button type="button" aria-label="切换明暗预览"></button></div>{render}</main>
<script>
let night=matchMedia('(prefers-color-scheme:dark)').matches;
function display(){{
 document.body.classList.toggle('dark',night);
 document.querySelectorAll('source').forEach(source=>source.media=night?'all':'not all');
 document.querySelector('button').textContent=night?'浅色预览':'深色预览';
}}
document.querySelector('button').onclick=()=>{{night=!night;display()}};
display();
</script></body></html>''',encoding='utf8')
print('Built',len(notes),'articles and',len(project_list),'projects.')
