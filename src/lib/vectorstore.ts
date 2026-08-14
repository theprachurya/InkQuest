import { localDB } from "./db";
import { generateEmbeddings } from "./gemini";

function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length !== vecB.length || vecA.length === 0) {
    return 0;
  }
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export interface VectorSearchResult {
  pageContent: string;
  metadata: {
    _id?: string;
    notebookId: string;
    sourceFileId?: string;
    locationLabel?: string;
    topicTag?: string;
    score?: number;
    [key: string]: any;
  };
}

export class LocalVectorStore {
  async similaritySearch(
    query: string,
    k = 5,
    options?: { preFilter?: { notebookId?: { $eq: string } | string } }
  ): Promise<VectorSearchResult[]> {
    const notebookId =
      typeof options?.preFilter?.notebookId === "object"
        ? options.preFilter.notebookId.$eq
        : options?.preFilter?.notebookId;

    const chunks = await localDB.collection("chunks").find({
      ...(notebookId ? { notebookId } : {}),
    }).toArray();

    if (chunks.length === 0) {
      return [];
    }

    // Generate embedding for query
    let queryEmbedding: number[] = [];
    try {
      const embeddings = await generateEmbeddings([query]);
      if (embeddings && embeddings[0]) {
        queryEmbedding = embeddings[0];
      }
    } catch (err) {
      console.error("LocalVectorStore: Gemini embedding generation error, falling back to keyword search:", err);
    }

    // Rank chunks
    const scoredChunks = chunks.map((chunk) => {
      let score = 0;
      if (queryEmbedding.length > 0 && Array.isArray(chunk.embedding) && chunk.embedding.length > 0) {
        score = cosineSimilarity(queryEmbedding, chunk.embedding);
      } else {
        // Simple keyword match fallback if embedding is missing
        const words = query.toLowerCase().split(/\s+/).filter(Boolean);
        const text = (chunk.text || "").toLowerCase();
        score = words.reduce((acc, word) => acc + (text.includes(word) ? 1 : 0), 0) / Math.max(1, words.length);
      }

      return {
        pageContent: chunk.text || "",
        metadata: {
          ...chunk,
          score,
        },
      };
    });

    // Sort descending by score
    scoredChunks.sort((a, b) => b.metadata.score - a.metadata.score);

    return scoredChunks.slice(0, k);
  }
}

export async function getVectorStore(): Promise<LocalVectorStore> {
  return new LocalVectorStore();
}
