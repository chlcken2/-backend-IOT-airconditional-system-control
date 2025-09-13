import { BadRequestException, Injectable } from '@nestjs/common';
import { CommandRepository } from 'src/commands/api/command.repository';
import { Const } from 'src/const';
import { DeviceRepository } from './device.repository';
import { DeviceCommandResultRequest } from './device.request.types';
import {
  DeviceCommandResponse,
  DeviceCommandResultResponse,
} from './device.response.types';

@Injectable()
export class DeviceService {
  constructor(
    private readonly deviceRepository: DeviceRepository,
    private readonly commandRepository: CommandRepository,
  ) {}

  /**
   * retryCount === 0 인 경우 
   * retryCount 증가 처리, pending 상태로 변경
   * 강제 polling 로직 호출해서 다시 명령 처리하도록 처리
   * retryCount === 1 인 경우
   * return null
   * @param id 
   * @returns 
   */
  async getDeviceCommandWithRetry(id: string): Promise<DeviceCommandResponse | null> {
    const command = await this.commandRepository.findByDeviceId(id);
    if(!command) {
      return null;
    }

    if(command.retryCount === 0) {
      await this.commandRepository.update(command.id, {
        retryCount: command.retryCount + 1,
        status: Const.CommandStatus.PENDING,
      });
      return this.getDeviceCommand(id);
    } 

      return null;
  }

  async getDeviceCommand(id: string): Promise<DeviceCommandResponse | null> {
    //병렬로 조회
    const [command, device] = await Promise.all([
      this.commandRepository.findByDeviceId(id),
      this.deviceRepository.find(id),
    ]);

    if (!command) {
      throw new BadRequestException('명령을 찾을 수 없습니다.');
    }

    if (!device) {
      throw new BadRequestException('디바이스를 찾을 수 없습니다.');
    }

    // 디바이스의 lastPingAt을 현재 시간으로 업데이트
    await this.deviceRepository.updateDeviceLastPingAtById(id);

    if (command.status === Const.CommandStatus.PENDING) {
      // 명령 상태를 in-progress로 업데이트
      await this.commandRepository.update(command.id, {
        status: Const.CommandStatus.INPROGRESS,
      });
    }

    const response: DeviceCommandResponse = {
      id: command.id,
      deviceId: command.deviceId,
      type: command.type,
      value: command.value,
      status: Const.CommandStatus.INPROGRESS, // status를 위해 재조회할지, 그냥 in-progress 값으로 처리할지 고민하다가 조회 비용을 아끼고자 재조회를 하지 않는 것으로 처리
      retryCount: command.retryCount,
      createdAt: command.createdAt,
      lastPingAt: device.lastPingAt,
    };

    return response;
  }

  async updateCommandResult(
    request: DeviceCommandResultRequest,
  ): Promise<DeviceCommandResponse | null> {
    const { commandId, deviceId, commandStatus } = request;

    // 명령 조회
    const command = await this.commandRepository.find(commandId);

    if (!command) {
      throw new BadRequestException('명령을 찾을 수 없습니다.');
    }

    if (command.deviceId !== deviceId) {
      throw new BadRequestException('동일한 요청 디바이스가 아닙니다.');
    }

    // pending 상태면 에러 처리, inprogress에서 실행되는 로직
    if (command.status === Const.CommandStatus.PENDING) {
      throw new BadRequestException('아직 실행되지 않은 명령입니다.');
    }

    // in-progress 상태가 아니면 에러 처리
    if (command.status !== Const.CommandStatus.INPROGRESS) {
      throw new BadRequestException('이미 처리된 명령입니다.');
    }

    await Promise.all([
      // command status 업데이트,
      this.commandRepository.update(command.id, {
        status: commandStatus,
      }),
      //device status online 업데이트, lastPing update
      this.deviceRepository.update(command.deviceId, {
        status: Const.DeviceStatus.ONLINE,
        lastPingAt: new Date().toISOString(),
      }),
    ]);

    const [findedCommand, findedDevice] = await Promise.all([
      this.commandRepository.find(command.id),
      this.deviceRepository.find(command.deviceId),
    ]);

    if(!findedCommand || !findedDevice) {
      throw new BadRequestException('명령 또는 디바이스를 찾을 수 없습니다.');
    }

    return {
      id: findedCommand.id,
      deviceId: findedCommand.deviceId,
      type: findedCommand.type,
      value: findedCommand.value,
      status: commandStatus,
      retryCount: findedCommand.retryCount,
      createdAt: findedCommand.createdAt,
      lastPingAt: findedDevice.lastPingAt,
      success: commandStatus === Const.CommandStatus.SUCCESS,      
    };
  }
}
