
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

/* =====================================================
   DARK CITY 3D - FIXED BUILD
   Main character: AYDA
   Characters: TAHA / BARAD
===================================================== */

const $ = id => document.getElementById(id);
const gameRoot = $("game") || document.body;
const isMobile = matchMedia("(max-width: 800px)").matches || ("ontouchstart" in window);
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value;
}
function show(id) { $(id)?.classList.remove("hidden"); }
function hide(id) { $(id)?.classList.add("hidden"); }
function isVisible(id) { return !!$(id) && !$(id).classList.contains("hidden"); }

/* SCREEN */
document.body.style.margin = "0";
document.body.style.overflow = "hidden";
gameRoot.style.position = "relative";
gameRoot.style.width = "100%";
gameRoot.style.height = "100vh";
gameRoot.style.minHeight = "500px";
gameRoot.style.overflow = "hidden";

/* RENDERER */
const renderer = new THREE.WebGLRenderer({
    antialias: !isMobile,
    powerPreference: "high-performance"
});
renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = !isMobile;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.style.position = "absolute";
renderer.domElement.style.inset = "0";
renderer.domElement.style.width = "100%";
renderer.domElement.style.height = "100%";
renderer.domElement.style.zIndex = "0";
renderer.domElement.style.touchAction = "none";
gameRoot.prepend(renderer.domElement);

const uiStyle = document.createElement("style");
uiStyle.textContent = `
#lootPrompt{position:fixed;left:50%;bottom:115px;transform:translateX(-50%);padding:12px 22px;background:rgba(8,15,28,.94);color:white;border:1px solid #6dcaff;border-radius:12px;font:bold 15px sans-serif;text-align:center;z-index:1000;display:none;pointer-events:none;box-shadow:0 0 22px rgba(50,150,255,.25)}
`;
document.head.appendChild(uiStyle);

/* SCENE AND CAMERA */
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101827);
scene.fog = new THREE.FogExp2(0x101827, 0.0038);
const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 600);

/* LIGHTS */
scene.add(new THREE.HemisphereLight(0xabc8ed, 0x171b27, 1.35));
const moon = new THREE.DirectionalLight(0xa6c5ff, 2);
moon.position.set(-70, 100, -50);
moon.castShadow = !isMobile;
moon.shadow.mapSize.set(isMobile ? 512 : 2048, isMobile ? 512 : 2048);
moon.shadow.camera.left = -110;
moon.shadow.camera.right = 110;
moon.shadow.camera.top = 110;
moon.shadow.camera.bottom = -110;
moon.shadow.camera.far = 250;
moon.shadow.camera.updateProjectionMatrix();
scene.add(moon);

const blueGlow = new THREE.PointLight(0x326bff, 16, 90);
blueGlow.position.set(-25, 15, 20);
scene.add(blueGlow);

/* TEXTURE */
function makeTexture(baseColor) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 3000; i++) {
        const v = Math.floor(Math.random() * 90);
        ctx.fillStyle = `rgba(${v},${v},${v},${Math.random() * 0.14})`;
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

/* GROUND AND ROADS */
const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 360),
    new THREE.MeshStandardMaterial({
        map: makeTexture("#303640"),
        color: 0x888d98,
        roughness: 0.95
    })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.1;
ground.receiveShadow = true;
scene.add(ground);

const roadMaterial = new THREE.MeshStandardMaterial({
    map: makeTexture("#171c25"),
    color: 0x888e9a,
    roughness: 0.38,
    metalness: 0.1
});

function createRoad(x, z, width, depth) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), roadMaterial);
    road.rotation.x = -Math.PI / 2;
    road.position.set(x, -0.035, z);
    road.receiveShadow = true;
    scene.add(road);
}

for (let p = -150; p <= 150; p += 50) {
    createRoad(p, 0, 10, 360);
    createRoad(0, p, 360, 10);
}

const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xb9ae81 });

for (let p = -150; p <= 150; p += 12) {
    const a = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.12), lineMaterial);
    a.rotation.x = -Math.PI / 2;
    a.position.set(p, 0.015, 0);
    scene.add(a);

    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 4), lineMaterial);
    b.rotation.x = -Math.PI / 2;
    b.position.set(0, 0.015, p);
    scene.add(b);
}

/* CITY BUILDINGS */
const buildingColors = [0x303b49, 0x37414e, 0x252f3b, 0x414650, 0x323642];

function isSpecialArea(x, z) {
    const areas = [
        [-18, -8], [20, -18], [-40, 20],
        [50, 0], [55, 50], [65, 40], [-65, 70]
    ];
    return areas.some(([a, b]) => Math.hypot(x - a, z - b) < 20);
}

function createBuilding(x, z) {
    const group = new THREE.Group();
    const width = 13 + Math.random() * 7;
    const depth = 13 + Math.random() * 7;
    const floors = 3 + Math.floor(Math.random() * 5);
    const height = floors * 4;

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        new THREE.MeshStandardMaterial({
            color: buildingColors[Math.floor(Math.random() * buildingColors.length)],
            roughness: 0.9,
            metalness: 0.08
        })
    );

    body.position.y = height / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const roof = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.7, 0.5, depth + 0.7),
        new THREE.MeshStandardMaterial({ color: 0x171e29, roughness: 0.8 })
    );
    roof.position.y = height + 0.25;
    group.add(roof);

    const winMat = new THREE.MeshStandardMaterial({
        color: 0x9ecfff,
        emissive: 0x315b8e,
        emissiveIntensity: 1.4,
        roughness: 0.25
    });

    for (let f = 0; f < floors; f++) {
        for (let c = -1; c <= 1; c++) {
            if (Math.random() < 0.25) continue;

            const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.7), winMat);
            win.position.set(c * (width / 3), 2.2 + f * 4, -depth / 2 - 0.04);
            group.add(win);
        }
    }

    const hvac = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 1, 2),
        new THREE.MeshStandardMaterial({ color: 0x3e4650, metalness: 0.55 })
    );
    hvac.position.set(0, height + 0.8, 0);
    group.add(hvac);

    group.position.set(x, 0, z);
    scene.add(group);
}

for (let x = -125; x <= 125; x += 25) {
    for (let z = -125; z <= 125; z += 25) {
        if (Math.abs(x % 50) < 10 || Math.abs(z % 50) < 10 || isSpecialArea(x, z)) continue;
        createBuilding(x + (Math.random() - 0.5) * 5, z + (Math.random() - 0.5) * 5);
    }
}

