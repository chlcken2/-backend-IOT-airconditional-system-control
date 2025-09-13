import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import type { DeviceCommandResultRequest } from './device.request.types';
import {
  DeviceCommandResponse,
  DeviceCommandResultResponse,
} from './device.response.types';
import { DeviceService } from './device.service';
import { Const } from 'src/const';

@ApiTags('devices')
@Controller('api/v1/devices')
export class DeviceController {
  constructor(private readonly deviceService: DeviceService) {}

  @ApiOperation({ summary: '디바이스가 명령을 polling하는 API' })
  @ApiParam({ name: 'id', description: 'deviceId : string' })
  @ApiResponse({ status: 200, description: '디바이스 명령 정보 또는 null' })
  @Get(':id')
  async pollingDeviceCommand(
    @Param('id') id: string,
  ): Promise<DeviceCommandResponse | null> {
    return this.deviceService.getDeviceCommand(id);
  }

  @ApiOperation({ summary: '디바이스가 명령 실행 결과를 전달하는 API' })
  @ApiResponse({ status: 201, description: '명령 처리 결과' })
  @Post('execute-result')
  async executeCommandResult(
    @Body() body: DeviceCommandResultRequest,
  ): Promise<DeviceCommandResponse | null> {
    // 실패한 명령은 1회 재시도 후 실패 처리 로직
    if (body.commandStatus === Const.CommandStatus.FAILURE) {      
      return this.deviceService.getDeviceCommandWithRetry(body.deviceId);
    }
    return this.deviceService.updateCommandResult(body);
  }
}
