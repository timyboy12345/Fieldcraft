const WIDTH = 1200;
const HEIGHT = 800;
const terrainCanvas = document.querySelector("#terrain");
const terrainCtx = terrainCanvas.getContext("2d");
const promptField = document.querySelector("#prompt");
const title = document.querySelector("#map-title");
const toast = document.querySelector("#toast");
const DB_NAME = "fieldcraft-terrain";
const CLOUD_BUCKET = "fieldcraft-maps";
const cloudConfig = window.FIELDCRAFT_SUPABASE_CONFIG || {};
const cloudConfigured = Boolean(cloudConfig.url && cloudConfig.publishableKey);
const referenceImageInput = document.querySelector("#reference-image-input");
const referenceImagePreview = document.querySelector("#reference-image-preview");
const imagePlaceholder = document.querySelector("#image-placeholder");
const clearReferenceImageButton = document.querySelector("#clear-reference-image");
let referenceImage = null;
let referenceImageUrl = null;
let referenceImageLoadId = 0;
let generated = false;
let supabaseClient = null;
let cloudUser = null;
let toastTimer;
let seedCounter = 1;

const palettes = {
  forest: { name: "Woodland", colors: ["#536648", "#65764f", "#748457", "#849060", "#596e50", "#7d8054"] },
  desert: { name: "Desert", colors: ["#c39a60", "#d2ab6e", "#b58b58", "#dfbd83", "#c9a76d", "#a98255"] },
  snow: { name: "Alpine", colors: ["#aab7b1", "#c1c9c5", "#d4d8d2", "#8ea7a8", "#bbc9c6", "#e0dfd6"] },
  swamp: { name: "Swampland", colors: ["#59634b", "#65704e", "#747352", "#4d6858", "#807454", "#586754"] },
  volcanic: { name: "Volcanic", colors: ["#393d39", "#4b4b43", "#55544b", "#654738", "#493e39", "#71604c"] },
  coast: { name: "Coastline", colors: ["#577b78", "#668982", "#8c9b79", "#b49c70", "#d0b47f", "#6e8e86"] },
  dungeon: { name: "Stone", colors: ["#74756e", "#85847b", "#6c706d", "#969083", "#7a817e", "#89877d"] },
};

