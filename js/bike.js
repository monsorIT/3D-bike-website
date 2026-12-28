/* ============================================================
   APEX R9 — bike.js
   GLB loading, auto-fit (scale + grounding), animation node lookup
   ============================================================ */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { state } from "./state.js";
import { buildCameraKeyframes } from "./camera-rig.js";
import { setProgress } from "./ui.js";
import { dom } from "./dom.js";

const BIKE_URL = "assets/sports_bike.glb";

// Named animation nodes to look for after load (may be absent —
// motion.js skips whatever isn't found)
const ANIMATION_NODES = ["Body", "Fork", "Wheel_Front", "Wheel_Rear", "Swingarm", "Side_Stand"];

export function loadBike(onReady) {
  const manager = new THREE.LoadingManager();
  const gltfLoader = new GLTFLoader(manager);
  // The GLB ships meshopt-compressed (~13 MB vs 34.6 MB raw)
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);

  manager.onLoad = () => {
    setProgress(100);
    onReady();
  };

  manager.onError = (url) => {
    dom.loaderPct.textContent = "Model failed — showing text version";
    // Don't trap the visitor on the loading screen: reveal the text site
    setTimeout(onReady, 1800);
  };

  gltfLoader.load(
    BIKE_URL,
    (gltf) => {
      state.bike = gltf.scene;
      state.bike.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      state.scene.add(state.bike);

      autoFit();
      collectAnimationNodes();

      if (state.bikeParts.Side_Stand) state.bikeParts.Side_Stand.rotation.x = -1.2;

      buildCameraKeyframes();
    },
    (xhr) => {
      // byte-level progress for this single asset
      if (xhr.total > 0) {
        setProgress(Math.round((xhr.loaded / xhr.total) * 100));
      }
    },
    (err) => {
      console.error("GLB load error:", err);
    }
  );
}

/* Normalize scale (~2 m bike length) and ground the bike so its lowest
   point sits exactly on the floor — works with any model */
function autoFit() {
  const box = new THREE.Box3().setFromObject(state.bike);
  const size = box.getSize(new THREE.Vector3());
  if (size.z > 4 || size.z < 0.8) {
    state.bike.scale.setScalar(2.02 / size.z);
  }
  const lifted = new THREE.Box3().setFromObject(state.bike);
  state.bike.position.y -= lifted.min.y;
}

function collectAnimationNodes() {
  ANIMATION_NODES.forEach(
    (name) => (state.bikeParts[name] = state.bike.getObjectByName(name) || null)
  );
}
