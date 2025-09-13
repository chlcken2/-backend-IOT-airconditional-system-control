import { BadRequestException, Injectable } from '@nestjs/common';
import { JsonDB } from 'node-json-db';
import { CommandRequestDto } from 'src/commands/api/command.dto';
import { Const } from 'src/const';
import { DatabaseService } from '../../database.service';
import {
  DeviceCommandResponse,
  DeviceResponse,
  DeviceStatusResponse,
} from './device.response.types';

@Injectable()
export class DeviceRepository {
  private db: JsonDB;

  constructor(private databaseService: DatabaseService) {
    this.db = this.databaseService.getDatabase();
  }

  /**
   * 디바이스 생성
   */
  async create(
    deviceData: Partial<DeviceCommandResponse>,
  ): Promise<DeviceCommandResponse> {
    const newId = await this.generateNextId();

    const device: DeviceCommandResponse = {
      id: newId,
      ...deviceData,
      lastPingAt: new Date().toISOString(),
    } as DeviceCommandResponse;

    await this.db.push(`/devices/${device.id}`, device);
    return device;
  }

  /**
   * 디바이스 상태 생성
   */
  async createDeviceStatus(deviceId: string): Promise<DeviceStatusResponse> {
    const newId = await this.generateNextId();

    const deviceStatus: DeviceStatusResponse = {
      id: newId,
      deviceId,
      status: 'online',
      lastPingAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    await this.db.push(`/deviceStatus/${deviceStatus.id}`, deviceStatus);
    return deviceStatus;
  }

  /**
   * 다음 ID 생성 (1부터 시작하여 자동 증가)
   */
  private async generateNextId(): Promise<number> {
    try {
      const devices = await this.db.getData('/devices');
      const deviceArray = Object.values(devices) as DeviceCommandResponse[];

      if (deviceArray.length === 0) {
        return 1; // 첫 번째 디바이스
      }

      // 기존 ID 중 최대값을 찾아서 +1
      const maxId = Math.max(
        ...deviceArray.map((device: DeviceCommandResponse) => device.id || 0),
      );
      return maxId + 1;
    } catch (error) {
      // devices가 없으면 첫 번째 디바이스
      return 1;
    }
  }

  /**
   * 디바이스 조회 (단일)
   */
  async find(id: string): Promise<DeviceResponse | null> {
    try {
      const device = await this.db.getData(`/devices/${id}`);
      if (!device) {
        return null;
      }
      return device;
    } catch (error) {
      return null;
    }
  }

  async createDeviceIfNotExists(
    deviceData: Partial<CommandRequestDto>,
  ): Promise<void> {
    try {
      const exists = await this.db.exists(`/devices/${deviceData.deviceId}`);
      if (!exists) {
        const newDevice = {
          id: deviceData.deviceId,
          status: Const.DeviceStatus.ONLINE,
          lastPingAt: new Date().toISOString(),
          currentState: {
            [String(deviceData.type)]: deviceData.value,
          },
        };
        await this.db.push(`/devices/${deviceData.deviceId}`, newDevice);
      }
    } catch (error) {
      console.error(`디바이스 ${deviceData.deviceId} 생성 중 오류:`, error);
    }
  }

  /**
   * 모든 디바이스 조회
   */
  async findAll(): Promise<DeviceCommandResponse[]> {
    try {
      const devices = await this.db.getData('/devices');
      return Object.values(devices) as DeviceCommandResponse[];
    } catch (error) {
      return [];
    }
  }

  /**
   * 모든 디바이스 상태 조회
   */
  async findAllDeviceStatus(): Promise<DeviceStatusResponse[]> {
    try {
      const deviceStatuses = await this.db.getData('/deviceStatus');
      return Object.values(deviceStatuses) as DeviceStatusResponse[];
    } catch (error) {
      return [];
    }
  }

  /**
   * 조건에 따른 디바이스 조회
   */
  async findAllCond(
    conditions: Partial<DeviceCommandResponse>,
  ): Promise<DeviceCommandResponse[]> {
    try {
      const devices = await this.db.getData('/devices');
      const deviceArray = Object.values(devices) as DeviceCommandResponse[];

      return deviceArray.filter((device: DeviceCommandResponse) => {
        return Object.entries(conditions).every(([key, value]) => {
          return device[key as keyof DeviceCommandResponse] === value;
        });
      });
    } catch (error) {
      return [];
    }
  }

  /**
   * 디바이스 업데이트
   */
  async update(
    id: string,
    updateData: Partial<DeviceStatusResponse>,
  ): Promise<DeviceCommandResponse | null> {
    try {
      const device = await this.db.getData(`/devices/${id}`);
      if (!device) {
        return null;
      }

      const updatedDevice = { ...device, ...updateData };
      await this.db.push(`/devices/${id}`, updatedDevice);
      return updatedDevice;
    } catch (error) {
      throw new BadRequestException('update device not found data.');
    }
  }

  /**
   * 디바이스 상태 업데이트
   */
  async updateDeviceStatus(
    deviceId: string,
    updateData: Partial<DeviceStatusResponse>,
  ): Promise<DeviceStatusResponse | null> {
    try {
      const deviceStatuses = await this.db.getData('/deviceStatus');
      const deviceStatusArray = Object.values(
        deviceStatuses,
      ) as DeviceStatusResponse[];

      const deviceStatusIndex = deviceStatusArray.findIndex(
        (status) => status.deviceId === deviceId,
      );

      if (deviceStatusIndex === -1) {
        return null;
      }

      const updatedStatus = {
        ...deviceStatusArray[deviceStatusIndex],
        ...updateData,
      };
      await this.db.push(
        `/deviceStatus/${deviceStatusArray[deviceStatusIndex].id}`,
        updatedStatus,
      );
      return updatedStatus;
    } catch (error) {
      return null;
    }
  }

  /**
   * 디바이스 lastPingAt 업데이트
   */
  async updateDeviceLastPingAtById(id: string): Promise<void> {
    try {
      const device = await this.db.getData(`/devices/${id}`);
      const currentTime = new Date().toISOString();
      await this.db.push(`/devices/${id}`, {
        ...device,
        lastPingAt: currentTime,
      });
    } catch (error) {
      console.error(
        `디바이스 ${id}의 lastPingAt 업데이트 중 오류 발생:`,
        error,
      );
      throw error;
    }
  }

  /**
   * 디바이스 ID로 디바이스 상태 조회
   */
  async findDeviceStatusByDeviceId(
    deviceId: string,
  ): Promise<DeviceStatusResponse | null> {
    try {
      const deviceStatuses = await this.db.getData('/deviceStatus');
      const deviceStatusArray = Object.values(
        deviceStatuses,
      ) as DeviceStatusResponse[];

      const deviceStatus = deviceStatusArray.find(
        (status) => status.deviceId === deviceId,
      );

      return deviceStatus || null;
    } catch (error) {
      return null;
    }
  }
}
