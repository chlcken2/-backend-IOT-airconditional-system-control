import { Const } from "src/const";

export interface DeviceResponse {
  id: string;
  status: string;
  lastPingAt: string;
  currentState: Record<string, string>;
}

export interface DeviceCommandResponse {
  id: number;
  deviceId: string;  
  type: string;
  value: string;
  status: string;
  retryCount: number;
  createdAt: string;
  lastPingAt: string;
  success?: boolean;
}

export interface DeviceCommandResultResponse {
  success: boolean;
  status: string;
}

export interface DeviceStatusResponse {
  id: number;
  deviceId: string;
  status: typeof Const.DeviceStatus.ONLINE | typeof Const.DeviceStatus.OFFLINE;
  lastPingAt: string;
  createdAt: string;
}
