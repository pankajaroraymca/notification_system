# Notification Service

This is a robust notification service built with NestJS. It is designed to send notifications through multiple channels (like SMS and WhatsApp) with support for priority-based fallbacks, rate limiting, and detailed status tracking. The system uses Kafka for message queuing to ensure reliability and scalability.

## Table of Contents

- [Requirements](#requirements)
- [Project Setup](#project-setup)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [Application Flow](#application-flow)
- [Database Entities](#database-entities)

## Requirements

- Node.js (v18 or higher)
- NestJS
- npm
- PostgreSQL
- Redis
- Kafka

## Project Setup

1.  **Clone the repository**
    ```bash
    git clone <https://github.com/pankajaroraymca/notification_system>
    cd backend
    ```

2.  **Install dependencies**
    ```bash
    npm install
    ```

3.  **Set up environment variables**
    Create a `.env` file in the root of the project for your development environment.

    ```env
    # Application Configuration
    NODE_ENV=development
    PORT=7500

    # Database Configuration
    DB_HOST=localhost
    DB_PORT=5432
    DB_USERNAME=postgres
    DB_PASSWORD=postgres
    DB_DATABASE=iq
    DB_SCHEMA=backend

    # Redis Configuration
    REDIS_HOST=localhost
    REDIS_PORT=6379

    # Kafka Configuration
    KAFKA_BROKERS=localhost:9092
    KAFKA_CLIENT_ID=notification-service
    KAFKA_PRODUCER_CLIENT_ID=notification-producer
    ```

## Running the Application

You can run the application in development mode using the following npm scripts:

```bash
# Development mode
$ npm run start

# Watch mode (restarts on file changes)
$ npm run start:dev
```

## Application Flow

1.  **Request Initiation**: An HTTP POST request is sent to the `/notification/send` endpoint with hospital, user details.
2.  **Producer Service**: The [`NotificationProducerService`](src/modules/notification/producers/notification-producer.service.ts) receives the request.
    - It fetches the hospital's notification configuration (channels, priorities, credentials) from the database, caching it in Redis to reduce database load.
    - A tracking record is created in the `notification_tracking` table with a `QUEUED` status.
    - A message payload is constructed and published to the `notification_queue` Kafka topic.
3.  **Consumer Service**: The [`NotificationConsumer`](src/modules/notification/consumers/notification.consumer.ts) listens to the `notification_queue` topic.
    - For each message, it creates a master `notification_requests` record.
    - It attempts to send the notification using the highest priority channel. It checks daily rate limits for the channel using Redis.
    - **On Success**: An attempt is logged as `SUCCESS`, the master request status is updated to `SENT`, and a final status update is published to the `notification_status_updates_topic`.
    - **On Failure**: An attempt is logged as `FAILURE`. If a fallback channel (lower priority) exists, the message is re-queued to `notification_queue` to try the next channel.
    - **Final Failure**: If all channels fail, the master request status is set to `FAILED`, and the message is moved to the `notification_dlq_queue` (Dead Letter Queue).
4.  **Status Listener**: The [`NotificationStatusListenerService`](src/modules/notification/producers/notification-status-listner.service.ts) listens to the `notification_status_updates_topic` and updates the original `notification_tracking` record to either `SENT` or `FAILED`.

## Database Entities

This project uses TypeORM to manage the following database entities:

-   **Hospital Management**
    -   [`Hospital`](src/modules/hospital/entities/hospital.entity.ts): Stores hospital information.
    -   [`HospitalCategory`](src/modules/hospital/entities/hospital-category.ts): Defines hospital categories (e.g., CENTRAL, STATE).
    -   [`User`](src/modules/users/entities/user.entity.ts): Stores user details associated with a hospital.

-   **Notification Configuration**
    -   [`NotificationChannel`](src/modules/notification/producers/entities/notification-channels.entity.ts): Defines available notification channels (e.g., SMS, WHATSAPP).
    -   [`CategoryChannelConfig`](src/modules/notification/producers/entities/category-channel-config.entity.ts): Links hospital categories to notification channels, defining priority, limits, and templates.
    -   [`CategoryChannelCredential`](src/modules/notification/producers/entities/creds.entity.ts): Securely stores credentials for each channel configuration.

-   **Notification Tracking & Logging**
    -   [`NotificationTracking`](src/modules/notification/producers/entities/notifications.entity.ts): A high-level log created by the producer to track the initial request and its final status.
    -   [`NotificationRequest`](src/modules/notification/consumers/entities/notification-request.entity.ts): A master record for a notification job, managed by the consumer.
    -   [`NotificationAttemptLog`](src/modules/notification/consumers/entities/notification-attempt-log.entity.ts): A detailed log for each individual sending attempt on any channel.

    ## Sample Data (SQL)

Below are the SQL queries to insert sample data into the database. These queries assume the schema `backend` and auto-incrementing primary keys.

### `hospital_category`

```sql
-- filepath: /home/pankaj/Documents/IQ/backend/sample-data.sql
INSERT INTO backend.hospital_categories (name, description, is_active) VALUES
('central', 'Hospitals funded and managed by central government', true),
('state', 'Hospitals managed by respective state governments', true),
('private', 'Privately owned and managed hospitals', true);
```

### `hospital`

```sql
-- filepath: /home/pankaj/Documents/IQ/backend/sample-data.sql
INSERT INTO backend.hospitals (name, category_id, address, city, state, pincode, contact_phone, contact_email, is_active) VALUES
('AIIMS Delhi', 1, 'Ansari Nagar', 'New Delhi', 'Delhi', '110029', '01126588500', 'contact@aiims.edu', true),
('Safdarjung Hospital', 1, 'Ring Road', 'New Delhi', 'Delhi', '110029', '01126707200', 'info@safdarjunghospital.in', true),
('JIPMER', 1, 'Gorimedu', 'Puducherry', 'Puducherry', '605006', '04132271000', 'info@jipmer.edu.in', true),
('Sion Hospital', 2, 'Sion', 'Mumbai', 'Maharashtra', '400022', '02224073000', 'contact@sionhospital.org', true),
('Osmania General Hospital', 2, 'Afzal Gunj', 'Hyderabad', 'Telangana', '500012', '04024600146', 'info@osmaniahospital.in', true),
('NRS Medical College', 2, 'Sealdah', 'Kolkata', 'West Bengal', '700014', '03322654321', 'info@nrsmedical.edu', true),
('Apollo Hospitals', 3, 'Greams Road', 'Chennai', 'Tamil Nadu', '600006', '04428293333', 'apollo@apollohospitals.com', true),
('Fortis Hospital', 3, 'Bannerghatta Road', 'Bengaluru', 'Karnataka', '560076', '08066214444', 'info@fortishealthcare.com', true),
('Max Super Speciality Hospital', 3, 'Saket', 'New Delhi', 'Delhi', '110017', '01126515050', 'info@maxhealthcare.com', true);
```

### `notification_channel`

```sql
-- filepath: /home/pankaj/Documents/IQ/backend/sample-data.sql
INSERT INTO backend.notification_channels (name, display_name, description, is_active) VALUES
('whatsapp', 'WhatsApp', 'Primary communication channel for sending notifications via WhatsApp', true),
('sms', 'SMS', 'Fallback channel for sending notifications via text message', true);
```

### `category_channel_config`

```sql
-- filepath: /home/pankaj/Documents/IQ/backend/sample-data.sql
INSERT INTO backend.category_channel_configs (category_id, channel_id, priority, daily_limit, is_active, template_content) VALUES
(1, 1, 1, 1000, true, 'Hi {patientName},\n\nGood news! Your medical report from *{hospitalName}* is ready for viewing.\n\nYou can access your report securely by clicking the link below:\n{reportLink}\n\nFor your privacy, please do not forward this message or share the link.\n\nRegards,\nThe {hospitalName} Team'),
(1, 2, 2, NULL, true, 'Dear {patientName}, your medical report from {hospitalName} is ready. View it securely at: {reportLink}. Please do not share this link.'),
(2, 2, 1, 500, true, 'Dear {patientName}, your medical report from {hospitalName} is ready. View it securely at: {reportLink}. Please do not share this link.'),
(2, 1, 2, NULL, true, 'Dear {patientName},\n\nYour invoice from your recent visit to *{hospitalName}* is now available.\n\nPlease use the secure link below to review the details and complete your payment:\n{reportLink}\n\nThank you,\nThe {hospitalName} Billing Department'),
(3, 1, 1, NULL, true, 'Hi {patientName},\n\nGood news! Your medical report from *{hospitalName}* is ready for viewing.\n\nYou can access your report securely by clicking the link below:\n{reportLink}\n\nFor your privacy, please do not forward this message or share the link.\n\nRegards,\nThe {hospitalName} Team');
```

### `category_channel_credential`

```sql
-- filepath: /home/pankaj/Documents/IQ/backend/sample-data.sql
INSERT INTO backend.category_channel_credentials(category_channel_config_id, expires_at, is_active, sid, token, from_number) VALUES
(1, NULL, true, 'ACba0585ea729d174392a2814beda6f0aa', 'df2fb527da76bd3a55db1856e799cff3', '+12408028730'),
(2, NULL, true, 'ACba0585ea729d174392a2814beda6f0aa', 'df2fb527da76bd3a55db1856e799cff3', '+12408028730'),
(3, NULL, true, 'ACba0585ea729d174392a2814beda6f0aa', 'df2fb527da76bd3a55db1856e799cff3', '+12408028730'),
(4, NULL, true, 'ACba0585ea729d174392a2814beda6f0aa', 'df2fb527da76bd3a55db1856e799cff3', '+12408028730'),
(5, NULL, true, 'ACba0585ea729d174392a2814beda6f0aa', 'df2fb527da76bd3a55db1856e799cff3', '+12408028730');
```

## API Usage

### Send Notification

To initiate the notification process, send a `POST` request to the `/notification/send` endpoint with the hospital and user details.

**Sample cURL Request:**

```bash
curl --location 'http://localhost:7500/notification/send' \
--header 'Content-Type: application/json' \
--data '{
    "hospitalId": 6,
    "mobile": "+918930499484",
    "userName": "Pankaj Arora"
}'
```

> **Important Note:** The SMS functionality is configured with a trial Twilio account. Therefore, SMS messages can only be successfully sent to phone numbers that have been verified in the Twilio console.