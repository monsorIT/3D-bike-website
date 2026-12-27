/* ============================================================
   APEX R9 — scene.js
   Renderer, camera, studio lighting, floor (mirror + glass),
   accent ring, dust motes
   ============================================================ */

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { BG } from "./state.js";
import { state } from "./state.js";
import { DPR_CAP } from "./config.js";
import { canvas } from "./dom.js";

export function initScene() {
  state.renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  state.renderer.setPixelRatio(Math.min(window.devicePixelRatio, DPR_CAP));
  state.renderer.setSize(window.innerWidth, window.innerHeight);
  state.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  state.renderer.toneMappingExposure = 1.1;
  state.renderer.outputColorSpace = THREE.SRGBColorSpace;
  state.renderer.shadowMap.enabled = true;
  state.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  state.renderer.shadowMap.autoUpdate = false; // updated once per frame in animate()
  // (the mirror floor triggers a second render per frame — without this,
  //  the 641k-triangle bike would be walked for shadows twice every frame)

  state.scene = new THREE.Scene();
  state.scene.background = BG;
  state.scene.fog = new THREE.Fog(BG, 9, 26);

  state.camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / window.innerHeight,
    0.1,
    80
  );

  // Studio environment (PBR reflections)
  const pmrem = new THREE.PMREMGenerator(state.renderer);
  state.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  state.scene.environmentIntensity = 0.45;

  // Key light
  const key = new THREE.DirectionalLight("#ffffff", 2.4);
  key.position.set(3.5, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); // dark floor forgives the lower res — big GPU saving
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 20;
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 5;
  key.shadow.camera.bottom = -5;
  key.shadow.bias = -0.0004;
  state.scene.add(key);

  // Cool rim light from behind (kept subtle — strong rim tint bleeds onto paint)
  const rim = new THREE.DirectionalLight("#8fa3ff", 0.6);
  rim.position.set(-4, 3, -6);
  state.scene.add(rim);

  // Warm low fill to lift the front
  const fill = new THREE.PointLight("#ff6a5e", 1.6, 8);
  fill.position.set(-2.5, 0.9, 3.5);
  state.scene.add(fill);

  // Reflective studio floor — mirror layer under a dark glass layer
  const mirror = new Reflector(new THREE.CircleGeometry(9, 64), {
    clipBias: 0.003,
    textureWidth: 512,
    textureHeight: 512,
    color: 0x555555,
  });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.y = 0.0;
  state.scene.add(mirror);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(30, 64),
    new THREE.MeshStandardMaterial({
      color: "#131317",
      roughness: 0.9,
      metalness: 0.05,
      transparent: true,
      opacity: 0.82,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.012;
  floor.receiveShadow = true;
  state.scene.add(floor);

  // Glowing accent ring under the bike
  state.ring = new THREE.Mesh(
    new THREE.RingGeometry(1.42, 1.45, 128),
    new THREE.MeshBasicMaterial({
      color: 0xe8483f,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  state.ring.rotation.x = -Math.PI / 2;
  state.ring.position.y = 0.02;
  state.scene.add(state.ring);

  // Atmospheric dust motes
  const dustCount = 260;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 9;
    dustPos[i * 3 + 1] = Math.random() * 2.6;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 9;
  }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  state.dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0x9aa4c8,
      size: 0.014,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  state.scene.add(state.dust);
}
