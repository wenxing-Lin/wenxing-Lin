"""Local records take priority over explicitly tagged public GitHub repositories."""
import json
import re
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit


def clean_url(url):
    if not url:
        return ''
    parsed = urlsplit(url)
    if parsed.scheme != 'https' or not parsed.hostname or parsed.username or re.search(r'[\s<>"()\\]',url):
        raise ValueError('链接需为完整的 https 网址')
    return url


def project_key(url):
    parts=urlsplit(url)
    if parts.hostname in ('github.com','www.github.com'):
        return 'github.com/'+'/'.join(parts.path.lower().strip('/').split('/')[:2]).removesuffix('.git')
    return url


def normalize(pr, slug):
    if not re.fullmatch('[a-z0-9][a-z0-9-]*',slug):
        raise ValueError('文件名请使用小写字母、数字和短横线')
    if pr['status'] not in ('listed','featured'):
        raise ValueError('status 只能是 draft、listed 或 featured')
    for key in ('name','summary','tech','details','date','post','url'):
        if not isinstance(pr.get(key,''),str):
            raise ValueError(f'{key} 需要填写文本')
        pr[key]=pr.get(key,'').strip()
    if not pr['name'] or not pr['summary']:
        raise ValueError('请填写 name 和 summary')
    if pr['date']:
        date.fromisoformat(pr['date'])
    clean_url(pr['url'])
    pr['slug']=slug
    pr['icon']=pr.get('icon','mark')
    if pr['icon'] not in ('vision','labels','phase','mark'):
        raise ValueError('未知的图标')
    refs=pr.setdefault('refs',{})
    if not isinstance(refs,dict) or not all(k and clean_url(v) for k,v in refs.items()):
        raise ValueError('refs 应为链接名和网址的对应表')
    if 'model' in pr:
        model=pr['model']
        if not isinstance(model,dict) or not model.get('title'):
            raise ValueError('请填写 model.title')
        model['source']=clean_url(model.get('source') or pr['url'])
        model['task']=model.get('task') or pr['name']
        if model['kind']=='resnet18':
            for key in ('input','classes'):
                if type(model.get(key))!=int or not 1<=model[key]<=100000:
                    raise ValueError(f'{key} 必须是正整数')
        elif model['kind']=='custom':
            if len(model.get('stages',[]))<2 or not all(
                all(isinstance(s.get(k),str) and s[k].strip() for k in ('name','shape','detail')) for s in model['stages']):
                raise ValueError('结构图至少需要两个阶段，每个阶段需要 name、shape、detail')
        else:
            raise ValueError('model.kind 请填写 custom 或 resnet18')
    return pr


def load_projects(folder, remote):
    rows=[]
    known={}
    for path in sorted(Path(folder).glob('*.json')):
        try:
            pr=json.loads(path.read_text(encoding='utf-8-sig'))
            if not isinstance(pr,dict):
                raise ValueError('需要一个项目对象')
            key=project_key(pr.get('url',''))
            if key:
                if key in known:
                    raise ValueError(f'同一仓库已由 {known[key]} 管理，请编辑已有项目')
                known[key]=path.name
            if pr.get('status','draft')=='draft':
                continue
            rows.append(normalize(pr,path.stem))
        except (KeyError, ValueError, TypeError, AttributeError) as e:
            raise ValueError(f'{path} — {e}') from e
    # A withdrawn manual entry must not return on the next GitHub Topics sync.
    blocked = {p.read_text(encoding="utf-8").strip() for p in
               (Path(folder) / ".withdrawn").glob("*.txt")}
    ids={pr['slug'] for pr in rows}
    for pr in remote:
        key=project_key(pr['url'])
        if pr['slug'] not in ids and key not in known and key not in blocked:
            rows.append(normalize(pr.copy(),pr['slug']))
    # Undated records retain the order of the existing project archive.
    legacy=['vision','phase','labels']
    rows.sort(key=lambda pr:(legacy.index(pr['slug']) if pr['slug'] in legacy else 3, pr['slug']))
    rows.sort(key=lambda pr:(pr['status']=='featured',pr['date']),reverse=True)
    return rows
