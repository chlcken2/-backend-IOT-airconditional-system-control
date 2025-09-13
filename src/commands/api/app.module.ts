import { Module } from '@nestjs/common';
import { DatabaseService } from '../../database.service';
import { CommandController } from './command.controller';
import { CommandRepository } from './command.repository';
import { CommandService } from './command.service';
import { DeviceRepository } from 'src/devices/api/device.repository';

@Module({
  imports: [],
  controllers: [CommandController],
  providers: [CommandService, CommandRepository, DatabaseService,DeviceRepository],
})
export class CommandModule {}
