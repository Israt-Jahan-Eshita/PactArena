'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useTheme } from '@/context/ThemeContext';

export default function ArbiterRobotCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let animId: number;
    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 100);
    camera.position.set(0, 1.1, 11.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 2. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.3);
    dirLight.position.set(5, 10, 7);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xff2e4c, 0.5);
    rimLight.position.set(-6, 4, -4);
    scene.add(rimLight);

    // 3. Dynamic Theme Materials - User instruction:
    // In Dark (Black) theme -> Robot is Ceramic White
    // In Light (White) theme -> Robot is Obsidian Black
    const isDark = theme === 'dark';
    const shellColor = isDark ? 0xf4f4f6 : 0x18181c;
    const jointColor = isDark ? 0x27272a : 0xd4d4d8;
    const pedestalColor = isDark ? 0x121215 : 0x2a2a2e;

    const shellMat = new THREE.MeshStandardMaterial({
      color: shellColor,
      roughness: isDark ? 0.32 : 0.45,
      metalness: isDark ? 0.1 : 0.6,
    });

    const jointMat = new THREE.MeshStandardMaterial({
      color: jointColor,
      roughness: 0.5,
      metalness: 0.5,
    });

    const pedestalMat = new THREE.MeshStandardMaterial({
      color: pedestalColor,
      roughness: 0.8,
    });

    // 4. Dynamic Face Canvas Texture (512x512)
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 512;
    faceCanvas.height = 512;
    const faceCtx = faceCanvas.getContext('2d')!;
    const faceTexture = new THREE.CanvasTexture(faceCanvas);

    const screenMat = new THREE.MeshStandardMaterial({
      color: 0x050507,
      roughness: 0.2,
      metalness: 0.8,
      emissive: 0xffffff,
      emissiveMap: faceTexture,
      emissiveIntensity: 0.9,
    });

    // 5. Build Robot Hierarchy
    const robotRoot = new THREE.Group();
    scene.add(robotRoot);

    // Pedestal
    const pedestalGeo = new THREE.CylinderGeometry(1.7, 1.9, 0.8, 32);
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.set(0, -2.22, 0);
    pedestal.receiveShadow = true;
    robotRoot.add(pedestal);

    // Torso Group
    const torsoGroup = new THREE.Group();
    robotRoot.add(torsoGroup);

    const torsoGeo = new THREE.BoxGeometry(1.22, 1.12, 0.92);
    const torsoMesh = new THREE.Mesh(torsoGeo, shellMat);
    torsoMesh.castShadow = true;
    torsoGroup.add(torsoMesh);

    // 3 Chest Status LEDs
    const ledColors = [0x141414, 0x71717a, 0xff2e4c];
    ledColors.forEach((col, idx) => {
      const ledGeo = new THREE.SphereGeometry(0.045, 16, 16);
      const ledMat = new THREE.MeshBasicMaterial({ color: col });
      const led = new THREE.Mesh(ledGeo, ledMat);
      led.position.set(-0.2 + idx * 0.2, 0.25, 0.47);
      torsoGroup.add(led);
    });

    // Articulated Shoulders & Arms
    const shoulderGeo = new THREE.SphereGeometry(0.18, 16, 16);
    const armGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.75, 16);

    const leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(-0.76, 0.35, 0);
    const leftShoulder = new THREE.Mesh(shoulderGeo, jointMat);
    const leftArm = new THREE.Mesh(armGeo, shellMat);
    leftArm.position.set(0, -0.4, 0);
    leftArm.rotation.z = 0.16;
    leftArmGroup.add(leftShoulder, leftArm);
    torsoGroup.add(leftArmGroup);

    const rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(0.76, 0.35, 0);
    const rightShoulder = new THREE.Mesh(shoulderGeo, jointMat);
    const rightArm = new THREE.Mesh(armGeo, shellMat);
    rightArm.position.set(0, -0.4, 0);
    rightArm.rotation.z = -0.16;
    rightArmGroup.add(rightShoulder, rightArm);
    torsoGroup.add(rightArmGroup);

    // Neck
    const neckGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.3, 16);
    const neck = new THREE.Mesh(neckGeo, jointMat);
    neck.position.set(0, 0.68, 0);
    torsoGroup.add(neck);

    // Head Group (pivoting at y: 0.78)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.78, 0);
    robotRoot.add(headGroup);

    // Skull box
    const skullGeo = new THREE.BoxGeometry(1.5, 1.42, 1.3);
    const skull = new THREE.Mesh(skullGeo, shellMat);
    skull.position.set(0, 0.65, 0);
    skull.castShadow = true;
    headGroup.add(skull);

    // Back block with 26 circuit lines
    const backBlockGeo = new THREE.BoxGeometry(1.28, 1.14, 0.25);
    const backBlock = new THREE.Mesh(backBlockGeo, jointMat);
    backBlock.position.set(0, 0.65, -0.72);
    headGroup.add(backBlock);

    // Screen plate
    const screenGeo = new THREE.PlaneGeometry(0.9, 0.84);
    const screenPlate = new THREE.Mesh(screenGeo, screenMat);
    screenPlate.position.set(0, 0.65, 0.66);
    headGroup.add(screenPlate);

    // Ears
    const earGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.14, 16);
    earGeo.rotateZ(Math.PI / 2);
    const leftEar = new THREE.Mesh(earGeo, jointMat);
    leftEar.position.set(-0.8, 0.65, 0);
    const rightEar = new THREE.Mesh(earGeo, jointMat);
    rightEar.position.set(0.8, 0.65, 0);
    headGroup.add(leftEar, rightEar);

    // 6. Animation State Variables
    let scrollP = 0;
    let targetScrollP = 0;
    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };

    let lastBlink = performance.now();
    let blinkDuration = 180;
    let nextBlinkInterval = 3200;

    const handleScroll = () => {
      targetScrollP = window.scrollY / window.innerHeight;
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const handleResize = () => {
      if (!container) return;
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('resize', handleResize);

    // 7. Render Loop
    const clock = new THREE.Clock();

    const animate = () => {
      const now = performance.now();
      const elapsed = clock.getElapsedTime();

      // Smooth scroll interpolation
      scrollP += (targetScrollP - scrollP) * 0.08;

      // Smooth mouse interpolation
      mouse.x += (mouse.targetX - mouse.x) * 0.06;
      mouse.y += (mouse.targetY - mouse.y) * 0.06;

      const s = Math.min(Math.max(scrollP, 0), 2);

      let targetCamPos: THREE.Vector3;
      let targetLookAtY: number;
      let targetBodyYaw: number;
      let targetHeadRot: [number, number, number];

      if (s <= 1) {
        const t = s;
        targetCamPos = new THREE.Vector3(
          0,
          THREE.MathUtils.lerp(1.1, 1.95, t),
          THREE.MathUtils.lerp(11.6, 6.9, t)
        );
        targetLookAtY = THREE.MathUtils.lerp(0.55, 1.72, t);
        targetBodyYaw = THREE.MathUtils.lerp(-0.42, -0.2, t);
        targetHeadRot = [
          THREE.MathUtils.lerp(-0.6, -0.06, t),
          THREE.MathUtils.lerp(0.16, 0.04, t),
          THREE.MathUtils.lerp(0.22, 0.0, t),
        ];
      } else {
        targetCamPos = new THREE.Vector3(0, 1.95, 6.9);
        targetLookAtY = 1.72;
        targetBodyYaw = -0.2;
        targetHeadRot = [-0.06, 0.04, 0];
      }

      // Add mouse tracking to camera & head
      camera.position.x = targetCamPos.x + mouse.x * 0.25;
      camera.position.y = targetCamPos.y + mouse.y * -0.1;
      camera.position.z = targetCamPos.z;
      camera.lookAt(0, targetLookAtY, 0);

      robotRoot.rotation.y = targetBodyYaw + mouse.x * 0.12;
      headGroup.rotation.x = targetHeadRot[0] + mouse.y * -0.18;
      headGroup.rotation.y = targetHeadRot[1] + mouse.x * 0.45;
      headGroup.rotation.z = targetHeadRot[2];

      torsoGroup.position.y = Math.sin(elapsed * 1.5) * 0.02;

      // Face Canvas Rendering
      faceCtx.fillStyle = '#050507';
      faceCtx.fillRect(0, 0, 512, 512);

      const isQuoteMode = scrollP > 1.55;

      if (!isQuoteMode) {
        // Blinking Eyes Mode
        if (now - lastBlink > nextBlinkInterval) {
          lastBlink = now;
          nextBlinkInterval = 2500 + Math.random() * 3000;
        }

        const blinkProgress = now - lastBlink;
        const isBlinking = blinkProgress < blinkDuration;
        const eyeHeight = isBlinking ? 4 : 38;

        faceCtx.fillStyle = '#f4f3ef';
        faceCtx.shadowColor = '#ffffff';
        faceCtx.shadowBlur = 12;

        faceCtx.beginPath();
        faceCtx.ellipse(196, 262, 28, eyeHeight, 0, 0, Math.PI * 2);
        faceCtx.fill();

        faceCtx.beginPath();
        faceCtx.ellipse(316, 252, 28, eyeHeight, 0, 0, Math.PI * 2);
        faceCtx.fill();
      } else {
        // Legal Symbol Mode: "§"
        faceCtx.shadowColor = '#ff2e4c';
        faceCtx.shadowBlur = 24;
        faceCtx.fillStyle = '#ff2e4c';
        faceCtx.font = 'bold 180px "IBM Plex Mono", monospace';
        faceCtx.textAlign = 'center';
        faceCtx.textBaseline = 'middle';
        faceCtx.fillText('§', 256, 256);
      }

      faceTexture.needsUpdate = true;

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [theme]);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 pointer-events-none z-10"
      style={{ overflow: 'hidden' }}
    />
  );
}
