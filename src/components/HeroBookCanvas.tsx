import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { ebookConfig } from '../config/ebookConfig';
import type { BookFace } from './HeroBookFallback';

export interface HeroBookCanvasProps {
  activeFace: BookFace;
  manualPinFace: BookFace | null;
  scrollProgress: number;
  isInView: boolean;
  compact?: boolean;
  onFaceChange?: (face: BookFace) => void;
  onUserInteract?: () => void;
  onContextLost?: () => void;
  onTextureError?: () => void;
}

const _isSoftwareGl = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

function createCreamPagesTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#F5EFE4';
    ctx.fillRect(0, 0, 256, 512);
    // Fine stacked paper line striations along both axes for realistic page edges
    for (let i = 2; i < 256; i += 4) {
      ctx.fillStyle = i % 8 === 0 ? 'rgba(30, 41, 59, 0.10)' : 'rgba(30, 41, 59, 0.04)';
      ctx.fillRect(i, 0, 1, 512);
    }
    for (let j = 4; j < 512; j += 8) {
      ctx.fillStyle = 'rgba(180, 165, 140, 0.08)';
      ctx.fillRect(0, j, 256, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function getTargetAngleForFace(face: BookFace): number {
  switch (face) {
    case 'spine':
      return Math.PI / 2;
    case 'back':
      return Math.PI;
    case 'front':
    default:
      return 0;
  }
}

function detectVisibleFace(angleRad: number): BookFace {
  const normalized = ((angleRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  // Front (+z): around 0 / 2pi; Spine (-x): around pi/2 (+90deg); Back (-z): around pi (180deg)
  if (normalized >= Math.PI * 0.28 && normalized <= Math.PI * 0.72) {
    return 'spine';
  }
  if (normalized > Math.PI * 0.72 && normalized < Math.PI * 1.32) {
    return 'back';
  }
  if (normalized >= Math.PI * 1.32 && normalized <= Math.PI * 1.72) {
    return 'spine';
  }
  return 'front';
}

function isSameOriginUrl(url: string): boolean {
  if (url.startsWith('/') || url.startsWith('./') || url.startsWith('data:') || url.startsWith('blob:')) {
    return true;
  }
  try {
    return new URL(url, window.location.href).origin === window.location.origin;
  } catch {
    return false;
  }
}

function loadImageElement(url: string, withCors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (withCors && !url.startsWith('data:') && !url.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Image load failed: ${url}`));
    img.src = url;
  });
}

async function loadResilientTexture(
  url: string,
  maxAniso: number,
): Promise<{ texture: THREE.Texture; revokeUrl?: string }> {
  let img: HTMLImageElement;
  let revokeUrl: string | undefined;

  try {
    img = await loadImageElement(url, !isSameOriginUrl(url));
  } catch {
    const response = await fetch(url, { credentials: 'include' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} for ${url}`);
    }
    const blob = await response.blob();
    revokeUrl = URL.createObjectURL(blob);
    img = await loadImageElement(revokeUrl, false);
  }

  const texture = new THREE.Texture(img);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;
  texture.needsUpdate = true;
  return { texture, revokeUrl };
}

interface BookMeshInnerProps {
  dragRef: React.MutableRefObject<{
    isDragging: boolean;
    isHovered: boolean;
    dragOffsetY: number;
    velocityY: number;
    pointerX: number;
    pointerY: number;
    lastInteractionAt: number;
  }>;
  manualPinFace: BookFace | null;
  scrollProgress: number;
  compact: boolean;
  onFaceChange?: (face: BookFace) => void;
  onTextureError?: () => void;
}

function BookMesh({
  dragRef,
  manualPinFace,
  scrollProgress,
  compact,
  onFaceChange,
  onTextureError,
}: BookMeshInnerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const introStartRef = useRef<number | null>(null);
  const lastReportedFaceRef = useRef<BookFace>('back');
  const onTextureErrorRef = useRef(onTextureError);
  onTextureErrorRef.current = onTextureError;
  const { gl, invalidate } = useThree();

  const { width, height, thickness } = ebookConfig.bookSize;
  const maxAniso = gl.capabilities.getMaxAnisotropy();

  const [textures, setTextures] = useState<{
    front: THREE.Texture;
    spine: THREE.Texture;
    back: THREE.Texture;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const objectUrls: string[] = [];
    const createdTextures: THREE.Texture[] = [];

    Promise.all([
      loadResilientTexture(ebookConfig.bookImages.front, maxAniso),
      loadResilientTexture(ebookConfig.bookImages.spine, maxAniso),
      loadResilientTexture(ebookConfig.bookImages.back, maxAniso),
    ])
      .then(([frontRes, spineRes, backRes]) => {
        if (cancelled) {
          frontRes.texture.dispose();
          spineRes.texture.dispose();
          backRes.texture.dispose();
          if (frontRes.revokeUrl) URL.revokeObjectURL(frontRes.revokeUrl);
          if (spineRes.revokeUrl) URL.revokeObjectURL(spineRes.revokeUrl);
          if (backRes.revokeUrl) URL.revokeObjectURL(backRes.revokeUrl);
          return;
        }

        [frontRes, spineRes, backRes].forEach((item) => {
          createdTextures.push(item.texture);
          if (item.revokeUrl) objectUrls.push(item.revokeUrl);
          gl.initTexture(item.texture);
        });

        setTextures({
          front: frontRes.texture,
          spine: spineRes.texture,
          back: backRes.texture,
        });
        invalidate();
      })
      .catch(() => {
        if (!cancelled) {
          onTextureErrorRef.current?.();
        }
      });

    return () => {
      cancelled = true;
      createdTextures.forEach((tex) => tex.dispose());
      objectUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [gl, invalidate, maxAniso]);

  const coverMaterials = useMemo(() => {
    const hiddenMat = new THREE.MeshBasicMaterial({ visible: false });
    if (!textures) {
      const placeholderMat = new THREE.MeshStandardMaterial({
        color: '#08163A',
        roughness: 0.4,
        metalness: 0.05,
      });
      return [hiddenMat, placeholderMat, hiddenMat, hiddenMat, placeholderMat, placeholderMat];
    }

    const frontMat = new THREE.MeshStandardMaterial({
      map: textures.front,
      roughness: 0.4,
      metalness: 0.05,
    });
    const spineMat = new THREE.MeshStandardMaterial({
      map: textures.spine,
      roughness: 0.4,
      metalness: 0.05,
    });
    const backMat = new THREE.MeshStandardMaterial({
      map: textures.back,
      roughness: 0.4,
      metalness: 0.05,
    });

    // BoxGeometry face order: 0:+x right, 1:-x left(spine), 2:+y top, 3:-y bottom, 4:+z front, 5:-z back
    return [hiddenMat, spineMat, hiddenMat, hiddenMat, frontMat, backMat];
  }, [textures]);

  const pagesTexture = useMemo(() => createCreamPagesTexture(), []);

  useEffect(() => {
    return () => {
      coverMaterials.forEach((m) => m.dispose());
    };
  }, [coverMaterials]);

  useEffect(() => {
    return () => {
      pagesTexture.dispose();
    };
  }, [pagesTexture]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const nowMs = performance.now();
    if (introStartRef.current === null) {
      introStartRef.current = nowMs;
      group.rotation.y = Math.PI;
    }

    const elapsed = state.clock.getElapsedTime();
    const drag = dragRef.current;

    // 1. Intro animation: 180deg -> 0deg over ~1.5s with cubic ease-out
    const introProgress = Math.min(1, (nowMs - introStartRef.current) / 1500);
    const introEaseOut = 1 - Math.pow(1 - introProgress, 3);
    const introAngle = Math.PI * (1 - introEaseOut);

    // 2. Scroll animation: Hero -> Spine -> Back -> returns to Front near final CTA
    let scrollTargetY = 0;
    let scrollOffsetX = 0;
    let scrollScale = compact ? 0.92 : 1.15;

    if (!compact) {
      if (scrollProgress <= 0.35) {
        const p = scrollProgress / 0.35;
        scrollTargetY = THREE.MathUtils.lerp(0, Math.PI, p);
        scrollOffsetX = THREE.MathUtils.lerp(0, 0.16, p);
        scrollScale = THREE.MathUtils.lerp(1.15, 0.98, p);
      } else if (scrollProgress <= 0.72) {
        scrollTargetY = Math.PI;
        scrollOffsetX = 0.16;
        scrollScale = 0.98;
      } else {
        const p = (scrollProgress - 0.72) / 0.28;
        scrollTargetY = THREE.MathUtils.lerp(Math.PI, Math.PI * 2, p);
        scrollOffsetX = THREE.MathUtils.lerp(0.16, 0, p);
        scrollScale = THREE.MathUtils.lerp(0.98, 1.12, p);
      }
    }

    // 3. Inertia + gentle return to front when released
    if (!drag.isDragging) {
      drag.dragOffsetY += drag.velocityY * Math.min(delta, 0.05) * 60;
      drag.velocityY *= Math.exp(-5.5 * delta);
      if (Math.abs(drag.velocityY) < 0.0005) drag.velocityY = 0;
      drag.dragOffsetY = THREE.MathUtils.damp(drag.dragOffsetY, 0, 2.2, delta);
    }

    // 4. Auto showcase after 4s idle (Front -> Spine -> Back -> Front)
    let showcaseAngle = 0;
    const idleMs = nowMs - drag.lastInteractionAt;
    if (
      ebookConfig.autoRotate &&
      !manualPinFace &&
      !drag.isDragging &&
      !drag.isHovered &&
      introProgress >= 1 &&
      idleMs > 4000 &&
      scrollProgress < 0.06
    ) {
      const cycle = ((idleMs - 4000) % 12000) / 1000; // 12s loop
      if (cycle < 3) {
        // Turn toward Spine (+pi/2)
        const t = Math.min(1, cycle / 1.4);
        showcaseAngle = THREE.MathUtils.smoothstep(t, 0, 1) * (Math.PI / 2);
      } else if (cycle < 6.5) {
        // Turn from Spine (+pi/2) to Back (+pi)
        const t = Math.min(1, (cycle - 3) / 1.4);
        showcaseAngle = Math.PI / 2 + THREE.MathUtils.smoothstep(t, 0, 1) * (Math.PI / 2);
      } else if (cycle < 10) {
        // Turn from Back (+pi) back to Front (+2pi -> 0)
        const t = Math.min(1, (cycle - 6.5) / 1.6);
        showcaseAngle = Math.PI + THREE.MathUtils.smoothstep(t, 0, 1) * Math.PI;
      } else {
        showcaseAngle = 0;
      }
    }

    const pinAngle = manualPinFace ? getTargetAngleForFace(manualPinFace) : 0;

    // Combine intro + scroll + manual/showcase + drag
    const targetRotY =
      manualPinFace
        ? pinAngle + drag.dragOffsetY
        : introAngle + scrollTargetY + showcaseAngle + drag.dragOffsetY + (drag.isDragging ? 0 : drag.pointerX * 0.16);

    const targetRotX = drag.isDragging ? 0.04 : 0.05 - drag.pointerY * 0.12;

    // Gentle idle float & subtle tilt
    const floatY = Math.sin(elapsed * 1.45) * 0.045;
    const idleTiltZ = Math.sin(elapsed * 0.9) * 0.024;

    group.position.y = THREE.MathUtils.damp(group.position.y, floatY + 0.05, 6, delta);
    group.position.x = THREE.MathUtils.damp(group.position.x, scrollOffsetX, 5, delta);
    group.scale.setScalar(THREE.MathUtils.damp(group.scale.x, scrollScale, 5, delta));

    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetRotY, 5.5, delta);
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetRotX, 5.5, delta);
    group.rotation.z = THREE.MathUtils.damp(group.rotation.z, idleTiltZ - drag.pointerX * 0.03, 5, delta);

    const currentFace = detectVisibleFace(group.rotation.y);
    if (currentFace !== lastReportedFaceRef.current) {
      lastReportedFaceRef.current = currentFace;
      onFaceChange?.(currentFace);
    }
  });

  const boardThickness = 0.015;
  const pageInset = 0.01;

  return (
    <group ref={groupRef} scale={compact ? 0.92 : 1.15}>
      {/* Main 6-material BoxGeometry carrying Front (+z), Spine (-x), Back (-z) textures */}
      <mesh material={coverMaterials} castShadow receiveShadow>
        <boxGeometry args={[width, height, thickness]} />
      </mesh>

      {/* Slightly rounded hardcover backing boards (RoundedBox radius ~0.01) */}
      <RoundedBox
        args={[width - 0.002, height - 0.002, boardThickness]}
        radius={0.01}
        smoothness={4}
        position={[0, 0, thickness / 2 - boardThickness / 2 - 0.001]}
      >
        <meshStandardMaterial color="#08163A" roughness={0.4} metalness={0.05} />
      </RoundedBox>

      <RoundedBox
        args={[width - 0.002, height - 0.002, boardThickness]}
        radius={0.01}
        smoothness={4}
        position={[0, 0, -(thickness / 2 - boardThickness / 2 - 0.001)]}
      >
        <meshStandardMaterial color="#08163A" roughness={0.4} metalness={0.05} />
      </RoundedBox>

      {/* Recessed Cream Stacked-Page Block (inset by 0.01 so cover overhangs) */}
      <RoundedBox
        args={[width - pageInset, height - pageInset * 2, thickness - 0.028]}
        radius={0.01}
        smoothness={4}
        position={[0.003, 0, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={pagesTexture}
          color="#F6EFE2"
          roughness={0.86}
          metalness={0.0}
        />
      </RoundedBox>

      {/* Thin lighter strips along spine hinge (front & back) for realistic fold look */}
      <mesh position={[-width / 2 + 0.036, 0, thickness / 2 + 0.001]}>
        <planeGeometry args={[0.014, height - 0.006]} />
        <meshStandardMaterial
          color="#93C5FD"
          transparent
          opacity={0.22}
          roughness={0.35}
          depthWrite={false}
        />
      </mesh>
      <mesh
        position={[-width / 2 + 0.036, 0, -(thickness / 2 + 0.001)]}
        rotation={[0, Math.PI, 0]}
      >
        <planeGeometry args={[0.014, height - 0.006]} />
        <meshStandardMaterial
          color="#93C5FD"
          transparent
          opacity={0.22}
          roughness={0.35}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export default function HeroBookCanvas({
  manualPinFace,
  scrollProgress,
  isInView,
  compact = false,
  onFaceChange,
  onUserInteract,
  onContextLost,
  onTextureError,
}: HeroBookCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isGrabbing, setIsGrabbing] = useState(false);

  const dragRef = useRef({
    isDragging: false,
    isHovered: false,
    startX: 0,
    lastX: 0,
    dragOffsetY: 0,
    velocityY: 0,
    pointerX: 0,
    pointerY: 0,
    lastInteractionAt: performance.now(),
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.isDragging = true;
    dragRef.current.startX = e.clientX;
    dragRef.current.lastX = e.clientX;
    dragRef.current.velocityY = 0;
    dragRef.current.lastInteractionAt = performance.now();
    setIsGrabbing(true);
    onUserInteract?.();
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    dragRef.current.pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    dragRef.current.pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

    if (dragRef.current.isDragging) {
      const dx = e.clientX - dragRef.current.lastX;
      dragRef.current.lastX = e.clientX;
      const step = dx * 0.012;
      dragRef.current.dragOffsetY += step;
      dragRef.current.velocityY = step;
      dragRef.current.lastInteractionAt = performance.now();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.isDragging = false;
    dragRef.current.lastInteractionAt = performance.now();
    setIsGrabbing(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handlePointerEnter = () => {
    dragRef.current.isHovered = true;
  };

  const handlePointerLeave = () => {
    dragRef.current.isDragging = false;
    dragRef.current.isHovered = false;
    dragRef.current.pointerX = 0;
    dragRef.current.pointerY = 0;
    setIsGrabbing(false);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      className={`relative w-full touch-pan-y select-none ${
        compact ? 'h-[310px] sm:h-[340px]' : 'h-[370px] sm:h-[430px] lg:h-[480px]'
      } ${isGrabbing ? 'cursor-grabbing' : 'cursor-grab'}`}
      aria-label="৩ডি বই প্রিভিউ — ঘুরিয়ে দেখতে ড্র্যাগ করুন"
    >
      <Canvas
        frameloop={isInView ? 'always' : 'demand'}
        shadows={!_isSoftwareGl}
        dpr={_isSoftwareGl ? 1 : [1, 2]}
        camera={{ position: [0, 0.12, compact ? 3.1 : 3.25], fov: 36 }}
        gl={{
          antialias: !_isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener(
            'webglcontextlost',
            (event) => {
              event.preventDefault();
              onContextLost?.();
            },
            false,
          );
        }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight
          position={[3.5, 5, 4.5]}
          intensity={1.55}
          color="#FFFBEB"
          castShadow={!_isSoftwareGl}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.0005}
        />
        <directionalLight position={[-3.5, 2, -3]} intensity={0.85} color="#38BDF8" />

        {/* Studio Environment reflections (hermetic local Lightformer softboxes, zero external HDR 404 risk) */}
        <Environment resolution={256} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.2}
            position={[3, 3, 4]}
            scale={[5, 5, 1]}
            color="#FFFFFF"
          />
          <Lightformer
            form="rect"
            intensity={1.4}
            position={[-4, 2, 2]}
            scale={[4, 4, 1]}
            color="#E0F2FE"
          />
          <Lightformer
            form="rect"
            intensity={1.2}
            position={[0, 5, -3]}
            scale={[6, 3, 1]}
            color="#FEF9C3"
          />
        </Environment>

        <Suspense
          fallback={
            <mesh scale={compact ? 0.92 : 1.15}>
              <boxGeometry
                args={[
                  ebookConfig.bookSize.width,
                  ebookConfig.bookSize.height,
                  ebookConfig.bookSize.thickness,
                ]}
              />
              <meshStandardMaterial color="#0B193C" roughness={0.4} />
            </mesh>
          }
        >
          <BookMesh
            dragRef={dragRef}
            manualPinFace={manualPinFace}
            scrollProgress={scrollProgress}
            compact={compact}
            onFaceChange={onFaceChange}
            onTextureError={onTextureError}
          />
        </Suspense>

        <ContactShadows
          position={[0, compact ? -0.82 : -0.98, 0]}
          opacity={0.42}
          scale={4.2}
          blur={2.4}
          far={2.6}
          frames={_isSoftwareGl ? 1 : Infinity}
          color="#0B193C"
        />
      </Canvas>
    </div>
  );
}
