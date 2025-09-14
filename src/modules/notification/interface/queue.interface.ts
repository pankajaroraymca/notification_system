export interface IQueueMessage {
    id: string;
    traceId: string;
    payload: any;
    priority: number;
    retryCount: number;
    maxRetries: number;
    scheduledAt: number;
}

export interface IQueueService {
    publish(topic: string, message: IQueueMessage): Promise<void>;
}