function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function randomGenerator(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function detectTerrain(text) {
  const prompt = text.toLowerCase();
  if (/snow|ice|frost|glacier|tundra|arctic|winter|mountain|alpine/.test(prompt)) return "snow";
  if (/desert|sand|dune|arid|canyon|mesa/.test(prompt)) return "desert";
  if (/swamp|marsh|bog|fen|mire/.test(prompt)) return "swamp";
  if (/lava|volcan|magma|ash|basalt|inferno/.test(prompt)) return "volcanic";
  if (/coast|beach|shore|ocean|island|sea|river|lake|waterfall/.test(prompt)) return "coast";
  if (/dungeon|cave|cavern|crypt|ruin|castle|temple|sewer|stone|keep/.test(prompt)) return "dungeon";
  return "forest";
}

function pick(list, random) {
  return list[Math.floor(random() * list.length)];
}

function drawTerrain(text) {
  const type = detectTerrain(text);
  const palette = palettes[type];
  const random = randomGenerator(hashString(`${text}|${seedCounter++}`));
  const ctx = terrainCtx;

  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  const base = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  base.addColorStop(0, palette.colors[0]);
  base.addColorStop(.55, palette.colors[1]);
  base.addColorStop(1, palette.colors[2]);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const cell = 24;
  for (let y = -cell; y < HEIGHT + cell; y += cell) {
    for (let x = -cell; x < WIDTH + cell; x += cell) {
      const wave = Math.sin(x * .018 + y * .01) * .06 + Math.cos(y * .022 - x * .008) * .04;
      const colorIndex = Math.max(0, Math.min(palette.colors.length - 1, Math.floor(random() * palette.colors.length + wave * 4)));
      ctx.globalAlpha = .13 + random() * .25;
      ctx.fillStyle = palette.colors[colorIndex];
      ctx.fillRect(x + random() * 4, y + random() * 4, cell + 2, cell + 2);
    }
  }
  ctx.globalAlpha = 1;

  if (type === "coast") {
    drawWater(random, true);
  } else if (type !== "volcanic" && /river|stream|creek|waterfall|lake|pond/.test(text.toLowerCase())) {
    drawWater(random, false);
  }
  if (type === "volcanic") drawLava(random);
  drawContours(random, type);

  const number = type === "dungeon" ? 20 : type === "coast" ? 75 : 120;
  for (let i = 0; i < number; i++) {
    const x = 18 + random() * (WIDTH - 36);
    const y = 18 + random() * (HEIGHT - 36);
    if (type === "dungeon") drawRuin(x, y, random);
    else if (type === "desert") drawDune(x, y, random);
    else if (type === "snow") drawPine(x, y, random, "#44544e");
    else if (type === "swamp") random() < .64 ? drawPine(x, y, random, "#364a3d") : drawWaterPatch(x, y, random);
    else if (type === "volcanic") random() < .55 ? drawRock(x, y, random, "#282d2a") : drawPine(x, y, random, "#292f2b");
    else if (type === "coast") random() < .58 ? drawRock(x, y, random, "#726b5a") : drawPine(x, y, random, "#465649");
    else drawPine(x, y, random, pick(["#40563f", "#495e40", "#4d6047", "#576343"], random));
  }

  drawPath(random);
  drawGrid();
  if (referenceImage) {
    const scale = Math.min(WIDTH / referenceImage.width, HEIGHT / referenceImage.height);
    const imageWidth = referenceImage.width * scale;
    const imageHeight = referenceImage.height * scale;
    ctx.save();
    ctx.globalAlpha = .65;
    ctx.drawImage(referenceImage, (WIDTH - imageWidth) / 2, (HEIGHT - imageHeight) / 2, imageWidth, imageHeight);
    ctx.restore();
  }
  drawBorder();

  const customTitle = text.trim().split(/\s+/).slice(0, 5).join(" ");
  title.textContent = customTitle ? customTitle.replace(/^[a-z]/, (letter) => letter.toUpperCase()) : `${palette.name} terrain`;
  document.querySelector("#map-status").textContent = `${palette.name} terrain · variation ${seedCounter - 1}`;
  document.querySelector("#empty-state").hidden = true;
  generated = true;
}

function drawPine(x, y, random, color) {
  const size = 8 + random() * 13;
  const ctx = terrainCtx;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((random() - .5) * .4);
  ctx.globalAlpha = .63 + random() * .2;
  ctx.fillStyle = "#26332a";
  ctx.beginPath();
  ctx.ellipse(2, size * .7, size * .55, size * .18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * .68, size * .55);
  ctx.lineTo(-size * .68, size * .55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#b1b78233";
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * .12, size * .4);
  ctx.lineTo(-size * .22, size * .38);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRock(x, y, random, color) {
  const ctx = terrainCtx;
  const size = 4 + random() * 11;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(random() * Math.PI);
  ctx.fillStyle = "#252b27aa";
  ctx.beginPath();
  ctx.ellipse(2, 3, size, size * .55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-size, size * .35);
  ctx.lineTo(-size * .68, -size * .38);
  ctx.lineTo(size * .12, -size * .7);
  ctx.lineTo(size, size * .2);
  ctx.lineTo(size * .42, size * .58);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDune(x, y, random) {
  const ctx = terrainCtx;
  ctx.save();
  ctx.globalAlpha = .19;
  ctx.strokeStyle = "#74593b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, 13 + random() * 16, 5 + random() * 8, random() * .7, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawRuin(x, y, random) {
  const ctx = terrainCtx;
  const size = 16 + random() * 30;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((random() - .5) * .15);
  ctx.fillStyle = "#3f443e";
  ctx.fillRect(-size / 2, -size / 2, size, size);
  ctx.strokeStyle = "#c3bda9";
  ctx.lineWidth = 3;
  ctx.strokeRect(-size / 2, -size / 2, size, size);
  ctx.fillStyle = "#252a26";
  ctx.fillRect(-size * .18, -size * .18, size * .36, size * .36);
  ctx.strokeStyle = "#dfd2b4";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-size * .48, -size * .35);
  ctx.lineTo(-size * .7, -size * .43);
  ctx.moveTo(size * .35, size * .48);
  ctx.lineTo(size * .42, size * .71);
  ctx.stroke();
  ctx.restore();
}

function drawWater(random, coast) {
  const ctx = terrainCtx;
  ctx.save();
  ctx.fillStyle = coast ? "#527b7d" : "#487d87";
  ctx.beginPath();
  if (coast) {
    ctx.moveTo(WIDTH * .7, 0);
    ctx.bezierCurveTo(WIDTH * .52, 180, WIDTH * .9, 270, WIDTH * .73, 420);
    ctx.bezierCurveTo(WIDTH * .62, 560, WIDTH * .9, 660, WIDTH * .81, HEIGHT);
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.lineTo(WIDTH, 0);
  } else {
    ctx.moveTo(WIDTH * .08, 0);
    ctx.bezierCurveTo(WIDTH * .36, 180, WIDTH * .15, 290, WIDTH * .57, 390);
    ctx.bezierCurveTo(WIDTH * .92, 500, WIDTH * .6, 620, WIDTH * .91, HEIGHT);
    ctx.lineTo(WIDTH * .98, HEIGHT);
    ctx.bezierCurveTo(WIDTH * .68, 620, WIDTH * .97, 490, WIDTH * .62, 370);
    ctx.bezierCurveTo(WIDTH * .2, 250, WIDTH * .42, 160, WIDTH * .02, 0);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = .18;
  ctx.strokeStyle = "#d7d4aa";
  ctx.lineWidth = 4;
  for (let i = 0; i < 50; i++) {
    const x = random() * WIDTH;
    const y = random() * HEIGHT;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 8 + random() * 30, y - 3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLava(random) {
  const ctx = terrainCtx;
  ctx.save();
  ctx.strokeStyle = "#d77636";
  ctx.lineWidth = 8;
  ctx.globalAlpha = .77;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(25, 550);
  ctx.bezierCurveTo(230, 620, 180, 430, 420, 485);
  ctx.bezierCurveTo(630, 530, 550, 300, 800, 365);
  ctx.bezierCurveTo(1000, 415, 1010, 170, 1170, 215);
  ctx.stroke();
  ctx.strokeStyle = "#ffb650";
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 90; i++) {
    ctx.globalAlpha = .25 + random() * .35;
    ctx.fillStyle = "#f4a348";
    ctx.beginPath();
    ctx.arc(random() * WIDTH, random() * HEIGHT, 1 + random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWaterPatch(x, y, random) {
  const ctx = terrainCtx;
  ctx.save();
  ctx.globalAlpha = .72;
  ctx.fillStyle = "#416e6a";
  ctx.beginPath();
  ctx.ellipse(x, y, 9 + random() * 15, 5 + random() * 8, random(), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawContours(random, type) {
  const ctx = terrainCtx;
  ctx.save();
  ctx.strokeStyle = type === "snow" ? "#fff9" : type === "desert" ? "#765c3b44" : "#d8d0a229";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 11; i++) {
    const x = random() * WIDTH;
    const y = random() * HEIGHT;
    const rx = 35 + random() * 135;
    const ry = 18 + random() * 65;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, random() * .6, 0, Math.PI * 1.8);
    ctx.stroke();
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx * .75, ry * .72, 0, 0, Math.PI * 1.65);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPath(random) {
  const ctx = terrainCtx;
  ctx.save();
  ctx.globalAlpha = .27;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#554a39";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-10, HEIGHT * (.2 + random() * .6));
  ctx.bezierCurveTo(WIDTH * .3, HEIGHT * random(), WIDTH * .6, HEIGHT * random(), WIDTH + 10, HEIGHT * (.2 + random() * .6));
  ctx.stroke();
  ctx.strokeStyle = "#d2bd8c";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function drawGrid() {
  const ctx = terrainCtx;
  ctx.save();
  ctx.strokeStyle = "#1b241b24";
  ctx.lineWidth = 1;
  for (let x = 0; x <= WIDTH; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke();
  }
  for (let y = 0; y <= HEIGHT; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke();
  }
  ctx.restore();
}

function drawBorder() {
  const ctx = terrainCtx;
  ctx.save();
  ctx.strokeStyle = "#eee6cb99";
  ctx.lineWidth = 3;
  ctx.strokeRect(9, 9, WIDTH - 18, HEIGHT - 18);
  ctx.strokeStyle = "#20271d88";
  ctx.lineWidth = 1;
  ctx.strokeRect(15, 15, WIDTH - 30, HEIGHT - 30);
  ctx.restore();
}

referenceImageInput.addEventListener("change", () => {
  const file = referenceImageInput.files?.[0];
  if (!file) return;
  const loadId = ++referenceImageLoadId;
  if (!file.type.startsWith("image/")) {
    showToast("Choose a valid image file");
    referenceImageInput.value = "";
    return;
  }

  const imageUrl = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    if (loadId !== referenceImageLoadId) {
      URL.revokeObjectURL(imageUrl);
      return;
    }
    if (referenceImageUrl) URL.revokeObjectURL(referenceImageUrl);
    referenceImage = image;
    referenceImageUrl = imageUrl;
    referenceImagePreview.src = imageUrl;
    referenceImagePreview.hidden = false;
    imagePlaceholder.hidden = true;
    clearReferenceImageButton.disabled = false;
  };
  image.onerror = () => {
    URL.revokeObjectURL(imageUrl);
    if (loadId !== referenceImageLoadId) return;
    showToast("Could not load this image");
    referenceImageInput.value = "";
  };
  image.src = imageUrl;
});
clearReferenceImageButton.addEventListener("click", () => {
  referenceImageLoadId++;
  if (referenceImageUrl) URL.revokeObjectURL(referenceImageUrl);
  referenceImage = null;
  referenceImageUrl = null;
  referenceImagePreview.removeAttribute("src");
  referenceImagePreview.hidden = true;
  imagePlaceholder.hidden = false;
  referenceImageInput.value = "";
  clearReferenceImageButton.disabled = true;
});

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("maps", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withMapStore(mode, operation) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("maps", mode);
    const result = operation(transaction.objectStore("maps"));
    transaction.oncomplete = () => { db.close(); resolve(result?.result); };
    transaction.onerror = () => { db.close(); reject(transaction.error); };
    transaction.onabort = () => { db.close(); reject(transaction.error); };
  });
}

async function getLocalMaps() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction("maps", "readonly").objectStore("maps").getAll();
    request.onsuccess = () => {
      db.close();
      resolve(request.result.map((map) => ({ ...map, storage: "local" })).sort((a, b) => b.createdAt - a.createdAt));
    };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}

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
      storage: "cloud",
    };
  }));
}

