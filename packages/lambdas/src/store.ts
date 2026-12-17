import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  ScanCommand,
} from '@aws-sdk/lib-dynamodb';
import { Journey } from '@fogmod/core';

export interface JourneyStore {
  createJourney(journey: Journey): Promise<Journey>;
  getJourney(journeyId: string): Promise<Journey | null>;
  listJourneys(): Promise<Journey[]>;
  listActiveJourneys(): Promise<Journey[]>;
  findJourneysByTrain(trainNumber: string): Promise<Journey[]>;
  updateJourney(journey: Journey): Promise<Journey>;
  deleteJourney(journeyId: string): Promise<void>;
}

const TERMINAL_STATES = new Set(['COMPLETED', 'MISSED']);

export class DynamoDbJourneyStore implements JourneyStore {
  private readonly doc: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor(tableName: string, client?: DynamoDBClient) {
    this.tableName = tableName;
    this.doc = DynamoDBDocumentClient.from(client ?? new DynamoDBClient({}), {
      marshallOptions: { removeUndefinedValues: true },
    });
  }

  async createJourney(journey: Journey): Promise<Journey> {
    await this.doc.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          pk: `JOURNEY#${journey.journeyId}`,
          sk: 'META',
          entityType: 'JOURNEY',
          ...journey,
        },
      })
    );
    return journey;
  }

  async getJourney(journeyId: string): Promise<Journey | null> {
    const res = await this.doc.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { pk: `JOURNEY#${journeyId}`, sk: 'META' },
      })
    );
    if (!res.Item) return null;
    const { pk: _pk, sk: _sk, entityType: _et, ...journey } = res.Item;
    return journey as Journey;
  }

  async listJourneys(): Promise<Journey[]> {
    const res = await this.doc.send(
      new ScanCommand({
        TableName: this.tableName,
        FilterExpression: 'entityType = :et',
        ExpressionAttributeValues: { ':et': 'JOURNEY' },
      })
    );
    return (res.Items ?? []).map((item) => {
      const { pk: _pk, sk: _sk, entityType: _et, ...journey } = item;
      return journey as Journey;
    });
  }

  async listActiveJourneys(): Promise<Journey[]> {
    const all = await this.listJourneys();
    return all.filter((j) => !TERMINAL_STATES.has(j.alertState));
  }

  async findJourneysByTrain(trainNumber: string): Promise<Journey[]> {
    const active = await this.listActiveJourneys();
    return active.filter(
      (j) =>
        j.leg1.trainNumber === trainNumber || j.leg2.trainNumber === trainNumber
    );
  }

  async updateJourney(journey: Journey): Promise<Journey> {
    return this.createJourney(journey);
  }

  async deleteJourney(journeyId: string): Promise<void> {
    await this.doc.send(
      new DeleteCommand({
        TableName: this.tableName,
        Key: { pk: `JOURNEY#${journeyId}`, sk: 'META' },
      })
    );
  }
}

export class InMemoryJourneyStore implements JourneyStore {
  private readonly items = new Map<string, Journey>();

  constructor(seed: Journey[] = []) {
    for (const j of seed) {
      this.items.set(j.journeyId, j);
    }
  }

  async createJourney(journey: Journey): Promise<Journey> {
    this.items.set(journey.journeyId, structuredClone(journey));
    return journey;
  }

  async getJourney(journeyId: string): Promise<Journey | null> {
    const item = this.items.get(journeyId);
    return item ? structuredClone(item) : null;
  }

  async listJourneys(): Promise<Journey[]> {
    return Array.from(this.items.values())
      .map((j) => structuredClone(j))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async listActiveJourneys(): Promise<Journey[]> {
    return (await this.listJourneys()).filter((j) => !TERMINAL_STATES.has(j.alertState));
  }

  async findJourneysByTrain(trainNumber: string): Promise<Journey[]> {
    return (await this.listActiveJourneys()).filter(
      (j) =>
        j.leg1.trainNumber === trainNumber || j.leg2.trainNumber === trainNumber
    );
  }

  async updateJourney(journey: Journey): Promise<Journey> {
    this.items.set(journey.journeyId, structuredClone(journey));
    return journey;
  }

  async deleteJourney(journeyId: string): Promise<void> {
    this.items.delete(journeyId);
  }
}
