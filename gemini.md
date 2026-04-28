# Data Schema & Maintenance (gemini.md)

## JSON Data Schema

### Article Payload
```json
{
  "articles": [
    {
      "id": "uuid-or-slug",
      "title": "string",
      "link": "string",
      "source": "string", // Ben's Bites, The AI Rundown, Reddit
      "summary": "string",
      "published_at": "ISO-8601-Timestamp",
      "is_saved": boolean,
      "image_url": "string"
    }
  ],
  "metadata": {
    "last_updated": "ISO-8601-Timestamp",
    "sources_queried": ["string"]
  }
}
```

## Maintenance Log
*Long-term stability notes and update history.*

## Rules & Architecture Updates
*Dynamic updates to system rules.*