async function getMaps() {
  const localMaps = await getLocalMaps();
  if (!cloudUser) return localMaps;

  try {
    const remoteMaps = await getCloudMaps();
    const mapsById = new Map(remoteMaps.map((map) => [map.id, map]));
    for (const map of localMaps) {
      if (!mapsById.has(map.id)) mapsById.set(map.id, map);
    }
    return [...mapsById.values()].sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    console.error("Could not read Supabase maps", error);
    setCloudStatus("Cloud unavailable; showing maps saved in this browser.", true);
    showToast("Could not load Supabase maps");
    return localMaps;
  }
}

function setCloudStatus(message, isError = false) {
  const status = document.querySelector("#cloud-status");
  status.textContent = message;
  status.classList.toggle("error", isError);
}

function updateCloudInterface() {
  const connected = Boolean(cloudUser);
  document.querySelector("#save-map").title = cloudConfigured
    ? "Save terrain to your Supabase account"
    : "Save terrain on this device";
  document.querySelector("#workspace-mode").textContent = connected ? "SUPABASE CLOUD" : "LOCAL WORKSPACE";
  document.querySelector("#privacy-note").innerHTML = connected
    ? '<span aria-hidden="true">▣</span> Saved maps and images sync to your private Supabase account.'
    : '<span aria-hidden="true">▣</span> Generated here. Maps stay local unless you sign in.';
  document.querySelector("#cloud-indicator").textContent = connected ? "CONNECTED" : cloudConfigured ? "READY" : "LOCAL";
  document.querySelector("#cloud-indicator").classList.toggle("connected", connected);
  document.querySelector("#cloud-credentials").hidden = !cloudConfigured || connected;
  document.querySelector("#cloud-account").hidden = !connected;
  document.querySelector("#cloud-user-email").textContent = cloudUser?.email || "Signed in";
  document.querySelector("#cloud-copy").textContent = connected
    ? "Supabase stores your maps and images; this device keeps a local copy."
    : cloudConfigured
      ? "Sign in to save maps and images to your private Supabase account."
      : "Maps stay in this browser. Configure Supabase to enable cloud storage.";
  if (!cloudConfigured) {
    setCloudStatus("Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, and SUPABASE_SECRET_KEY in your environment.");
  } else if (connected) {
    setCloudStatus("Supabase database and image storage are connected.");
  } else {
    setCloudStatus("Sign in or create an account to save maps to Supabase.");
  }
}

