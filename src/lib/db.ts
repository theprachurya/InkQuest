import fs from "fs";
import path from "path";
import crypto from "crypto";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "studyquest_db.json");

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export type Query<T = any> = Record<string, any>;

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

  find(query: Query = {}) {
    const all = this.getDocs();
    let filtered = Object.keys(query).length === 0 ? [...all] : all.filter((d) => this.matches(d, query));

    return {
      sort: (sortObj: Record<string, 1 | -1>) => {
        const [sortKey, dir] = Object.entries(sortObj)[0] || ["_id", -1];
        filtered.sort((a, b) => {
          const valA = a[sortKey];
          const valB = b[sortKey];
          if (valA === valB) return 0;
          if (valA > valB) return dir === 1 ? 1 : -1;
          return dir === 1 ? -1 : 1;
        });
        return {
          limit: (n: number) => {
            filtered = filtered.slice(0, n);
            return {
              toArray: async () => filtered,
              project: (projection: Record<string, number>) => ({
                toArray: async () => filtered,
              }),
            };
          },
          toArray: async () => filtered,
          project: (projection: Record<string, number>) => ({
            toArray: async () => filtered,
          }),
        };
      },
      limit: (n: number) => {
        filtered = filtered.slice(0, n);
        return {
          toArray: async () => filtered,
          project: (projection: Record<string, number>) => ({
            toArray: async () => filtered,
          }),
        };
      },
      project: (projection: Record<string, number>) => ({
        toArray: async () => filtered,
      }),
      toArray: async () => filtered,
    };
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

// Global cached instance across Next.js reloads
const globalLocalDB = global as typeof globalThis & { _localDB?: LocalDB };
if (!globalLocalDB._localDB) {
  globalLocalDB._localDB = new LocalDB();
}

export const localDB = globalLocalDB._localDB;

export class LocalMongoClient {
  db() {
    return localDB;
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
