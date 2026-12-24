
import OpenAI, {toFile} from "openai";
import { NextResponse } from "next/server";
import {mapStyles} from "../../../../src/config/mapStyles";

const model = 'gpt-image-2.6-sunburst';

// low, medium or high
const quality = "low";

// square: 1024x1024, landscape: 1536x1024 or portrait: 1024x1536
const size = "1024x1024";

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request) {
    try {
        const { description, style } = await request.json();

        if (!description || !style) {
            return NextResponse.json(
                { error: "Description and style are required." },
                { status: 400 }
            );
        }

        // Fetch the reference image
        const referenceUrl = new URL(
            mapStyles.find((s) => s.value === style)?.image || "",
            request.url
        );

        if (!referenceUrl) {
            return NextResponse.json(
                { error: "Invalid style." },
                { status: 400 }
            );
        }

        const imageResponse = await fetch(referenceUrl);

        if (!imageResponse.ok) {
            throw new Error("Failed to load reference image.");
        }

        const imageBuffer = await imageResponse.arrayBuffer();

        const referenceImage = await toFile(
            Buffer.from(imageBuffer),
            "reference.jpg",
            { type: "image/jpeg" }
        );

        const result = await openai.images.edit({
            model: model,
            image: referenceImage,
            prompt: `
                Create a beautiful square fantasy world map.

                TERRAIN DESCRIPTION:
                ${description}
                
                REQUIREMENTS:
                - Square 1:1 aspect ratio.
                - Top-down orthographic perspective.
                - The entire map must be visible.
                - Detailed terrain, natural landmarks and scenery.
                - No text, labels, letters, numbers or legends.
                - No borders or UI elements.
                - Make the map look like a professionally illustrated tabletop RPG world map.
            `,
            size: size,
            quality: quality,
        });

        const imageBase64 = result.data[0].b64_json;

        // console.log(result);

        return NextResponse.json({
            image: `data:image/png;base64,${imageBase64}`,
        });

    } catch (error) {
        console.error("Map generation error:", error);

        return NextResponse.json(
            { error: "Failed to generate map." },
            { status: 500 }
        );
    }
}


