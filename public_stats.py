"""Fetch only public data. Produce two local, theme-aware profile graphics."""
from collections import Counter
from html import escape
from pathlib import Path
from github_sync import _fetch, _store

def draw(repos,counts,dark=False):
    fg,sub,divider=('#edf3f7','#adbaca','#34414e') if dark else ('#192735','#536271','#d5dee3')
    colors=['#e77843','#4883b1','#42a18c','#b59663']
    star_count=sum(r['stargazers_count'] for r in repos)
    forks=sum(r['fork'] for r in repos)
    labels=sorted(counts.items(),key=lambda p:(-p[1],p[0]))
    if len(labels)>4:
        labels=labels[:3]+[('Other',sum(v for _,v in labels[3:]))]
    total=sum(counts.values()) or 1
    data=[]
    def text(x,y,s,size=15,color=sub,weight=400):
        data.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" font-weight="{weight}">{escape(str(s))}</text>')
    data.append(f'<path d="M0 3H864M0 157H864M365 27V132" fill="none" stroke="{divider}"/>')
    data.append('<path d="M23 31l3.4 7 7.6 1.1-5.5 5.4 1.3 7.5-6.8-3.6-6.8 3.6 1.3-7.5-5.5-5.4 7.6-1.1Z" fill="#ecad42"/>')
    text(43,48,'Stars',19,fg,600)
    text(14,97,star_count,42,fg,600)
    text(15,128,'含 Fork 仓库',15)
    data.append(f'<g stroke="{sub}" stroke-width="1.8" fill="none" stroke-linecap="round"><path d="M171 49V34q0-2 2-2h14v16h-14a2 2 0 0 0 0 4h14M176 36h6"/></g>')
    text(198,48,'公开仓库',18,fg,600)
    text(169,97,len(repos),42,fg,600)
    text(170,128,f'{len(repos)-forks} 非 Fork  ·  {forks} Fork',15)
    text(400,47,'主语言分布',18,fg,600)
    text(548,47,'非 Fork · 按有主语言的仓库数统计',15)
    x=400
    for i,(language,n) in enumerate(labels):
        w=(445-3*(len(labels)-1))*n/total
        data.append(f'<rect x="{x:.2f}" y="63" width="{w:.2f}" height="10" rx="2" fill="{colors[i]}"/>')
        x+=w+3
        lx=400+(i%2)*245
        ly=104+int(i/2)*27
        data.append(f'<circle cx="{lx+5}" cy="{ly-5}" r="5" fill="{colors[i]}"/>')
        text(lx+18,ly,language[:17],15,fg,500)
        text(lx+(166 if not i%2 else 148),ly,('<0.1%' if n/total<.001 else f'{100*n/total:.1f}%'),15)
    if not labels:
        text(400,103,'暂无可用语言数据')
    return '<svg xmlns="http://www.w3.org/2000/svg" width="864" height="160" viewBox="0 0 864 160" font-family="Segoe UI,Arial,Microsoft YaHei,sans-serif">'+''.join(data)+'</svg>'

def refresh():
    repos=[]
    selected=_fetch(repos)
    if not repos:
        raise ValueError('Empty GitHub response')
    counts=Counter(r['language'] for r in repos if not r['fork'] and r.get('language'))
    target=Path('profile/assets')
    target.mkdir(parents=True,exist_ok=True)
    for name in ('day','night'):
        (target/f'stats-{name}.svg').write_text(draw(repos,counts,name=='night'),encoding='utf8')
    _store(selected)
    print('Public repositories:',len(repos),'Showcase:',len(selected),'Stars:',sum(r['stargazers_count'] for r in repos))
    print('Languages:',dict(counts))

if __name__=='__main__':
    refresh()
