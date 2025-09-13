import { BadRequestException, Injectable } from '@nestjs/common';
import { JsonDB } from 'node-json-db';
import { Const } from '../../const';
import { DatabaseService } from '../../database.service';
import { CommandRequestDto } from './command.dto';
import { CommandRegisterResponse } from './command.response.types';

@Injectable()
export class CommandRepository {
  private db: JsonDB;

  constructor(private databaseService: DatabaseService) {
    this.db = this.databaseService.getDatabase();
  }

  /**
   * 명령 생성
   */
  async create(
    commandDto: CommandRequestDto,
  ): Promise<CommandRegisterResponse> {
    // 새로운 ID 생성 (1부터 시작하여 자동 증가)
    const newId = await this.generateNextId();

    const commandData: CommandRegisterResponse = {
      id: newId,
      deviceId: commandDto.deviceId,
      type: commandDto.type, // 키 (예: "temperature")
      value: commandDto.value, // 값 (예: "16")
      status: commandDto.status || Const.CommandStatus.PENDING,
      retryCount: 0,
      createdAt: new Date().toISOString(),
    };

    await this.db.push(`/commands/${commandData.id}`, commandData);
    return commandData;
  }

  /**
   * 명령 조회 (단일)
   */
  async find(id: number): Promise<CommandRegisterResponse | null> {
    try {
      const command = await this.db.getData(`/commands/${id}`);
      if (!command) {
        return null;
      }
      return command;
    } catch (error) {
      throw new BadRequestException('find command error.');
    }
  }

  /**
   * command table 중 deviceId로 조회
   * @param deviceId
   * @returns
   */
  async findByDeviceId(
    deviceId: string,
  ): Promise<CommandRegisterResponse | null> {
    try {
      const commands = await this.db.getData('/commands');
      const commandArray = Object.values(commands) as CommandRegisterResponse[];

      return commandArray.find((cmd: CommandRegisterResponse) => cmd.deviceId === deviceId) || null;
    } catch (error) {
      throw new BadRequestException('findByDeviceId command error.');
    }
  }
  /**
   * 모든 명령 조회
   */
  async findAll(): Promise<CommandRegisterResponse[]> {
    try {
      const commands = await this.db.getData('/commands');
      return Object.values(commands) as CommandRegisterResponse[];
    } catch (error) {
      throw new BadRequestException('findAllCond command error.');
    }
  }

  /**
   * 조건에 따른 명령 조회
   */
  async findAllCond(
    conditions: Partial<CommandRegisterResponse>,
  ): Promise<CommandRegisterResponse[]> {
    try {
      const commands = await this.db.getData('/commands');
      const commandArray = Object.values(commands) as CommandRegisterResponse[];

      return commandArray.filter((cmd: CommandRegisterResponse) => {
        return Object.entries(conditions).every(([key, value]) => {
          if (key === 'type' && typeof value === 'object') {
            return cmd[key as keyof CommandRegisterResponse] === JSON.stringify(value);
          }
          return cmd[key as keyof CommandRegisterResponse] === value;
        });
      });
    } catch (error) {
      return [];
    }
  }

  /**
   * 명령 업데이트
   */
  async update(
    id: number,
    updateData: Partial<CommandRegisterResponse>,
  ): Promise<CommandRegisterResponse | null> {
    try {
      const command = await this.db.getData(`/commands/${id}`);
      if (!command) {
        return null;
      }

      const updatedCommand = { ...command, ...updateData };
      await this.db.push(`/commands/${id}`, updatedCommand);
      return updatedCommand;
    } catch (error) {
      throw new BadRequestException('update command not found data.');
    }
  }

  /**
   * 중복 명령 체크
   * database.json의 commands 객체 구조에 맞춰 가장 최신 데이터 명령의 중복 조회 체크
   */
  async checkDuplicateCommand(commandDto: CommandRequestDto): Promise<boolean> {
    try {
      // commands 객체 전체 조회
      const commandsObj = await this.db.getData('/commands');

      if (!commandsObj || Object.keys(commandsObj).length === 0) {
        return false; // 명령이 없으면 중복 없음
      }

      // 해당 디바이스의 가장 최근 명령 찾기 (createdAt 기준)
      let mostRecentCommand = null;
      let mostRecentTime = new Date(0);

      for (const commandId in commandsObj) {
        const command = commandsObj[commandId];
        if (command.deviceId === commandDto.deviceId) {
          const commandTime = new Date(command.createdAt);
          if (commandTime > mostRecentTime) {
            mostRecentTime = commandTime;
            mostRecentCommand = command;
          }
        }
      }

      // 가장 최근 명령과 중복 체크
      if (mostRecentCommand) {
        return (
          mostRecentCommand.type === commandDto.type &&
          mostRecentCommand.value === commandDto.value
        );
      }

      return false;
    } catch (error) {
      // commands가 없으면 중복 없음
      return false;
    }
  }

  /**
   * 명령 ID 생성 (1부터 시작하여 자동 증가)
   * 이런 내부 함수를 만들기 보단, db 조회하는 함수와, maxId 만드는 함수를 분리하여 maxId 만드는 함수만 unit test검증을 하면 좋겠다는 생각을 했으나,
   * 파일의 복잡성 증가와 구조에대한 설명을 추가적으로 해야하므로 생략
   */
  private async generateNextId(): Promise<number> {
    try {
      const commands = await this.db.getData('/commands');
      const commandArray = Object.values(commands) as CommandRegisterResponse[];

      if (commandArray.length === 0) {
        return 1; // 첫 번째 명령
      }

      // 기존 ID 중 최대값을 찾아서 +1
      const maxId = Math.max(...commandArray.map((cmd: any) => cmd.id || 0));
      return maxId + 1;
    } catch (error) {
      // commands가 없으면 첫 번째 명령
      return 1;
    }
  }
}
