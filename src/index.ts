import express, { Request, Response } from 'express';
import { redisClient, connectRedis } from './redisClient';

const app = express();
app.use(express.json());

connectRedis();

app.get('/photos', async (req: Request, res: Response) => {
  const startTime = Date.now();

  try {
    // First Check Cache
    const cachedPhotos = await redisClient.get('all_photos');

    if (cachedPhotos) {
      const endTime = Date.now();
      const responseTime = endTime - startTime;

      console.log('All photos served from Redis cache');

      return res.json({
        success: true,
        data: JSON.parse(cachedPhotos),
        responseTime: `${responseTime}ms`,
        source: 'Redis Cache',
        message: `Data fetched from Redis Cache in ${responseTime}ms`,
        count: JSON.parse(cachedPhotos).length
      });
    }

    console.log('Fetching all photos from JSONPlaceholder API');

    const response = await fetch('https://jsonplaceholder.typicode.com/photos');
    const photos = await response.json();

    // Caching in redis for 5 minutes
    await redisClient.setEx('all_photos', 300, JSON.stringify(photos));

    const endTime = Date.now();
    const responseTime = endTime - startTime;

    console.log('All photos fetched from JSONPlaceholder API and cached in Redis');

    res.json({
      success: true,
      data: photos,
      responseTime: `${responseTime}ms`,
      source: 'JSONPlaceholder API',
      message: `Data fetched from JSONPlaceholder API in ${responseTime}ms`,
      count: photos.length
    });
  } catch (error) {
    console.log('Error fetching photos:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching photos'
    });
  }
});

app.get('/photos/:id', async (req: Request, res: Response) => {
  const startTime = Date.now();
  const { id } = req.params;

  try {
    // Validate if ID is a number
    const photoId = parseInt(id);
    if (isNaN(photoId) || photoId < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid photo ID. Must be a positive number.'
      });
    }

    const cacheKey = `photo:${id}`;

    // Checking redis cache first
    const cachedPhoto = await redisClient.get(cacheKey);

    if (cachedPhoto) {
      const endTime = Date.now();
      const responseTime = endTime - startTime;

      console.log(`Photo ${id} served from Redis cache`);

      return res.json({
        success: true,
        data: JSON.parse(cachedPhoto),
        responseTime: `${responseTime}ms`,
        source: 'Redis Cache',
        message: `Photo fetched from Redis Cache in ${responseTime}ms`
      });
    }

    console.log(`Fetching photo ${id} from JSONPlaceholder API`);

    const response = await fetch(`https://jsonplaceholder.typicode.com/photos/${id}`);

    if (!response.ok) {
      const endTime = Date.now();
      const responseTime = endTime - startTime;

      return res.status(404).json({
        success: false,
        message: 'Photo not found'
      });
    }

    const photo = await response.json();

    // Caching in redis for 10 minutes
    await redisClient.setEx(cacheKey, 600, JSON.stringify(photo));

    const endTime = Date.now();
    const responseTime = endTime - startTime;

    console.log(`Photo ${id} fetched from JSONPlaceholder API and cached in Redis`);

    res.json({
      success: true,
      data: photo,
      responseTime: `${responseTime}ms`,
      source: 'JSONPlaceholder API',
      message: `Photo fetched from JSONPlaceholder API in ${responseTime}ms`
    });
  } catch (error) {
    console.log('Error fetching photo:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching photo'
    });
  }
});

app.delete('/clear-cache', async (req: Request, res: Response) => {
  try {
    // Clear all photo-related cache
    const keys = await redisClient.keys('photo:*');
    if (keys.length > 0) {
      await redisClient.del(keys);
    }
    await redisClient.del('all_photos');

    console.log(`Cache cleared: ${keys.length + 1} keys removed`);

    res.json({
      success: true,
      message: 'Redis cache cleared successfully',
      clearedKeys: keys.length + 1 // +1 for all_photos
    });
  } catch (error) {
    console.log('Error clearing cache:', error);
    res.status(500).json({
      success: false,
      message: 'Error clearing cache'
    });
  }
});

app.get('/health', async (req: Request, res: Response) => {
  const redisStatus = redisClient.isOpen ? 'connected' : 'disconnected';

  res.json({
    status: 'OK',
    redis: redisStatus,
    api: 'JSONPlaceholder',
    timestamp: new Date().toISOString()
  });
});

app.get('/cache-stats', async (req: Request, res: Response) => {
  try {
    const allPhotosKey = await redisClient.get('all_photos');
    const photoKeys = await redisClient.keys('photo:*');

    res.json({
      success: true,
      stats: {
        allPhotosCached: !!allPhotosKey,
        individualPhotosCached: photoKeys.length,
        totalCacheEntries: photoKeys.length + (allPhotosKey ? 1 : 0)
      }
    });
  } catch (error) {
    console.log('Error fetching cache stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching cache stats'
    });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