/* STREET LAMPS */
const streetLights = [];

function createLamp(x, z) {
    const group = new THREE.Group();

    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.16, 6, 8),
        new THREE.MeshStandardMaterial({ color: 0x242b35, metalness: 0.7 })
    );
    pole.position.y = 3;
    group.add(pole);

    const arm = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.13, 0.13),
        new THREE.MeshStandardMaterial({ color: 0x343b46 })
    );
    arm.position.set(0.7, 5.7, 0);
    group.add(arm);

    const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.25, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xffd995 })
    );
    bulb.position.set(1.4, 5.55, 0);
    group.add(bulb);

    const light = new THREE.PointLight(0xffc77d, 13, 22);
    light.position.set(1.4, 5.3, 0);
    group.add(light);

    group.position.set(x, 0, z);
    scene.add(group);
    streetLights.push(light);
}

for (let p = -125; p <= 125; p += 50) {
    createLamp(p + 8, 8);
    createLamp(8, p + 8);
}

if (isMobile) {
    streetLights.forEach((light, i) => {
        if (i > 5) light.intensity = 0;
    });
}

/* SHARED GAME STATE */
const enemies = [];
const projectiles = [];
const lootCrates = [];
const inventory = { food: 0, batteries: 0, parts: 0, keys: 0 };

let currentMission = 0;
let suppliesCollected = 0;
let inventoryOpen = false;
let dialogue = false;
let dialogueLines = [];
let dialogueIndex = 0;
let dialogueCallback = null;
let tahaFound = false;
let baradMet = false;
let combatStarted = false;
let combatFinished = false;
let endingStarted = false;
let partyStarted = false;
let flashlightOn = false;
let shootCooldown = 0;
let survivalTimer = 0;
let cameraYaw = 0;
let cameraPitch = 0.28;
let cameraDistance = 8.5;
let mouseDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;
let touchPointer = null;
let previousTouchX = 0;
let previousTouchY = 0;
let playerMoving = false;

/* CHARACTER LABEL */
function createNameLabel(name, color) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "rgba(7,15,28,0.88)";
    ctx.fillRect(5, 5, 502, 118);
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 502, 118);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 58px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name, 256, 64);

    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(canvas),
        transparent: true
    }));

    sprite.scale.set(3.8, 0.95, 1);
    sprite.position.y = 3.6;
    return sprite;
}

/* 3D CHARACTER BUILDER */
function makeHuman(name, colors) {
    const root = new THREE.Group();

    const skin = new THREE.MeshStandardMaterial({ color: 0xd7a486, roughness: 0.8 });
    const outfit = new THREE.MeshStandardMaterial({ color: colors.outfit, roughness: 0.7 });
    const dark = new THREE.MeshStandardMaterial({ color: colors.dark, roughness: 0.75 });
    const accent = new THREE.MeshStandardMaterial({ color: colors.accent, metalness: 0.2 });
    const hair = new THREE.MeshStandardMaterial({ color: colors.hair });

    function addPart(geometry, material, position, parent = root) {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(...position);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
    }

    const leftLeg = new THREE.Group();
    const rightLeg = new THREE.Group();
    leftLeg.position.set(-0.22, 0.9, 0);
    rightLeg.position.set(0.22, 0.9, 0);

    addPart(new THREE.BoxGeometry(0.34, 0.9, 0.38), dark, [0, -0.43, 0], leftLeg);
    addPart(new THREE.BoxGeometry(0.34, 0.9, 0.38), dark, [0, -0.43, 0], rightLeg);
    addPart(new THREE.BoxGeometry(0.4, 0.2, 0.58), dark, [0, -0.87, -0.08], leftLeg);
    addPart(new THREE.BoxGeometry(0.4, 0.2, 0.58), dark, [0, -0.87, -0.08], rightLeg);
    root.add(leftLeg, rightLeg);

    addPart(new THREE.BoxGeometry(0.95, 1.2, 0.55), outfit, [0, 1.55, 0]);
    addPart(new THREE.BoxGeometry(1.02, 0.2, 0.58), accent, [0, 1.05, 0]);
    addPart(new THREE.CylinderGeometry(0.17, 0.18, 0.28, 12), skin, [0, 2.2, 0]);
    addPart(new THREE.SphereGeometry(0.36, 18, 16), skin, [0, 2.57, 0]);

    const hairCap = addPart(new THREE.SphereGeometry(0.38, 16, 12), hair, [0, 2.76, 0]);
    hairCap.scale.set(1.05, 0.58, 1.05);

    const eyes = new THREE.MeshBasicMaterial({ color: 0x151b28 });
    addPart(new THREE.SphereGeometry(0.045, 8, 8), eyes, [-0.12, 2.59, -0.33]);
    addPart(new THREE.SphereGeometry(0.045, 8, 8), eyes, [0.12, 2.59, -0.33]);

    const leftArm = new THREE.Group();
    const rightArm = new THREE.Group();
    leftArm.position.set(-0.57, 1.95, 0);
    rightArm.position.set(0.57, 1.95, 0);

    addPart(new THREE.BoxGeometry(0.26, 0.85, 0.28), outfit, [0, -0.38, 0], leftArm);
    addPart(new THREE.BoxGeometry(0.26, 0.85, 0.28), outfit, [0, -0.38, 0], rightArm);
    addPart(new THREE.SphereGeometry(0.14, 10, 8), skin, [0, -0.82, 0], leftArm);
    addPart(new THREE.SphereGeometry(0.14, 10, 8), skin, [0, -0.82, 0], rightArm);
    root.add(leftArm, rightArm);

    if (name === "BARAD") {
        addPart(new THREE.BoxGeometry(0.7, 0.85, 0.28), dark, [0, 1.55, 0.38]);
        addPart(new THREE.BoxGeometry(0.36, 0.12, 0.3), accent, [0, 2, 0.38]);
    }

    if (name === "AYDA") {
        addPart(new THREE.BoxGeometry(0.32, 0.42, 0.12), accent, [0, 1.9, -0.31]);
    }

    root.add(createNameLabel(name, colors.tag));
    root.userData = { leftLeg, rightLeg, leftArm, rightArm, walkTime: 0 };
    return root;
}

