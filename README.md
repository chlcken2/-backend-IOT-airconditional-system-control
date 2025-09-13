# IoT 기반 에어컨 제어 시스템 구현


## 기술 스택

- **Backend**: NestJS
- **Database**: node-json-db (JSON 파일 기반)
- **Scheduling**: @nestjs/schedule (배치 작업)
- **Testing**: Jest (Unit Test) (e2e는 시간관계상 생략)

## 시스템 아키텍처

### 프로젝트 구조

```bash
src/
├── commands/           # 명령 관리 모듈
│   └── api/            # 명령 API
├── devices/            # 디바이스 관리 모듈
│   ├── api/            # 디바이스 API
│   └── batch/          # 배치 작업
├── database/           # 데이터베이스 관련
└── utils/              # 유틸리티 함수
```

### 핵심 컴포넌트

1. **Command API Module**: 제어 명령 등록 및 관리
2. **Device API Module**: 디바이스 상태 관리 및 명령 polling
3. **Device Batch Module**: 디바이스 상태 점검 및 명령 만료 처리


## API 명세

### 사용자 API

**제어 명령 등록**
- **Endpoint**: `POST /api/v1/commands`
- **Request Body**:
  ```json
  {
    "id": "number",
    "deviceId": "string",
    "type": {
      // 아래 타입 중 하나의 데이터가 전달된다고 가정했습니다.
      "power": "on" | "off",
      "temperature": 16-30,
      "mode": "cool" | "heat" | "fan",
      "fanSpeed": "low" | "medium" | "high",
      "timer": 0-1440
    }
  }
  ```
- **Response**:
  ```json
  {
    "id": "number",
    "deviceId": "string",
    "type": "string",
    "value": "string",
    "status": "string",
    "retryCount": "number",
    "createdAt": "string"
  }
  ```

### 디바이스 API

**명령 Polling**
- **Endpoint**: `GET /api/v1/devices/{deviceId}`
- **Response**:
  ```json
  {
    "id": "number",
    "deviceId": "string",
    "type": "string",
    "value": "string",
    "status": "string",
    "retryCount": "number",
    "createdAt": "string",
    "lastPingAt": "string"
  } | null
  ```

**명령 실행 결과 전달**
- **Endpoint**: `POST /api/v1/devices/execute-result`
- **Request Body**:
  ```json
  {
    "commandId": "number",
    "deviceId": "string",
    "commandStatus": "string"
  }
  ```

  - **Response**:
  ```json
  {
    "success": "boolean",
    "status": "string"
  }
  ```

## 배치 작업

### 디바이스 상태 관리
- **실행 주기**: 60초마다
- **로직**: `lastPingAt` 기준으로 5분 이상 응답이 없으면 `offline`, 응답이 있으면 `online` 상태로 업데이트

### 명령 만료 처리
- **실행 주기**: 60초마다
- **로직**: 등록된 명령이 2분 이내 polling되지 않으면 `expired` 상태로 변경

## 핵심 기능 구현

### 명령 상태 관리
- `pending` → `in-progress` → `success`/`failure`/`expired`
- 중복 명령 등록 거부
- 실패한 명령 1회 재시도 후 실패 처리

### 유효성 검증
- 온도 범위: 16~30도
- 제어 타입별 값 검증
- 필수 파라미터 검증

### 디바이스 상태 추적
- Polling 시마다 `lastPingAt` 업데이트
- 5분 이상 응답 없음 시 자동 offline 처리
- 오프라인 디바이스의 pending/in-progress 명령 자동 만료 처리




## 주요 설계 결정사항

1. **Repository 패턴**: 각 도메인별로 CRUD 함수를 최소한으로 구현하여 관리포인트를 줄이고, service에서 매개변수를 동적으로 받아 유연하게 처리하고자 했습니다.
2. **도메인 관리**: Command와 device 도메인을 명확하게 구분하여 관리하고자 했습니다.
3. **상황 가정**: 사용자가 API를 통해 에어컨 제어 명령을 등록할 때 commandId, deviceId가 body에 전달되는것이 "실제 플로우이지 않을까" 라고 생각하나, 해당 과제에서는 초기 데이터가 생성되도록 로직을 구현했습니다.
4. **파라미터 검증**: requestBody 값의 검증을 typia 라이브러리를 이용하면 type 검증 + 런타임과 JSON 파싱 과정에서 속도 이점이 있지만 라이브러리라 생략하고 utils로 검증만 했습니다.
5. **실패한 명령은 1회 재시도 후 실패 처리**
   - 디바이스가 명령 실행 결과를 전달하는 API의 값이 "FAILURE"이면 명령을 polling하는 API 강제 재시도하고, retryCount 증가, 맞는지는 모르겠음
## 실행 방법

### 개발 환경 실행
```bash
npm install
npm run start:dev
```

### DB 위치 
- ./data/seednDBTest.json

### Swagger 문서
- 파일 별도 첨부
- 링크: http://localhost:3000/api  

### unit 테스트 코드 
#### 바이브 코딩으로 생성
#### 실행
```bash
# Unit Test
npm test -- src/utils.spec.ts
```