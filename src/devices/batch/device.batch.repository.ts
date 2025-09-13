
import { Injectable } from '@nestjs/common';
import { JsonDB } from "node-json-db";
import { DatabaseService } from '../../database.service';

@Injectable()
export class DeviceBatchRepository {
  private db: JsonDB;

  constructor(private databaseService: DatabaseService) {
    this.db = this.databaseService.getDatabase();
  }
}
