
import { GoogleGenAI, Type } from "@google/genai";
import { Product } from "../types";

// Initialize the Gemini API client using the API key from environment variables.
const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_API_KEY });

export const getShoppingAdvice = async (query: string, products: Product[]) => {
  try {
    const productContext = products.map(p => `- ${p.title} ($${p.price}) in ${p.category}`).join('\n');
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are an expert e-commerce shopping assistant.
      The user is asking: "${query}"
      
      Here are the available products in our store:
      ${productContext}
      
      Please suggest the best options based on their query. Be concise, friendly, and helpful.`,
      config: {
        thinkingConfig: { thinkingBudget: 0 }
      }
    });

    // Directly access the text property as per the latest SDK standards.
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "I'm having trouble connecting to my brain right now. Can I help you with anything else?";
  }
};