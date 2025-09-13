import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { DatabaseService } from '../../database.service';
import { CommandRepository } from '../../commands/api/command.repository';
import { DeviceRepository } from '../api/device.repository';
import { DeviceBatchController } from './device.batch.controller';
import { DeviceBatchRepository } from './device.batch.repository';
import { DeviceBatchService } from './device.batch.service';

@Module({
  imports: [ScheduleModule.forRoot()],
  controllers: [DeviceBatchController],
  providers: [
    DeviceBatchService,
    DeviceBatchRepository,
    DatabaseService,
    CommandRepository,
    DeviceRepository,
  ],
})
export class DeviceBatchModule {}
