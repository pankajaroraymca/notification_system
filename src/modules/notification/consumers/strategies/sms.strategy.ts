import { Injectable, Logger } from '@nestjs/common';
import { NotificationPayload, NotificationStrategy } from './notification.strategy';
import * as twilio from 'twilio';

@Injectable()
export class SmsStrategy implements NotificationStrategy {
    private readonly logger = new Logger(SmsStrategy.name);
    readonly channelType = 'sms';

    async send(payload: NotificationPayload): Promise<{ success: true; response: any } | { success: false; error: any }> {
        this.logger.log(`Attempting to send SMS to ${payload.recipient} via Twilio.`);
        
        try {
            console.log("Payload credentials:", payload);
            
            // 1. Extract credentials from the payload
            const { sid, token, fromNumber } = payload.credentials

            if (!sid || !token || !fromNumber) {
                throw new Error('Twilio credentials (sid, token, fromNumber) are missing from the payload.');
            }

            // 2. Initialize the Twilio client
            const client = twilio(sid, token);

            // 3. Send the message
            // Note: Twilio requires phone numbers in E.164 format (e.g., +918930499484)
            const messageResponse = await client.messages.create({
                to: payload.recipient,
                from: fromNumber,
                body: payload.message,
            });

            this.logger.log(`SMS sent successfully. Message SID: ${messageResponse.sid}`);
            
            // 4. Return a success response with the Twilio message SID
            return { success: true, response: { messageId: messageResponse.sid } };

        } catch (error) {
            this.logger.error(`Failed to send SMS via Twilio: ${error.message}`);
            return { success: false, error: error.message };
        }
    }
}