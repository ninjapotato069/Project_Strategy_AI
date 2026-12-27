#!/usr/bin/env python3
"""Refresh headlines, the buzz radar and the current drop.

Runs four times a day in GitHub Actions (see .github/workflows/refresh.yml).
Standard library only. Every source is optional: if one fails, the rest still publish.

  python3 scripts/refresh.py                              # live
  python3 scripts/refresh.py --fixtures tests/fixtures    # offline, for tests

Optional: set ANTHROPIC_API_KEY (repo secret) to auto-define new buzzwords with Claude.
"""
from __future__ import annotations

import argparse
import datetime as dt
import email.utils
import gzip
import hashlib
import html
import json
import math
import os
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
UA = "ProjectStrategyAI/1.0 (+https://github.com/ninjapotato069/Project_Strategy_AI)"
SLOTS = ["Morning drop", "Midday drop", "Evening drop", "Night drop"]

# (name, url, weight, every item is AI-related?)
RSS = [
    ("OpenAI", "https://openai.com/news/rss.xml", 1.3, True),
    ("Google DeepMind", "https://deepmind.google/blog/rss.xml", 1.2, True),
    ("Google Research", "https://research.google/blog/rss/", 1.0, False),
    ("Hugging Face", "https://huggingface.co/blog/feed.xml", 1.0, True),
    ("Simon Willison", "https://simonwillison.net/atom/everything/", 1.1, False),
    ("MIT Technology Review", "https://www.technologyreview.com/topic/artificial-intelligence/feed", 1.1, False),
    ("The Verge", "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", 1.0, True),
    ("TechCrunch", "https://techcrunch.com/category/artificial-intelligence/feed/", 1.0, True),
    ("Latent Space", "https://www.latent.space/feed", 1.0, True),
    ("Import AI", "https://jack-clark.net/feed/", 1.0, True),
    ("Interconnects", "https://www.interconnects.ai/feed", 1.0, True),
    ("Ahead of AI", "https://magazine.sebastianraschka.com/feed", 0.9, True),
    ("NVIDIA", "https://blogs.nvidia.com/feed/", 0.8, False),
    ("AWS Machine Learning", "https://aws.amazon.com/blogs/machine-learning/feed/", 0.7, True),
    ("Analytics India Magazine", "https://analyticsindiamag.com/feed/", 0.8, False),
]
# business, strategy and India: a lane of its own, so it isn't crowded out by AI stories. (name, url, weight)
BIZ_RSS = [
    ("Economic Times Industry", "https://economictimes.indiatimes.com/industry/rssfeeds/13352306.cms", 1.0),
    ("Economic Times Tech", "https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms", 0.9),
    ("ET BFSI", "https://bfsi.economictimes.indiatimes.com/rss/topstories", 1.0),
    ("Mint Companies", "https://www.livemint.com/rss/companies", 1.0),
    ("Mint Industry", "https://www.livemint.com/rss/industry", 1.0),
    ("The Hindu BusinessLine", "https://www.thehindubusinessline.com/companies/feeder/default.rss", 0.9),
    ("Inc42", "https://inc42.com/feed/", 0.8),
    ("Harvard Business Review", "http://feeds.harvardbusiness.org/harvardbusiness/", 1.2),
    ("MIT Sloan Management Review", "https://sloanreview.mit.edu/feed/", 1.2),
    ("McKinsey", "https://www.mckinsey.com/insights/rss", 1.2),
    ("Knowledge at Wharton", "https://knowledge.wharton.upenn.edu/feed/", 1.0),
    ("SaaStr", "https://www.saastr.com/feed/", 0.9),
]
HN_QUERIES = ["AI", "LLM", "AI agent", "OpenAI", "Anthropic", "Claude", "Gemini", "GPT", "DeepSeek", "Qwen", "MCP"]
HF_URL = "https://huggingface.co/api/daily_papers?limit=40"

