import { MongoClient, ServerApiVersion } from "mongodb";

const uri = process.env.MONGODB_URI;
const options = {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
};

type MongoGlobal = typeof globalThis & {
  _mongoClientPromise?: Promise<MongoClient>;
};

const globalWithMongo = global as MongoGlobal;

if (!globalWithMongo._mongoClientPromise) {
  if (!uri) {
    globalWithMongo._mongoClientPromise = Promise.reject(
      new Error("MONGODB_URI is not configured. Add it to .env.local before starting Studybomb."),
    );
  } else {
    const client = new MongoClient(uri, {
      ...options,
      serverSelectionTimeoutMS: 10_000,
      connectTimeoutMS: 10_000,
    });
    globalWithMongo._mongoClientPromise = client.connect();
  }
}

// Cache across development HMR and warm serverless invocations. Atlas M0 has
// a tight connection limit, so creating a new client per request will exhaust it.
const clientPromise = globalWithMongo._mongoClientPromise;

if (!clientPromise) {
  throw new Error("MongoDB client initialization failed.");
}

export default clientPromise;
