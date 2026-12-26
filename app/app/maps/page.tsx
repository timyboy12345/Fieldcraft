'use client'

import {useState} from "react";
import {MapStyle, mapStyles} from "@/src/config/mapStyles";

export default function CreateMapPage() {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [name, setName] = useState("");
    const [description, setDescription] = useState("A castle with multiple open rooms and a large moat");
    const [selectedStyle, setSelectedStyle] = useState<null | MapStyle>(null);
    const [creatingMap, setCreatingMap] = useState(false);
    const [generatedMap, setGeneratedMap] = useState(null);

    const handleMapCreation = async () => {
        if (!description || !selectedStyle) {
            alert("Please provide a description and select a style for your map.");
            return;
        }

        if (creatingMap) return;

        setCreatingMap(true);

        try {
            const response = await fetch("/api/maps/generate", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    description,
                    style: selectedStyle.value,
                    exampleImageUri: selectedStyle.image,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to generate map.");
            }

            setGeneratedMap(data.image);

        } catch (error) {
            console.error(error);
            // alert(error.message || "Something went wrong while generating your map.");
            alert(error || "Something went wrong while generating your map.");
        } finally {
            setCreatingMap(false);
        }
    };

    return (
        <div className="flex-1 w-full flex flex-col gap-12">
            <div className='grid lg:grid-cols-3 lg:-my-5'>
                <div className='flex flex-col gap-4 lg:pr-4 lg:border-r lg:border-r-marshland-300 lg:py-6'>
                    <div>
                        <h1 className='text-3xl font-bold mb-2 font-serif'>Shape a world.</h1>

                        <p className="text-sm text-marshland-100">
                            Describe the place your party is headed, then choose the illustration style for your map.
                        </p>
                    </div>

                    <fieldset>
                        <label className="text-xs text-marshland-100 font-bold font-mono" htmlFor="prompt">
                            TERRAIN DESCRIPTION
                        </label>

                        <textarea
                            className='font-mono block w-full min-h-20 rounded border p-2 text-sm border-marshland-300 bg-marshland-700'
                            id="prompt"
                            placeholder="An ancient forest clearing with a winding stream and a ruined watchtower…"
                            onChange={(e) => setDescription(e.target.value)}
                            value={description}
                        >
                        </textarea>

                        <div className="font-mono text-xs text-marshland-100 pt-1 flex flex-row justify-between">
                            <span>Try “snowy mountain pass” or “lava cavern”</span>
                            <span id="char-count">0 / 240</span>
                        </div>
                    </fieldset>

                    <fieldset className="style-selector" id="map-styles">
                        <legend className="text-xs text-marshland-100 font-bold font-mono pb-1">
                            MAP STYLE
                        </legend>

                        <div className="style-options grid grid-cols-2 gap-2">
                            {mapStyles.map((style) => (
                                <label
                                    key={style.value}
                                    className={`transition duration-100 rounded cursor-pointer overflow-hidden border bg-marshland-700 hover:bg-marshland-700/50 ${selectedStyle?.value === style.value ? "border-caper-200 border-2" : "border-marshland-300"}`}
                                >
                                    <input onClick={() => setSelectedStyle(style)} className='sr-only' type="radio" name="map-style" value={style.value}/>
                                    <div className="style-image-wrapper">
                                        <img src={style.image} alt={style.name}/>
                                    </div>
                                    <div className="text-sm font-mono p-2">{style.name}</div>
                                </label>
                            ))}
                        </div>
                    </fieldset>

                    <button onClick={handleMapCreation} className={`bg-caper-200 hover:bg-caper-200/50 text-marshland-700 rounded text-sm font-bold transition duration-100 py-2 ${creatingMap ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`} id="generate">
                        <span>✦</span> Generate map
                    </button>
                </div>
                <div className='col-span-2 py-6 lg:px-4'>
                    <h1 className='text-xl font-bold mb-2 font-serif'>
                        Your map
                    </h1>

                    <div className='bg-marshland-700 flex items-center justify-center font-mono text-sm border border-marshland-300 w-full aspect-square rounded overflow-hidden relative'>
                        {generatedMap ? (
                            <img
                                src={generatedMap}
                                alt="Generated fantasy map"
                                className="w-full h-full object-cover"
                            />
                        ) : creatingMap ? (
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-8 h-8 border-2 border-caper-200 border-t-transparent rounded-full animate-spin" />
                                <span>Creating your world...</span>
                            </div>
                        ) : (
                            <div className="text-center p-4">
                                Your map will appear here once generated
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}