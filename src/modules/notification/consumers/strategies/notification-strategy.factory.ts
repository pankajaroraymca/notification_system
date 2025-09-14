import { Inject, Injectable, InternalServerErrorException, OnModuleInit } from '@nestjs/common';
import { NOTIFICATION_STRATEGIES, NotificationStrategy } from './notification.strategy';
import { WhatsappStrategy } from './whatsapp.strategy';
import { SmsStrategy } from './sms.strategy';

@Injectable()
export class NotificationStrategyFactory implements OnModuleInit {
    private strategies: Map<string, NotificationStrategy> = new Map();

    constructor(
        private readonly whatsappStrategy: WhatsappStrategy,
        private readonly smsStrategy: SmsStrategy,
    ) { }

    onModuleInit() {
        this.strategies.set(this.whatsappStrategy.channelType, this.whatsappStrategy);
        this.strategies.set(this.smsStrategy.channelType, this.smsStrategy);
        // Add new strategies to the map here as well
    }


    public getStrategy(channelType: string): NotificationStrategy {
        const strategy = this.strategies.get(channelType);
        if (!strategy) {
            throw new InternalServerErrorException(`No strategy found for channel type: ${channelType}`);
        }
        return strategy;
    }
}