/* CHARACTERS */
const ayda = makeHuman("AYDA", {
    outfit: 0x783c78,
    dark: 0x292b3d,
    accent: 0xe7a6ce,
    hair: 0x35212d,
    tag: "#ff9bd0"
});
ayda.position.set(0, 0, 0);
scene.add(ayda);

const player = {
    group: ayda,
    health: 100,
    hunger: 100,
    battery: 100,
    speed: 8
};

// TAHA: خوابیده روی زمین
const taha = makeHuman("TAHA", {
    outfit: 0x35485d,
    dark: 0x202a38,
    accent: 0x65758a,
    hair: 0x20202a,
    tag: "#9bb9d8"
});
taha.position.set(-18, 0.55, -8);
taha.rotation.z = Math.PI / 2;
const tahaTag = taha.children.find(child => child.isSprite);
if (tahaTag) tahaTag.visible = false;
scene.add(taha);

// BARAD
const barad = makeHuman("BARAD", {
    outfit: 0x315e89,
    dark: 0x1e2d40,
    accent: 0x7dc7ff,
    hair: 0x211c1a,
    tag: "#7cc8ff"
});
barad.position.set(50, 0, 0);
barad.visible = false;
scene.add(barad);

/* POWER STATION */
const station = new THREE.Group();

const stationBody = new THREE.Mesh(
    new THREE.BoxGeometry(16, 9, 14),
    new THREE.MeshStandardMaterial({ color: 0x38414d, roughness: 0.85 })
);
stationBody.position.y = 4.5;
stationBody.castShadow = true;
stationBody.receiveShadow = true;
station.add(stationBody);

const stationRoof = new THREE.Mesh(
    new THREE.BoxGeometry(17, 0.6, 15),
    new THREE.MeshStandardMaterial({ color: 0x171e29, metalness: 0.35 })
);
stationRoof.position.y = 9.3;
station.add(stationRoof);

const stationPanel = new THREE.Mesh(
    new THREE.BoxGeometry(4, 1, 0.15),
    new THREE.MeshStandardMaterial({
        color: 0x174d76,
        emissive: 0x147ac7,
        emissiveIntensity: 2
    })
);
stationPanel.position.set(0, 7, 7.1);
station.add(stationPanel);

const stationGlow = new THREE.PointLight(0x3f9fff, 20, 32);
stationGlow.position.set(0, 5, 0);
station.add(stationGlow);
station.position.set(55, 0, 50);
scene.add(station);

/* BIRTHDAY ROOM */
const partyRoom = new THREE.Group();

const partyFloor = new THREE.Mesh(
    new THREE.BoxGeometry(19, 0.5, 17),
    new THREE.MeshStandardMaterial({ color: 0x503b61, roughness: 0.8 })
);
partyFloor.position.y = 0.25;
partyRoom.add(partyFloor);

const partyWallMaterial = new THREE.MeshStandardMaterial({ color: 0x684d78, roughness: 0.8 });

const backWall = new THREE.Mesh(new THREE.BoxGeometry(19, 8, 0.6), partyWallMaterial);
backWall.position.set(0, 4, -8);
partyRoom.add(backWall);

for (const x of [-9.2, 9.2]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8, 16), partyWallMaterial);
    wall.position.set(x, 4, 0);
    partyRoom.add(wall);
}

const partyRoof = new THREE.Mesh(
    new THREE.BoxGeometry(19, 0.6, 17),
    new THREE.MeshStandardMaterial({ color: 0x211b2e })
);
partyRoof.position.y = 8.3;
partyRoom.add(partyRoof);

const doorPivot = new THREE.Group();
doorPivot.position.set(-1.6, 0, 8);

const partyDoor = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 4.2, 0.25),
    new THREE.MeshStandardMaterial({ color: 0xb779b4 })
);
partyDoor.position.set(1.6, 2.1, 0);
doorPivot.add(partyDoor);
partyRoom.add(doorPivot);

partyRoom.position.set(-65, 0, 70);
scene.add(partyRoom);

const balloons = [];
const balloonColors = [0xff77c8, 0x75baff, 0xffdc70, 0x9dffb1];

for (let i = 0; i < 14; i++) {
    const balloon = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 12, 10),
        new THREE.MeshStandardMaterial({
            color: balloonColors[i % balloonColors.length],
            roughness: 0.4
        })
    );
    balloon.position.set(-8 + Math.random() * 16, 5 + Math.random() * 2, -6 + Math.random() * 12);
    partyRoom.add(balloon);
    balloons.push(balloon);
}

const partyLight = new THREE.PointLight(0xff75d2, 25, 35);
partyLight.position.set(0, 6, 0);
partyRoom.add(partyLight);

/* FLASHLIGHT */
const flashlight = new THREE.SpotLight(0xe7f1ff, 75, 38, Math.PI / 7, 0.45, 1);
flashlight.position.set(0, 2, 0);
flashlight.visible = false;
ayda.add(flashlight);

const flashlightTarget = new THREE.Object3D();
flashlightTarget.position.set(0, 1, -22);
ayda.add(flashlightTarget);
flashlight.target = flashlightTarget;

function toggleFlashlight() {
    if (player.battery <= 0) {
        showDialogue(["باتری چراغ‌قوه تمام شده است."]);
        return;
    }
    flashlightOn = !flashlightOn;
    flashlight.visible = flashlightOn;
    setText("flashlightState", flashlightOn ? "روشن" : "خاموش");
}

/* LOOT CRATES */
const itemNames = {
    food: "غذا",
    batteries: "باتری",
    parts: "قطعات",
    keys: "کلید اتاق تولد"
};

function createLootCrate(x, z, item) {
    const group = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x986039, roughness: 0.9 });
    const metal = new THREE.MeshStandardMaterial({ color: 0x303844, metalness: 0.7 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 2.2), wood);
    base.position.y = 0.6;
    base.castShadow = true;
    group.add(base);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 1.2, 1.08);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.35, 2.2), wood);
    lid.position.set(0, 0, -1.08);
    lid.castShadow = true;
    lidPivot.add(lid);
    group.add(lidPivot);

    for (const xSide of [-0.85, 0.85]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.25, 2.25), metal);
        strip.position.set(xSide, 0.62, 0);
        group.add(strip);
    }

    const glow = new THREE.PointLight(0xffb35d, 1.5, 5);
    glow.position.set(0, 1.7, 0);
    group.add(glow);

    group.position.set(x, 0, z);
    scene.add(group);

    lootCrates.push({
        group,
        lidPivot,
        item,
        opened: false,
        x,
        z,
        messageShown: false
    });
}

