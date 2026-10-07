import fs from "fs";
import path from "path";
import crypto from "crypto";
import { MongoClient, type Collection, type FindCursor } from "mongodb";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "studyquest_db.json");

export type Query<T = any> = Record<string, any>;
type SortOrder = Record<string, 1 | -1>;
type Projection = Record<string, number>;

interface FindChain<T> {
  sort(sortOrder: SortOrder): FindChain<T>;
  limit(count: number): FindChain<T>;
  project(projection: Projection): FindChain<T>;
  toArray(): Promise<T[]>;
}

interface CollectionLike<T extends Record<string, any> = any> {
  find(query?: Query): FindChain<T>;
  findOne(query?: Query): Promise<T | null>;
  insertOne(doc: Partial<T>): Promise<{ insertedId: string }>;
  insertMany(docs: Partial<T>[]): Promise<{ insertedIds: Record<number, string>; insertedCount: number }>;
  updateOne(query: Query, update: { $set?: Partial<T> }): Promise<{ modifiedCount: number }>;
  updateMany(query: Query, update: { $set?: Partial<T> }): Promise<{ modifiedCount: number }>;
  deleteOne(query: Query): Promise<{ deletedCount: number }>;
  deleteMany(query: Query): Promise<{ deletedCount: number }>;
}

class LocalCollection<T extends Record<string, any> = any> {
  private name: string;
  private db: LocalDB;

  constructor(name: string, db: LocalDB) {
    this.name = name;
    this.db = db;
  }

  private getDocs(): T[] {
    const data = this.db.getData();
    if (!data[this.name]) {
      data[this.name] = [];
    }
    return data[this.name];
  }

  private matches(doc: any, query: Query): boolean {
    for (const key of Object.keys(query)) {
      const condition = query[key];

      if (key === "$or" && Array.isArray(condition)) {
        const matchesAny = condition.some((subQuery) => this.matches(doc, subQuery));
        if (!matchesAny) return false;
        continue;
      }

      if (
        condition && 
        typeof condition === "object" && 
        !Array.isArray(condition) && 
        !(condition instanceof Date) &&
        Object.keys(condition).some(k => k.startsWith("$"))
      ) {
        if ("$gte" in condition) {
          const docVal = doc[key] instanceof Date ? doc[key].toISOString() : doc[key];
          const queryVal = condition.$gte instanceof Date ? condition.$gte.toISOString() : condition.$gte;
          if (docVal < queryVal) return false;
        }
        if ("$lte" in condition) {
          const docVal = doc[key] instanceof Date ? doc[key].toISOString() : doc[key];
          const queryVal = condition.$lte instanceof Date ? condition.$lte.toISOString() : condition.$lte;
          if (docVal > queryVal) return false;
        }
        if ("$in" in condition && Array.isArray(condition.$in)) {
          if (!condition.$in.includes(doc[key])) return false;
        }
        if ("$eq" in condition) {
          if (doc[key] !== condition.$eq) return false;
        }
      } else {
        const docVal = doc[key]?.toString();
        const queryVal = condition?.toString();
        if (docVal !== queryVal) {
          return false;
        }
      }
    }
    return true;
  }

  find(query: Query = {}): FindChain<T> {
    const all = this.getDocs();
    const filtered = Object.keys(query).length === 0 ? [...all] : all.filter((d) => this.matches(d, query));
    let sortOrder: SortOrder | undefined;
    let limitCount: number | undefined;
    let projection: Projection | undefined;

    const chain: FindChain<T> = {
      sort: (order) => {
        sortOrder = order;
        return chain;
      },
      limit: (count) => {
        limitCount = count;
        return chain;
      },
      project: (fields) => {
        projection = fields;
        return chain;
      },
      toArray: async () => {
        let result = [...filtered];
        if (sortOrder) {
          const [sortKey, direction] = Object.entries(sortOrder)[0] || ["_id", -1];
          result.sort((a, b) => {
            const left = a[sortKey];
            const right = b[sortKey];
            if (left === right) return 0;
            if (left > right) return direction === 1 ? 1 : -1;
            return direction === 1 ? -1 : 1;
          });
        }
        if (limitCount !== undefined) result = result.slice(0, limitCount);
        const selectedProjection = projection;
        if (selectedProjection) {
          const included = Object.keys(selectedProjection).filter((key) => selectedProjection[key] === 1);
          const excluded = Object.keys(selectedProjection).filter((key) => selectedProjection[key] === 0);
          result = result.map((doc) => {
            if (included.length > 0) {
              const projected: Record<string, any> = {};
              for (const key of included) if (key in doc) projected[key] = doc[key];
              if (selectedProjection._id !== 0 && "_id" in doc) projected._id = doc._id;
              return projected as T;
            }
            const projected = { ...doc };
            for (const key of excluded) delete projected[key];
            return projected;
          });
        }
        return result;
      },
    };

    return chain;
  }

