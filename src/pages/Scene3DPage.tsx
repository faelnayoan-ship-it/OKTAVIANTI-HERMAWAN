import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Box, RotateCw, Save } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

type AssetId = 'mecha' | 'crystal' | 'kart';
type FinishId = 'cobalt' | 'crimson' | 'gold';
type LightMood = 'studio' | 'sunset' | 'cyber';
type CameraPreset = 'hero' | 'closeup' | 'top' | 'rear';

const ASSET_DEFS: Array<{ id: AssetId; label: string }> = [
  { id: 'mecha', label: 'Cyber Mecha Guardian' },
  { id: 'crystal', label: 'Arcane Crystal Forge' },
  { id: 'kart', label: 'Hyper-Kart Racer' },
];

const FINISH_COLORS: Record<FinishId, { hex: number; label: string }> = {
  cobalt: { hex: 0x06b6d4, label: 'Cobalt' },
  crimson: { hex: 0xef4444, label: 'Crimson' },
  gold: { hex: 0xf59e0b, label: 'Gold' },
};

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number]; label: string }> = {
  hero: { pos: [4.2, 2.8, 4.8], target: [0, 0.9, 0], label: 'Hero' },
  closeup: { pos: [2.1, 1.5, 2.3], target: [0, 1.0, 0], label: 'Close-Up' },
  top: { pos: [0.1, 6.2, 0.6], target: [0, 0.5, 0], label: 'Top' },
  rear: { pos: [-3.8, 2.4, -4.4], target: [0, 0.9, 0], label: 'Rear' },
};

interface PartMeta {
  name: string;
  role: string;
}

function registerPart(
  mesh: THREE.Object3D,
  name: string,
  role: string,
  explodeDir: THREE.Vector3,
  partsList: PartMeta[],
  meshMap: Map<string, THREE.Object3D>
) {
  mesh.userData.partName = name;
  mesh.userData.partRole = role;
  mesh.userData.basePos = mesh.position.clone();
  mesh.userData.explodeVec = explodeDir.clone();
  partsList.push({ name, role });
  meshMap.set(name, mesh);
}

