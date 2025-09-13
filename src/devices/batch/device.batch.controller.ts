import { Controller, Post } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DeviceBatchService } from './device.batch.service';

/**
 * 디바이스 상태 점검 (배치 작업)
 * 수동으로 API 테스트를 위해 controller로 생성 + @Post 데코레이터 추가
 */
@ApiTags('batch')
@Controller('batch')
export class DeviceBatchController {
  constructor(private readonly deviceBatchService: DeviceBatchService) {}

  @ApiOperation({ summary: '디바이스 상태 관리' })
  @ApiResponse({ status: 201, description: '디바이스 상태 점검 완료' })
  @Post('check-device-status')
  @Cron(CronExpression.EVERY_MINUTE)
  async getDeviceStatus() {
    await this.deviceBatchService.checkDeviceStatus();
  }

  @ApiOperation({ summary: '명령 만료 처리' })
  @ApiResponse({ status: 201, description: '명령 만료 처리 완료' })
  @Post('expire-commands')
  @Cron(CronExpression.EVERY_MINUTE)
  async expireCommands() {
    await this.deviceBatchService.expirePendingCommands();
  }
}
