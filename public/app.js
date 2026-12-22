const WIDTH = 1200;
const HEIGHT = 800;
const terrainCanvas = document.querySelector("#terrain");
const terrainCtx = terrainCanvas.getContext("2d");
const promptField = document.querySelector("#prompt");
const title = document.querySelector("#map-title");
const toast = document.querySelector("#toast");
const CLOUD_BUCKET = "fieldcraft-maps";
let generated = false;
let supabaseClient = null;
let cloudUser = null;
let toastTimer;

async function getCloudMaps() {
  const { data, error } = await supabaseClient
    .from("terrain_maps")
    .select("id, title, image_path, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;

  return Promise.all(data.map(async (map) => {
    const { data: signedImage, error: signedUrlError } = await supabaseClient
      .storage.from(CLOUD_BUCKET).createSignedUrl(map.image_path, 3600);
    if (signedUrlError) throw signedUrlError;
    return {
      id: map.id,
      title: map.title,
      image: signedImage.signedUrl,
      imagePath: map.image_path,
      createdAt: Date.parse(map.created_at),
    };
  }));
}

async function initializeCloud() {
  try {
    supabaseClient = window.FIELDCRAFT_SUPABASE_CLIENT;
    if (!supabaseClient) {
      throw new Error("The Supabase client was not initialized by the workspace layout.");
    }
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    cloudUser = data.session?.user || null;
    supabaseClient.auth.onAuthStateChange((_event, session) => {
      cloudUser = session?.user || null;
      refreshLibrary();
    });
    await refreshLibrary();
  } catch (error) {
    console.error("Could not initialize Supabase", error);
    showToast("Supabase is unavailable. Check your connection before saving.");
  }
}

async function saveMapToCloud(map, imageBlob) {
  const imagePath = `${cloudUser.id}/${map.id}.png`;
  const { error: uploadError } = await supabaseClient.storage
    .from(CLOUD_BUCKET)
    .upload(imagePath, imageBlob, { contentType: "image/png" });
  if (uploadError) throw uploadError;

  const { error: insertError } = await supabaseClient.from("terrain_maps").insert({
    id: map.id,
    owner_id: cloudUser.id,
    title: map.title,
    image_path: imagePath,
    created_at: new Date(map.createdAt).toISOString(),
  });
  if (insertError) {
    const { error: cleanupError } = await supabaseClient.storage.from(CLOUD_BUCKET).remove([imagePath]);
    if (cleanupError) console.error("Could not clean up an unlinked map image", cleanupError);
    throw insertError;
  }
}

async function deleteCloudMap(map) {
  const { error: rowError } = await supabaseClient.from("terrain_maps").delete().eq("id", map.id);
  if (rowError) throw rowError;
  const { error: imageError } = await supabaseClient.storage.from(CLOUD_BUCKET).remove([map.imagePath]);
  if (imageError) throw new Error(`Map record deleted, but its image could not be removed: ${imageError.message}`);
}

async function refreshLibrary() {
  try {
    const maps = await getCloudMaps();
    document.querySelector("#saved-count").textContent = maps.length;
    const list = document.querySelector("#saved-list");
    list.replaceChildren();
    document.querySelector("#library-empty").hidden = maps.length > 0;
    for (const map of maps) {
      const card = document.createElement("article");
      card.className = "saved-card";
      card.tabIndex = 0;
      card.setAttribute("aria-label", `Load ${map.title}`);
      const image = document.createElement("img");
      image.src = map.image;
      image.alt = "";
      const label = document.createElement("div");
      label.className = "saved-title";
      label.textContent = map.title;
      const source = document.createElement("span");
      source.className = "saved-source";
      source.textContent = "SUPABASE";
      label.append(document.createElement("br"), source);
      const remove = document.createElement("button");
      remove.className = "delete-map";
      remove.type = "button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Delete ${map.title}`);
      remove.addEventListener("click", async (event) => {
        event.stopPropagation();
        try {
          await deleteCloudMap(map);
          await refreshLibrary();
          showToast("Saved map deleted");
        } catch (error) {
          console.error("Could not delete saved map", error);
          showToast("Could not delete saved map");
        }
      });
      const load = () => {
        const imageElement = new Image();
        imageElement.onload = () => {
          terrainCtx.clearRect(0, 0, WIDTH, HEIGHT);
          terrainCtx.drawImage(imageElement, 0, 0, WIDTH, HEIGHT);
          title.textContent = map.title;
          document.querySelector("#map-status").textContent = "Loaded from Supabase";
          document.querySelector("#empty-state").hidden = true;
          generated = true;
          document.querySelector("#library").hidden = true;
          showToast("Terrain loaded");
        };
        imageElement.onerror = () => showToast("Could not load this map image");
        imageElement.src = map.image;
      };
      card.addEventListener("click", load);
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); load(); }
      });
      card.append(image, label, remove);
      list.append(card);
    }
  } catch (error) {
    console.error("Could not read saved maps", error);
    showToast("Could not load saved maps");
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

document.querySelector("#char-count").textContent = `${promptField.value.length} / 240`;
promptField.addEventListener("input", () => {
  document.querySelector("#char-count").textContent = `${promptField.value.length} / 240`;
});

const generateButton = document.querySelector("#generate");
async function generateMap() {
  const prompt = promptField.value.trim();
  const style = document.querySelector('input[name="map-style"]:checked')?.value;
  if (!prompt) {
    showToast("Describe the terrain you want to generate");
    promptField.focus();
    return;
  }
  if (!style) {
    showToast("Choose one of the four map styles first");
    document.querySelector("#map-styles").scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  generateButton.disabled = true;
  document.querySelector("#map-status").textContent = "Generating your custom map…";
  try {
    const response = await fetch("/api/generate-map", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, style }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Map generation failed.");
    if (!result.image) throw new Error("OpenAI returned no map image.");

    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("Could not display the generated map."));
      image.src = `data:image/png;base64,${result.image}`;
    });
    terrainCtx.clearRect(0, 0, WIDTH, HEIGHT);
    terrainCtx.drawImage(image, 0, 0, WIDTH, HEIGHT);
    title.textContent = prompt.split(/\s+/).slice(0, 5).join(" ").replace(/^[a-z]/, (letter) => letter.toUpperCase());
    document.querySelector("#map-status").textContent = "AI-generated terrain ready";
    document.querySelector("#empty-state").hidden = true;
    generated = true;
    showToast("Your custom map is ready");
  } catch (error) {
    console.error("Could not generate terrain", error);
    document.querySelector("#map-status").textContent = "Map generation failed";
    showToast(error.message || "Could not generate a map");
  } finally {
    generateButton.disabled = false;
  }
}

