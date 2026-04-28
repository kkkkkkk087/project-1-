import requests
from bs4 import BeautifulSoup
import json
import datetime
import os
from supabase import create_client

# ── Supabase Config ──
SUPABASE_URL = "https://soulwsjrdhseshvebajy.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNvdWx3c2pyZGhzZXNodmViYWp5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzczNzI0MzAsImV4cCI6MjA5Mjk0ODQzMH0.qu_idSWGmvO3jCN1UQuTcKkGJ3gu2nd7Bxp2v7QEieg"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}


def get_og_image(url: str) -> str:
    """Fetch the Open Graph image from any article URL."""
    try:
        resp = requests.get(url, headers=HEADERS, timeout=10)
        if resp.status_code != 200:
            return ""
        soup = BeautifulSoup(resp.content, "html.parser")

        # Try og:image first
        og = soup.find("meta", property="og:image")
        if og and og.get("content"):
            return og["content"]

        # Fallback: twitter:image
        tw = soup.find("meta", attrs={"name": "twitter:image"})
        if tw and tw.get("content"):
            return tw["content"]

        return ""
    except Exception:
        return ""


def fetch_rundown():
    """Scrape articles from The Rundown AI newsletter site."""
    url = "https://www.therundown.ai/"
    articles = []
    try:
        response = requests.get(url, headers=HEADERS)
        if response.status_code == 200:
            soup = BeautifulSoup(response.content, "html.parser")
            links = soup.find_all("a", href=True)
            seen = set()
            for link in links:
                href = link["href"]
                if "/p/" in href:
                    title = link.get_text(strip=True)
                    if title and len(title) > 10 and href not in seen:
                        seen.add(href)
                        full_url = href if href.startswith("http") else "https://www.therundown.ai" + href

                        # Get summary
                        summary = ""
                        p_tag = link.find_next("p")
                        if p_tag:
                            summary = p_tag.get_text(strip=True)[:300]

                        # Get real OG image from article page
                        image_url = get_og_image(full_url)
                        print(f"  [{'+' if image_url else '-'}] {title[:60]}...")

                        articles.append({
                            "id": f"rundown-{full_url.split('/')[-1][:50]}",
                            "title": title,
                            "link": full_url,
                            "source": "The Rundown",
                            "summary": summary,
                            "published_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
                            "is_saved": False,
                            "image_url": image_url,
                        })
    except Exception as e:
        print(f"Error fetching Rundown: {e}")
    return articles[:5]


def fetch_bens_bites():
    """Scrape articles from Ben's Bites newsletter site."""
    url = "https://bensbites.com/"
    articles = []
    try:
        response = requests.get(url, headers=HEADERS)
        if response.status_code == 200:
            soup = BeautifulSoup(response.content, "html.parser")
            links = soup.find_all("a", href=True)
            seen = set()
            for link in links:
                href = link["href"]
                if "/p/" in href or "/i/" in href:
                    title = link.get_text(strip=True)
                    if title and len(title) > 10 and href not in seen:
                        seen.add(href)
                        full_url = href if href.startswith("http") else "https://bensbites.com" + href

                        summary = ""
                        p_tag = link.find_next("p")
                        if p_tag:
                            summary = p_tag.get_text(strip=True)[:300]

                        image_url = get_og_image(full_url)
                        print(f"  [{'+' if image_url else '-'}] {title[:60]}...")

                        articles.append({
                            "id": f"bens-{full_url.split('/')[-1][:50]}",
                            "title": title,
                            "link": full_url,
                            "source": "Ben's Bites",
                            "summary": summary,
                            "published_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
                            "is_saved": False,
                            "image_url": image_url,
                        })
    except Exception as e:
        print(f"Error fetching Ben's Bites: {e}")
    return articles[:5]


def fetch_reddit():
    """Fetch top AI posts from Reddit with real thumbnails."""
    url = "https://www.reddit.com/r/artificial/top/.json?t=day"
    articles = []
    try:
        response = requests.get(url, headers=HEADERS)
        if response.status_code == 200:
            data = response.json()
            for post in data["data"]["children"]:
                d = post["data"]
                # Get a proper image
                image_url = ""
                # Reddit preview images (high quality)
                if d.get("preview") and d["preview"].get("images"):
                    image_url = d["preview"]["images"][0]["source"]["url"].replace("&amp;", "&")
                elif d.get("thumbnail") and d["thumbnail"].startswith("http"):
                    image_url = d["thumbnail"]
                # If it links to an external article, try OG image
                if not image_url and d.get("url") and not d["url"].startswith("https://www.reddit.com"):
                    image_url = get_og_image(d["url"])

                summary = d["selftext"][:300] + "..." if d["selftext"] else "Reddit Discussion"
                print(f"  [{'+' if image_url else '-'}] {d['title'][:60]}...")

                articles.append({
                    "id": f"reddit-{d['id']}",
                    "title": d["title"],
                    "link": f"https://reddit.com{d['permalink']}",
                    "source": "Reddit",
                    "summary": summary,
                    "published_at": datetime.datetime.fromtimestamp(
                        d["created_utc"], tz=datetime.timezone.utc
                    ).isoformat(),
                    "is_saved": False,
                    "image_url": image_url,
                })
    except Exception as e:
        print(f"Error fetching Reddit: {e}")
    return articles[:10]


def upsert_to_supabase(articles: list):
    """Insert or update articles in Supabase (skip duplicates)."""
    supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
    inserted = 0
    skipped = 0
    
    # 1. Filter out articles with no images (user only wants articles with real pictures)
    articles_with_images = [a for a in articles if a["image_url"]]
    print(f"\n  Filtered out {len(articles) - len(articles_with_images)} articles without images.")
    
    # 2. Upsert valid articles
    for article in articles_with_images:
        try:
            result = supabase.table("articles").upsert(article, on_conflict="id").execute()
            inserted += 1
        except Exception as e:
            skipped += 1
            print(f"  Skip {article['id']}: {e}")
    print(f"  Upserted {inserted} articles, skipped {skipped}")
    
    # 3. Cleanup old articles (older than 7 days)
    seven_days_ago = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=7)).isoformat()
    try:
        del_result = supabase.table("articles").delete().lt("published_at", seven_days_ago).execute()
        print(f"  Cleaned up articles older than 7 days.")
    except Exception as e:
        print(f"  Error cleaning up old articles: {e}")


def main():
    print("=" * 50)
    print("  Aurora Orbit -- Article Fetcher")
    print("=" * 50)

    all_articles = []

    print("\n[1/3] Fetching The Rundown AI...")
    all_articles.extend(fetch_rundown())

    print("\n[2/3] Fetching Ben's Bites...")
    all_articles.extend(fetch_bens_bites())

    print("\n[3/3] Fetching Reddit r/ArtificialIntelligence...")
    all_articles.extend(fetch_reddit())

    print(f"\nTotal: {len(all_articles)} articles")

    if all_articles:
        print("\nUploading to Supabase...")
        upsert_to_supabase(all_articles)

    # Also save local backup
    os.makedirs(".tmp", exist_ok=True)
    payload = {
        "articles": all_articles,
        "metadata": {
            "last_updated": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "sources_queried": ["The Rundown", "Ben's Bites", "Reddit"],
        },
    }
    with open(".tmp/payload.json", "w") as f:
        json.dump(payload, f, indent=2)

    print(f"\nDone! {len(all_articles)} articles synced.")
    print("=" * 50)


if __name__ == "__main__":
    main()
