import { BadRequestException } from '@nestjs/common';
import { CommandRegisterRequest } from './commands/api/command.request.types';
import { CommandUtils } from './utils';

describe('CommandUtils', () => {
  describe('convertToFlat', () => {
    it('CreateCommandRequest를 CommandRequestDto로 올바르게 변환해야 한다', () => {
      const command: CommandRegisterRequest = {
        id: 1,
        deviceId: 'device-001',
        type: {
          power: 'on'
        }
      };

      const result = CommandUtils.convertToFlat(command);

      expect(result).toEqual({
        deviceId: 'device-001',
        type: 'power',
        value: 'on'
      });
    });

    it('여러 타입이 있을 때 첫 번째 항목만 변환해야 한다', () => {
      const command: CommandRegisterRequest = {
        id: 1,
        deviceId: 'device-001',
        type: {
          temperature: 25,
          mode: 'cool'
        }
      };

      const result = CommandUtils.convertToFlat(command);

      expect(result).toEqual({
        deviceId: 'device-001',
        type: 'temperature',
        value: '25'
      });
    });
  });

  describe('hasChanges', () => {
    it('유효한 명령이 있을 때 true를 반환해야 한다', () => {
      const command: CommandRegisterRequest = {
        id: 1,
        deviceId: 'device-001',
        type: {
          power: 'on'
        }
      };

      const result = CommandUtils.hasChanges(command);

      expect(result).toBe(true);
    });

    it('deviceId가 없을 때 false를 반환해야 한다', () => {
      const command: CommandRegisterRequest = {
        id: 1,
        deviceId: '',
        type: {
          power: 'on'
        }
      };

      const result = CommandUtils.hasChanges(command);

      expect(result).toBe(false);
    });

    it('type이 비어있을 때 false를 반환해야 한다', () => {
      const command: CommandRegisterRequest = {
        id: 1,
        deviceId: 'device-001',
        type: {}
      };

      const result = CommandUtils.hasChanges(command);

      expect(result).toBe(false);
    });

    it('deviceId와 type이 모두 없을 때 false를 반환해야 한다', () => {
      const command: CommandRegisterRequest = {
        id: 1,
        deviceId: '',
        type: {}
      };

      const result = CommandUtils.hasChanges(command);

      expect(result).toBe(false);
    });
  });

  describe('validateCommand', () => {
    describe('power 검증', () => {
      it('유효한 power 값이면 true를 반환해야 한다', () => {
        const command: CommandRegisterRequest = {
          id: 1,
          deviceId: 'device-001',
          type: {
            power: 'on'
          }
        };

        expect(() => CommandUtils.validateCommand(command)).not.toThrow();
        expect(CommandUtils.validateCommand(command)).toBe(true);
      });

      it('잘못된 power 값이면 BadRequestException을 던져야 한다', () => {
        const command: CommandRegisterRequest = {
          id: 1,
          deviceId: 'device-001',
          type: {
            power: 'invalid'
          }
        };

        expect(() => CommandUtils.validateCommand(command)).toThrow(BadRequestException);
        expect(() => CommandUtils.validateCommand(command)).toThrow('power는 on 또는 off여야 합니다.');
      });
    });

    describe('temperature 검증', () => {
      it('유효한 temperature 값이면 true를 반환해야 한다', () => {
        const command: CommandRegisterRequest = {
          id: 1,
          deviceId: 'device-001',
          type: {
            temperature: 25
          }
        };

        expect(() => CommandUtils.validateCommand(command)).not.toThrow();
        expect(CommandUtils.validateCommand(command)).toBe(true);
      });

      it('최소값 미만이면 BadRequestException을 던져야 한다', () => {
        const command: CommandRegisterRequest = {
          id: 1,
          deviceId: 'device-001',
          type: {
            temperature: 15
          }
        };

        expect(() => CommandUtils.validateCommand(command)).toThrow(BadRequestException);
        expect(() => CommandUtils.validateCommand(command)).toThrow('temperature는 16~30 사이의 값이어야 합니다.');
      });

      it('최대값 초과면 BadRequestException을 던져야 한다', () => {
        const command: CommandRegisterRequest = {
          id: 1,
          deviceId: 'device-001',
          type: {
            temperature: 31
          }
        };

        expect(() => CommandUtils.validateCommand(command)).toThrow(BadRequestException);
        expect(() => CommandUtils.validateCommand(command)).toThrow('temperature는 16~30 사이의 값이어야 합니다.');
      });
    });

    describe('mode 검증', () => {
      it('유효한 mode 값이면 true를 반환해야 한다', () => {
        const validModes = ['cool', 'heat', 'fan'];
        
        validModes.forEach(mode => {
          const command: CommandRegisterRequest = {
            id: 1,
            deviceId: 'device-001',
            type: {
              mode: mode
            }
          };

          expect(() => CommandUtils.validateCommand(command)).not.toThrow();
          expect(CommandUtils.validateCommand(command)).toBe(true);
        });
      });

      it('잘못된 mode 값이면 BadRequestException을 던져야 한다', () => {
        const command: CommandRegisterRequest = {
          id: 1,
          deviceId: 'device-001',
          type: {
            mode: 'invalid'
          }
        };

        expect(() => CommandUtils.validateCommand(command)).toThrow(BadRequestException);
        expect(() => CommandUtils.validateCommand(command)).toThrow('mode는 cool, heat, fan 중 하나여야 합니다.');
      });
    });

    describe('fanSpeed 검증', () => {
      it('유효한 fanSpeed 값이면 true를 반환해야 한다', () => {
        const validFanSpeeds = ['low', 'medium', 'high'];
        
        validFanSpeeds.forEach(fanSpeed => {
          const command: CommandRegisterRequest = {
            id: 1,
            deviceId: 'device-001',
            type: {
              fanSpeed: fanSpeed
            }
          };

          expect(() => CommandUtils.validateCommand(command)).not.toThrow();
          expect(CommandUtils.validateCommand(command)).toBe(true);
        });
      });

      it('잘못된 fanSpeed 값이면 BadRequestException을 던져야 한다', () => {
        const command: CommandRegisterRequest = {
          id: 1,
          deviceId: 'device-001',
          type: {
            fanSpeed: 'invalid'
          }
        };

        expect(() => CommandUtils.validateCommand(command)).toThrow(BadRequestException);
        expect(() => CommandUtils.validateCommand(command)).toThrow('fanSpeed는 high,medium,low 중 하나여야 합니다.');
      });
    });

    describe('timer 검증', () => {
      it('유효한 timer 값이면 true를 반환해야 한다', () => {
        const command: CommandRegisterRequest = {
          id: 1,
          deviceId: 'device-001',
          type: {
            timer: 30
          }
        };

        expect(() => CommandUtils.validateCommand(command)).not.toThrow();
        expect(CommandUtils.validateCommand(command)).toBe(true);
      });

      it('최소값 미만이면 BadRequestException을 던져야 한다', () => {
        const command: CommandRegisterRequest = {
          id: 1,
          deviceId: 'device-001',
          type: {
            timer: -1
          }
        };

        expect(() => CommandUtils.validateCommand(command)).toThrow(BadRequestException);
        expect(() => CommandUtils.validateCommand(command)).toThrow('timer는 0분부터 1440분 사이의 값이어야 합니다.');
      });

      it('최대값 초과면 BadRequestException을 던져야 한다', () => {
        const command: CommandRegisterRequest = {
          id: 1,
          deviceId: 'device-001',
          type: {
            timer: 1441
          }
        };

        expect(() => CommandUtils.validateCommand(command)).toThrow(BadRequestException);
        expect(() => CommandUtils.validateCommand(command)).toThrow('timer는 0분부터 1440분 사이의 값이어야 합니다.');
      });
    });

    describe('지원하지 않는 타입', () => {
      it('지원하지 않는 타입이면 BadRequestException을 던져야 한다', () => {
        const command: CommandRegisterRequest = {
          id: 1,
          deviceId: 'device-001',
          type: {
            unsupported: 'value'
          }
        };

        expect(() => CommandUtils.validateCommand(command)).toThrow(BadRequestException);
        expect(() => CommandUtils.validateCommand(command)).toThrow('지원하지 않는 제어 타입입니다: unsupported');
      });
    });

    describe('복합 명령 검증', () => {
      it('여러 유효한 타입이 포함된 명령이면 true를 반환해야 한다', () => {
        const command: CommandRegisterRequest = {
          id: 1,
          deviceId: 'device-001',
          type: {
            power: 'on',
            temperature: 25,
            mode: 'cool'
          }
        };

        expect(() => CommandUtils.validateCommand(command)).not.toThrow();
        expect(CommandUtils.validateCommand(command)).toBe(true);
      });

      it('하나라도 잘못된 값이 포함되면 BadRequestException을 던져야 한다', () => {
        const command: CommandRegisterRequest = {
          id: 1,
          deviceId: 'device-001',
          type: {
            power: 'on',
            temperature: 35, // 잘못된 값
            mode: 'cool'
          }
        };

        expect(() => CommandUtils.validateCommand(command)).toThrow(BadRequestException);
        expect(() => CommandUtils.validateCommand(command)).toThrow('temperature는 16~30 사이의 값이어야 합니다.');
      });
    });
  });
});
