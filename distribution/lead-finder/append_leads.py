"""Record Ad Library checks and append qualified brands to the auto prospect list.

Usage: python3 -I append_leads.py <jobs.json> <checks.tsv>
checks.tsv columns (tab separated, with header): brand, linkedin_company, page_id, active_ads, big_org
  linkedin_company is the exact company name from jobs.json; big_org is yes/no (likely has an in-house creative team).
Prints how many leads were added and the running total.
"""
import csv
import datetime
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
CHECKED = os.path.join(HERE, "checked.tsv")
LEADS = os.path.join(os.path.dirname(HERE), "prospects-linkedin-auto.csv")
MIN_ADS, MAX_ADS = 25, 200  # ICP: about 25-200 active ads kept
SWEET_MIN, SWEET_MAX = 50, 100  # tier A range
FIELDS = ["found_on", "tier", "brand", "active_meta_ads", "ads_note", "meta_page_id", "signal", "posted", "who_to_message",
          "why_it_fits", "company_linkedin", "job_post", "contact", "sent_on", "reply"]


def lead_row(check: dict, company: dict, today: str) -> dict:
    ads = int(check["active_ads"])
    is_big = check["big_org"].strip().lower() == "yes"
    in_range = SWEET_MIN <= ads <= SWEET_MAX
    job = company["jobs"][0]
    why = f"Hiring a {job['title']}; {ads} active US Meta ads"
    if is_big:
        why += "; bigger team than ICP, check who owns creative"
    return {
        "found_on": today, "tier": "A" if in_range and not is_big else "B", "brand": check["brand"], "active_meta_ads": ads,
        "ads_note": "in range" if in_range else ("kept (above range)" if ads > SWEET_MAX else "kept (below range)"),
        "meta_page_id": check["page_id"], "signal": job["title"], "posted": job["date"],
        "who_to_message": "Hiring manager for this role, else Founder / CEO", "why_it_fits": why,
        "company_linkedin": company["company_url"], "job_post": job["url"], "contact": "", "sent_on": "", "reply": "",
    }


def main() -> None:
    jobs = json.load(open(sys.argv[1]))
    checks = list(csv.DictReader(open(sys.argv[2], newline=""), delimiter="\t"))
    today = datetime.date.today().isoformat()
    with open(CHECKED, "a", newline="") as f:
        for check in checks:
            f.write(f"{check['brand']}\t{check['page_id']}\t{check['active_ads']}\n")
    leads = [lead_row(c, jobs[c["linkedin_company"]], today) for c in checks if MIN_ADS <= int(c["active_ads"]) <= MAX_ADS]
    is_new_file = not os.path.exists(LEADS)
    with open(LEADS, "a", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS)
        if is_new_file:
            writer.writeheader()
        writer.writerows(leads)
    total = sum(1 for _ in open(LEADS)) - 1
    print(f"added {len(leads)} leads, {total} in {LEADS}")


if __name__ == "__main__":
    main()
