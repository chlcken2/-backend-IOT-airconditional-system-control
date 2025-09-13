import { Module } from '@nestjs/common';
import { DeviceBatchModule } from './batch/app.module';
import { DeviceApiModule } from './api/app.module';


@Module({
  imports: [
    DeviceBatchModule, DeviceApiModule
  ],
  controllers: [],
  providers: [],
})
export class DeviceModule {}
