"""Opt-in public repository metadata for the static site. No credentials or uploads."""
import json
import os
import re
import sys
from datetime import date
from http.client import HTTPException
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlsplit
from urllib.request import Request, urlopen

OWNER = "wenxing-Lin"
API = f"https://api.github.com/users/{OWNER}/repos?type=owner&per_page=100"
WEB = f"https://github.com/{OWNER}/"
CACHE = Path(__file__).resolve().parent / ".cache" / "public-repos.json"
FIELDS = {"slug", "name", "url", "summary", "tech", "date", "status"}


def _validate(rows):
    if not isinstance(rows, list):
        raise ValueError("Invalid project list")
    seen = set()
    for row in rows:
        if not isinstance(row, dict) or set(row) != FIELDS:
            raise ValueError("Invalid project fields")
        if not all(isinstance(value, str) and value.strip() for value in row.values()):
            raise ValueError("Invalid project value")
        name, slug = row["name"], row["slug"]
        if not re.fullmatch(r"[A-Za-z0-9_.-]+", name) or name in (".", ".."):
            raise ValueError("Invalid repository name")
        if not re.fullmatch(r"gh-[1-9][0-9]*", slug) or slug in seen:
            raise ValueError("Invalid repository id")
        if row["url"] != WEB + name or row["status"] not in ("listed", "featured"):
            raise ValueError("Invalid repository URL or status")
        date.fromisoformat(row["date"])
        seen.add(slug)
    return rows


def cached_projects() -> list[dict]:
    """Read the last successful selection offline. A missing cache is normal."""
    try:
        return _validate(json.loads(CACHE.read_text(encoding="utf-8")))
    except FileNotFoundError:
        return []
    except (OSError, ValueError, RecursionError):
        print("无法读取 GitHub 缓存，本次只使用本地项目。", file=sys.stderr)
        return []


def _project(repo):
    if repo["owner"]["login"].casefold() != OWNER.casefold():
        return None
    if repo["private"] is not False or repo.get("visibility", "public") != "public":
        return None
    if repo["fork"] is not False or repo["archived"] is not False:
        return None
    topics = repo["topics"]
    if not isinstance(topics, list) or not all(isinstance(t, str) for t in topics):
        raise ValueError("Invalid GitHub topics")
    if "wenxing-featured" in topics:
        status = "featured"
    elif "wenxing-showcase" in topics:
        status = "listed"
    else:
        return None
    stamp = repo.get("pushed_at") or repo.get("updated_at") or repo["created_at"]
    return {
        "slug": f'gh-{repo["id"]}',
        "name": repo["name"],
        "url": WEB + repo["name"],
        "summary": " ".join((repo.get("description") or "").split()) or "查看仓库说明",
        "tech": (repo.get("language") or "").strip() or "GitHub",
        "date": date.fromisoformat(stamp[:10]).isoformat(),
        "status": status,
    }


def _fetch(public=None):
    selected = []
    page = 1
    while True:
        req = Request(f"{API}&page={page}", headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": "wenxing-lin-static-site",
            "X-GitHub-Api-Version": "2022-11-28",
        })
        if os.environ.get("ACTIONS_STATS_TOKEN"):
            req.add_unredirected_header("Authorization", "Bearer " + os.environ["ACTIONS_STATS_TOKEN"])
        with urlopen(req, timeout=10) as response:
            if response.status != 200:
                raise ValueError("Unexpected GitHub status")
            repos = json.load(response)
            links = response.headers.get("Link", "")
        if not isinstance(repos, list) or (page > 1 and not repos):
            raise ValueError("Incomplete GitHub page")
        for repo in repos:
            if (public is not None and repo["owner"]["login"].casefold() == OWNER.casefold()
                    and not repo["private"] and repo.get("visibility","public")=="public"):
                public.append(repo)
            project = _project(repo)
            if project is not None:
                selected.append(project)
        # Only read the page number. Never send a request to a URL supplied by Link.
        if not re.search(r'\brel\s*=\s*"?next\b', links, re.I):
            break
        match = re.search(r'<([^>]+)>\s*;\s*rel\s*=\s*"?next\b', links, re.I)
        if not match or not repos:
            raise ValueError("Invalid pagination link")
        params = parse_qs(urlsplit(match.group(1)).query)
        if params.get("page") != [str(page + 1)]:
            raise ValueError("Unexpected page number")
        page += 1
    return sorted(_validate(selected), key=lambda r: (r["date"], r["slug"]), reverse=True)


def _store(rows):
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=CACHE.parent, delete=False) as tmp:
        path = Path(tmp.name)
    try:
        path.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        os.replace(path, CACHE)
    finally:
        path.unlink(missing_ok=True)


def sync() -> bool:
    """Refresh the cache only after all pages have been received and validated."""
    try:
        rows = _fetch()
        _store(rows)
    except HTTPError as exc:
        reason = f"GitHub HTTP {exc.code}"
    except (HTTPException, OSError) as exc:
        reason = f"网络或文件读写错误（{type(exc).__name__}）"
    except (ValueError, KeyError, TypeError, AttributeError, RecursionError):
        reason = "GitHub 返回的项目数据或分页信息不完整"
    else:
        print(f"已同步 {len(rows)} 个带展示标签的公开仓库。")
        return True
    print(f"同步未完成，{reason}。已有缓存和本地项目保持不变。", file=sys.stderr)
    return False


if __name__ == "__main__":
    sys.exit(0 if sync() else 1)