createLootCrate(20, -18, "food");
createLootCrate(-40, 20, "batteries");
createLootCrate(65, 40, "keys");

/* DIALOGUE */
function showDialogue(lines, callback = null) {
    dialogueLines = Array.isArray(lines) ? lines : [lines];
    dialogueIndex = 0;
    dialogueCallback = callback;
    dialogue = true;
    show("dialogBox");
    renderDialogue();
}

function renderDialogue() {
    if (!dialogue) return;
    setText("speaker", "DARK CITY");
    setText("dialogText", dialogueLines[dialogueIndex] || "");
}

function advanceDialogue() {
    if (!dialogue) return;

    dialogueIndex++;

    if (dialogueIndex >= dialogueLines.length) {
        dialogue = false;
        hide("dialogBox");

        const callback = dialogueCallback;
        dialogueCallback = null;

        if (callback) callback();
    } else {
        renderDialogue();
    }
}

$("continueButton")?.addEventListener("click", advanceDialogue);

/* MISSION SYSTEM */
const missions = [
    ["پیدا کردن طاها", "به محل مشخص‌شده برو و طاها را پیدا کن."],
    ["جمع‌آوری وسایل", "دو صندوق را باز کن و وسایل لازم را بردار."],
    ["پیدا کردن باراد", "به نقطه مشخص‌شده برو و باراد را پیدا کن."],
    ["نیروگاه", "به نیروگاه برو و موجودات سایه‌ای را شکست بده."],
    ["پیدا کردن کلید", "صندوق کلید را پیدا کن و آن را بردار."],
    ["اتاق تولد", "به اتاق مشخص‌شده برو."]
];

function getMissionTarget() {
    if (currentMission === 0) return new THREE.Vector3(-18, 0, -8);

    if (currentMission === 1) {
        const crate = lootCrates.find(c => !c.opened && c.item !== "keys");
        return crate
            ? new THREE.Vector3(crate.x, 0, crate.z)
            : new THREE.Vector3(20, 0, -18);
    }

    if (currentMission === 2) return new THREE.Vector3(50, 0, 0);
    if (currentMission === 3) return new THREE.Vector3(55, 0, 50);
    if (currentMission === 4) return new THREE.Vector3(65, 0, 40);
    return new THREE.Vector3(-65, 0, 70);
}

let missionMarker = null;

function updateMissionMarker() {
    if (missionMarker) scene.remove(missionMarker);

    missionMarker = new THREE.Group();

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.6, 0.14, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xffd66b })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.25;
    missionMarker.add(ring);

    const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 5, 8),
        new THREE.MeshBasicMaterial({
            color: 0xffd66b,
            transparent: true,
            opacity: 0.35
        })
    );
    beam.position.y = 2.6;
    missionMarker.add(beam);

    missionMarker.position.copy(getMissionTarget());
    scene.add(missionMarker);
}

function updateMissionUI() {
    const mission = missions[currentMission];
    if (!mission) return;

    setText("missionTitle", mission[0]);
    setText("missionText", mission[1]);

    if (currentMission === 1) {
        setText("progressText", `${suppliesCollected}/2 صندوق`);
    } else if (currentMission === 3) {
        setText("progressText", `${enemies.filter(e => !e.dead).length} موجود باقی‌مانده`);
    } else {
        setText("progressText", "");
    }
}

function setMission(n) {
    currentMission = clamp(n, 0, missions.length - 1);
    updateMissionUI();
    updateMissionMarker();
}

/* INVENTORY */
function updateInventory() {
    const list = $("inventoryList");

    if (list) {
        list.innerHTML = `
            <div>🍎 غذا: ${inventory.food}</div>
            <div>🔋 باتری: ${inventory.batteries}</div>
            <div>⚙️ قطعات: ${inventory.parts}</div>
            <div>🗝️ کلید: ${inventory.keys}</div>
        `;
    }

    setText(
        "sideQuestStatus",
        `غذا: ${inventory.food} | باتری: ${inventory.batteries} | قطعات: ${inventory.parts}`
    );
}

function toggleInventory() {
    inventoryOpen = !inventoryOpen;

    if (inventoryOpen) {
        updateInventory();
        show("inventoryPanel");
    } else {
        hide("inventoryPanel");
    }
}

$("inventoryToggle")?.addEventListener("click", toggleInventory);
$("closeInventory")?.addEventListener("click", () => {
    inventoryOpen = false;
    hide("inventoryPanel");
});

$("eatButton")?.addEventListener("click", () => {
    if (inventory.food <= 0) {
        showDialogue(["غذایی در کیف نداری."]);
        return;
    }

    inventory.food--;
    player.hunger = Math.min(100, player.hunger + 35);
    updateInventory();
    updateHUD();
});

$("batteryButton")?.addEventListener("click", () => {
    if (inventory.batteries <= 0) {
        showDialogue(["باتری اضافه نداری."]);
        return;
    }

    inventory.batteries--;
    player.battery = Math.min(100, player.battery + 45);
    updateInventory();
    updateHUD();
});

/* LOOT PROMPT - DECLARED ONCE */
const lootPrompt = document.createElement("div");
lootPrompt.id = "lootPrompt";
document.body.appendChild(lootPrompt);

function nearbyCrate() {
    let best = null;
    let bestDistance = 6;

    for (const crate of lootCrates) {
        if (crate.opened) continue;

        const dx = player.group.position.x - crate.x;
        const dz = player.group.position.z - crate.z;
        const distance = Math.hypot(dx, dz);

        if (distance < bestDistance) {
            best = crate;
            bestDistance = distance;
        }
    }

    return best;
}

