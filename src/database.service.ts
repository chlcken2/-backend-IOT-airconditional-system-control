import { Injectable } from '@nestjs/common';
import { Config, JsonDB } from 'node-json-db';

/**
 * 공통으로 주입되는 DB Service
 */
@Injectable()
export class DatabaseService {
  private db: JsonDB;

  constructor() {
    this.db = new JsonDB(new Config(process.env.DB_PATH ?? 'data/seednDBTest', true));
  }

  getDatabase(): JsonDB {
    return this.db;
  }
}
