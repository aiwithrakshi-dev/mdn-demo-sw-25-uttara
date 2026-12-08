/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { ContactShadows, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export type ParcelSceneProps = { posterUrl?: string; className?: string };

type Capability = {
  reduced: boolean;
  saveData: boolean;
  lowMemory: boolean;
  webgl: boolean;
};

const FALLBACK_POSTER =
  "/parcel-poster.webp";
const DEFAULT_COLOURS = {
  canvas: "#FAF8F5",
  surface: "#FFFFFF",
  ink: "#141518",
  primary: "#B4235A",
  aiTint: "#FBEAF0",
  resolved: "#177245",
  line: "#E4DFD7",
};

function tokenColour(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  return (
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
    fallback
  );
}

function readCapability(): Capability {
  if (typeof window === "undefined")
    return { reduced: true, saveData: true, lowMemory: true, webgl: false };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  const lowMemory =
    typeof (navigator as Navigator & { deviceMemory?: number }).deviceMemory ===
      "number" &&
    ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <=
      4;
  let webgl = false;
  try {
    const canvas = document.createElement("canvas");
    webgl = Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    webgl = false;
  }
  return { reduced, saveData: Boolean(connection?.saveData), lowMemory, webgl };
}

function Poster({ posterUrl, className = "" }: ParcelSceneProps) {
  return (
    <div className={`parcel-scene-poster ${className}`}>
      <img
        src={posterUrl || FALLBACK_POSTER}
        alt="Matte phone and kraft parcels with rose tape"
      />
    </div>
  );
}

function Parcel({
  position,
  rotation,
  scale = 1,
  label,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  scale?: number;
  label?: string;
}) {
  const colors = useMemo(
    () => ({
      surface: tokenColour("--surface", DEFAULT_COLOURS.surface),
      primary: tokenColour("--primary", DEFAULT_COLOURS.primary),
      ink: tokenColour("--ink", DEFAULT_COLOURS.ink),
    }),
    []
  );
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <RoundedBox
        args={[1.38, 1.1, 1.18]}
        radius={0.12}
        smoothness={3}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={colors.surface} roughness={0.88} />
      </RoundedBox>
      <mesh position={[0, 0.01, 0.61]} castShadow>
        <boxGeometry args={[1.48, 0.16, 0.045]} />
        <meshStandardMaterial color={colors.primary} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.56, 0]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[1.18, 0.13, 0.045]} />
        <meshStandardMaterial color={colors.primary} roughness={0.82} />
      </mesh>
      {label && (
        <mesh position={[0, 0.03, -0.61]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.62, 0.24]} />
          <meshBasicMaterial color={colors.ink} />
        </mesh>
      )}
    </group>
  );
}

function Phone() {
  const colors = useMemo(
    () => ({
      ink: tokenColour("--ink", DEFAULT_COLOURS.ink),
      surface: tokenColour("--surface", DEFAULT_COLOURS.surface),
      primary: tokenColour("--primary", DEFAULT_COLOURS.primary),
      aiTint: tokenColour("--ai-tint", DEFAULT_COLOURS.aiTint),
      resolved: tokenColour("--resolved", DEFAULT_COLOURS.resolved),
      line: tokenColour("--line", DEFAULT_COLOURS.line),
    }),
    []
  );
  return (
    <group position={[0, 0.15, 0]} rotation={[0.02, -0.12, 0.02]}>
      <RoundedBox
        args={[2.72, 4.7, 0.28]}
        radius={0.24}
        smoothness={5}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={colors.ink} roughness={0.76} />
      </RoundedBox>
      <RoundedBox
        args={[2.36, 4.16, 0.035]}
        radius={0.18}
        smoothness={4}
        position={[0, -0.04, 0.16]}
      >
        <meshStandardMaterial color={colors.surface} roughness={0.92} />
      </RoundedBox>
      <mesh position={[0, 1.62, 0.19]}>
        <boxGeometry args={[0.68, 0.06, 0.02]} />
        <meshStandardMaterial color={colors.line} roughness={1} />
      </mesh>
      <mesh position={[-0.7, 1.18, 0.19]}>
        <boxGeometry args={[0.62, 0.22, 0.02]} />
        <meshStandardMaterial color={colors.aiTint} roughness={1} />
      </mesh>
      <mesh position={[-0.35, 0.78, 0.19]}>
        <boxGeometry args={[1.32, 0.42, 0.02]} />
        <meshStandardMaterial color={colors.aiTint} roughness={1} />
      </mesh>
      <mesh position={[0.34, 0.05, 0.19]}>
        <boxGeometry args={[1.16, 0.46, 0.02]} />
        <meshStandardMaterial color={colors.primary} roughness={1} />
      </mesh>
      <mesh position={[-0.3, -0.62, 0.19]}>
        <boxGeometry args={[1.24, 0.42, 0.02]} />
        <meshStandardMaterial color={colors.surface} roughness={1} />
      </mesh>
      <mesh position={[0.54, -1.21, 0.19]}>
        <circleGeometry args={[0.2, 24]} />
        <meshStandardMaterial color={colors.resolved} roughness={1} />
      </mesh>
    </group>
  );
}

