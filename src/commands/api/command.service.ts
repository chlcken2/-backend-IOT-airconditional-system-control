import { BadRequestException, Injectable } from '@nestjs/common';
import { Const } from '../../const';
import { DeviceRepository } from '../../devices/api/device.repository';
import { CommandUtils } from '../../utils';
import { CommandRepository } from './command.repository';
import { CommandRegisterRequest } from './command.request.types';
import { CommandRegisterResponse } from './command.response.types';

@Injectable()
export class CommandService {
  constructor(
    private readonly commandRepository: CommandRepository,
    private readonly deviceRepository: DeviceRepository,
  ) {}

  async executeCommand(
    command: CommandRegisterRequest,
  ): Promise<CommandRegisterResponse> {
    // body 값이 존재하는지 체크
    if (!CommandUtils.hasChanges(command)) {
      throw new BadRequestException('명령에 변경사항이 없습니다.');
    }

    // key:value 값이 올바른 값이 전달되었는지 체크
    CommandUtils.validateCommand(command);

    //데이터 가공, jest test 용이성을 위해 convertToFlat 생성
    const convertedCommandDto = CommandUtils.convertToFlat(command);

    const device = await this.deviceRepository.find(command.deviceId);

    if (!device) {
      // 해당 API는 디바이스에서 요청을 하는 API이므로 요청 당시에 deviceId가 존재한다고 가정해야 하는게 맞는것 같으나, 해당 과제에서는 미존재시 생성 처리
      await this.deviceRepository.createDeviceIfNotExists(convertedCommandDto);
    }

    // 중복 명령 체크
    const isDuplicate = await this.commandRepository.checkDuplicateCommand({
      ...convertedCommandDto,
      status: Const.CommandStatus.PENDING,
    });

    if (isDuplicate) {
      throw new BadRequestException('동일한 명령이 이미 등록되어 있습니다.');
    }

    return this.commandRepository.create({
      ...convertedCommandDto,
      status: Const.CommandStatus.PENDING,
    });
  }
}
