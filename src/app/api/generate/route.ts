import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI, SchemaType, Schema } from "@google/generative-ai";
import { buildPptx, PresentationData } from "@/lib/buildPptx";

// Initialize Gemini schema configuration
const schema: any = {
  type: SchemaType.OBJECT,
  properties: {
    theme: {
      type: SchemaType.OBJECT,
      properties: {
        primaryColor: {
          type: SchemaType.STRING,
          description: "HEX color code for primary theme color (must be high contrast with background, e.g. #1E2761)",
        },
        secondaryColor: {
          type: SchemaType.STRING,
          description: "HEX color code for secondary/accent elements (e.g. #CADCFC)",
        },
        textColor: {
          type: SchemaType.STRING,
          description: "HEX color code for main body text on slides (e.g. #333333)",
        },
        backgroundColor: {
          type: SchemaType.STRING,
          description: "HEX color code for slide background (e.g. #FFFFFF or #F8F9FA)",
        },
      },
      required: ["primaryColor", "secondaryColor", "textColor", "backgroundColor"],
      description: "A topic-specific custom color palette.",
    },
    slides: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          title: { type: SchemaType.STRING, description: "The slide title" },
          layout: {
            type: SchemaType.STRING,
            description: "The layout type of the slide. Use 'title' only for slide 1. Use other layouts for content slides 2-10.",
            enum: ["title", "bullets", "two_column", "stat_callout", "quote"],
          },
          bullets: {
            type: SchemaType.ARRAY,
            items: { type: SchemaType.STRING },
            description: "Array of bullet points. Required and only used if layout is 'bullets'. Generates 3-5 points.",
          },
          leftColumnTitle: { type: SchemaType.STRING, description: "Title for left column. Only used if layout is 'two_column'." },
          leftColumnContent: {
            type: SchemaType.ARRAY,
            items: { type: SchemaType.STRING },
            description: "Bullet points for left column. Only used if layout is 'two_column'. Generates 2-3 points.",
          },
          rightColumnTitle: { type: SchemaType.STRING, description: "Title for right column. Only used if layout is 'two_column'." },
          rightColumnContent: {
            type: SchemaType.ARRAY,
            items: { type: SchemaType.STRING },
            description: "Bullet points for right column. Only used if layout is 'two_column'. Generates 2-3 points.",
          },
          statNumber: { type: SchemaType.STRING, description: "Large number or percentage. Only used if layout is 'stat_callout' (e.g. '87%' or '1.2B')." },
          statLabel: { type: SchemaType.STRING, description: "Label/description for the statistic. Only used if layout is 'stat_callout' (e.g. 'Increase in efficiency')." },
          quoteText: { type: SchemaType.STRING, description: "The quote text. Only used if layout is 'quote'." },
          quoteAuthor: { type: SchemaType.STRING, description: "The author of the quote. Only used if layout is 'quote'." },
          notes: { type: SchemaType.STRING, description: "Speaker notes for this slide (1-2 sentences)." },
        },
        required: ["title", "layout", "notes"],
      },
    },
  },
  required: ["theme", "slides"],
};

export async function POST(req: NextRequest) {
  try {
    const { topic, slideCount = 8, language = "English", themePreset = "Professional Corporate" } = await req.json();

    if (!topic || typeof topic !== "string" || topic.trim() === "") {
      return NextResponse.json(
        { error: "Topic is required" },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured on the server" },
        { status: 500 }
      );
    }

    // Initialize the Gemini API client
    const genAI = new GoogleGenerativeAI(apiKey);

    const prompt = `You are a professional presentation outline generator. Given the topic below, you will generate a cohesive, structured PowerPoint presentation outline with exactly ${slideCount} slides. All slide text content (titles, bullets, details, stats, quotes) MUST be written in the following language: "${language}".
Ensure the layout types are varied to make the presentation dynamic (e.g. use 'bullets' for lists, 'two_column' for comparisons or pros/cons, 'stat_callout' to highlight key metrics, and 'quote' for inspiration/quotes).
The first slide must use the 'title' layout. The other slides must use layouts other than 'title'.
Select a professional color theme (HEX codes) specifically matching the tone and topic, styled to match the vibe of the theme preset: "${themePreset}".
Topic: "${topic.trim()}"`;

    const generateOutlineWithRetry = async (
      modelName: string,
      attempts = 2
    ): Promise<string> => {
      let lastError: any = null;
      for (let i = 0; i < attempts; i++) {
        try {
          const model = genAI.getGenerativeModel({
            model: modelName,
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: schema,
            },
          });
          const result = await model.generateContent(prompt);
          const text = result.response.text();
          if (text) return text;
        } catch (err: any) {
          lastError = err;
          console.warn(`Attempt ${i + 1} for model ${modelName} failed:`, err.message || err);
          if (i < attempts - 1) {
            // Wait 1.5 seconds before retrying
            await new Promise((resolve) => setTimeout(resolve, 1500));
          }
        }
      }
      throw lastError || new Error(`Failed after ${attempts} attempts`);
    };

    let responseText = "";
    try {
      console.log("Trying primary model gemini-2.5-flash...");
      responseText = await generateOutlineWithRetry("gemini-2.5-flash", 2);
    } catch (err: any) {
      console.warn("Primary model gemini-2.5-flash failed, attempting fallback to gemini-2.5-flash-lite...", err.message || err);
      try {
        responseText = await generateOutlineWithRetry("gemini-2.5-flash-lite", 2);
      } catch (fallbackErr: any) {
        console.error("All generative AI models failed:", fallbackErr);
        throw new Error(`AI generation failed: ${fallbackErr.message || fallbackErr}`);
      }
    }

    if (!responseText) {
      throw new Error("Empty response received from Gemini API");
    }

    const presentationData = JSON.parse(responseText) as PresentationData;

    // Return the presentation data as JSON for frontend preview
    return NextResponse.json({ presentationData });
  } catch (error: any) {
    console.error("Failed to generate PPTX:", error);
    return NextResponse.json(
      { error: error.message || "An unexpected error occurred during generation" },
      { status: 500 }
    );
  }
}