function collectCrate(crate) {
    if (!crate || crate.opened) return;
    if (crate.item === "keys" && currentMission !== 4) return;
    if (crate.item !== "keys" && currentMission !== 1) return;

    crate.opened = true;
    inventory[crate.item]++;
    updateInventory();

    if (crate.item === "keys") {
        showDialogue([
            "کلید اتاق تولد را پیدا کردی!",
            "حالا به اتاق مشخص‌شده روی نقشه برو."
        ], () => setMission(5));
    } else {
        suppliesCollected++;

        if (suppliesCollected >= 2) {
            barad.visible = true;

            showDialogue([
                `${itemNames[crate.item]} به کیف اضافه شد.`,
                "وسایل موردنیاز جمع شدند.",
                "حالا باید باراد را پیدا کنی."
            ], () => setMission(2));
        } else {
            showDialogue([
                "صندوق باز شد!",
                `${itemNames[crate.item]} به کیف اضافه شد.`,
                "یک صندوق دیگر هم پیدا کن."
            ]);
        }
    }

    updateMissionUI();
    updateMissionMarker();
}

/* COMBAT */
function createShadowCreature(x, z) {
    const group = new THREE.Group();

    const shadowMaterial = new THREE.MeshStandardMaterial({
        color: 0x11121d,
        emissive: 0x1b0b2c,
        emissiveIntensity: 0.6,
        roughness: 0.9
    });

    const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.46, 1.1, 4, 8),
        shadowMaterial
    );
    body.position.y = 1.2;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 12, 10),
        shadowMaterial
    );
    head.position.y = 2.3;
    group.add(head);

    const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0xff3670 });

    for (const xEye of [-0.16, 0.16]) {
        const eye = new THREE.Mesh(
            new THREE.SphereGeometry(0.07, 8, 8),
            eyeMaterial
        );
        eye.position.set(xEye, 2.35, -0.4);
        group.add(eye);
    }

    const glow = new THREE.PointLight(0x792fff, 2, 5);
    glow.position.y = 2;
    group.add(glow);

    group.position.set(x, 0, z);
    scene.add(group);

    enemies.push({
        group,
        hp: 2,
        dead: false,
        attackTimer: 0,
        phase: Math.random() * 10
    });
}

function startCombat() {
    if (combatStarted) return;

    combatStarted = true;

    [[48, 42], [62, 42], [46, 58], [65, 60]].forEach(([x, z]) => {
        createShadowCreature(x, z);
    });

    updateMissionUI();

    showDialogue([
        "این همون نیروگاهه...",
        "موجودات سایه‌ای دارن نزدیک می‌شن!",
        "با انرژی به سمتشون شلیک کن."
    ]);
}

function updateEnemies(delta) {
    if (!combatStarted || combatFinished || dialogue) return;

    for (const enemy of enemies) {
        if (enemy.dead) continue;

        const dx = player.group.position.x - enemy.group.position.x;
        const dz = player.group.position.z - enemy.group.position.z;
        const distance = Math.hypot(dx, dz);

        enemy.phase += delta * 3;
        enemy.group.position.y = Math.sin(enemy.phase) * 0.12;

        if (distance > 1.8) {
            const speed = 2.2;
            enemy.group.position.x += dx / distance * speed * delta;
            enemy.group.position.z += dz / distance * speed * delta;
            enemy.group.rotation.y = Math.atan2(-dx, -dz);
        } else {
            enemy.attackTimer -= delta;

            if (enemy.attackTimer <= 0) {
                enemy.attackTimer = 1.4;
                player.health = Math.max(0, player.health - 7);
                updateHUD();

                if (player.health <= 0) {
                    player.health = 60;
                    player.group.position.set(0, 0, 0);
                    showDialogue([
                        "AYDA باید دوباره آماده شود.",
                        "به نقطه امن برگشتی."
                    ]);
                }
            }
        }
    }
}

/* AIM ASSIST: SHOOT TOWARD THE CENTER OF THE CAMERA */
function findAimedEnemy() {
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);

    const direction = raycaster.ray.direction.clone().normalize();

    let bestEnemy = null;
    let bestDistance = Infinity;
    let bestPoint = camera.position.clone().add(direction.clone().multiplyScalar(45));

    for (const enemy of enemies) {
        if (enemy.dead) continue;

        const center = enemy.group.position.clone();
        center.y += 1.45;

        const toEnemy = center.clone().sub(camera.position);
        const along = toEnemy.dot(direction);

        if (along <= 0 || along > 90) continue;

        const closestPoint = camera.position.clone().add(
            direction.clone().multiplyScalar(along)
        );

        const offset = center.distanceTo(closestPoint);

        // محدوده کمک‌نشانه‌گیری
        if (offset < 2.7 && along < bestDistance) {
            bestDistance = along;
            bestEnemy = enemy;
            bestPoint = center;
        }
    }

    return { enemy: bestEnemy, point: bestPoint };
}

function shootEnergy() {
    if (
        dialogue ||
        inventoryOpen ||
        isVisible("mapScreen") ||
        isVisible("ending") ||
        shootCooldown > 0
    ) return;

    shootCooldown = 0.32;

    const aim = findAimedEnemy();
    const start = player.group.position.clone();
    start.y += 1.5;

    const direction = aim.point.clone().sub(start).normalize();
    const distance = start.distanceTo(aim.point);

    const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.25, 12, 10),
        new THREE.MeshStandardMaterial({
            color: 0x75dcff,
            emissive: 0x28aaff,
            emissiveIntensity: 3,
            roughness: 0.2
        })
    );

    orb.add(new THREE.PointLight(0x4abaff, 7, 5));
    orb.position.copy(start);
    scene.add(orb);

    projectiles.push({
        mesh: orb,
        velocity: direction.multiplyScalar(42),
        life: Math.min(1.5, Math.max(0.2, distance / 42))
    });

    // برخورد با هدف در لحظه شلیک ثبت می‌شود.
    if (aim.enemy && !aim.enemy.dead) {
        aim.enemy.hp--;

        if (aim.enemy.hp <= 0) {
            aim.enemy.dead = true;
            scene.remove(aim.enemy.group);
        }

        updateMissionUI();
        checkCombatClear();
    }
}

function updateProjectiles(delta) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];

        p.mesh.position.addScaledVector(p.velocity, delta);
        p.life -= delta;

        if (p.life <= 0) {
            scene.remove(p.mesh);
            projectiles.splice(i, 1);
        }
    }
}

function checkCombatClear() {
    if (!combatStarted || combatFinished || enemies.length === 0) return;

    if (enemies.every(enemy => enemy.dead)) {
        combatFinished = true;

        showDialogue([
            "عالی! همه موجودات سایه‌ای شکست خوردند.",
            "نیروگاه دوباره فعال شد.",
            "حالا کلید اتاق تولد را پیدا کن."
        ], () => setMission(4));
    }
}

