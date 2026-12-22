import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import OpenAI, { toFile } from "openai";
import { createClient } from "../../lib/supabase/server";

export const maxDuration = 120;

const styleReferences = {
  shadowed: {
    file: "Gemini_Generated_Image.jpeg",
    label: "Shadowed fantasy",
  },
  parchment: {
    file: "Gemini_Generated_Image-2.jpeg",
    label: "Parchment ink",
  },
  storybook: {
    file: "Gemini_Generated_Image-3.jpeg",
    label: "Bright storybook",
  },
  vivid: {
    file: "Gemini_Generated_Image-4.jpeg",
    label: "Lush illustrated",
  },
};

function jsonError(message, status) {
  return Response.json({ error: message }, { status });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("Request body must be a JSON object.", 400);
  }
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const style = typeof body.style === "string" ? styleReferences[body.style] : null;
  if (!prompt || prompt.length > 240) {
    return jsonError("Enter a terrain description between 1 and 240 characters.", 400);
  }
  if (!style) return jsonError("Choose one of the four map styles.", 400);

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return jsonError("Set OPENAI_API_KEY in your environment to generate maps.", 503);

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) {
    console.error("Could not verify user for map generation", authError);
    return jsonError("Could not verify your account. Please sign in again.", 401);
  }
  if (!user) return jsonError("Sign in to generate a map.", 401);

  try {
    const referenceImage = await readFile(path.join(process.cwd(), "public", "example-maps", style.file));
    const openai = new OpenAI({ apiKey });
    const result = await openai.images.edit({
      model: "gpt-image-2.6-flare",
      image: await toFile(referenceImage, style.file),
      prompt: [
        `Create a brand-new fantasy tabletop terrain map based on this description: ${prompt}`,
        `Use the reference image only as a visual style guide for its ${style.label} illustration, palette, materials, and detail level.`,
        "Do not copy the reference map's exact layout, landmarks, or arrangement. Invent a distinct map that follows the user's description.",
        "Show the terrain from a clear top-down orthographic view, with a coherent playable layout and detailed natural features.",
        "Create a landscape image with a 3:2 aspect ratio. Do not include words, labels, UI, borders, or a legend.",
      ].join("\n\n"),
      size: "1536x1024",
      quality: "medium",
      output_format: "png",
      safety_identifier: createHash("sha256").update(user.id).digest("hex"),
    });

    const image = result.data?.[0]?.b64_json;
    if (!image) throw new Error("OpenAI returned no image data.");
    return Response.json({ image });
  } catch (error) {
    console.error("Could not generate map with OpenAI", error);
    const message = error instanceof OpenAI.APIError
      ? `OpenAI image generation failed: ${error.message}`
      : "Could not generate a map right now. Please try again.";
    return jsonError(message, 502);
  }
}
