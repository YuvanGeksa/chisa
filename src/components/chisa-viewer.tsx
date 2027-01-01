"use client";

import { useAnimations, useGLTF } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo } from "react";
import { Box3, Vector3 } from "three";

type Props = { url: string; onReady: () => void; onFail: () => void };

function ContextGuard({ onFail }: Pick<Props, "onFail">) {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const canvas = gl.domElement;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      onFail();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost, false);
    return () => canvas.removeEventListener("webglcontextlost", handleContextLost, false);
  }, [gl, onFail]);

  return null;
}

function Model({ url, onReady }: Omit<Props, "onFail">) {
  const { scene, animations } = useGLTF(url);
  const { actions, names } = useAnimations(animations, scene);
  const viewport = useThree((state) => state.viewport);
  const setFrameloop = useThree((state) => state.setFrameloop);
  const invalidate = useThree((state) => state.invalidate);

  const bounds = useMemo(() => {
    const box = new Box3().setFromObject(scene);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    return {
      size: {
        width: Math.max(size.x, 0.001),
        height: Math.max(size.z, 0.001),
      },
      center,
    };
  }, [scene]);

  // The provided GLB is Z-up with its face toward -Y. Rotate it to Y-up
  // so the existing camera at +Z frames the front instead of looking from above.
  const scale = Math.min(
    (viewport.height * 0.92) / bounds.size.height,
    (viewport.width * 0.95) / bounds.size.width,
  );

  useEffect(() => {
    onReady();
    const idleName = names.find((name) => /idle/i.test(name));
    const idle = idleName ? actions[idleName] : null;

    if (!idle || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      invalidate();
      return;
    }

    idle.reset().play();
    setFrameloop("always");
    return () => {
      idle.stop();
      setFrameloop("demand");
    };
  }, [actions, names, onReady, setFrameloop, invalidate]);

  return (
    <group rotation={[-Math.PI / 2, 0, 0]} scale={scale}>
      <group position={[
        -bounds.center.x,
        -bounds.center.y,
        -bounds.center.z,
      ]}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

export default function ChisaViewer({ url, onReady, onFail }: Props) {
  return (
    <Canvas
      flat
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 4.5], fov: 35 }}
    >
      <ContextGuard onFail={onFail} />
      <ambientLight intensity={1.6} />
      <directionalLight position={[2, 3, 4]} intensity={1.8} />
      <Suspense fallback={null}>
        <Model url={url} onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
