/**
 * 제어 명령 API Response 타입 정의
 *
 * ResponseType의 type:value를 Record 타입으로 사용하지 않은 이유:
 * 1. DB 스키마 구조에 맞춤
 * 2. Flutter 앱에서 Dio HTTP 클라이언트 사용 시,
 *    중첩된 객체 구조는 데이터 접근 복잡성을 증가시키므로
 *    평면화된 구조로 설계 (leaf 앱이 Flutter로 구현되었다고 가정)
 */
export interface CommandRegisterResponse {
  id: number;
  deviceId: string;
  type: string;
  value: string;
  status: string;
  retryCount: number;
  createdAt: string;
}
