import { Module } from '@nestjs/common';

import { DeviceModule } from './devices/device.module';
import { CommandModule } from './commands/api/app.module';

@Module({
  imports: [DeviceModule, CommandModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
