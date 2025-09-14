import { IsNotEmpty, IsString, IsNumber, IsEmail, IsMobilePhone, IsOptional } from 'class-validator';

export class NotificationRequestDto {
  @IsNotEmpty()
  @IsNumber()
  hospitalId: number;

  @IsNotEmpty()
  @IsString()
  mobile: string;

  @IsNotEmpty()
  @IsString()
  userName: string;

  @IsOptional()
  @IsNotEmpty()
  @IsEmail()
  email: string;
}