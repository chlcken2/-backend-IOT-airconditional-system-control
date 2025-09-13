import { Injectable, Logger } from '@nestjs/common';
import { Const } from 'src/const';
import { CommandRepository } from 'src/commands/api/command.repository';
import { Command } from '../../database.types';
import { DeviceRepository } from '../api/device.repository';
import { DeviceStatusResponse } from '../api/device.response.types';

@Injectable()
export class DeviceBatchService {
  constructor(
    private readonly commandRepository: CommandRepository,
    private readonly deviceRepository: DeviceRepository,
  ) {}

  /**
   * 디바이스 상태 업데이트
   * lastPingAt 기준으로 5분 이상 응답이 없으면 offline, 응답이 있으면 online
   * 오프라인 디바이스의 pending/in-progress 명령들을 expired로 처리
   */
  async checkDeviceStatus(): Promise<void> {
    try {
      // 디바이스 상태 테이블에서 모든 디바이스 상태 조회
      const [deviceStatuses, commands] = await Promise.all([
        this.deviceRepository.findAllDeviceStatus(),
        this.commandRepository.findAll(),
      ]);

      const now = new Date();
      const updatePromises: Promise<DeviceStatusResponse | null>[] = [];
      const expirePromises: Promise<void>[] = [];

      for (const deviceStatus of deviceStatuses) {
        const lastPingTime = new Date(deviceStatus.lastPingAt);
        const timeDiff = now.getTime() - lastPingTime.getTime();
        const fiveMinutesInMs = 5 * 60 * 1000; // 5분을 밀리초로

        // 5분 이상 응답이 없으면 offline, 응답이 있으면 online
        const newStatus =
          timeDiff >= fiveMinutesInMs
            ? Const.DeviceStatus.OFFLINE
            : Const.DeviceStatus.ONLINE;

        // 상태가 변경된 경우에만 업데이트
        if (deviceStatus.status !== newStatus) {
          updatePromises.push(
            this.deviceRepository.updateDeviceStatus(deviceStatus.deviceId, {
              status: newStatus,
              lastPingAt:
                newStatus === Const.DeviceStatus.ONLINE
                  ? now.toISOString()
                  : deviceStatus.lastPingAt,
            }),
          );

          // 디바이스가 오프라인이 된 경우, 해당 디바이스의 pending/in-progress 명령들을 expired로 처리
          if (newStatus === Const.DeviceStatus.ONLINE) {
            expirePromises.push(
              this.expireDeviceCommands(deviceStatus.deviceId, commands),
            );
          }
        }
      }

      // 모든 업데이트와 만료 처리를 병렬로 실행
      await Promise.all([...updatePromises, ...expirePromises]);
    } catch (error) {
      return;
    }
  }

  /**
   * 명령 만료 처리 (2분 이내 polling되지 않은 명령들)
   */
  async expirePendingCommands(): Promise<void> {
    try {
      const now = new Date();
      const twoMinutesInMs = 2 * 60 * 1000; // 2분을 밀리초로

      // pending 상태인 명령들 조회
      const pendingCommands = await this.commandRepository.findAllCond({
        status: Const.CommandStatus.PENDING,
      });

      if(pendingCommands.length === 0) {
        return;
      }

      const expirePromises = pendingCommands
        .filter((command) => {
          const createdAt = new Date(command.createdAt);
          const timeDiff = now.getTime() - createdAt.getTime();
          return timeDiff >= twoMinutesInMs;
        })
        .map(async (command) => {
          await this.commandRepository.update(command.id, {
            status: Const.CommandStatus.EXPIRED,
          });
          Logger.error(
            `명령 ${command.id}가 2분 이내 polling되지 않아 expired로 처리되었습니다.`,
          );
        });

      // 모든 만료 처리를 병렬로 실행
      await Promise.all(expirePromises);
    } catch (error) {
      Logger.error('명령 만료 처리 중 오류 발생:', error);
    }
  }

  /**
   * 특정 디바이스의 pending/in-progress 명령들을 expired로 처리
   */
  private async expireDeviceCommands(
    deviceId: string,
    commands: Command[],
  ): Promise<void> {
    try {
      // 해당 디바이스의 pending/in-progress 명령들 찾기
      const deviceCommands = commands.filter(
        (cmd) =>
          cmd.deviceId === deviceId &&
          (cmd.status === Const.CommandStatus.PENDING ||
            cmd.status === Const.CommandStatus.INPROGRESS),
      );

      // 모든 명령을 expired로 병렬 업데이트
      const updatePromises = deviceCommands.map((command) =>
        this.commandRepository.update(command.id, {
          status: Const.CommandStatus.EXPIRED,
        }),
      );

      await Promise.all(updatePromises);

      if (deviceCommands.length > 0) {
        // 실행 후 console로 보여주기 위해 console.log 찍음
        console.log(
          `디바이스 ${deviceId}의 ${deviceCommands.length}개 명령이 ${Const.CommandStatus.EXPIRED}로 처리되었습니다.`,
        );
      }
    } catch (error) {
      console.error(`디바이스 ${deviceId} 명령 만료 처리 중 오류 발생:`, error);
    }
  }
}
