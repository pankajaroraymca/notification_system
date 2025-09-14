// This is a common interface for any data needed to send a notification
export interface NotificationPayload {
    message: string;
    recipient: string;
    credentials: any;
}

// The contract that all our channel strategies must follow
export interface NotificationStrategy {
    // A property to identify which channel this strategy handles
    readonly channelType: string;

    // The method to send the notification
    send(payload: NotificationPayload): Promise<{ success: true; response: any } | { success: false; error: any }>;
}

export const NOTIFICATION_STRATEGIES = 'NOTIFICATION_STRATEGIES';