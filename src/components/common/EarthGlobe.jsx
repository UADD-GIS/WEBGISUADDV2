import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { API_ENDPOINTS } from "../../constants/gisServices";

export default function EarthGlobe() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 250;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    container.replaceChildren(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.2;

    const earthRadius = 72;
    const earthGeometry = new THREE.SphereGeometry(earthRadius, 64, 64);
    const textureLoader = new THREE.TextureLoader();
    const earthTexture = textureLoader.load(API_ENDPOINTS.EARTH_TEXTURE_URL);
    const earthMaterial = new THREE.MeshPhongMaterial({
      map: earthTexture,
      shininess: 15
    });
    const earthMesh = new THREE.Mesh(earthGeometry, earthMaterial);
    scene.add(earthMesh);

    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    const dirLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    dirLight.position.set(200, 100, 150);
    scene.add(dirLight);

    const satelliteGroup = new THREE.Group();
    const satBody = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 2, 2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.2 })
    );
    satelliteGroup.add(satBody);

    const panelGeo = new THREE.BoxGeometry(8, 0.2, 2);
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      metalness: 0.9,
      roughness: 0.1
    });
    const leftPanel = new THREE.Mesh(panelGeo, panelMat);
    leftPanel.position.x = 5.5;
    const rightPanel = new THREE.Mesh(panelGeo, panelMat);
    rightPanel.position.x = -5.5;
    satelliteGroup.add(leftPanel, rightPanel);
    scene.add(satelliteGroup);

    const orbitRadius = 110;
    const curve = new THREE.EllipseCurve(0, 0, orbitRadius, orbitRadius, 0, 2 * Math.PI, false, 0);
    const points = curve.getPoints(100);
    const orbitGeo = new THREE.BufferGeometry().setFromPoints(
      points.map((p) => new THREE.Vector3(p.x, 0, p.y))
    );
    const orbitLine = new THREE.Line(
      orbitGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.3 })
    );
    orbitLine.rotation.x = Math.PI / 4;
    scene.add(orbitLine);

    const mpCities = [
      { name: "Bhopal", lat: 23.2599, lon: 77.4126 },
      { name: "Indore", lat: 22.7196, lon: 75.8577 },
      { name: "Gwalior", lat: 26.2183, lon: 78.1828 },
      { name: "Jabalpur", lat: 23.1815, lon: 79.9864 },
      { name: "Ujjain", lat: 23.1765, lon: 75.7885 }
    ];

    function latLonToVector3(lat, lon, radius) {
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lon + 180) * (Math.PI / 180);
      const x = -(radius * Math.sin(phi) * Math.cos(theta));
      const z = radius * Math.sin(phi) * Math.sin(theta);
      const y = radius * Math.cos(phi);
      return new THREE.Vector3(x, y, z);
    }

    mpCities.forEach((city) => {
      const pinMesh = new THREE.Mesh(
        new THREE.SphereGeometry(1.6, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      pinMesh.position.copy(latLonToVector3(city.lat, city.lon, earthRadius + 1));
      scene.add(pinMesh);
    });

    let satAngle = 0;
    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      earthMesh.rotation.y += 0.002;
      satAngle += 0.015;
      satelliteGroup.position.set(
        Math.cos(satAngle) * orbitRadius,
        Math.sin(satAngle) * 35,
        Math.sin(satAngle) * orbitRadius
      );
      satelliteGroup.rotation.y = -satAngle;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      renderer.dispose();
      container.replaceChildren();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      id="globe-container"
      className="w-full h-full cursor-grab active:cursor-grabbing"
    />
  );
}
