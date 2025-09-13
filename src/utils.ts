import { BadRequestException } from '@nestjs/common';
import { Const } from './const';
import { CommandRequestDto } from './commands/api/command.dto';
import { CommandRegisterRequest } from './commands/api/command.request.types';

/**
 * 제어 명령 유효성 검사 service
 */
export namespace CommandUtils {
  /**
   * CommandRegisterRequest의 type Record를 CommandRequestDto로 변환 (body에서 첫 번째 항목만 들어온다고 가정)
   */
  export const convertToFlat = (command: CommandRegisterRequest): CommandRequestDto => {
    const [type, value] = Object.entries(command.type)[0];
    
    return {
      deviceId: command.deviceId,
      type: type,
      value: String(value)
    };
  };

  /**
   * 명령에 실제 변경사항이 있는지 검증
   * 모든 필드가 undefined이면 false 반환 (얼리리턴 대상)
   */
  export const hasChanges = (command: CommandRegisterRequest): boolean => {
    return !!(command.deviceId && Object.keys(command.type).length > 0);
  };

  /**
   * 전체 명령 유효성 검사
   */
  export const validateCommand = (command: CommandRegisterRequest): boolean => {
    // 각 type의 key-value 쌍을 검증
    for (const [key, value] of Object.entries(command.type)) {
      switch (key) {
        case 'power':
          if (value !== Const.Power.ON && value !== Const.Power.OFF) {
            throw new BadRequestException('power는 on 또는 off여야 합니다.');
          }
          break;
        case 'temperature':
          if (
            typeof value === 'number' &&
            (value < Const.Temperature.MIN || value > Const.Temperature.MAX)
          ) {
            throw new BadRequestException(
              `temperature는 ${Const.Temperature.MIN}~${Const.Temperature.MAX} 사이의 값이어야 합니다.`,
            );
          }
          break;
        case 'mode':
          if (
            value !== Const.Mode.COOL &&
            value !== Const.Mode.HEAT &&
            value !== Const.Mode.FAN
          ) {
            throw new BadRequestException(
              `mode는 ${Const.Mode.COOL}, ${Const.Mode.HEAT}, ${Const.Mode.FAN} 중 하나여야 합니다.`,
            );
          }
          break;
        case 'fanSpeed':
          if (
            value !== Const.FanSpeed.HIGH &&
            value !== Const.FanSpeed.MEDIUM &&
            value !== Const.FanSpeed.LOW
          ) {
            throw new BadRequestException(
              `fanSpeed는 ${Const.FanSpeed.HIGH},${Const.FanSpeed.MEDIUM},${Const.FanSpeed.LOW} 중 하나여야 합니다.`,
            );
          }
          break;
        case 'timer':
          if (
            typeof value === 'number' &&
            (value < Const.Timer.MIN || value > Const.Timer.MAX)
          ) {
            throw new BadRequestException(
              `timer는 ${Const.Timer.MIN}분부터 ${Const.Timer.MAX}분 사이의 값이어야 합니다.`,
            );
          }
          break;
        default:
          throw new BadRequestException(
            `지원하지 않는 제어 타입입니다: ${key}`,
          );
      }
    }

    return true;
  };
}
