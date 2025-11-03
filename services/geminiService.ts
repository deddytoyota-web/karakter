import { GoogleGenAI, GenerateContentResponse, Type, Modality } from "@google/genai";

// Assume process.env.API_KEY is configured in the environment
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export interface CharacterApiData {
    name: string;
    base64Data: string;
    mimeType: string;
    width?: number;
    height?: number;
}

interface SceneGenerationResult {
    storySetting: string;
    characterOutfits: Array<{
        characterName: string;
        outfitDescription: string;
    }>;
    scenes: Array<{
        sceneDescription: string;
        scenePrompt: string;
    }>;
}

export interface VideoAsset {
    imageUrl: string;
    scenePrompt: string;
    sceneDescription: string;
}

export interface VideoAssetGenerationResult {
    assets: VideoAsset[];
    storySetting: string;
    characterOutfits: Array<{ characterName: string; outfitDescription: string; }>;
}


const generateScenePrompts = async (storyContent: string, isCustomStory: boolean, numberOfImages: number, characterNames: string[], useReferenceOutfit: boolean, dialogLanguage: 'indonesian' | 'english'): Promise<SceneGenerationResult> => {
    try {
        const characterList = characterNames.map((name, i) => `"${name}" (based on reference image ${i + 1})`).join(', ');
        const characterNameList = characterNames.map(name => `"${name}"`).join(' and ');
        const languageName = dialogLanguage === 'indonesian' ? 'Indonesian' : 'English';

        const basePrompt = `You are a creative AI assistant specializing in storyboarding. Your primary goals are narrative coherence, a logical story progression, and visual consistency.
You are working with ${characterNames.length} characters: ${characterList}.
The user wants you to ensure their characters appear in the story. Also, when using outfits, you must not change the character's body shape (e.g., if a character is heavyset, they must remain heavyset). Consistency is key.`;

        const storyInstruction = isCustomStory
            ? `The user has provided a story. Your task is to break it down into a sequence of ${numberOfImages} key scenes that follow the narrative progression, featuring ${characterNameList}. Ensure each scene logically follows the last.
Story: "${storyContent}"`
            : `First, create an engaging and coherent short story based on the main idea: "${storyContent}", featuring ${characterNameList}. The story must have a clear beginning, rising action, climax, falling action, and resolution.
Then, from that well-structured story, extract ${numberOfImages} distinct and sequential key scenes that powerfully represent the story's narrative arc.`;
        
        const outfitInstruction = useReferenceOutfit
            ? `2. 'characterOutfits': Create an array of objects, one for each character. For each character, briefly describe the outfit they are wearing in their reference image. This description will be used to ensure consistency.`
            : `2. 'characterOutfits': Create an array of objects, one for each character. For each character, define their outfit which MUST remain consistent for the entire story.
   - First, check the user's story/idea for any specific clothing descriptions. If provided, use that description.
   - If NOT provided, invent a single, thematically appropriate outfit for the character based on the story's context. Example: for a knight in a fantasy story, describe their armor.`;

        const prompt = `${basePrompt}

${storyInstruction}

CRITICAL: Follow these steps and return a single JSON object:
1. 'storySetting': First, define a single, detailed description for the primary setting of the entire story. Example: "A sun-dappled magical forest with glowing mushrooms and ancient, moss-covered trees."
${outfitInstruction}
3. 'scenes': Create an array of ${numberOfImages} scene objects. For each scene:
   - 'sceneDescription': A simple, clear description of the action and emotion in English, taking place within the 'storySetting'. This description MUST explicitly feature the characters: ${characterNameList}. Example: "A surprised ${characterNames[0]} receives a glowing orb from a kindly smiling ${characterNames[1] || 'another character'}."
   - 'scenePrompt': A descriptive prompt for animating the keyframe. This prompt describes physical actions and expressions in **English**. It MUST include a line of dialog in **${languageName}** for **at most one character**. If dialog is included, it MUST be inside quotation marks (""). The speaker MUST be identified by their position or appearance (e.g., "the character on the left", "the one in the blue shirt"), NOT by their name. If no one speaks, simply describe the action. Example: "The character in the red cloak steps forward and says, \\"We must leave now.\\""`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        storySetting: {
                            type: Type.STRING,
                            description: "A single, detailed description of the story's main setting."
                        },
                         characterOutfits: {
                            type: Type.ARRAY,
                            description: "An array defining the consistent outfit for each character for the entire story.",
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    characterName: { 
                                        type: Type.STRING,
                                        description: "The name of the character."
                                    },
                                    outfitDescription: { 
                                        type: Type.STRING,
                                        description: "A detailed description of the character's one consistent outfit."
                                    }
                                },
                                required: ["characterName", "outfitDescription"]
                            }
                        },
                        scenes: {
                            type: Type.ARRAY,
                            description: `An array of ${numberOfImages} scene objects.`,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    sceneDescription: { 
                                        type: Type.STRING,
                                        description: "A simple description of the scene's action and emotion in English."
                                    },
                                    scenePrompt: { 
                                        type: Type.STRING,
                                        description: "A combined animation and dialog prompt. Dialog must be in quotes and identify the speaker by description, not name."
                                    }
                                },
                                required: ["sceneDescription", "scenePrompt"]
                            }
                        }
                    },
                    required: ["storySetting", "characterOutfits", "scenes"]
                }
            }
        });

        const jsonResponse = JSON.parse(response.text);
        if (jsonResponse.storySetting && jsonResponse.characterOutfits && jsonResponse.scenes && Array.isArray(jsonResponse.scenes) && jsonResponse.scenes.length > 0) {
            jsonResponse.scenes = jsonResponse.scenes.slice(0, numberOfImages);
            return jsonResponse as SceneGenerationResult;
        } else {
            throw new Error("AI did not return scene prompts in the expected JSON format.");
        }
    } catch (error) {
        console.error("Error in generateScenePrompts:", error);
        throw new Error("Failed to generate scene prompts from Gemini API.");
    }
};

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

