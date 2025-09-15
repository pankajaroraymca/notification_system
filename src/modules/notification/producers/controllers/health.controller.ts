import { Controller, Get } from '@nestjs/common';
import { RedisService } from '../../../cache/notification-cache.service';

@Controller('health')
export class HealthController {
constructor(
    private cacheService: RedisService,
) {}

// Basic health check endpoint
@Get('redis')
async healthCheck() {
    // try {
    //     const isHealthy = await this.cacheService.isHealthy();
    //     return {
    //         status: isHealthy ? 'healthy' : 'unhealthy',
    //         cache: {
    //             status: isHealthy ? 'operational' : 'failed',
    //         },
    //         timestamp: new Date().toISOString(),
    //     };
    // } catch (error) {
    //     return {
    //         status: 'unhealthy',
    //         error: error.message,
    //         timestamp: new Date().toISOString(),
    //     };
    // }
}
}