AI_CASE = re.compile(r"\b(AI|AGI|LLMs?|GPUs?|RAG|MCP|GPT[-\w.]*|ChatGPT|OpenAI|DeepMind|Nvidia|NVIDIA)\b")
AI_WORDS = re.compile(
    r"\b((?:claude|gemini|gemma|llama|qwen|deepseek|mistral|grok|kimi|phi)\w*|copilot|anthropic|hugging ?face|machine learning|"
    r"deep learning|neural net\w*|transformers?|chatbots?|agentic|ai agents?|inference|diffusion model\w*|"
    r"multimodal|reasoning models?|embeddings?|fine-?tun\w*|prompt\w*|vibe coding|coding agents?|"
    r"language models?|foundation models?|artificial intelligence|superintelligence|robotics)\b",
    re.I,
)
MODEL_RE = re.compile(
    r"\b(GPT-\d[\w.]*(?:\s(?:mini|nano|pro|Turbo|Codex))?|Claude(?:\s(?:Opus|Sonnet|Haiku|Fable|Mythos))?(?:\s\d(?:\.\d)?)?|"
    r"Gemini(?:\s\d(?:\.\d)?)?(?:\s(?:Pro|Flash|Ultra|Nano|Live|Deep Think))?|Gemma\s?\d[\w]*|Llama\s?\d[\w.]*|"
    r"Qwen\s?\d[\w.\-]*|DeepSeek[-\s]?[VvRr]\d[\w.]*|Mistral\s(?:Large|Medium|Small)(?:\s\d[\w.]*)?|Grok[-\s]?\d[\w.]*|"
    r"Kimi[-\s]?K\d[\w.]*|GLM-?\d[\w.]*|MiniMax[-\s]?M\d[\w.]*|Phi-\d[\w.]*|Sora\s?\d|Veo\s?\d[\w.]*|Amazon Ergo(?:\s\d(?:\.\d)?)?|"
    r"Nova\s(?:Pro|Lite|Premier|Micro))\b"
)
BIZ_WORDS = re.compile(
    r"\b(strateg\w*|revenues?|profits?|margins?|growth|markets?|mergers?|acqui\w+|stake|IPO|fund(?:ing|raise)\w*|start-?ups?|unicorns?|"
    r"CEOs?|CFOs?|boards?|lay-?offs?|hiring|jobs?|econom\w+|GDP|RBI|SEBI|IRDAI|GST|inflation|insur\w+|banks?|banking|lenders?|fintech|"
    r"retail\w*|e-?commerce|quick commerce|consult\w+|Deloitte|McKinsey|BCG|Bain|EY|KPMG|PwC|Accenture|TCS|Infosys|Wipro|pricing|"
    r"supply chains?|logistics|manufactur\w+|factor(?:y|ies)|energy|power|oil|gas|refin\w+|solar|EVs?|automakers?|SaaS|cloud|digital|"
    r"customers?|consumers?|regulat\w+|tariffs?|exports?|investors?|leaders?|leadership|manag\w+|productivity|teams?|workforce)\b", re.I)
# not worth a headline slot: community posts, market tips, events, puzzles and look-back lists
NOT_NEWS = re.compile(
    r"^(show|ask|tell|launch) hn\b|\badvent (day|of)\b|\bhoroscope|\bwebinar|\bgiveaway|\bcrossword|\bchess league|\blive updates?\b|"
    r"\bstocks? to (buy|watch|sell)|\bshare price|\bsensex\b|\bnifty\b|\bdividend stocks?\b|\bmultibagger|"
    r"\btop \d+ (stocks|shares|gainers|losers)|\bpodcast:|\bsponsored\b|\bpartner content\b|\bphotos?:|\bin pics\b|"
    r"^(?!.*\b(loans?|lenders?|nbfcs?|rbi|jewell?ers)\b).*(\bgold\b.{0,40}\brates?|\b(gold|silver)\b.{0,40}\b(prices?|volatile|futures))\b|\bwins? (the )?internet\b|\bgoes viral\b|\bviral (video|post|photo)|"
    r"\bnetizens\b|\bdeserves your attention\b|^(buying|looking to buy|thinking of buying) an? |\b(the )?best of (aim|20\d\d)\b", re.I)
LANES = {"ai": 26, "biz": 18}  # headlines kept per lane
SOURCE_CAP = {"Hacker News": 5, "Hugging Face Papers": 3}  # everyone else: 4
TITLE_ONLY = {"Simon Willison", "MIT Technology Review", "Analytics India Magazine", "Google Research", "NVIDIA"}  # broad feeds: the title itself must be about AI
ORGS = {
    "OpenAI": r"\bOpenAI\b", "Anthropic": r"\bAnthropic\b", "Google": r"\bGoogle\b", "DeepMind": r"\bDeepMind\b",
    "Meta": r"\bMeta\b", "Microsoft": r"\bMicrosoft\b", "Nvidia": r"\bN[Vv][Ii][Dd][Ii][Aa]\b", "Apple": r"\bApple\b",
    "Amazon": r"\b(Amazon|AWS)\b", "xAI": r"\bxAI\b", "Mistral": r"\bMistral\b", "DeepSeek": r"\bDeepSeek\b",
    "Alibaba": r"\b(Alibaba|Qwen)\b", "Moonshot AI": r"\b(Moonshot|Kimi)\b", "Zhipu": r"\b(Zhipu|Z\.ai)\b",
    "MiniMax": r"\bMiniMax\b", "Hugging Face": r"\bHugging ?Face\b", "Perplexity": r"\bPerplexity\b",
    "Cohere": r"\bCohere\b", "Cursor": r"\b(Cursor|Anysphere)\b", "IBM": r"\bIBM\b", "Salesforce": r"\bSalesforce\b",
    "Samsung": r"\bSamsung\b", "TSMC": r"\bTSMC\b", "AMD": r"\bAMD\b", "Intel": r"\bIntel\b", "Oracle": r"\bOracle\b",
    "Reliance Jio": r"\b(Reliance|Jio)\b", "TCS": r"\b(TCS|Tata Consultancy)\b", "Infosys": r"\bInfosys\b",
    "Sarvam": r"\bSarvam\b", "Krutrim": r"\bKrutrim\b",
}
ORG_RE = {k: re.compile(v) for k, v in ORGS.items()}
MODEL_ORG = [("GPT", "OpenAI"), ("Sora", "OpenAI"), ("Claude", "Anthropic"), ("Gemini", "Google"), ("Gemma", "Google"),
             ("Veo", "Google"), ("Llama", "Meta"), ("Qwen", "Alibaba"), ("DeepSeek", "DeepSeek"), ("Grok", "xAI"),
             ("Kimi", "Moonshot AI"), ("GLM", "Zhipu"), ("MiniMax", "MiniMax"), ("Mistral", "Mistral"), ("Phi", "Microsoft"),
             ("Amazon", "Amazon"), ("Nova", "Amazon")]