function buildCompositeAsset(
  assetId: AssetId,
  finishColor: number,
  lowPoly: boolean
): { group: THREE.Group; parts: PartMeta[]; meshMap: Map<string, THREE.Object3D>; primaryMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const parts: PartMeta[] = [];
  const meshMap = new Map<string, THREE.Object3D>();
  const seg = lowPoly ? 10 : 28;

  const primaryMat = new THREE.MeshStandardMaterial({
    color: finishColor,
    metalness: 0.72,
    roughness: 0.24,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    metalness: 0.85,
    roughness: 0.35,
  });
  const accentGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  if (assetId === 'mecha') {
    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.65, 0.16, seg), darkMetalMat);
    baseRing.position.set(0, 0.08, 0);
    registerPart(baseRing, 'Plinth Ring', 'Platform kalibrasi', new THREE.Vector3(0, -0.5, 0), parts, meshMap);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 0.78), primaryMat);
    torso.position.set(0, 1.1, 0);
    registerPart(torso, 'Reactor Chassis', 'Rangka inti mecha', new THREE.Vector3(0, 0.3, 0), parts, meshMap);

    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), accentGlowMat);
    chestCore.position.set(0, 1.15, 0.42);
    registerPart(chestCore, 'Arc Core', 'Inti energi dada', new THREE.Vector3(0, 0.3, 0.9), parts, meshMap);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.56), primaryMat);
    head.position.set(0, 2.02, 0.04);
    registerPart(head, 'Sensor Helm', 'Unit kepala & optik', new THREE.Vector3(0, 1.0, 0), parts, meshMap);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.12), accentGlowMat);
    visor.position.set(0, 2.04, 0.31);
    registerPart(visor, 'Optic Visor', 'Layar pemindai HUD', new THREE.Vector3(0, 1.0, 0.75), parts, meshMap);

    const leftPauldron = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.55, seg), primaryMat);
    leftPauldron.position.set(-0.92, 1.48, 0);
    leftPauldron.rotation.z = 0.25;
    registerPart(leftPauldron, 'Left Pauldron', 'Pelindung bahu kiri', new THREE.Vector3(-1.0, 0.5, 0), parts, meshMap);

    const rightPauldron = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.55, seg), primaryMat);
    rightPauldron.position.set(0.92, 1.48, 0);
    rightPauldron.rotation.z = -0.25;
    registerPart(rightPauldron, 'Right Pauldron', 'Pelindung bahu kanan', new THREE.Vector3(1.0, 0.5, 0), parts, meshMap);

    const thrusterPack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.8, 0.36), darkMetalMat);
    thrusterPack.position.set(0, 1.15, -0.58);
    registerPart(thrusterPack, 'Jet Thruster', 'Pendorong dorsal', new THREE.Vector3(0, 0.4, -1.0), parts, meshMap);

    group.add(baseRing, torso, chestCore, head, visor, leftPauldron, rightPauldron, thrusterPack);
  } else if (assetId === 'crystal') {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 0.35, 8), darkMetalMat);
    plinth.position.set(0, 0.18, 0);
    registerPart(plinth, 'Obsidian Plinth', 'Alas oktagonal forge', new THREE.Vector3(0, -0.6, 0), parts, meshMap);

    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: finishColor,
      emissive: finishColor,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 1.0,
    });
    const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), crystalMat);
    coreCrystal.scale.set(0.85, 1.45, 0.85);
    coreCrystal.position.set(0, 1.55, 0);
    registerPart(coreCrystal, 'Aether Crystal', 'Kristal energi utama', new THREE.Vector3(0, 0.9, 0), parts, meshMap);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 12, seg), primaryMat);
    halo.position.set(0, 1.55, 0);
    halo.rotation.x = Math.PI / 2.4;
    registerPart(halo, 'Containment Halo', 'Cincin penyeimbang magnetik', new THREE.Vector3(0, 1.2, 0), parts, meshMap);

    const obeliskOffsets: Array<[number, number, string]> = [
      [1.25, 0, 'East Rune Pylon'],
      [-1.25, 0, 'West Rune Pylon'],
      [0, 1.25, 'South Rune Pylon'],
      [0, -1.25, 'North Rune Pylon'],
    ];
    for (const [ox, oz, label] of obeliskOffsets) {
      const pylon = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.1, 6), darkMetalMat);
      pylon.position.set(ox, 0.9, oz);
      registerPart(pylon, label, 'Pilar pemfokus mana', new THREE.Vector3(ox * 0.8, 0.3, oz * 0.8), parts, meshMap);
      group.add(pylon);
    }

    group.add(plinth, coreCrystal, halo);
  } else {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 2.7), primaryMat);
    chassis.position.set(0, 0.55, 0);
    registerPart(chassis, 'Monocoque Body', 'Sasis aerodinamis utama', new THREE.Vector3(0, 0.2, 0), parts, meshMap);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.38, 1.1), accentGlowMat);
    canopy.position.set(0, 0.92, 0.15);
    registerPart(canopy, 'Aero Canopy', 'Kokpit kaca polikarbonat', new THREE.Vector3(0, 0.9, 0), parts, meshMap);

    const rearWing = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.12, 0.45), primaryMat);
    rearWing.position.set(0, 1.18, -1.25);
    registerPart(rearWing, 'Spoiler Wing', 'Sayap penekan downforce', new THREE.Vector3(0, 0.9, -0.8), parts, meshMap);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.4, seg), darkMetalMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0, 0.58, -1.45);
    registerPart(exhaust, 'Plasma Thruster', 'Knalpot turbo belakang', new THREE.Vector3(0, 0.1, -1.0), parts, meshMap);

    const wheelCoords: Array<[number, number, string]> = [
      [-0.86, 0.9, 'Front-Left Wheel'],
      [0.86, 0.9, 'Front-Right Wheel'],
      [-0.86, -0.9, 'Rear-Left Wheel'],
      [0.86, -0.9, 'Rear-Right Wheel'],
    ];
    for (const [wx, wz, label] of wheelCoords) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, seg), darkMetalMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.36, wz);
      registerPart(wheel, label, 'Roda traksi high-grip', new THREE.Vector3(wx * 0.9, -0.2, wz * 0.4), parts, meshMap);
      group.add(wheel);
    }

    group.add(chassis, canopy, rearWing, exhaust);
  }

  return { group, parts, meshMap, primaryMat };
}

