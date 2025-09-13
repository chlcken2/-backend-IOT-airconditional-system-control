import { Const } from "./const";

/**
 * db model 정의 파일
 */
export interface Device {
  id: string;
  status: string; // 'online' | 'offline'
  lastPingAt: string; // ISO string format
  currentState: {
    power?: typeof Const.Power.ON | typeof Const.Power.OFF;
    temperature?: number;
    mode?: string;
    [key: string]: string | number | undefined;
  };
}

export interface Command {
  id: number; //명령 ID
  deviceId: string; // 대상 디바이스 ID
  type: string; // 명령 타입(power,temp...)
  value: string; // 명령 값
  status: string; // 'pending' | 'in-progress' | 'success' | 'failure' | 'expired'
  retryCount: number; // 재시도 횟수
  createdAt: string; // 명령 생성 시간
}

export interface DatabaseSchema {
  devices: Device[];
  commands: Command[];
}