const getAspectRatioPrompt = (characters: CharacterApiData[]): string => {
    let aspectRatioPrompt = 'a portrait 9:16 aspect ratio'; // default
    const firstChar = characters[0];
    if (firstChar && firstChar.width && firstChar.height && firstChar.width > 0 && firstChar.height > 0) {
        const commonDivisor = gcd(firstChar.width, firstChar.height);
        const aspectWidth = firstChar.width / commonDivisor;
        const aspectHeight = firstChar.height / commonDivisor;
        aspectRatioPrompt = `a ${aspectWidth}:${aspectHeight} aspect ratio`;
    }
    return aspectRatioPrompt;
}

const createImageGenerationPrompt = (
    sceneDescription: string,
    characters: CharacterApiData[],
    storySetting: string,
    characterOutfits: Array<{ characterName: string; outfitDescription: string; }>,
    useReferenceOutfit: boolean,
    aspectRatioPrompt: string
): string => {

    const characterReferences = characters.map((char, index) =>
        `Input image ${index + 1} is the ONLY reference for the character "${char.name}".`
    ).join(' ');

    const outfitMandate = useReferenceOutfit
        ? `2.  **Character Attire Mandate:** The outfits for the characters MUST EXACTLY MATCH their corresponding reference image. This is a strict, non-negotiable rule.`
        : `2.  **Character Attire Mandate:** This is a strict, non-negotiable rule. The outfits for the characters are defined below and must be followed exactly. DO NOT use the outfits from the reference images.\n${characterOutfits.map(outfit => `   - The character "${outfit.characterName}" MUST be wearing: "${outfit.outfitDescription}".`).join('\n')}`;

    return `You are an AI illustrator creating a keyframe for a story. Adherence to the following rules is mandatory.

**Visual Consistency Mandate:**
1.  **Character Identity & Physique:** You have been given ${characters.length} input images to use as a character reference. ${characterReferences}. The facial features, identity, and physical build (body shape) of each character MUST EXACTLY MATCH their corresponding reference image. This is the top priority. For example, if a character is heavyset in the reference, they must remain heavyset in the generated image.
${outfitMandate}
3.  **Setting:** The entire story unfolds in a single, consistent setting. This scene's background MUST strictly adhere to this description: "${storySetting}". Do not alter the environment between images.
4.  **No New Elements:** Do NOT confuse the characters with each other. The characters I created MUST appear in the story. Do NOT introduce new, random characters or elements not mentioned in the scene description.

**Scene Task:**
-   **Format:** Create a new image with ${aspectRatioPrompt}.
-   **Action:** Illustrate this specific moment: "${sceneDescription}".`;
};


