import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is missing in environment variables.");
}

// Initialize the Google Gen AI SDK
export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

/**
 * Generate text using the Gemini 2.5 Flash model.
 */
export async function generateContent(prompt: string, systemInstruction?: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
      },
    });

    return response.text ?? "";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to generate content with Gemini.");
  }
}

/**
 * Generate embeddings using the text-embedding-004 model.
 */
export async function generateEmbeddings(texts: string[]) {
  try {
    const response = await ai.models.embedContent({
      model: "text-embedding-004",
      contents: texts,
    });
    
    // Check if the response contains embeddings (handling single vs array of inputs)
    if (response.embeddings) {
        return response.embeddings.map((e: any) => e.values);
    }
    throw new Error("No embeddings returned.");
  } catch (error) {
    console.error("Gemini Embedding Error:", error);
    throw new Error("Failed to generate embeddings with Gemini.");
  }
}