SOURCE_ORG = {"OpenAI": "OpenAI", "Google DeepMind": "Google", "Google Research": "Google", "NVIDIA": "Nvidia",
              "AWS Machine Learning": "Amazon", "Hugging Face": "Hugging Face"}

ACRONYM_STOP = set("""AI US UK EU CEO CTO CFO COO CMO API APIS GPU GPUS CPU TPU IPO LLM LLMS AGI ML NLP IT PR HR VC VCS PC TV OS USB HTML CSS
JS SQL PDF URL HTTP HTTPS AWS IBM AMD TSMC NASA FBI FTC SEC DOJ FDA NHS UN WHO GDP CES WWDC GPT CUDA RAM SSD HBM DRAM AR VR XR EV EVS
UPI RBI SEBI NPCI IRDAI USA UAE NYC SF LA DC Q1 Q2 Q3 Q4 H1 H2 FY OK ID IDS IP IPS RSS XML JSON CLI SDK SDKS UI UX ASIC FAQ NEW
AND THE FOR WITH YOU NOT ARE HOW WHY WHAT NOW ITS ALL OUR MY BUT CAN BIG TOP NO II III IV VI VII VIII IX XI XII CO INC LLC LTD
MCP RAG AGI ASI SOTA PHD MBA MIT UC UCLA ETH KPI KPIS ROI B2B B2C D2C CRM ERP EOD ETA GW MW KW KWH TB GB MB PB FPS UK US
HN YC AMA TIL PSA TLDR ICYMI LOL OMG NSA CIA NATO DOD DOE EPA IRS GOP BBC CNN NYT WSJ FT AP NPR NIST ISO IEEE ACM RGB HDR LED
OLED LCD GPS NFC SMS MMS DNS VPN SSH SSL TLS CDN IOT ARM RISC USD INR EUR GBP JPY CNY ETF ETFS NYSE IPOS SPAC LP GP CTA AWS""".split())
PHRASE_RE = re.compile(
    r"\b((?:agentic|test-time|inference-time|multi-agent|always-on|long-horizon|on-device|open-weight|sovereign|"
    r"physical|embodied|synthetic|world|reasoning|context|vibe|spec-driven|ai-native)\s[a-z][a-z\-]{3,})\b",
    re.I,
)
SUFFIX_RE = re.compile(r"\b([A-Za-z]+(?:maxxing|slop)|[A-Za-z][\w-]*-?[Bb]ench)\b")
STOPWORDS = set("""that this with from have will more most than into over what when where which their there about after before being
also just only your they them were been could would should might these those other some such very much many make made using used
uses says said gets gives takes adds goes comes here help helps model models company companies users user tool tools team teams
data news week year years today review launch launches launched release releases released update updates""".split())
GENERIC_ALIASES = {"skills", "tools", "agents", "agent", "permissions", "router", "attention", "eval", "evaluations", "scaffold",
                   "scaffolding", "handoff", "weights", "tokens", "token", "recall", "precision", "fairness", "emergence",
                   "compute", "slop", "inference", "benchmarks", "benchmark", "orchestrator", "multimodal", "agentic"}


def log(msg: str) -> None:
    print(msg, flush=True)


# ------------------------------------------------------------------ fetching
class Fetcher:
    def __init__(self, fixtures: pathlib.Path | None):
        self.fixtures = fixtures

    def get(self, url: str, key: str) -> bytes:
        if self.fixtures:
            p = self.fixtures / key
            if not p.exists():
                raise FileNotFoundError(f"fixture {key} missing")
            return p.read_bytes()
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
        with urllib.request.urlopen(req, timeout=20) as r:
            return unzip(r.read(3_000_000))


def unzip(raw: bytes) -> bytes:
    """Some servers send a compressed copy from their cache even when it wasn't asked for."""
    return gzip.decompress(raw) if raw[:2] == b"\x1f\x8b" else raw


