import { Module } from '@nestjs/common';
import { DatabaseService } from '../../database.service';
import { CommandRepository } from '../../commands/api/command.repository';
import { DeviceController } from './device.controller';
import { DeviceRepository } from './device.repository';
import { DeviceService } from './device.service';

@Module({
  imports: [],
  controllers: [DeviceController],
  providers: [
    DeviceService,
    DeviceRepository,
    DatabaseService,
    CommandRepository,
  ],
})
export class DeviceApiModule {}
