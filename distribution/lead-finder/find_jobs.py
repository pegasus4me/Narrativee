"""Pull fresh LinkedIn job posts (public guest search, no login) and print companies not checked yet.

Usage: python3 -I find_jobs.py <out.json>
Prints one line per new company: name | first job title | job url
"""
import csv
import glob
import html
import json
import os
import random
import re
import sys
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DISTRIBUTION = os.path.dirname(HERE)
SEARCH_URL = "https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?"
POSTED_WITHIN = "r604800"  # last 7 days
KEYWORDS_PER_RUN = 10
PAGES = (0, 25)
PAUSE_SECONDS = 4  # LinkedIn returns 429 when hit faster

KEYWORDS = [
    "DTC ecommerce manager", "ecommerce manager shopify", "director of ecommerce DTC", "growth marketing manager DTC",
    "paid social manager DTC", "performance marketing manager DTC brand", "head of growth DTC", "digital marketing manager shopify",
    "paid acquisition manager ecommerce", "creative strategist DTC", "ecommerce marketing manager", "head of ecommerce",
    "retention marketing manager", "marketing coordinator shopify", "social media coordinator DTC brand", "ecommerce coordinator shopify",
    "brand marketing manager DTC", "email marketing manager klaviyo", "marketing manager clothing brand", "marketing manager jewelry brand",
    "marketing manager supplement brand", "marketing manager skincare brand", "founding marketer DTC", "head of marketing DTC",
    "digital marketing specialist meta ads", "ecommerce manager beauty brand", "ecommerce manager apparel", "ecommerce manager home goods",
    "ecommerce manager food brand", "ecommerce manager pet brand", "marketing manager candle brand", "growth lead consumer brand",
]


def already_seen() -> set[str]:
    """Brands already in a prospect list or already checked in the Ad Library (lowercased)."""
    seen = set()
    for path in glob.glob(os.path.join(DISTRIBUTION, "prospects-*.csv")):
        with open(path, newline="") as f:
            for row in csv.reader(f):
                if len(row) > 1:
                    seen.add(row[0].lower())
                    seen.add(row[1].lower())
    with open(os.path.join(HERE, "checked.tsv"), newline="") as f:
        for row in csv.DictReader(f, delimiter="\t"):
            seen.add(row["brand"].lower())
    return seen


def fetch(keyword: str, start: int) -> str:
    query = urllib.parse.urlencode({"keywords": keyword, "location": "United States", "f_TPR": POSTED_WITHIN, "start": start})
    request = urllib.request.Request(SEARCH_URL + query, headers={"User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(request, timeout=20).read().decode()


def parse(page: str, companies: dict) -> None:
    for card in page.split("<li>")[1:]:
        job = re.search(r'href="(https://www.linkedin.com/jobs/view/[^"?]*)', card)
        title = re.search(r'base-search-card__title">\s*(.*?)\s*</h3>', card, re.S)
        company = re.search(r'href="(https://www.linkedin.com/company/[^"?]*)[^>]*>\s*(.*?)\s*</a>', card, re.S)
        posted = re.search(r'datetime="([^"]+)"', card)
        if not (job and title and company):
            continue
        name = html.unescape(company.group(2))
        entry = companies.setdefault(name, {"company": name, "company_url": company.group(1), "jobs": []})
        if job.group(1) not in (j["url"] for j in entry["jobs"]):
            entry["jobs"].append({"title": html.unescape(title.group(1)), "url": job.group(1), "date": posted.group(1) if posted else ""})


def main() -> None:
    companies: dict = {}
    for keyword in random.sample(KEYWORDS, KEYWORDS_PER_RUN):
        for start in PAGES:
            try:
                parse(fetch(keyword, start), companies)
            except Exception as error:  # a 429 on one page should not stop the run
                print(f"skip {keyword!r} {start}: {error}", file=sys.stderr)
            time.sleep(PAUSE_SECONDS)
    with open(sys.argv[1], "w") as f:
        json.dump(companies, f, indent=1)
    seen = already_seen()
    for name, entry in sorted(companies.items()):
        if name.lower() not in seen:
            print(f"{name} | {entry['jobs'][0]['title']} | {entry['jobs'][0]['url']}")


if __name__ == "__main__":
    main()
