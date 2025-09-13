import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { CommandRegisterRequest } from './command.request.types';
import type { CommandRegisterResponse } from './command.response.types';
import { CommandService } from './command.service';

@ApiTags('commands')
@Controller('api/v1/commands')
export class CommandController {
  constructor(private readonly commandService: CommandService) {}

  @ApiOperation({ summary: '제어 명령 등록 API' })
  @ApiResponse({ status: 201, description: '제어 명령 등록 성공' })
  @Post()
  async commandRegister(
    @Body() body: CommandRegisterRequest,
  ): Promise<CommandRegisterResponse> {
    return this.commandService.executeCommand(body);
  }
}
