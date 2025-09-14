import { Body, Controller, Post, ValidationPipe } from "@nestjs/common";
import { Type } from "class-transformer";
import { IsNotEmpty, IsNumber } from "class-validator";
import { NotificationProducerService } from "../notification-producer.service";
import { NotificationRequestDto } from "../dto/notification.dto";

export class SendNotificationRequestDto {
    @IsNumber()
    @IsNotEmpty()
    @Type(() => Number)
    hospital_id: number;

    @IsNumber()
    @IsNotEmpty()
    @Type(() => Number)
    user_id: number;
}

@Controller('notification')
export class NotificationController {

    constructor(
        private notificationService: NotificationProducerService,
    ) { }

    @Post('send')
    async sendNotification(@Body(ValidationPipe) dto: NotificationRequestDto) {
        try {
            const result = await this.notificationService.sendNotification(dto);

            return {
                ...result,
                status: 'success',
                message: 'Notification queued successfully'
            };
        } catch (error) {
            throw error;
        }
    }

}