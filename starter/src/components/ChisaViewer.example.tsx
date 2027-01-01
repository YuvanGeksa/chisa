"use client";

/**
 * Reference-only component. Copy into the app after installing:
 * three, @react-three/fiber, @react-three/drei.
 * Place the downloaded model at public/models/chisa/chisa.glb.
 * Wrap this viewer in an error boundary and lazy-load it in the real app.
 */
import { Canvas } from "@react-three/fiber";
import { Environment, useGLTF } from "@react-three/drei";
import { Suspense } from "react";

function ChisaModel() {
  const { scene } = useGLTF("/models/chisa/chisa.glb");

  return (
    <primitive
      object={scene}
      position={[0, -1.05, 0]}
      scale={1.45}
      rotation={[0, 0, 0]}
    />
  );
}

export default function ChisaViewerExample() {
  return (
    <div className="h-[280px] w-full overflow-hidden rounded-2xl bg-neutral-950 md:h-[420px]">
      <Canvas camera={{ position: [0, 0.2, 3.6], fov: 35 }}>
        <ambientLight intensity={1.2} />
        <directionalLight position={[3, 5, 4]} intensity={2} />
        <Suspense fallback={null}>
          <ChisaModel />
          <Environment preset="studio" />
        </Suspense>
      </Canvas>
    </div>
  );
}