function SceneRig({ active, reduced }: { active: boolean; reduced: boolean }) {
  const root = useRef<THREE.Group>(null);
  const { invalidate } = useThree();
  const colours = useMemo(
    () => ({
      canvas: tokenColour("--canvas", DEFAULT_COLOURS.canvas),
      resolved: tokenColour("--resolved", DEFAULT_COLOURS.resolved),
      primary: tokenColour("--primary", DEFAULT_COLOURS.primary),
    }),
    []
  );

  useEffect(() => {
    if (!active || reduced) return undefined;
    let frame = 0;
    const tick = () => {
      invalidate();
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [active, invalidate, reduced]);

  useFrame((state, delta) => {
    if (!root.current || !active || reduced) return;
    const safeDelta = Math.min(delta, 1 / 30);
    root.current.rotation.y += safeDelta * 0.08;
    root.current.position.y = Math.sin(state.clock.elapsedTime * 0.7) * 0.045;
  });

  return (
    <group ref={root}>
      <Phone />
      <Parcel
        position={[-2.06, 0.02, -0.18]}
        rotation={[0.02, 0.46, -0.08]}
        scale={0.82}
        label="failed"
      />
      <Parcel
        position={[1.72, 0.6, -0.12]}
        rotation={[-0.06, -0.32, 0.09]}
        scale={0.68}
      />
      <Parcel
        position={[1.82, -1.18, 0.1]}
        rotation={[0.04, 0.18, -0.04]}
        scale={0.58}
      />
      <mesh position={[0.2, -2.44, 0]} receiveShadow>
        <boxGeometry args={[5.8, 0.14, 3.4]} />
        <meshStandardMaterial color={colours.canvas} roughness={1} />
      </mesh>
      <mesh position={[0.18, -2.31, 0.22]} receiveShadow>
        <boxGeometry args={[1.85, 0.08, 0.62]} />
        <meshStandardMaterial color={colours.resolved} roughness={0.94} />
      </mesh>
      <mesh position={[-2.56, 1.65, -0.35]}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshBasicMaterial color={colours.primary} />
      </mesh>
    </group>
  );
}

export default function ParcelScene({
  posterUrl,
  className = "",
}: ParcelSceneProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [capability, setCapability] = useState<Capability>(() =>
    readCapability()
  );
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setCapability(readCapability());
    const node = wrapperRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.02 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (
    capability.reduced ||
    capability.saveData ||
    capability.lowMemory ||
    !capability.webgl
  )
    return <Poster posterUrl={posterUrl} className={className} />;

  return (
    <div
      ref={wrapperRef}
      className={`parcel-scene ${className}`}
      data-scene-active={visible}
    >
      <Canvas
        dpr={[1, 1.5]}
        frameloop="demand"
        camera={{ position: [0, 0.2, 9.2], fov: 34 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        shadows
      >
        <color
          attach="background"
          args={[tokenColour("--canvas", DEFAULT_COLOURS.canvas)]}
        />
        <ambientLight intensity={1.55} />
        <directionalLight
          position={[4, 6, 7]}
          intensity={3.2}
          color="#FFF8F1"
          castShadow
          shadow-mapSize={[512, 512]}
        />
        <directionalLight
          position={[-4, 1, 2]}
          intensity={1.4}
          color={tokenColour("--primary", DEFAULT_COLOURS.primary)}
        />
        <SceneRig active={visible} reduced={capability.reduced} />
        <ContactShadows
          position={[0, -2.38, 0]}
          opacity={0.22}
          scale={6.2}
          blur={2.6}
          far={4.6}
          resolution={256}
          color={tokenColour("--ink", DEFAULT_COLOURS.ink)}
        />
      </Canvas>
    </div>
  );
}