/* STORY AND DISTANCE */
function distanceTo(x, z) {
    return Math.hypot(
        player.group.position.x - x,
        player.group.position.z - z
    );
}

function checkStoryEvents() {
    if (dialogue || endingStarted) return;

    if (
        currentMission === 3 &&
        !combatStarted &&
        distanceTo(55, 50) < 13
    ) {
        startCombat();
    }

    if (
        currentMission === 5 &&
        !endingStarted &&
        inventory.keys > 0 &&
        distanceTo(-65, 70) < 13
    ) {
        endingStarted = true;
        inventory.keys--;
        updateInventory();

        showDialogue([
            "AYDA: اینجا دیگه کجاست؟",
            "باراد: فقط در رو باز کن...",
            "همه آماده‌اند!"
        ], () => {
            doorPivot.rotation.y = -Math.PI / 1.8;
            startBirthdayEnding();
        });
    }
}

/* INTERACTION */
function interact() {
    if (dialogue) {
        advanceDialogue();
        return;
    }

    if (inventoryOpen || isVisible("mapScreen") || isVisible("ending")) return;

    if (
        currentMission === 0 &&
        distanceTo(-18, -8) < 5 &&
        !tahaFound
    ) {
        tahaFound = true;

        showDialogue([
            "AYDA: طاها؟ کجایی؟",
            "او را پیدا کردی، اما دیگر نمی‌توانست جواب بدهد.",
            "کنار او یک تلفن و پیامی درباره نیروگاه وجود دارد.",
            "باید وسایل لازم را جمع کنیم."
        ], () => {
            taha.visible = false;
            setMission(1);
        });

        return;
    }

    if (currentMission === 1) {
        const crate = nearbyCrate();
        if (crate && crate.item !== "keys") collectCrate(crate);
        return;
    }

    if (
        currentMission === 2 &&
        distanceTo(50, 0) < 5 &&
        !baradMet
    ) {
        baradMet = true;

        showDialogue([
            "AYDA: باراد! بالاخره پیدات کردم.",
            "باراد: باید به نیروگاه بریم. اونجا اتفاق عجیبی افتاده.",
            "باراد به گروه AYDA اضافه شد."
        ], () => setMission(3));

        return;
    }

    if (currentMission === 4) {
        const crate = nearbyCrate();
        if (crate && crate.item === "keys") collectCrate(crate);
    }
}

/* INTERACTION PROMPT - DECLARED ONCE */
 
function updatePrompt() {
    if (
        dialogue ||
        inventoryOpen ||
        isVisible("mapScreen") ||
        isVisible("ending")
    ) {
        lootPrompt.style.display = "none";
        return;
    }

    let message = "";

    if (currentMission === 0 && distanceTo(-18, -8) < 5) {
        message = isMobile
            ? "به طاها نزدیک شدی! تعامل را بزن"
            : "E | صحبت با طاها";
    } else if (currentMission === 1 && nearbyCrate()) {
        message = isMobile
            ? "صندوق نزدیکته! تعامل را بزن"
            : "E | باز کردن صندوق و برداشتن لوت";
    } else if (currentMission === 2 && distanceTo(50, 0) < 5) {
        message = isMobile
            ? "با باراد صحبت کن"
            : "E | صحبت با باراد";
    } else if (currentMission === 4 && nearbyCrate()?.item === "keys") {
        message = isMobile
            ? "صندوق کلید را باز کن"
            : "E | برداشتن کلید";
    } else if (currentMission === 5 && distanceTo(-65, 70) < 13) {
        message = "به اتاق تولد نزدیک شدی";
    }

    lootPrompt.textContent = message;
    lootPrompt.style.display = message ? "block" : "none";
}

/* BARAD FOLLOWING AYDA */
function updateBaradFollower(delta) {
    if (!baradMet || !barad.visible || dialogue || isVisible("ending")) return;

    // باراد پشت AYDA حرکت می‌کند.
    const targetX =
        player.group.position.x + Math.sin(player.group.rotation.y) * 2.6;

    const targetZ =
        player.group.position.z + Math.cos(player.group.rotation.y) * 2.6;

    const dx = targetX - barad.position.x;
    const dz = targetZ - barad.position.z;
    const distance = Math.hypot(dx, dz);

    if (distance > 22) {
        barad.position.set(targetX, 0, targetZ);
        return;
    }

    if (distance > 1.6) {
        const speed = clamp(distance * 1.35, 3.5, 8.5);

        barad.position.x += (dx / distance) * speed * delta;
        barad.position.z += (dz / distance) * speed * delta;

        barad.rotation.y = Math.atan2(-dx, -dz);

        const anim = barad.userData;
        anim.walkTime += delta * 9;

        const swing = Math.sin(anim.walkTime) * 0.48;

        anim.leftLeg.rotation.x = swing;
        anim.rightLeg.rotation.x = -swing;
        anim.leftArm.rotation.x = -swing * 0.7;
        anim.rightArm.rotation.x = swing * 0.7;
    } else {
        const anim = barad.userData;

        anim.leftLeg.rotation.x = 0;
        anim.rightLeg.rotation.x = 0;
        anim.leftArm.rotation.x = 0;
        anim.rightArm.rotation.x = 0;
    }
}

/* BIRTHDAY ENDING */
const confetti = [];

function startBirthdayEnding() {
    if (partyStarted) return;

    partyStarted = true;
    show("ending");

    const title = $("ending")?.querySelector("h1");
    if (title) title.textContent = "HAPPY BIRTHDAY AYDA!";

    const button = $("ending")?.querySelector("button");
    if (button) button.textContent = "شروع دوباره";

    for (let i = 0; i < 140; i++) {
        const colors = [0xff80c8, 0x79cfff, 0xffdf77, 0x91ffb4];

        const piece = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 0.25, 0.06),
            new THREE.MeshBasicMaterial({
                color: colors[i % colors.length]
            })
        );

        piece.position.set(
            -65 + (Math.random() - 0.5) * 25,
            8 + Math.random() * 14,
            70 + (Math.random() - 0.5) * 25
        );

        scene.add(piece);
        confetti.push({ mesh: piece, speed: 2 + Math.random() * 4 });
    }
}