export const generateVideoAssets = async (storyContent: string, isCustomStory: boolean, characters: CharacterApiData[], numberOfImages: number, useReferenceOutfit: boolean, dialogLanguage: 'indonesian' | 'english'): Promise<VideoAssetGenerationResult> => {
    try {
        const characterNames: string[] = characters.map(c => c.name);
        const { storySetting, characterOutfits, scenes: prompts } = await generateScenePrompts(storyContent, isCustomStory, numberOfImages, characterNames, useReferenceOutfit, dialogLanguage);

        const aspectRatioPrompt = getAspectRatioPrompt(characters);
        
        const imagePromises = prompts.map(p => {
            const finalImagePrompt = createImageGenerationPrompt(p.sceneDescription, characters, storySetting, characterOutfits, useReferenceOutfit, aspectRatioPrompt);

            const imageParts = characters.map(char => ({
                inlineData: { data: char.base64Data, mimeType: char.mimeType }
            }));

            return ai.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: { parts: [ ...imageParts, { text: finalImagePrompt } ] },
                config: { responseModalities: [Modality.IMAGE, Modality.TEXT] },
            });
        });

        const responses = await Promise.all(imagePromises);

        const assets = responses.map((response, index) => {
            const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
            if (imagePart?.inlineData) {
                const imageUrl = `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
                return {
                    imageUrl: imageUrl,
                    scenePrompt: prompts[index].scenePrompt,
                    sceneDescription: prompts[index].sceneDescription,
                };
            }
            throw new Error(`Failed to generate an illustration for scene: "${prompts[index].sceneDescription}"`);
        });

        return { assets, storySetting, characterOutfits };

    } catch (error) {
        console.error("Error in generateVideoAssets:", error);
        throw new Error("Failed to generate video assets using Gemini.");
    }
};

interface RegenerateImageParams {
    sceneDescription: string;
    characters: CharacterApiData[];
    storySetting: string;
    characterOutfits: Array<{ characterName: string; outfitDescription: string; }>;
    useReferenceOutfit: boolean;
}

export const regenerateSingleImage = async ({ sceneDescription, characters, storySetting, characterOutfits, useReferenceOutfit }: RegenerateImageParams): Promise<string> => {
    try {
        const aspectRatioPrompt = getAspectRatioPrompt(characters);
        const finalImagePrompt = createImageGenerationPrompt(sceneDescription, characters, storySetting, characterOutfits, useReferenceOutfit, aspectRatioPrompt);
        
        const imageParts = characters.map(char => ({
            inlineData: { data: char.base64Data, mimeType: char.mimeType }
        }));

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [ ...imageParts, { text: finalImagePrompt } ] },
            config: { responseModalities: [Modality.IMAGE, Modality.TEXT] },
        });

        const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
        if (imagePart?.inlineData) {
            return `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
        }
        throw new Error(`Failed to regenerate an illustration for scene: "${sceneDescription}"`);
    } catch (error) {
        console.error("Error in regenerateSingleImage:", error);
        throw new Error("Failed to regenerate image using Gemini.");
    }
};