  async findOne(query: Query = {}): Promise<T | null> {
    const all = this.getDocs();
    const doc = all.find((d) => this.matches(d, query));
    return doc ? JSON.parse(JSON.stringify(doc)) : null;
  }

  async insertOne(doc: Partial<T>): Promise<{ insertedId: string }> {
    const _id = doc._id || crypto.randomUUID().replace(/-/g, "").slice(0, 24);
    const newDoc = { ...doc, _id } as unknown as T;
    const all = this.getDocs();
    all.push(newDoc);
    this.db.save();
    return { insertedId: _id };
  }

  async insertMany(docs: Partial<T>[]): Promise<{ insertedIds: Record<number, string>; insertedCount: number }> {
    const insertedIds: Record<number, string> = {};
    const all = this.getDocs();
    docs.forEach((doc, idx) => {
      const _id = doc._id || crypto.randomUUID().replace(/-/g, "").slice(0, 24);
      const newDoc = { ...doc, _id } as unknown as T;
      all.push(newDoc);
      insertedIds[idx] = _id;
    });
    this.db.save();
    return { insertedIds, insertedCount: docs.length };
  }

  async updateOne(query: Query, update: { $set?: Partial<T> }): Promise<{ modifiedCount: number }> {
    const all = this.getDocs();
    const idx = all.findIndex((d) => this.matches(d, query));
    if (idx !== -1 && update.$set) {
      all[idx] = { ...all[idx], ...update.$set };
      this.db.save();
      return { modifiedCount: 1 };
    }
    return { modifiedCount: 0 };
  }

  async updateMany(query: Query, update: { $set?: Partial<T> }): Promise<{ modifiedCount: number }> {
    const all = this.getDocs();
    let count = 0;
    all.forEach((doc, idx) => {
      if (this.matches(doc, query) && update.$set) {
        all[idx] = { ...all[idx], ...update.$set };
        count++;
      }
    });
    if (count > 0) {
      this.db.save();
    }
    return { modifiedCount: count };
  }

  async deleteOne(query: Query): Promise<{ deletedCount: number }> {
    const all = this.getDocs();
    const idx = all.findIndex((d) => this.matches(d, query));
    if (idx !== -1) {
      all.splice(idx, 1);
      this.db.save();
      return { deletedCount: 1 };
    }
    return { deletedCount: 0 };
  }

  async deleteMany(query: Query): Promise<{ deletedCount: number }> {
    const all = this.getDocs();
    const remaining = all.filter((d) => !this.matches(d, query));
    const deletedCount = all.length - remaining.length;
    this.db.getData()[this.name] = remaining;
    if (deletedCount > 0) {
      this.db.save();
    }
    return { deletedCount };
  }
}

class LocalDB {
  private data: Record<string, any[]> = {};
  private loaded = false;

  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, "utf-8");
        this.data = JSON.parse(raw);
      } else {
        this.data = {
          users: [],
          notebooks: [],
          sourceFiles: [],
          chunks: [],
          topics: [],
          pomodoroSessions: [],
          studyEvents: [],
          journalEntries: [],
          qaMessages: [],
        };
        this.save();
      }
    } catch (err) {
      console.error("LocalDB load error, initializing fresh DB:", err);
      this.data = {};
    }
    this.loaded = true;
  }

  getData() {
    if (!this.loaded) this.load();
    return this.data;
  }

  save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (err) {
      console.error("LocalDB save error:", err);
    }
  }

  collection<T extends Record<string, any> = any>(name: string): LocalCollection<T> {
    return new LocalCollection<T>(name, this);
  }
}

class MongoCollection<T extends Record<string, any> = any> implements CollectionLike<T> {
  constructor(private readonly name: string) {}

  private async getCollection(): Promise<Collection<T>> {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error("MONGODB_URI is required when Study Quest runs on Vercel.");
    }

