# Express Redis Cache

## Overview

This project is a simple Node.js API built with Express and TypeScript.
It fetches photo data from the JSONPlaceholder API and uses Redis to cache the data.
Caching helps make responses faster and reduces external API calls.

## Features

- Express server with TypeScript
- Redis caching
- Fetch all photos
- Fetch single photo by ID
- Cache clear endpoint
- Health check endpoint
- Cache statistics endpoint

# Tech Stack
- Node.js
- Express
- TypeScript
- Redis
- JSONPlaceholder API

## How It Works

- When a request is made, the API first checks Redis.
- If data exists in Redis, it is returned from cache.
- If not, data is fetched from JSONPlaceholder.
- The fetched data is then saved in Redis for a limited time.

## API Endpoints
### Get all photos
```GET /photos```
- Returns all photos
- Cached for 5 minutes

### Get photo by ID

```GET /photos/:id```
- Returns a single photo
- Cached for 10 minutes

### Clear cache

```DELETE /clear-cache```

- Clears all photo related Redis keys

### Health check

```GET /health```

- Shows server and Redis status

### Cache stats

```GET /cache-stats```

- Shows how many items are cached

