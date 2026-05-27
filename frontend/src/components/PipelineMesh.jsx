'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const PipelineMesh = () => {
  const containerRef = useRef(null);
  const [activeNode, setActiveNode] = useState(null);

  // Metadata of our Docker containers to display inside the 3D dashboard
  const nodesData = [
    { id: 'proxy', name: 'ingress-nginx-proxy', color: 0x06b6d4, pos: [-3, 0, 0], port: '80:80', details: 'Nginx Ingress Inbound Router' },
    { id: 'frontend', name: 'react-client-static', color: 0xa855f7, pos: [0, 1.8, -1], port: 'Internal (Bridge)', details: 'React SPA Static Asset Server' },
    { id: 'backend', name: 'express-api-server', color: 0x3b82f6, pos: [0, -1.8, 1], port: '5005:5005', details: 'Node REST API and Middlewares' },
    { id: 'db', name: 'postgresql-database', color: 0x10b981, pos: [3, 0, 0], port: '5432:5432', details: 'Postgres Relational Persistent Store' },
    { id: 'github', name: 'github-action-runner', color: 0xf59e0b, pos: [0, 3.5, 3], port: 'Webhook SSL Hook', details: 'GitHub Actions Continuous Integration Runner' }
  ];

  useEffect(() => {
    if (!containerRef.current) return;

    // 1. Scene Setup
    const width = containerRef.current.clientWidth || 600;
    const height = 300;
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05070c, 0.05);

    // 2. Camera Setup
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 8);

    // 3. Renderer Setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);

    // 4. Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0xffffff, 1.5, 50);
    pointLight.position.set(5, 5, 5);
    scene.add(pointLight);

    // 5. Build 3D Node Meshes
    const nodeGroups = [];
    const meshes = [];

    nodesData.forEach((node) => {
      const group = new THREE.Group();
      group.position.set(node.pos[0], node.pos[1], node.pos[2]);

      // Base sphere representation
      const geom = new THREE.SphereGeometry(0.35, 32, 32);
      const mat = new THREE.MeshPhongMaterial({
        color: node.color,
        emissive: node.color,
        emissiveIntensity: 0.5,
        shininess: 100,
        transparent: true,
        opacity: 0.95
      });
      const sphere = new THREE.Mesh(geom, mat);
      group.add(sphere);

      // Add a rotating wireframe ring around each container node to feel futuristic
      const ringGeom = new THREE.RingGeometry(0.5, 0.53, 30);
      const ringMat = new THREE.MeshBasicMaterial({
        color: node.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.4
      });
      const ring = new THREE.Mesh(ringGeom, ringMat);
      ring.rotation.x = Math.random() * Math.PI;
      ring.rotation.y = Math.random() * Math.PI;
      group.add(ring);

      scene.add(group);
      nodeGroups.push({ group, ring, data: node });
      meshes.push(sphere); // Store spheres for raycasting/mouse hover checks
    });

    // 6. Connect Nodes with Pipeline Lines
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0x475569,
      transparent: true,
      opacity: 0.4
    });

    const connections = [
      ['proxy', 'frontend'],
      ['proxy', 'backend'],
      ['backend', 'db'],
      ['github', 'proxy']
    ];

    const linesData = [];

    connections.forEach(([fromId, toId]) => {
      const fromNode = nodesData.find(n => n.id === fromId);
      const toNode = nodesData.find(n => n.id === toId);
      
      if (fromNode && toNode) {
        const points = [];
        points.push(new THREE.Vector3(...fromNode.pos));
        points.push(new THREE.Vector3(...toNode.pos));
        
        const geom = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geom, lineMaterial);
        scene.add(line);

        linesData.push({ from: fromNode.pos, to: toNode.pos });
      }
    });

    // 7. Add Floating Data Packets (Particle Flow)
    const packets = [];
    const packetGeometry = new THREE.SphereGeometry(0.06, 16, 16);

    linesData.forEach((path) => {
      // Spawn 2 packets per pipeline connection moving at different intervals
      for (let i = 0; i < 2; i++) {
        const packetMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
        const packetMesh = new THREE.Mesh(packetGeometry, packetMat);
        scene.add(packetMesh);
        
        packets.push({
          mesh: packetMesh,
          from: new THREE.Vector3(...path.from),
          to: new THREE.Vector3(...path.to),
          progress: Math.random(),
          speed: 0.005 + Math.random() * 0.008
        });
      }
    });

    // 8. Interactive Mouse Raycaster for hover events
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onMouseMove = (event) => {
      // Calculate mouse position in normalized device coordinates
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(meshes);

      if (intersects.length > 0) {
        // Find which node corresponds to the hovered mesh
        const hoveredMesh = intersects[0].object;
        const matched = nodeGroups.find(n => n.group.children[0] === hoveredMesh);
        if (matched) {
          setActiveNode(matched.data);
          matched.group.scale.set(1.2, 1.2, 1.2);
          matched.group.children[0].material.emissiveIntensity = 1.2;
        }
      } else {
        setActiveNode(null);
        nodeGroups.forEach(n => {
          n.group.scale.set(1, 1, 1);
          n.group.children[0].material.emissiveIntensity = 0.5;
        });
      }
    };

    window.addEventListener('mousemove', onMouseMove);

    // 9. Animation Rendering loop
    let animationFrameId;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const elapsed = clock.getElapsedTime();

      // Rotate scene slowly to give a gorgeous 3D perspective
      scene.rotation.y = Math.sin(elapsed * 0.1) * 0.3;
      scene.rotation.x = Math.cos(elapsed * 0.05) * 0.1;

      // Spin the rings around nodes
      nodeGroups.forEach(n => {
        n.ring.rotation.z += 0.01;
        n.ring.rotation.x += 0.005;
      });

      // Animate packet movements
      packets.forEach(p => {
        p.progress += p.speed;
        if (p.progress >= 1) {
          p.progress = 0;
        }
        p.mesh.position.lerpVectors(p.from, p.to, p.progress);
        
        // Add a gentle floating pulse height
        p.mesh.position.y += Math.sin(elapsed * 4 + p.progress * 10) * 0.02;
      });

      renderer.render(scene, camera);
    };

    animate();

    // 10. Handle window resize
    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };

    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', handleResize);
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', borderRadius: '12px', overflow: 'hidden' }}>
      
      {/* Three.js viewport container */}
      <div 
        ref={containerRef} 
        style={{ 
          width: '100%', 
          height: '300px', 
          cursor: 'pointer',
          background: 'rgba(5, 7, 12, 0.4)',
          borderRadius: '12px',
          border: '1px solid rgba(255, 255, 255, 0.05)'
        }} 
      />

      {/* Floating neon dashboard display over the hovered node */}
      <div
        style={{
          position: 'absolute',
          bottom: '12px',
          left: '12px',
          pointerEvents: 'none',
          transition: 'all 0.3s ease',
          opacity: activeNode ? 1 : 0.8,
          transform: activeNode ? 'translateY(0)' : 'translateY(5px)'
        }}
      >
        <div
          className="glass-panel"
          style={{
            padding: '12px 16px',
            backgroundColor: 'rgba(11, 15, 25, 0.85)',
            borderLeft: activeNode ? `4px solid ${activeNode.color === 0x06b6d4 ? '#06b6d4' : activeNode.color === 0xa855f7 ? '#a855f7' : activeNode.color === 0x3b82f6 ? '#3b82f6' : activeNode.color === 0x10b981 ? '#10b981' : '#f59e0b'}` : '4px solid hsl(var(--border))',
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
            maxWidth: '320px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span 
              style={{ 
                width: '8px', 
                height: '8px', 
                borderRadius: '50%', 
                backgroundColor: activeNode ? `#${activeNode.color.toString(16)}` : '#475569',
                boxShadow: activeNode ? `0 0 8px #${activeNode.color.toString(16)}` : 'none'
              }} 
            />
            <span style={{ fontWeight: 800, fontSize: '0.85rem', color: 'white', letterSpacing: '-0.01em', textTransform: 'uppercase' }}>
              {activeNode ? activeNode.name : '3D Pipeline Live Observer'}
            </span>
          </div>
          <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', marginTop: '4px' }}>
            {activeNode ? activeNode.details : 'Hover your mouse cursor over the neon container nodes to inspect active Docker port configurations.'}
          </p>
          {activeNode && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'hsl(var(--text-muted))', marginTop: '6px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '6px' }}>
              <span>Port: {activeNode.port}</span>
              <span style={{ color: 'hsl(var(--success))', fontWeight: 700 }}>STATUS: HEALTHY</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PipelineMesh;