    const client = await getMongoClient(uri);
    return client.db(process.env.MONGODB_DB || "studyquest").collection<T>(this.name);
  }

  find(query: Query = {}): FindChain<T> {
    let sortOrder: SortOrder | undefined;
    let limitCount: number | undefined;
    let projection: Projection | undefined;
    const chain: FindChain<T> = {
      sort: (order) => {
        sortOrder = order;
        return chain;
      },
      limit: (count) => {
        limitCount = count;
        return chain;
      },
      project: (fields) => {
        projection = fields;
        return chain;
      },
      toArray: async () => {
        const collection = await this.getCollection();
        const cursor = collection.find(query) as unknown as FindCursor<T>;
        if (sortOrder) cursor.sort(sortOrder);
        if (limitCount !== undefined) cursor.limit(limitCount);
        if (projection) cursor.project(projection);
        return cursor.toArray() as Promise<T[]>;
      },
    };
    return chain;
  }

  async findOne(query: Query = {}): Promise<T | null> {
    return (await this.getCollection()).findOne(query) as Promise<T | null>;
  }

  async insertOne(doc: Partial<T>): Promise<{ insertedId: string }> {
    const _id = doc._id || crypto.randomUUID().replace(/-/g, "").slice(0, 24);
    const insertDoc = { ...doc, _id } as unknown as Parameters<Collection<T>["insertOne"]>[0];
    const result = await (await this.getCollection()).insertOne(insertDoc);
    return { insertedId: String(result.insertedId) };
  }

  async insertMany(docs: Partial<T>[]): Promise<{ insertedIds: Record<number, string>; insertedCount: number }> {
    const documents = docs.map((doc) => ({
      ...doc,
      _id: doc._id || crypto.randomUUID().replace(/-/g, "").slice(0, 24),
    })) as unknown as Parameters<Collection<T>["insertMany"]>[0];
    const result = await (await this.getCollection()).insertMany(documents);
    return {
      insertedIds: Object.fromEntries(
        Object.entries(result.insertedIds).map(([index, id]) => [Number(index), String(id)]),
      ),
      insertedCount: result.insertedCount,
    };
  }

  async updateOne(query: Query, update: { $set?: Partial<T> }): Promise<{ modifiedCount: number }> {
    const result = await (await this.getCollection()).updateOne(query, update);
    return { modifiedCount: result.modifiedCount };
  }

  async updateMany(query: Query, update: { $set?: Partial<T> }): Promise<{ modifiedCount: number }> {
    const result = await (await this.getCollection()).updateMany(query, update);
    return { modifiedCount: result.modifiedCount };
  }

  async deleteOne(query: Query): Promise<{ deletedCount: number }> {
    const result = await (await this.getCollection()).deleteOne(query);
    return { deletedCount: result.deletedCount };
  }

  async deleteMany(query: Query): Promise<{ deletedCount: number }> {
    const result = await (await this.getCollection()).deleteMany(query);
    return { deletedCount: result.deletedCount };
  }
}

type GlobalDBState = typeof globalThis & {
  _localDB?: LocalDB;
  _mongoClientPromise?: Promise<MongoClient>;
};

const globalDBState = globalThis as GlobalDBState;

function getMongoClient(uri: string): Promise<MongoClient> {
  if (!globalDBState._mongoClientPromise) {
    globalDBState._mongoClientPromise = new MongoClient(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 10_000,
    }).connect();
  }
  return globalDBState._mongoClientPromise;
}

function getLocalDB(): LocalDB {
  if (process.env.VERCEL === "1") {
    throw new Error("Configure MONGODB_URI in Vercel before using Study Quest.");
  }
  if (!globalDBState._localDB) globalDBState._localDB = new LocalDB();
  return globalDBState._localDB;
}

export const localDB = {
  collection<T extends Record<string, any> = any>(name: string): LocalCollection<T> {
    return getLocalDB().collection<T>(name);
  },
};

const appDatabase = {
  collection<T extends Record<string, any> = any>(name: string): CollectionLike<T> {
    if (process.env.MONGODB_URI || process.env.VERCEL === "1") {
      return new MongoCollection<T>(name);
    }
    return getLocalDB().collection<T>(name);
  },
};

export class LocalMongoClient {
  db() {
    return appDatabase;
  }
}

const client = new LocalMongoClient();
const clientPromise = Promise.resolve(client);

export class ObjectId {
  private id: string;
  constructor(id?: string) {
    this.id = id || crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  }
  toString(): string {
    return this.id;
  }
  static isValid(id: any): boolean {
    return typeof id === "string" && id.trim().length > 0;
  }
}

export default clientPromise;
