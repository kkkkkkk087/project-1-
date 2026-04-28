# SOP-001: Data Fetching Engine

## Goal
To fetch and normalize the latest AI articles from Ben's Bites, The AI Rundown, and Reddit into a unified JSON payload.

## Inputs
- **Sources**:
  - Ben's Bites Archive: `https://bensbites.com`
  - The AI Rundown Archive: `https://therundown.ai`
  - Reddit: AI-related subreddits.

## Process
1. **Request**: Use Python `requests` with a browser-like User-Agent.
2. **Parsing**:
   - **Ben's Bites**: Parse the main archive page for the latest daily post.
   - **The AI Rundown**: Parse the latest issue link.
   - **Reddit**: Use the `.json` endpoint of subreddits (e.g., `/r/ArtificialInteligence/top/.json?t=day`).
3. **Filtering**: Only include articles published within the last 24 hours.
4. **Normalization**: Map all data to the `Article Payload` schema defined in `gemini.md`.
5. **Output**: Write the result to `.tmp/payload.json`.

## Edge Cases
- **Rate Limiting**: Implement basic `time.sleep` between requests.
- **Empty Feed**: If no new articles are found, output an empty `articles` array with updated metadata.
- **Scraping Failure**: Log the error to `.tmp/fetch_log.txt` and return the last successful payload if available.
