export enum HospitalCategoryEnum {
    CENTRAL = 'central',
    STATE = 'state',
    PRIVATE = 'private',
}

export enum NotificationChannelEnum {
    SMS = 'sms',
    WHATSAPP = 'whatsapp'
}

export enum NotificationStatus {
    QUEUED = 'QUEUED',
    PROCESSING = 'PROCESSING',
    SENT = 'SENT',
    DELIVERED = 'DELIVERED',
    FAILED = 'FAILED',
    RETRY = 'RETRY'
}