export const Scene3DPage: React.FC = () => {
  const { saveSnapshot } = useWorkspace();
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [assetId, setAssetId] = useState<AssetId>('mecha');
  const [finishId, setFinishId] = useState<FinishId>('cobalt');
  const [mood, setMood] = useState<LightMood>('studio');
  const [preset, setPreset] = useState<CameraPreset>('hero');
  const [explodeTarget, setExplodeTarget] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [lowPoly, setLowPoly] = useState(false);

  const [parts, setParts] = useState<PartMeta[]>([]);
  const [selectedPart, setSelectedPart] = useState<PartMeta | null>(null);
  const [softwareNotice, setSoftwareNotice] = useState(false);

  const stateRef = useRef({
    explodeTarget: 0,
    explodeCurrent: 0,
    autoRotate: true,
    camTargetPos: new THREE.Vector3(...CAMERA_PRESETS.hero.pos),
    camLookTarget: new THREE.Vector3(...CAMERA_PRESETS.hero.target),
    camAnimating: false,
    requestRender: () => {},
  });

  useEffect(() => {
    stateRef.current.explodeTarget = explodeTarget;
    stateRef.current.requestRender();
  }, [explodeTarget]);

  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
    stateRef.current.requestRender();
  }, [autoRotate]);

  useEffect(() => {
    const p = CAMERA_PRESETS[preset];
    stateRef.current.camTargetPos.set(...p.pos);
    stateRef.current.camLookTarget.set(...p.target);
    stateRef.current.camAnimating = true;
    stateRef.current.requestRender();
  }, [preset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererString = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererString);
    setSoftwareNotice(isSoftwareGl);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 420);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = mood === 'sunset' ? 0x1a1118 : mood === 'cyber' ? 0x07131b : 0x0b0e17;
    scene.background = new THREE.Color(bgHex);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(
      45,
      (container.clientWidth || 640) / (container.clientHeight || 420),
      0.1,
      100
    );
    camera.position.set(...CAMERA_PRESETS.hero.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(...CAMERA_PRESETS.hero.target);
    controls.minDistance = 2;
    controls.maxDistance = 14;

    const ambient = new THREE.AmbientLight(0xffffff, mood === 'cyber' ? 0.35 : 0.55);
    const keyLight = new THREE.DirectionalLight(
      mood === 'sunset' ? 0xffb37b : mood === 'cyber' ? 0x38bdf8 : 0xffffff,
      2.1
    );
    keyLight.position.set(5, 8, 6);
    const rimLight = new THREE.DirectionalLight(
      mood === 'sunset' ? 0x818cf8 : 0x06b6d4,
      1.2
    );
    rimLight.position.set(-5, 4, -5);
    scene.add(ambient, keyLight, rimLight);

    const grid = new THREE.GridHelper(10, 20, 0x1e293b, 0x111827);
    scene.add(grid);

    const built = buildCompositeAsset(assetId, FINISH_COLORS[finishId].hex, lowPoly);
    scene.add(built.group);
    setParts(built.parts);
    setSelectedPart(built.parts[0] || null);

    let rafId = 0;
    let renderRequested = true;
    const requestRender = () => {
      renderRequested = true;
    };
    stateRef.current.requestRender = requestRender;

    controls.addEventListener('change', requestRender);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(built.group.children, false);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const name = String(hitObj.userData.partName || '');
        const role = String(hitObj.userData.partRole || '');
        if (name) {
          setSelectedPart({ name, role });
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(100, entry.contentRect.width);
      const h = Math.max(100, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    let lastTime = performance.now();
    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let needsRender = renderRequested;
      renderRequested = false;

      if (stateRef.current.autoRotate) {
        built.group.rotation.y += dt * 0.45;
        needsRender = true;
      }

      if (Math.abs(stateRef.current.explodeCurrent - stateRef.current.explodeTarget) > 0.002) {
        stateRef.current.explodeCurrent = THREE.MathUtils.damp(
          stateRef.current.explodeCurrent,
          stateRef.current.explodeTarget,
          6,
          dt
        );
        for (const child of built.group.children) {
          const base = child.userData.basePos as THREE.Vector3 | undefined;
          const vec = child.userData.explodeVec as THREE.Vector3 | undefined;
          if (base && vec) {
            child.position.copy(base).addScaledVector(vec, stateRef.current.explodeCurrent);
          }
        }
        needsRender = true;
      }

      if (stateRef.current.camAnimating) {
        camera.position.lerp(stateRef.current.camTargetPos, Math.min(1, dt * 6));
        controls.target.lerp(stateRef.current.camLookTarget, Math.min(1, dt * 6));
        if (camera.position.distanceTo(stateRef.current.camTargetPos) < 0.03) {
          stateRef.current.camAnimating = false;
        }
        needsRender = true;
      }

      if (controls.update()) {
        needsRender = true;
      }

      if (needsRender) {
        renderer.render(scene, camera);
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controls.dispose();
      pmrem.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [assetId, finishId, lowPoly, mood]);

  const handleSavePreset = async () => {
    const label = ASSET_DEFS.find((a) => a.id === assetId)?.label || assetId;
    await saveSnapshot({
      type: '3d_preset',
      title: `${label} (${FINISH_COLORS[finishId].label})`,
      summary: `Model: ${label}, Finish: ${FINISH_COLORS[finishId].label}, Lighting: ${mood}, Exploded: ${Math.round(explodeTarget * 100)}%, LowPoly: ${lowPoly}`,
      model: 'threejs-pbr',
      tags: [assetId, finishId, mood],
    });
  };

  return (
    <div className="h-full flex flex-col bg-[#0B0E17] text-[#F3F4F6] overflow-hidden">
      {/* Top Bar */}
      <div className="shrink-0 border-b border-[#262B36] bg-[#12141A] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Box className="w-4 h-4 text-cyan-400" />
          <span className="text-sm font-bold">3D Asset Viewport</span>
          <select
            value={assetId}
            onChange={(e) => setAssetId(e.target.value as AssetId)}
            className="rounded-lg border border-[#262B36] bg-[#1A1E26] px-2.5 py-1 text-xs"
          >
            {ASSET_DEFS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPreset(key)}
              className={`rounded-lg px-2.5 py-1 text-xs border ${
                preset === key
                  ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                  : 'border-[#262B36] bg-[#1A1E26] text-[#9CA3AF]'
              }`}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void handleSavePreset()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#06B6D4] px-3 py-1 text-xs font-semibold text-slate-950"
          >
            <Save className="w-3.5 h-3.5" />
            Simpan Preset
          </button>
        </div>
      </div>

      {/* Main WebGL Stage + Part Inspector */}
      <div className="flex-1 min-h-0 relative flex flex-col lg:flex-row">
        <div ref={mountRef} className="flex-1 min-h-[280px] relative" />

        {/* Selected Part Card */}
        {selectedPart && (
          <div className="lg:w-64 shrink-0 border-t lg:border-t-0 lg:border-l border-[#262B36] bg-[#12141A] p-4 space-y-3 overflow-y-auto">
            <div className="space-y-1">
              <div className="text-[11px] font-mono uppercase text-cyan-400">Part Inspector</div>
              <div className="text-sm font-bold text-white">{selectedPart.name}</div>
              <p className="text-xs text-[#9CA3AF]">{selectedPart.role}</p>
            </div>
            {softwareNotice && (
              <div className="rounded bg-amber-500/10 border border-amber-500/30 p-2 text-[11px] text-amber-300">
                Software WebGL terdeteksi — rasio piksel dioptimalkan.
              </div>
            )}
            <div className="space-y-1 pt-2 border-t border-[#262B36]">
              <div className="text-[11px] font-semibold uppercase text-[#6B7280]">
                Komponen ({parts.length})
              </div>
              <div className="space-y-1">
                {parts.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => setSelectedPart(p)}
                    className={`w-full text-left rounded px-2.5 py-1.5 text-xs ${
                      selectedPart.name === p.name
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'bg-[#1A1E26] text-[#D1D5DB] hover:bg-[#222834]'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Dock */}
      <div className="shrink-0 border-t border-[#262B36] bg-[#12141A] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-[#9CA3AF]">Finish:</span>
            {(Object.keys(FINISH_COLORS) as FinishId[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFinishId(f)}
                className={`rounded px-2 py-1 border ${
                  finishId === f
                    ? 'border-cyan-400 text-white bg-[#1A1E26]'
                    : 'border-[#262B36] text-[#9CA3AF]'
                }`}
              >
                {FINISH_COLORS[f].label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[#9CA3AF]">Cahaya:</span>
            {(['studio', 'sunset', 'cyber'] as LightMood[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMood(m)}
                className={`rounded px-2 py-1 border capitalize ${
                  mood === m
                    ? 'border-cyan-400 text-white bg-[#1A1E26]'
                    : 'border-[#262B36] text-[#9CA3AF]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2">
            <span className="text-[#9CA3AF]">Explode</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={explodeTarget}
              onChange={(e) => setExplodeTarget(Number(e.target.value))}
              className="w-24 accent-cyan-400"
            />
          </label>
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`inline-flex items-center gap-1 rounded px-2.5 py-1 border ${
              autoRotate
                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                : 'border-[#262B36] text-[#9CA3AF]'
            }`}
          >
            <RotateCw className="w-3.5 h-3.5" />
            Putar
          </button>
          <button
            type="button"
            onClick={() => setLowPoly((v) => !v)}
            className={`rounded px-2.5 py-1 border ${
              lowPoly
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-[#262B36] text-[#9CA3AF]'
            }`}
          >
            Low-Poly
          </button>
        </div>
      </div>
    </div>
  );
};