/* RAIN */
const rainCount = isMobile ? 250 : 550;
const rainPositions = new Float32Array(rainCount * 3);

for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 60;
    rainPositions[i * 3 + 1] = Math.random() * 30 + 5;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 60;
}

const rainGeometry = new THREE.BufferGeometry();
rainGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(rainPositions, 3)
);

const rain = new THREE.Points(
    rainGeometry,
    new THREE.PointsMaterial({
        color: 0xb4d5ff,
        size: 0.1,
        transparent: true,
        opacity: 0.7
    })
);
scene.add(rain);

function updateRain(delta) {
    const positions = rainGeometry.attributes.position.array;

    for (let i = 0; i < rainCount; i++) {
        const index = i * 3;
        positions[index + 1] -= 20 * delta;

        if (positions[index + 1] < 0) {
            positions[index] =
                player.group.position.x + (Math.random() - 0.5) * 60;

            positions[index + 1] = 28 + Math.random() * 10;

            positions[index + 2] =
                player.group.position.z + (Math.random() - 0.5) * 60;
        }
    }

    rainGeometry.attributes.position.needsUpdate = true;
}

/* PLAYER MOVEMENT */
const keys = new Set();

function updatePlayer(delta) {
    playerMoving = false;

    if (
        dialogue ||
        inventoryOpen ||
        isVisible("mapScreen") ||
        isVisible("ending")
    ) return;

    const forward =
        (keys.has("w") || keys.has("arrowup") ? 1 : 0) -
        (keys.has("s") || keys.has("arrowdown") ? 1 : 0);

    const side =
        (keys.has("d") || keys.has("arrowright") ? 1 : 0) -
        (keys.has("a") || keys.has("arrowleft") ? 1 : 0);

    const moveX =
        -Math.sin(cameraYaw) * forward +
        Math.cos(cameraYaw) * side;

    const moveZ =
        -Math.cos(cameraYaw) * forward -
        Math.sin(cameraYaw) * side;

    const length = Math.hypot(moveX, moveZ);

    if (length > 0.01) {
        playerMoving = true;

        const speed = keys.has("shift") ? 12 : player.speed;
        const dx = moveX / length;
        const dz = moveZ / length;

        player.group.position.x += dx * speed * delta;
        player.group.position.z += dz * speed * delta;

        player.group.position.x = clamp(player.group.position.x, -165, 165);
        player.group.position.z = clamp(player.group.position.z, -165, 165);

        // جهت بدن متناسب با جهت حرکت است.
        player.group.rotation.y = Math.atan2(-dx, -dz);

        const anim = player.group.userData;
        anim.walkTime += delta * (keys.has("shift") ? 13 : 9);

        const swing = Math.sin(anim.walkTime) * 0.55;

        anim.leftLeg.rotation.x = swing;
        anim.rightLeg.rotation.x = -swing;
        anim.leftArm.rotation.x = -swing * 0.7;
        anim.rightArm.rotation.x = swing * 0.7;
    } else {
        // هنگام ایستادن، بدن هم‌جهت دوربین می‌چرخد.
        player.group.rotation.y = cameraYaw;

        const anim = player.group.userData;
        anim.leftLeg.rotation.x = 0;
        anim.rightLeg.rotation.x = 0;
        anim.leftArm.rotation.x = 0;
        anim.rightArm.rotation.x = 0;
    }
}

/* THIRD-PERSON CAMERA */
function updateCamera(delta) {
    const target = player.group.position.clone();
    target.y += 1.5;

    const horizontal = cameraDistance * Math.cos(cameraPitch);

    const destination = new THREE.Vector3(
        target.x + Math.sin(cameraYaw) * horizontal,
        target.y + cameraDistance * Math.sin(cameraPitch) + 1.4,
        target.z + Math.cos(cameraYaw) * horizontal
    );

    camera.position.lerp(destination, Math.min(1, delta * 8));
    camera.lookAt(target);
}

/* HUD AND SURVIVAL */
function updateHUD() {
    setText("healthValue", Math.round(player.health));
    setText("hungerValue", Math.round(player.hunger));
    setText("batteryValue", Math.round(player.battery));

    const healthBar = $("healthBar");
    const hungerBar = $("hungerBar");
    const batteryBar = $("batteryBar");

    if (healthBar) healthBar.style.width = `${player.health}%`;
    if (hungerBar) hungerBar.style.width = `${player.hunger}%`;
    if (batteryBar) batteryBar.style.width = `${player.battery}%`;

    setText("flashlightState", flashlightOn ? "روشن" : "خاموش");
}

function updateSurvival(delta) {
    survivalTimer += delta;

    if (survivalTimer > 45) {
        survivalTimer = 0;
        player.hunger = Math.max(0, player.hunger - 2);

        if (player.hunger <= 0) {
            player.health = Math.max(1, player.health - 4);
        }
    }

    if (flashlightOn) {
        player.battery = Math.max(0, player.battery - delta * 1.2);

        if (player.battery <= 0) {
            flashlightOn = false;
            flashlight.visible = false;
        }
    }

    updateHUD();
}

/* MAP */
function drawMap(canvas, large = false) {
    if (!canvas || !canvas.getContext) return;

    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#0e1726";
    ctx.fillRect(0, 0, width, height);

    const scale = Math.min(width, height) / 300;

    const point = (x, z) => ({
        x: width / 2 + x * scale,
        y: height / 2 + z * scale
    });

    ctx.strokeStyle = "#34465b";
    ctx.lineWidth = large ? 8 : 4;

    for (let p = -150; p <= 150; p += 50) {
        let q = point(p, 0);

        ctx.beginPath();
        ctx.moveTo(q.x, 0);
        ctx.lineTo(q.x, height);
        ctx.stroke();

        q = point(0, p);

        ctx.beginPath();
        ctx.moveTo(0, q.y);
        ctx.lineTo(width, q.y);
        ctx.stroke();
    }

    for (const crate of lootCrates) {
        if (crate.opened) continue;

        const p = point(crate.x, crate.z);
        ctx.fillStyle = crate.item === "keys" ? "#ffd66b" : "#79dfa8";
        ctx.beginPath();
        ctx.arc(p.x, p.y, large ? 5 : 3, 0, Math.PI * 2);
        ctx.fill();
    }

    const target = getMissionTarget();
    const t = point(target.x, target.z);

    ctx.fillStyle = "#ffd66b";
    ctx.beginPath();
    ctx.arc(t.x, t.y, large ? 7 : 4, 0, Math.PI * 2);
    ctx.fill();

    const p = point(player.group.position.x, player.group.position.z);
    ctx.fillStyle = "#ff91cf";
    ctx.beginPath();
    ctx.arc(p.x, p.y, large ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
}

function updateMaps() {
    drawMap($("miniMap"), false);
    if (isVisible("mapScreen")) drawMap($("worldMap"), true);
}

function toggleMap() {
    if (isVisible("mapScreen")) {
        hide("mapScreen");
    } else {
        show("mapScreen");
        updateMaps();
    }
}

$("mapToggle")?.addEventListener("click", toggleMap);
$("closeMap")?.addEventListener("click", () => hide("mapScreen"));

/* KEYBOARD */
window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
        event.preventDefault();
    }

    if (key === "e" && !event.repeat) { interact(); return; }
    if (key === "i" && !event.repeat) { toggleInventory(); return; }
    if (key === "m" && !event.repeat) { toggleMap(); return; }
    if (key === "l" && !event.repeat) { toggleFlashlight(); return; }
    if ((key === "f" || key === " ") && !event.repeat) { shootEnergy(); return; }

    keys.add(key);
});