generateButton.addEventListener("click", generateMap);
promptField.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") generateMap();
});
document.querySelector("#save-map").addEventListener("click", async () => {
  if (!generated) { showToast("Generate a terrain before saving"); return; }
  if (!supabaseClient) {
    showToast("Could not connect to Supabase");
    return;
  }
  if (!cloudUser) {
    window.location.replace("/login");
    return;
  }
  try {
    const map = {
      id: crypto.randomUUID(),
      title: title.textContent,
      createdAt: Date.now(),
    };
    const imageBlob = await new Promise((resolve) => terrainCanvas.toBlob(resolve, "image/png"));
    if (!imageBlob) throw new Error("Could not encode map image for cloud storage");
    await saveMapToCloud(map, imageBlob);
    await refreshLibrary();
    showToast("Saved to Supabase");
  } catch (error) {
    console.error("Could not save terrain", error);
    showToast("Could not save to Supabase");
  }
});
document.querySelector("#download-map").addEventListener("click", () => {
  if (!generated) { showToast("Generate a terrain before exporting"); return; }
  const link = document.createElement("a");
  link.download = `${title.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "terrain"}.png`;
  link.href = terrainCanvas.toDataURL("image/png");
  link.click();
});
document.querySelector("#project-map").addEventListener("click", async () => {
  if (!generated) { showToast("Generate a terrain before projecting"); return; }
  const project = document.querySelector("#project-view");
  document.querySelector("#project-image").src = terrainCanvas.toDataURL("image/png");
  project.hidden = false;
  if (project.requestFullscreen) {
    try { await project.requestFullscreen(); }
    catch (error) { console.warn("Fullscreen was unavailable; showing the map without browser fullscreen", error); }
  }
});
function exitProjection() {
  const project = document.querySelector("#project-view");
  if (!project.hidden && document.fullscreenElement) document.exitFullscreen().catch((error) => console.warn("Could not exit fullscreen", error));
  project.hidden = true;
}
document.querySelector("#project-view").addEventListener("click", exitProjection);
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement) document.querySelector("#project-view").hidden = true;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") exitProjection();
});
document.querySelector("#library-toggle").addEventListener("click", async () => {
  const library = document.querySelector("#library");
  library.hidden = !library.hidden;
  if (!library.hidden) await refreshLibrary();
});
document.querySelector("#close-library").addEventListener("click", () => {
  document.querySelector("#library").hidden = true;
});

initializeCloud();
