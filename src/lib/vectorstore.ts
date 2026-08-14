import { MongoDBAtlasVectorSearch } from "@langchain/mongodb";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import clientPromise from "./db";

export async function getVectorStore() {
  const client = await clientPromise;
  
  // As per AGENTS.md, use the 'chunks' collection for RAG vectors
  const db = client.db();
  const collection = db.collection("chunks");

  const embeddings = new GoogleGenerativeAIEmbeddings({
    apiKey: process.env.GEMINI_API_KEY,
    model: "text-embedding-004", // Standard Gemini embedding model
  });

  const vectorStore = new MongoDBAtlasVectorSearch(embeddings, {
    collection: collection as any,
    indexName: "vector_index", 
    textKey: "text",
    embeddingKey: "embedding",
  });

  return vectorStore;
}