window.addEventListener("keyup", event => keys.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());

/* MOUSE: LEFT CLICK SHOOTS */
renderer.domElement.addEventListener("mousedown", event => {
    if (event.button !== 0 || isMobile) return;

    shootEnergy();
    mouseDragging = true;
    lastMouseX = event.clientX;
    lastMouseY = event.clientY;
});

window.addEventListener("mouseup", () => {
    mouseDragging = false;
});

renderer.domElement.addEventListener("click", () => {
    if (
        !isMobile &&
        renderer.domElement.requestPointerLock &&
        document.pointerLockElement !== renderer.domElement
    ) {
        renderer.domElement.requestPointerLock();
    }
});

window.addEventListener("mousemove", event => {
    if (document.pointerLockElement === renderer.domElement) {
        cameraYaw -= event.movementX * 0.003;
        cameraPitch -= event.movementY * 0.002;
    } else if (mouseDragging && !isMobile) {
        cameraYaw -= (event.clientX - lastMouseX) * 0.004;
        cameraPitch -= (event.clientY - lastMouseY) * 0.003;

        lastMouseX = event.clientX;
        lastMouseY = event.clientY;
    }

    cameraPitch = clamp(cameraPitch, -0.05, 0.85);
});

/* MOBILE CONTROLS */
document.querySelectorAll(".mobile-controls [data-key]").forEach(button => {
    const key = button.dataset.key.toLowerCase();

    button.addEventListener("pointerdown", event => {
        event.preventDefault();
        keys.add(key);
    });

    const release = event => {
        event.preventDefault();
        keys.delete(key);
    };

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("pointerleave", release);
});

$("mobileShoot")?.addEventListener("pointerdown", event => {
    event.preventDefault();
    shootEnergy();
});

$("mobileInteract")?.addEventListener("pointerdown", event => {
    event.preventDefault();
    interact();
});

if (isMobile) {
    const actions = document.querySelector(".mobile-actions") ||
                    document.querySelector(".mobile-controls");

    if (actions && !$("mobileFlashlight")) {
        const button = document.createElement("button");
        button.id = "mobileFlashlight";
        button.textContent = "🔦";

        button.addEventListener("pointerdown", event => {
            event.preventDefault();
            toggleFlashlight();
        });

        actions.appendChild(button);
    }
}

renderer.domElement.addEventListener("pointerdown", event => {
    if (event.pointerType === "touch") {
        touchPointer = event.pointerId;
        previousTouchX = event.clientX;
        previousTouchY = event.clientY;
    }
});

window.addEventListener("pointermove", event => {
    if (event.pointerType !== "touch" || event.pointerId !== touchPointer) return;

    const dx = event.clientX - previousTouchX;
    const dy = event.clientY - previousTouchY;

    cameraYaw -= dx * 0.006;
    cameraPitch = clamp(cameraPitch - dy * 0.004, -0.05, 0.85);

    previousTouchX = event.clientX;
    previousTouchY = event.clientY;
});

window.addEventListener("pointerup", event => {
    if (event.pointerId === touchPointer) touchPointer = null;
});

/* ANIMATIONS */
function updateAnimations(delta, time) {
    balloons.forEach((balloon, i) => {
        balloon.position.y = 5.5 + Math.sin(time * 1.5 + i) * 0.25;
    });

    for (const crate of lootCrates) {
        const target = crate.opened ? -1.15 : 0;

        crate.lidPivot.rotation.x = THREE.MathUtils.lerp(
            crate.lidPivot.rotation.x,
            target,
            Math.min(1, delta * 5)
        );
    }

    if (partyStarted) {
        for (const item of confetti) {
            item.mesh.position.y -= item.speed * delta;

            if (item.mesh.position.y < 0) {
                item.mesh.position.y = 18 + Math.random() * 8;
            }
        }
    }
}

/* RESTART */
$("restartButton")?.addEventListener("click", () => window.location.reload());

/* RESIZE */
window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

/* MAIN LOOP */
const clock = new THREE.Clock();
let mapTimer = 0;
let elapsed = 0;

function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.04);
    elapsed += delta;

    shootCooldown = Math.max(0, shootCooldown - delta);

    updatePlayer(delta);
    updateCamera(delta);
    updateBaradFollower(delta);
    updateEnemies(delta);
    updateProjectiles(delta);
    updateRain(delta);
    updateSurvival(delta);
    updateAnimations(delta, elapsed);
    checkStoryEvents();
    updatePrompt();

    if (missionMarker) {
        missionMarker.position.y = Math.sin(elapsed * 2) * 0.25;
        missionMarker.rotation.y += delta * 0.5;
    }

    mapTimer += delta;

    if (mapTimer > 0.3) {
        mapTimer = 0;
        updateMaps();
    }

    renderer.render(scene, camera);
}

/* START */
setMission(0);
updateInventory();
updateHUD();
updateMaps();

hide("dialogBox");
hide("inventoryPanel");
hide("mapScreen");
hide("ending");

updateCamera(1);
animate();

console.log("DARK CITY 3D - FIXED BUILD LOADED");
