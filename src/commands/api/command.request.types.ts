// 제어 타입 예시:
// {
//   "power": "on",
//   "temperature": 25,
//   "mode": "cool",
//   "fanSpeed": "medium",
//   "timer": 30
// }
export interface CommandRegisterRequest {
  id: number;
  deviceId: string;
  type: Record<string, string | number>;
}