def strip_html(text: str) -> str:
    text = re.sub(r"<[^>]+>", " ", html.unescape(text or ""))
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def parse_date(text: str | None) -> float | None:
    if not text:
        return None
    text = text.strip()
    try:
        return email.utils.parsedate_to_datetime(text).timestamp()
    except (TypeError, ValueError, IndexError):
        pass
    try:
        return dt.datetime.fromisoformat(text.replace("Z", "+00:00")).timestamp()
    except ValueError:
        return None


def local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def parse_feed(raw: bytes, base: str = "") -> list[dict]:
    """RSS 2.0, RSS 1.0/RDF and Atom -> [{title, link, ts, summary}]. `base` completes relative links."""
    root = ET.fromstring(raw)
    out = []
    for el in root.iter():
        if local(el.tag) not in ("item", "entry"):
            continue
        rec = {"title": "", "link": "", "ts": None, "summary": ""}
        ident = ""
        for ch in el:
            name = local(ch.tag)
            if name == "title":
                rec["title"] = strip_html("".join(ch.itertext()))
            elif name == "link":
                href = ch.attrib.get("href")
                rel = ch.attrib.get("rel", "alternate")
                if href and rel == "alternate":
                    rec["link"] = href
                elif not href and (ch.text or "").strip():
                    rec["link"] = ch.text.strip()
            elif name in ("guid", "id"):
                ident = (ch.text or "").strip()
            elif name in ("pubDate", "published", "updated", "date") and rec["ts"] is None:
                rec["ts"] = parse_date(ch.text)
            elif name in ("description", "summary", "content", "encoded") and not rec["summary"]:
                rec["summary"] = strip_html("".join(ch.itertext()))[:400]
        rec["link"] = urllib.parse.urljoin(base, rec["link"] or (ident if ident.startswith("http") else ""))
        if rec["title"] and rec["link"].startswith("http") and rec["link"] != base:
            out.append(rec)
    return out


def is_ai(text: str) -> bool:
    return bool(AI_CASE.search(text) or AI_WORDS.search(text))


