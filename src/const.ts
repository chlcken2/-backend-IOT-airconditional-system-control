/**
 * 공통적으로 사용되는 상수값 정의
 */

export namespace Const {
  export namespace Power {
    export const ON = 'on';
    export const OFF = 'off';
  }

  export namespace Temperature {
    export const MIN = 16;
    export const MAX = 30;
  }

  export namespace Mode {
    export const COOL = 'cool';
    export const HEAT = 'heat';
    export const FAN = 'fan';
  }

  export namespace FanSpeed {
    export const LOW = 'low';
    export const MEDIUM = 'medium';
    export const HIGH = 'high';
  }

  export namespace Timer {
    export const MIN = 0;
    export const MAX = 24 * 60; // 24시간 (24 * 60분)
  }

  export namespace CommandStatus {
    export const PENDING = 'pending';
    export const INPROGRESS = 'in-progress';
    export const SUCCESS = 'success';
    export const FAILURE = 'failure';
    export const EXPIRED = 'expired';
  }

  export namespace DeviceStatus {
    export const ONLINE = 'online';
    export const OFFLINE = 'offline';
  }
}