async function initializeCloud() {
  if (!cloudConfigured) {
    updateCloudInterface();
    return;
  }
  document.querySelector("#save-map").title = "Save terrain to your Supabase account";
  setCloudStatus("Connecting to Supabase…");
  try {
    supabaseClient = window.FIELDCRAFT_SUPABASE_CLIENT;
    if (!supabaseClient) {
      const { connectFieldcraftSupabase } = await import("/supabase-browser.js");
      supabaseClient = await connectFieldcraftSupabase();
      window.FIELDCRAFT_SUPABASE_CLIENT = supabaseClient;
    }
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    cloudUser = data.session?.user || null;
    supabaseClient.auth.onAuthStateChange((_event, session) => {
      cloudUser = session?.user || null;
      updateCloudInterface();
      refreshLibrary();
    });
    updateCloudInterface();
    await refreshLibrary();
  } catch (error) {
    console.error("Could not initialize Supabase", error);
    setCloudStatus("Supabase is unavailable. Check your connection before saving.", true);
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
    const maps = await getMaps();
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
      source.textContent = map.storage === "cloud" ? "SUPABASE" : "THIS DEVICE";
      label.append(document.createElement("br"), source);
      const remove = document.createElement("button");
      remove.className = "delete-map";
      remove.type = "button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Delete ${map.title}`);
      remove.addEventListener("click", async (event) => {
        event.stopPropagation();
        try {
          if (map.storage === "cloud") await deleteCloudMap(map);
          await withMapStore("readwrite", (store) => store.delete(map.id));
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
          document.querySelector("#map-status").textContent = map.storage === "cloud" ? "Loaded from Supabase" : "Loaded from this device";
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

promptField.value = localStorage.getItem("fieldcraft-prompt") || "";
document.querySelector("#char-count").textContent = `${promptField.value.length} / 240`;
promptField.addEventListener("input", () => {
  document.querySelector("#char-count").textContent = `${promptField.value.length} / 240`;
  localStorage.setItem("fieldcraft-prompt", promptField.value);
});

document.querySelector("#generate").addEventListener("click", () => {
  drawTerrain(promptField.value.trim());
});
promptField.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") drawTerrain(promptField.value.trim());
});
document.querySelector("#save-map").addEventListener("click", async () => {
  if (!generated) { showToast("Generate a terrain before saving"); return; }
  if (cloudConfigured && !supabaseClient) {
    setCloudStatus("Supabase is unavailable. Check your connection and try again.", true);
    showToast("Could not connect to Supabase");
    return;
  }
  if (cloudConfigured && !cloudUser) {
    setCloudStatus("Sign in to save maps to your Supabase account.", true);
    document.querySelector("#cloud-email").focus();
    showToast("Sign in to save to Supabase");
    return;
  }
  const image = terrainCanvas.toDataURL("image/png");
  try {
    const map = {
      id: crypto.randomUUID(),
      title: title.textContent,
      image,
      createdAt: Date.now(),
    };
    if (cloudUser) {
      const imageBlob = await new Promise((resolve) => terrainCanvas.toBlob(resolve, "image/png"));
      if (!imageBlob) throw new Error("Could not encode map image for cloud storage");
      try {
        await saveMapToCloud(map, imageBlob);
      } catch (error) {
        console.error("Could not save terrain to Supabase", error);
        setCloudStatus(`Could not save to Supabase: ${error.message}`, true);
        showToast("Could not save to Supabase");
        return;
      }
    }
    try {
      await withMapStore("readwrite", (store) => store.put(map));
    } catch (error) {
      if (!cloudUser) throw error;
      console.error("Map saved to Supabase, but could not cache it on this device", error);
      setCloudStatus("Saved to Supabase, but could not cache a local copy.", true);
      showToast("Saved to Supabase");
      await refreshLibrary();
      return;
    }
    await refreshLibrary();
    showToast(cloudUser ? "Saved to Supabase and this device" : "Terrain saved on this device");
  } catch (error) {
    console.error("Could not save terrain", error);
    if (cloudUser) setCloudStatus(`Could not save to Supabase: ${error.message}`, true);
    showToast(cloudUser ? "Could not save to Supabase" : "Could not save terrain");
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

async function authenticateCloud(action) {
  const email = document.querySelector("#cloud-email").value.trim();
  const password = document.querySelector("#cloud-password").value;
  if (!email || !password) {
    setCloudStatus("Enter your email and password to continue.", true);
    return;
  }
  const result = action === "sign-up"
    ? await supabaseClient.auth.signUp({ email, password })
    : await supabaseClient.auth.signInWithPassword({ email, password });
  if (result.error) throw result.error;
  document.querySelector("#cloud-password").value = "";
  if (action === "sign-up" && !result.data.session) {
    setCloudStatus("Check your email to confirm your new account.");
  } else {
    setCloudStatus(action === "sign-up" ? "Account created." : "Signed in to Supabase.");
  }
}

document.querySelector("#cloud-sign-in").addEventListener("click", async () => {
  try { await authenticateCloud("sign-in"); }
  catch (error) { console.error("Supabase sign-in failed", error); setCloudStatus(error.message, true); }
});
document.querySelector("#cloud-sign-up").addEventListener("click", async () => {
  try { await authenticateCloud("sign-up"); }
  catch (error) { console.error("Supabase sign-up failed", error); setCloudStatus(error.message, true); }
});
document.querySelector("#cloud-sign-out").addEventListener("click", async () => {
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw error;
  } catch (error) {
    console.error("Supabase sign-out failed", error);
    setCloudStatus(error.message, true);
  }
});

refreshLibrary();
initializeCloud();