def norm_key(title: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", title.lower())[:70]


def item_hash(url: str, title: str) -> str:
    return hashlib.sha1((url or norm_key(title)).encode()).hexdigest()[:10]


def collect(fetcher: Fetcher, now: float, ai_check) -> tuple[list[dict], list[dict]]:
    items: list[dict] = []
    sources: list[dict] = []
    since = int(now - 48 * 3600)

    # Hacker News (Algolia search API)
    hn_n, hn_err = 0, None
    for i, q in enumerate(HN_QUERIES):
        url = ("https://hn.algolia.com/api/v1/search?" + urllib.parse.urlencode(
            {"query": q, "tags": "story", "numericFilters": f"created_at_i>{since},points>25", "hitsPerPage": 30}))
        try:
            data = json.loads(fetcher.get(url, "hn.json" if fetcher.fixtures else f"hn{i}"))
        except Exception as e:  # noqa: BLE001
            hn_err = str(e)[:120]
            continue
        for h in data.get("hits", []):
            title = (h.get("title") or "").strip()
            if not title or not ai_check(title):
                continue
            link = h.get("url") or f"https://news.ycombinator.com/item?id={h.get('objectID')}"
            pts, com = h.get("points") or 0, h.get("num_comments") or 0
            items.append({"t": title, "u": link, "s": "Hacker News", "ts": h.get("created_at_i") or now,
                          "pop": 0.3 * math.log1p(pts) + 0.1 * math.log1p(com), "w": 1.0, "x": ""})
            hn_n += 1
        if fetcher.fixtures:
            break
    sources.append({"name": "Hacker News", "ok": hn_n > 0 or hn_err is None, "n": hn_n, **({"err": hn_err} if hn_err and not hn_n else {})})

    # Hugging Face daily papers
    try:
        papers = json.loads(fetcher.get(HF_URL, "hf.json"))
        n = 0
        for p in papers if isinstance(papers, list) else []:
            paper = p.get("paper") or {}
            title = (p.get("title") or paper.get("title") or "").strip()
            pid = paper.get("id") or p.get("id")
            if not title or not pid:
                continue
            ts = parse_date(p.get("publishedAt") or paper.get("publishedAt")) or now
            items.append({"t": title, "u": f"https://huggingface.co/papers/{pid}", "s": "Hugging Face Papers", "ts": ts,
                          "pop": 0.25 * math.log1p(paper.get("upvotes") or 0), "w": 0.8,
                          "x": strip_html(paper.get("summary") or p.get("summary") or "")[:300]})
            n += 1
        sources.append({"name": "Hugging Face Papers", "ok": True, "n": n})
    except Exception as e:  # noqa: BLE001
        sources.append({"name": "Hugging Face Papers", "ok": False, "n": 0, "err": str(e)[:120]})

    # RSS / Atom feeds
    for name, url, weight, ai_only in RSS:
        key = "rss_" + re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_") + ".xml"
        try:
            recs = parse_feed(fetcher.get(url, key), url)
        except Exception as e:  # noqa: BLE001
            sources.append({"name": name, "ok": False, "n": 0, "err": str(e)[:120]})
            continue
        n = 0
        for r in recs[:40]:
            text = f"{r['title']} {r['summary']}"
            if not ai_only and not ai_check(text):
                continue
            items.append({"t": r["title"], "u": r["link"], "s": name, "ts": r["ts"] or now, "pop": 1.0, "w": weight,
                          "x": r["summary"][:300], **({} if r["ts"] else {"nd": 1})})
            n += 1
        sources.append({"name": name, "ok": True, "n": n})

    # business and India feeds: a separate lane, never counted in the AI buzz radar
    for name, url, weight in BIZ_RSS:
        key = "biz_" + re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_") + ".xml"
        try:
            recs = parse_feed(fetcher.get(url, key), url)
        except Exception as e:  # noqa: BLE001
            sources.append({"name": name, "ok": False, "n": 0, "err": str(e)[:120], "l": "biz"})
            continue
        n = 0
        for r in recs[:30]:
            if not BIZ_WORDS.search(f"{r['title']} {r['summary']}"):
                continue
            items.append({"t": r["title"], "u": r["link"], "s": name, "ts": r["ts"] or now, "pop": 1.0, "w": weight,
                          "x": r["summary"][:300], "l": "biz", **({} if r["ts"] else {"nd": 1})})
            n += 1
        sources.append({"name": name, "ok": True, "n": n, "l": "biz", **({} if n else {"err": f"{len(recs)} entries read, none about business"})})
    return items, sources


# ------------------------------------------------------------------ glossary matching
def build_matchers(lib: dict) -> list[tuple[str, re.Pattern]]:
    out = []
    for c in lib["cards"]:
        if c["track"] != "ai" or c.get("nobuzz"):
            continue
        names = {re.sub(r"\s*\([^)]*\)\s*$", "", c["term"]).strip(), *c.get("aka", [])}
        pats = []
        for n in names:
            n = n.strip()
            if len(n) < 3 or n.lower() in GENERIC_ALIASES:
                continue
            esc = re.escape(n).replace(r"\ ", r"[\s-]")
            acronym_like = n.isupper() or (re.fullmatch(r"[A-Z0-9][A-Za-z0-9]*[A-Z0-9]", n) and sum(ch.isupper() for ch in n) >= 2)
            if acronym_like:
                pats.append(rf"(?<![\w-]){esc}s?(?![\w-])")
            else:
                pats.append(rf"(?i:(?<![\w-]){esc}(?:s|es)?(?![\w-]))")
        if pats:
            out.append((c["id"], re.compile("|".join(pats))))
    return out


def glossary_names(lib: dict) -> set[str]:
    names = set()
    for c in lib["cards"]:
        names.add(re.sub(r"\s*\([^)]*\)\s*$", "", c["term"]).lower())
        names.update(a.lower() for a in c.get("aka", []))
        m = re.search(r"\(([^)]+)\)", c["term"])
        if m:
            names.add(m.group(1).lower())
    return names


def tag_item(it: dict, matchers) -> None:
    text = f"{it['t']} {it.get('x', '')}"
    it["terms"] = [cid for cid, rx in matchers if rx.search(text)][:6]
    seen = []
    for m in MODEL_RE.findall(it["t"]):
        m = re.sub(r"\s+", " ", m).strip()
        if m not in seen:
            seen.append(m)
    it["models"] = seen[:4]
    orgs = [k for k, rx in ORG_RE.items() if rx.search(it["t"])]
    for m in seen:
        for prefix, org in MODEL_ORG:
            if m.startswith(prefix) and org not in orgs:
                orgs.append(org)
    src_org = SOURCE_ORG.get(it.get("s", ""))
    if src_org and src_org not in orgs:
        orgs.append(src_org)
    it["orgs"] = orgs[:5]


def score(it: dict, now: float) -> float:
    # "nd": the feed gives no date, so its time is only when we first saw it; rank it like something from two days ago
    age_h = max(48.0 if it.get("nd") else 0.0, (now - float(it["ts"])) / 3600)
    return (1.0 + min(it.get("pop") or 0, 3.0)) * it.get("w", 1.0) * (0.5 ** (age_h / 24))


# ------------------------------------------------------------------ choosing headlines
def words_of(title: str) -> set[str]:
    return {w for w in re.findall(r"[a-z0-9]+", title.lower()) if len(w) > 2 and w not in STOPWORDS and w not in ("the", "and", "for", "its", "are", "has", "new")}


def same_story(a: set[str], b: set[str]) -> bool:
    """Two headlines about the same thing: most of the shorter one's words appear in the other."""
    return min(len(a), len(b)) >= 3 and len(a & b) / min(len(a), len(b)) >= 0.7


def choose_news(items: list[dict], now: float, ai_check) -> list[dict]:
    """The headlines to show: two lanes, no community posts or market tips, one headline per story, and no source
    taking over (each further headline from the same source counts for less)."""
    out: list[dict] = []
    for lane, limit in LANES.items():
        pool = [it for it in items if (it.get("l") or "ai") == lane and not NOT_NEWS.search(it["t"])
                and not (it["s"] in TITLE_ONLY and not ai_check(it["t"]))]
        chosen: list[tuple[dict, set[str]]] = []
        per: dict[str, int] = {}
        while pool and len(chosen) < limit:
            best = max(pool, key=lambda it: score(it, now) * 0.6 ** per.get(it["s"], 0))
            pool.remove(best)
            w = words_of(best["t"])
            if per.get(best["s"], 0) >= SOURCE_CAP.get(best["s"], 4) or any(same_story(w, x) for _, x in chosen):
                continue
            per[best["s"]] = per.get(best["s"], 0) + 1
            chosen.append((best, w))
        out += [{k: it[k] for k in ("h", "t", "u", "s", "terms", "models", "orgs")} | {"ts": int(float(it["ts"])), "l": lane} | ({"nd": 1} if it.get("nd") else {}) for it, _ in chosen]
    return out


# ------------------------------------------------------------------ emerging terms
def emerging_terms(window: list[dict], known: set[str], models: set[str]) -> list[dict]:
    counts: dict[str, dict] = {}

    def add(term: str, it: dict):
        key = term.lower()
        if key in known or key in models or any(key in m.lower() for m in models):
            return
        rec = counts.setdefault(key, {"forms": {}, "items": {}})
        rec["forms"][term] = rec["forms"].get(term, 0) + 1
        rec["items"][it["h"]] = {"t": it["t"], "u": it["u"]}

    for it in window:
        head = re.sub(r"^(Show|Ask|Tell|Launch) HN:\s*", "", it["t"])
        title = f"{head} {(it.get('x') or '')[:200]}"
        for a in re.findall(r"\b[A-Z][A-Z0-9]{1,5}s?\b", title):
            base = a[:-1] if a.endswith("s") and a[:-1].isupper() else a
            if base in ACRONYM_STOP or len(base) < 2 or base.isdigit() or re.fullmatch(r"[IVXL]+", base):
                continue
            add(base, it)
        for m in PHRASE_RE.findall(title):
            words = m.split()
            if words[-1].lower() in STOPWORDS:
                continue
            add(m.lower() if not m.isupper() else m, it)
        for m in SUFFIX_RE.findall(title):
            add(m, it)
    out = []
    for key, rec in counts.items():
        n = len(rec["items"])
        if n < 2:
            continue
        form = max(rec["forms"].items(), key=lambda kv: kv[1])[0]
        out.append({"term": form, "n": n, "ex": list(rec["items"].values())[:2]})
    out.sort(key=lambda r: (-r["n"], r["term"]))
    return out[:12]


def define_with_claude(terms: list[dict], cache: dict) -> int:
    key = os.environ.get("ANTHROPIC_API_KEY", "").strip()
    todo = [t for t in terms if t["term"].lower() not in cache][:5]
    if not key or not todo:
        return 0
    model = os.environ.get("ANTHROPIC_MODEL", "").strip() or "claude-haiku-5-5"
    listing = "\n".join(f'- "{t["term"]}" (seen in: {t["ex"][0]["t"]})' for t in todo)
    prompt = (
        "You help a candidate prepare for AI, strategy-consulting and product interviews. For each term below, seen in "
        "this week's AI news, return a JSON array of objects with keys: term, def (at most 45 words, plain English, what it "
        "is), why (at most 30 words, why it matters for business or interviews). If a term is not a real AI or technology "
        "concept (for example a stray acronym or a person's initials), set def to null. Return only the JSON array.\n\n" + listing
    )
    # leave room for thinking: from Claude 5 on it counts towards max_tokens
    body = json.dumps({"model": model, "max_tokens": 6000, "messages": [{"role": "user", "content": prompt}]}).encode()
    req = urllib.request.Request("https://api.anthropic.com/v1/messages", data=body, method="POST", headers={
        "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json", "User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            resp = json.loads(r.read())
        text = "".join(b.get("text", "") for b in resp.get("content", []) if b.get("type") == "text")
        arr = json.loads(re.search(r"\[.*\]", text, re.S).group(0))
    except Exception as e:  # noqa: BLE001
        log(f"  Claude definitions skipped: {str(e)[:160]}")
        return 0
    n = 0
    stamp = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    for row in arr if isinstance(arr, list) else []:
        if not isinstance(row, dict) or not isinstance(row.get("term"), str):
            continue
        d = row.get("def")
        cache[row["term"].lower()] = {
            "term": row["term"][:60],
            "def": d.strip()[:400] if isinstance(d, str) and d.strip() else None,
            "why": row["why"].strip()[:300] if isinstance(row.get("why"), str) else "",
            "at": stamp,
        }
        n += 1
    return n


# ------------------------------------------------------------------ drops
def slot_for(now_ist: dt.datetime) -> int:
    h = now_ist.hour
    return 0 if 4 <= h < 11 else 1 if 11 <= h < 16 else 2 if 16 <= h < 21 else 3


def rotate(ids: list[str], ptr: int, k: int, recent: dict, now: float, skip: set[str]) -> tuple[list[str], int]:
    picked: list[str] = []
    n = len(ids)
    tries = 0
    while len(picked) < k and tries < n:
        cid = ids[ptr % n]
        ptr += 1
        tries += 1
        if cid in skip or cid in picked or now - recent.get(cid, 0) < 3 * 86400:
            continue
        picked.append(cid)
    return picked, ptr % max(1, n)


def round_robin(cards: list[dict]) -> list[str]:
    """Interleave categories so each drop mixes topics: cat1[0], cat2[0], ..., cat1[1], ..."""
    groups: dict[str, list[str]] = {}
    # umbrella basics (buzz: off) go to the back of each category
    for c in sorted(cards, key=lambda c: 1 if c.get("nobuzz") else 0):
        groups.setdefault(c["cat"], []).append(c["id"])
    out, i = [], 0
    while any(groups.values()):
        for g in list(groups.values()):
            if i < len(g):
                out.append(g[i])
        i += 1
        if i > max(len(g) for g in groups.values()):
            break
    return out


def make_drop(lib: dict, state: dict, hot: list[dict], now: float, now_ist: dt.datetime) -> dict:
    ptr = state.setdefault("ptr", {})
    recent = state.setdefault("recent", {})
    # interview questions and dropped words don't rotate; dropped words get their own slot below
    order = {t: round_robin([c for c in lib["cards"] if c["track"] == t and c.get("kind") != "qa" and not c.get("inbox")])
             for t in ("ai", "consult", "pm", "data", "soft", "mind", "saas", "mentalist")}
    why: dict[str, str] = {}
    featured = state.setdefault("featured_words", {})
    words = [c["id"] for c in lib["cards"] if c.get("inbox") and c["id"] not in featured][:4]
    for cid in words:
        featured[cid] = now
        why[cid] = "You dropped this word"
    ids = {c["id"] for c in lib["cards"]}
    for cid in [k for k in featured if k not in ids]:  # forget words whose card was deleted
        del featured[cid]
    trending = []
    for h in hot:
        if len(trending) >= 2:
            break
        if now - recent.get(h["id"], 0) >= 3 * 86400 and h["id"] not in words:
            trending.append(h["id"])
            why[h["id"]] = f"In the news this week ({h['n']} mention{'s' if h['n'] > 1 else ''})"
    skip = set(trending) | set(words)
    ai_more, ptr["ai"] = rotate(order["ai"], ptr.get("ai", 0), max(0, 3 - len(trending)), recent, now, skip)
    consult, ptr["consult"] = rotate(order["consult"], ptr.get("consult", 0), 2, recent, now, skip)
    pm, ptr["pm"] = rotate(order["pm"], ptr.get("pm", 0), 1, recent, now, skip)
    data, ptr["data"] = rotate(order["data"], ptr.get("data", 0), 2, recent, now, skip)
    soft, ptr["soft"] = rotate(order["soft"], ptr.get("soft", 0), 1, recent, now, skip)
    # mental strength and mentalist cards share one slot, taking turns
    turn = ("mind", "mentalist")[ptr.get("turn", 0) % 2]
    ptr["turn"] = ptr.get("turn", 0) + 1
    mind, ptr[turn] = rotate(order[turn], ptr.get(turn, 0), 1, recent, now, skip)
    saas, ptr["saas"] = rotate(order["saas"], ptr.get("saas", 0), 1, recent, now, skip)
    cards = words + trending + ai_more + consult + pm + data + soft + mind + saas
    for cid in cards:
        recent[cid] = now
    for cid in [k for k, v in recent.items() if now - v > 30 * 86400]:
        del recent[cid]
    cases, guesses = lib["cases"], lib["guesses"]
    ci, gi = ptr.get("case", 0) % len(cases), ptr.get("guess", 0) % len(guesses)
    ptr["case"], ptr["guess"] = ci + 1, gi + 1
    slot = slot_for(now_ist)
    return {
        "id": f"{now_ist.date().isoformat()}-{slot}",
        "label": SLOTS[slot],
        "at": dt.datetime.fromtimestamp(now, dt.timezone.utc).isoformat(timespec="seconds"),
        "cards": cards,
        "case": cases[ci]["id"],
        "guess": guesses[gi]["id"],
        "why": why,
    }


# ------------------------------------------------------------------ main
def read_json(path: pathlib.Path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        return default


def write_json(path: pathlib.Path, obj) -> None:
    path.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--fixtures", type=pathlib.Path)
    ap.add_argument("--now", type=float, help="override current time (unix seconds), for tests")
    ap.add_argument("--data", type=pathlib.Path, default=DATA, help="data folder (default: data/)")
    args = ap.parse_args()
    data = args.data
    now = args.now or time.time()
    now_ist = dt.datetime.fromtimestamp(now, IST)

    lib = read_json(data / "library.json", None)
    if not lib:
        log("data/library.json missing: run scripts/build_content.py first")
        return 1
    archive = read_json(data / "news_archive.json", {"items": []})
    state = read_json(data / "state.json", {})
    feed_old = read_json(data / "feed.json", {})
    auto = read_json(data / "auto_terms.json", {})

    matchers = build_matchers(lib)

    def ai_check(text: str) -> bool:
        return is_ai(text) or bool(MODEL_RE.search(text)) or any(rx.search(text) for _, rx in matchers)

    fresh, sources = collect(Fetcher(args.fixtures), now, ai_check)
    for s in sources:
        log(f"  {s['name']:<26} {'ok ' if s['ok'] else 'ERR'} {s['n']:>3}{'  ' + s['err'] if s.get('err') else ''}")

    # merge into the archive (14 days), de-duplicating by URL and by title
    by_key: dict[str, dict] = {}
    for it in archive.get("items", []) + fresh:
        it["h"] = it.get("h") or item_hash(it["u"], it["t"])
        k = norm_key(it["t"])
        prev = by_key.get(k)
        if prev is None or it.get("pop", 0) > prev.get("pop", 0):
            if prev is not None:
                it["ts"] = min(float(prev["ts"]), float(it["ts"]))
            by_key[k] = it
        elif it.get("nd"):
            prev["nd"] = 1
    items = [it for it in by_key.values() if now - float(it["ts"]) < 14 * 86400 and float(it["ts"]) <= now + 3600]
    items.sort(key=lambda it: -float(it["ts"]))
    items = items[:1200]

    for it in items:
        tag_item(it, matchers)

    radar = [it for it in items if (it.get("l") or "ai") == "ai"]  # what's trending in AI comes from the AI lane only
    week = [it for it in radar if now - float(it["ts"]) < 7 * 86400]
    prev_week = [it for it in radar if 7 * 86400 <= now - float(it["ts"]) < 14 * 86400]

    def tally(rows, key):
        c: dict[str, int] = {}
        for it in rows:
            for v in set(it.get(key, [])):
                c[v] = c.get(v, 0) + 1
        return c

    t_now, t_prev = tally(week, "terms"), tally(prev_week, "terms")
    hot = [{"id": k, "n": v, "up": v > t_prev.get(k, 0) * 1.5 + 1} for k, v in t_now.items()]
    hot.sort(key=lambda r: (-r["n"], r["id"]))
    models = sorted(({"name": k, "n": v} for k, v in tally(week, "models").items()), key=lambda r: (-r["n"], r["name"]))
    orgs = sorted(({"name": k, "n": v} for k, v in tally(week, "orgs").items()), key=lambda r: (-r["n"], r["name"]))

    known = glossary_names(lib)
    emerging = emerging_terms(week, known, {m["name"] for m in models} | set(ORGS))
    added = define_with_claude(emerging, auto)
    if added:
        log(f"  Claude defined {added} new term(s)")
    for e in emerging:
        d = auto.get(e["term"].lower())
        if d and d.get("def"):
            e["def"], e["why"] = d["def"], d.get("why", "")
    emerging = [e for e in emerging if not (auto.get(e["term"].lower()) and auto[e["term"].lower()].get("def") is None)]

    news = choose_news(items, now, ai_check)

    # drop: one per slot; re-runs inside the same slot keep the same drop
    drops = feed_old.get("drops", []) if isinstance(feed_old.get("drops"), list) else []
    slot_id = f"{now_ist.date().isoformat()}-{slot_for(now_ist)}"
    valid_ids = {c["id"] for c in lib["cards"]}
    if drops and drops[0].get("id") == slot_id and all(c in valid_ids for c in drops[0].get("cards", [])):
        drop = drops[0]
    else:
        drop = make_drop(lib, state, hot, now, now_ist)
        drops = [drop] + [d for d in drops if d.get("id") != drop["id"]]
    drops = drops[:12]

    feed = {
        "v": 1,
        "updated": dt.datetime.fromtimestamp(now, dt.timezone.utc).isoformat(timespec="seconds"),
        "drops": drops,
        "news": news,
        "buzz": {"hot": hot[:30], "models": models[:24], "orgs": orgs[:24], "emerging": emerging},
        "sources": sources,
    }
    write_json(data / "feed.json", feed)
    write_json(data / "news_archive.json", {"items": [{k: it.get(k) for k in ("h", "t", "u", "s", "ts", "pop", "w", "x")} | {k: it[k] for k in ("l", "nd") if it.get(k)} for it in items]})
    write_json(data / "state.json", state)
    write_json(data / "auto_terms.json", auto)
    ok = sum(1 for s in sources if s["ok"] and s["n"])
    log(f"feed.json: {len(news)} headlines from {ok} sources, {len(hot)} trending concepts, {len(emerging)} emerging terms, drop {drop['id']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
