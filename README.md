# Iot AIR CONDITIONER DEVICE CONTROL SYSTEM (NestJS)
### 🇯🇵 [日本語](#日本語)   |   🇰🇷 [한국어](#한국어)

---
### 日本語


## 実装の背景と目的 (Why this system?)

本プロジェクトは、IoT環境においてエアコンなどのデバイスを安定的に制御するためのサーバー側制御システムを想定して実装されました。
特に、実際のIoT環境で頻繁に発生する以下の課題を考慮しています。

#### 1. デバイスは常にオンラインではない
IoTデバイスはネットワークの状態や電源の問題などで、いつでもオフラインになる可能性があります。
サーバー側でコマンドを「送信した」という事実だけでは、実際の実行を保証できません。
→ 即時Push方式ではなく、デバイスによるポーリング（Polling）ベースの制御構造を採用しました。

#### 2. コマンドは「要求」であり「即時実行」ではない
ユーザーが制御リクエストを送るタイミングと、デバイスが実際にコマンドを受信・実行するタイミングは異なる場合があります。
重複したコマンドや古いコマンド、未実行のコマンドを区別する必要があります。
→ コマンドを状態マシン (pending → in-progress → success/failure/expired) で管理するように設計しました。

#### 3. 失敗を前提とした設計が必要
デバイスの実行失敗は例外ではなく、正常なケースとして扱う必要があります。
一時的な失敗（ネットワーク、デバイスのビジー状態など）を考慮する必要があります。
→ 失敗したコマンドは1回までリトライし、その後最終的な失敗として処理するポリシーを導入しました。

#### 4. サーバーによるデバイスの「現在状態」の把握
単にコマンドを管理するだけでは、デバイスの生存確認ができません。
非リアルタイム接続の構造では、最終通信時刻が重要になります。
→ ポーリング時に lastPingAt を更新し、バッチ作業を通じてオンライン/オフライン状態を自動判定するように実装しました。

#### 5. 課題環境を考慮した技術選定
RDBの設計よりもロジックとフロー自体に集中するため、JSONファイルベースのDB (node-json-db) を使用しました。
複雑なインフラなしでIoT制御フローを説明できる最小単位を目指しました。

---

## 技術スタック

- Backend: NestJS
- Database: node-json-db (JSONファイルベース)
- Scheduling: @nestjs/schedule (バッチ処理)
- Testing: Jest (Unit Test)

---

## システムアーキテクチャ

### プロジェクト構造
```bash
src/
├── commands/           # コマンド管理モジュール
│   └── api/            # コマンドAPI
├── devices/            # デバイス管理モジュール
│   ├── api/            # デバイスAPI
│   └── batch/          # バッチ処理
├── database/           # データベース関連
└── utils/              # ユーティリティ関数
```
### 主要コンポーネント

1. Command API Module: 制御コマンドの登録および管理
2. Device API Module: デバイス状態の管理およびコマンドのポーリング
3. Device Batch Module: デバイスの死活監視およびコマンドの有効期限処理

---

## API 仕様

### ユーザー向け API

制御コマンド登録
- Endpoint: POST /api/v1/commands
- Request Body:
```json
  {
    "id": "number",
    "deviceId": "string",
    "type": {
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
### デバイス向け API

**命令 Polling**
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

**コマンドポーリング**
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

コマンド実行結果の送信
- Endpoint: POST /api/v1/devices/execute-result
- Request Body:
```json 
  {
    "commandId": "number",
    "deviceId": "string",
    "commandStatus": "string"
  }
```
---

## バッチ処理 (Batch Jobs)

### デバイス状態管理
- 実行周期: 60秒ごと
- ロジック: lastPingAt を基準に、5分以上応答がない場合は offline、応答がある場合は online に更新。

### コマンド有効期限処理
- 実行周期: 60秒ごと
- ロジック: 登録されたコマンドが2分以内にポーリングされない場合、expired 状態に変更。

---

## 主要な設計判断事項

1. Repository パターン: 各ドメインごとにCRUD関数を最小限に実装し、管理ポイントを削減。Serviceから動的にパラメータを受け取ることで柔軟性を確保しました。
2. ドメインの分離: Command（命令）と Device（デバイス）ドメインを明確に分離しました。
3. リトライポリシー: デバイスからの実行結果が FAILURE の場合、リトライカウントを増やし、次回のポーリングで再度コマンドが送信されるよう設計しました（最大1回のリトライ）。
4. バリデーション: 実行速度と型の安全性を考慮しつつ、今回は utils を通じて温度範囲 (16~30度) や必須パラメータの整合性を検証しています。

---

## 実行方法

### 開発環境の起動
npm install
npm run start:dev

### データベース（JSON）の場所
```bash
- ./data/seednDBTest.json
```
### Swagger ドキュメント
- URL: http://localhost:3000/api

### テストの実行
```bash
npm test -- src/utils.spec.ts
```
---

### 한국어

## 구현 배경 및 목적 (Why this system?)

이 프로젝트는 IoT 환경에서 에어컨과 같은 디바이스를 안정적으로 제어하기 위한 서버 측 제어 시스템을 가정하고 구현했습니다.

특히 실제 IoT 환경에서 자주 발생하는 다음과 같은 문제들을 고려했습니다.

#### 1. 디바이스는 항상 온라인이 아니다

IoT 디바이스는 네트워크 상태, 전원 문제 등으로 언제든 오프라인이 될 수 있음

서버에서 명령을 “보냈다”는 사실만으로 실제 실행을 보장할 수 없음

→ 즉시 Push 방식이 아닌, 디바이스 Polling 기반 제어 구조를 채택했습니다.

#### 2. 명령은 “요청”이지 “즉시 실행”이 아니다

사용자가 제어 요청을 보내는 시점과
디바이스가 실제로 명령을 수신·실행하는 시점은 다를 수 있음

중복 명령, 오래된 명령, 실행되지 않은 명령을 구분할 필요가 있음

→ 명령을 **상태 머신(pending → in-progress → success/failure/expired)**으로 관리하도록 설계했습니다.

#### 3. 실패를 전제로 한 설계가 필요하다

디바이스 실행 실패는 예외가 아니라 정상적인 케이스

일시적인 실패(네트워크, 디바이스 Busy 등)를 고려해야 함

→ 실패한 명령은 1회 재시도 후 최종 실패 처리하는 정책을 두었습니다.

#### 4. 서버는 디바이스의 “현재 상태”를 알아야 한다

단순히 명령만 관리하면, 디바이스가 살아있는지 판단할 수 없음

실시간 연결이 아닌 구조에서는 마지막 통신 시점이 중요함

→ Polling 시 lastPingAt을 갱신하고,
→ 배치 작업을 통해 온라인 / 오프라인 상태를 자동 판단하도록 구현했습니다.

#### 5. 과제 환경을 고려한 기술 선택

RDB 설계보다 로직과 흐름 자체에 집중하기 위해
JSON 파일 기반 DB(node-json-db)를 사용

복잡한 인프라 없이도 IoT 제어 플로우를 설명할 수 있는 최소 단위를 목표로 함

결과적으로 이 시스템은

- 비동기 IoT 제어 흐름

- 명령 신뢰성 관리

- 디바이스 상태 추적

- 명령 유효 기간 및 실패 처리

를 하나의 서버에서 책임지는 구조를 목표로 구현되었습니다.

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
