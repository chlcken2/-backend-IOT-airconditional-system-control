/**
 * DTO : 데이터 변환용 모델
 */

// 제어 명령 요청 type JSON 구조 변환
export class CommandRequestDto {
  deviceId: string;
  type: string;
  value: string;
  status?: string;
}