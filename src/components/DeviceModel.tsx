"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useLoader } from "@react-three/fiber";
import { ContactShadows, Html, OrbitControls } from "@react-three/drei";
import { ThreeMFLoader } from "three/examples/jsm/loaders/3MFLoader.js";
import * as THREE from "three";
import PreviewFrame from "@/components/PreviewFrame";
import type { LoadedEpub } from "@/lib/epub-loader";

type Props = {
  epub: LoadedEpub | null;
  onPageInfo?: (info: { chapterIdx: number; chapterCount: number; pageIdx: number; pageCount: number }) => void;
};

// World-unit dimensions, derived from the X4's hardware aspect (69:114:5.9 mm).
const DEVICE_H = 8;
const DEVICE_W = (DEVICE_H * 69) / 114;
const DEVICE_D = (DEVICE_H * 5.9) / 114;

const PREVIEW_CSS_W = 480;
const PREVIEW_CSS_H = 800;
const PREVIEW_ASPECT = PREVIEW_CSS_H / PREVIEW_CSS_W;

// Screen plane sized to match the preview's exact aspect (480:800), so the
// dark backdrop and the white preview line up edge-to-edge.
const SCREEN_W = DEVICE_W * 0.81;
const SCREEN_H = SCREEN_W * PREVIEW_ASPECT;

export default function DeviceModel({ epub, onPageInfo }: Props) {
  return (
    <div className="relative h-full w-full">
      <Canvas
        camera={{ position: [0, 0, 14], fov: 45 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
      >
        <Suspense fallback={null}>
          <Lights />
          <Device epub={epub} onPageInfo={onPageInfo} />
          <ContactShadows
            position={[0, -DEVICE_H / 2 - 0.4, 0]}
            opacity={0.25}
            scale={DEVICE_W * 4}
            blur={2.5}
            far={4}
          />
        </Suspense>
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          minPolarAngle={Math.PI / 2 - 0.25}
          maxPolarAngle={Math.PI / 2 + 0.25}
          minAzimuthAngle={-0.4}
          maxAzimuthAngle={0.4}
        />
      </Canvas>
    </div>
  );
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[6, 8, 8]} intensity={1.4} />
      <directionalLight position={[-6, 4, 6]} intensity={0.55} />
      <directionalLight position={[0, -4, 6]} intensity={0.25} />
    </>
  );
}

function Device({ epub, onPageInfo }: Props) {
  const groupRef = useRef<THREE.Group>(null);
  const model = useLoader(ThreeMFLoader, "/models/x4.3mf");

  // Apply matte white plastic, recenter, scale so the model's longest
  // axis matches DEVICE_H. Use per-mesh geometry bounds (not Box3.setFromObject)
  // to avoid matrix-update timing issues.
  const prepared = useMemo(() => {
    const cloned = model.clone(true);
    const whitePlastic = new THREE.MeshStandardMaterial({
      color: "#fafafa",
      roughness: 0.55,
      metalness: 0.05,
    });
    cloned.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.material = whitePlastic;
      }
    });

    const totalBox = new THREE.Box3();
    cloned.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.geometry) {
        obj.geometry.computeBoundingBox();
        if (obj.geometry.boundingBox) {
          totalBox.union(obj.geometry.boundingBox);
        }
      }
    });
    const size = new THREE.Vector3();
    totalBox.getSize(size);
    const center = new THREE.Vector3();
    totalBox.getCenter(center);

    const longest = Math.max(size.x, size.y, size.z);
    const targetScale = longest > 0 ? DEVICE_H / longest : 1;

    cloned.scale.setScalar(targetScale);
    cloned.position.copy(center).multiplyScalar(-targetScale);

    return cloned;
  }, [model]);

  useEffect(() => {
    return () => {
      prepared.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material instanceof THREE.Material) {
          obj.material.dispose();
        }
      });
    };
  }, [prepared]);

  const screenZ = DEVICE_D / 2 + 0.02;
  // drei's <Html transform> divides the inner matrix by (distanceFactor||10)/400 = 40
  // by default, so a raw scale needs to be multiplied by 40 to read in world units.
  const htmlScale = (SCREEN_W / PREVIEW_CSS_W) * 40;

  return (
    <group ref={groupRef}>
      <primitive object={prepared} />

      {/* Dark backdrop for the screen, sized exactly to the preview. */}
      <mesh position={[0, 0, screenZ]}>
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
        <meshStandardMaterial color="#0a0a0c" roughness={0.25} />
      </mesh>

      {/* Live preview, projected onto the screen plane in 3D. */}
      <Html
        transform
        position={[0, 0, screenZ + 0.005]}
        scale={htmlScale}
        zIndexRange={[20, 0]}
        occlude={false}
      >
        <div
          style={{
            width: PREVIEW_CSS_W,
            height: PREVIEW_CSS_H,
            background: "#ffffff",
            overflow: "hidden",
          }}
        >
          {epub ? (
            <PreviewFrame chapters={epub.chapters} language={epub.language} onPageInfo={onPageInfo} />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-zinc-400">
              <span className="font-mono text-xs uppercase tracking-widest">no book loaded</span>
            </div>
          )}
        </div>
      </Html>
    </group>
  );
}
