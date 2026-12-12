import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// Seabreeze Town - scenic road-trip module.
// Original procedural implementation inspired by the public-facing design ideas
// of browser road-trip games. No source code or assets from those games are used.

const ROUTES = {
  lighthouse: {
    name: '灯塔湾', biome: '海岸公路', seed: 181,
    points: [[-520, 0, 420], [-430, 0, 260], [-300, 0, 120], [-130, 0, 15], [65, 0, -24], [240, 0, 48], [385, 0, 195], [505, 0, 355], [610, 0, 430]],
    checks: [0.20, 0.43, 0.67, 0.94],
    intro: '沿着海岸线前进，经过灯塔和渔村。',
  },
  harbor: {
    name: '小渔港', biome: '海湾环线', seed: 318,
    points: [[-520, 0, 420], [-430, 0, 255], [-275, 0, 100], [-95, 0, -25], [105, 0, -70], [285, 0, 5], [445, 0, 100], [575, 0, 50], [690, 0, -95]],
    checks: [0.18, 0.42, 0.68, 0.94],
    intro: '经过海湾、木栈桥和安静的渔港。',
  },
  forest: {
    name: '雾林小屋', biome: '森林山路', seed: 529,
    points: [[-520, 0, 420], [-430, 0, 245], [-290, 0, 70], [-125, 0, -95], [8, 0, -270], [145, 0, -430], [330, 0, -540], [520, 0, -570], [685, 0, -500]],
    checks: [0.17, 0.43, 0.68, 0.94],
    intro: '穿过松林和山谷，找到山坡小屋。',
  },
  free: {
    name: '海风环岛线', biome: '自由巡航', seed: 720,
    points: [[-520, 0, 170], [-420, 0, -180], [-155, 0, -430], [190, 0, -455], [485, 0, -205], [520, 0, 165], [290, 0, 465], [-105, 0, 485], [-425, 0, 300]],
    checks: [], closed: true,
    intro: '没有比赛，也没有倒计时。沿着海岛公路慢慢开。',
  },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const randFactory = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

function terrainHeight(x, z) {
  const radius = Math.sqrt((x / 760) ** 2 + (z / 650) ** 2);
  const island = 1 - smooth(0.76, 1.075, radius);
  const broad = Math.sin(x * 0.0032 + 1.4) * Math.cos(z * 0.0038 - 0.8);
  const folded = Math.sin((x + z) * 0.008) * Math.cos((x - z) * 0.0065);
  const ridge = Math.pow(Math.max(0, Math.sin(x * 0.006 + z * 0.003)), 2.2);
  const local = Math.sin(x * 0.021 + Math.cos(z * 0.018)) * Math.cos(z * 0.017 - x * 0.008);
  return -8.2 + island * (12 + broad * 15 + folded * 7 + ridge * 19 + local * 1.9);
}

function canvasTexture(draw, repeatX = 1, repeatY = 1, size = 1024) {
  const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d'); draw(ctx, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function createRoadTexture() {
  return canvasTexture((ctx, w, h) => {
    const base = ctx.createLinearGradient(0, 0, w, 0);
    base.addColorStop(0, '#303b40'); base.addColorStop(.5, '#3d484c'); base.addColorStop(1, '#2d383d');
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 16500; i++) {
      const n = Math.random();
      ctx.fillStyle = n > .5 ? `rgba(255,255,255,${Math.random() * .075})` : `rgba(0,0,0,${Math.random() * .10})`;
      const x = Math.random() * w, y = Math.random() * h, s = .5 + Math.random() * 2.2;
      ctx.fillRect(x, y, s, s * (1 + Math.random() * 3));
    }
    // White shoulder lines and double amber centre lines.
    ctx.fillStyle = 'rgba(235,238,225,.94)'; ctx.fillRect(22, 0, 8, h); ctx.fillRect(w - 30, 0, 8, h);
    ctx.fillStyle = 'rgba(243,190,89,.96)';
    ctx.fillRect(w * .5 - 10, 0, 5, h); ctx.fillRect(w * .5 + 5, 0, 5, h);
    // Subtle repaired patches.
    for (let i = 0; i < 34; i++) {
      const x = 60 + Math.random() * (w - 120), y = Math.random() * h;
      ctx.fillStyle = `rgba(15,24,27,${.035 + Math.random() * .055})`;
      ctx.fillRect(x, y, 25 + Math.random() * 70, 5 + Math.random() * 15);
    }
  }, 1, 22, 1024);
}

function createGroundTexture() {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#8fae79'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 22000; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      const r = Math.random();
      ctx.fillStyle = r > .55 ? `rgba(226,220,157,${Math.random() * .10})` : `rgba(36,83,59,${Math.random() * .12})`;
      ctx.beginPath(); ctx.arc(x, y, .5 + Math.random() * 2.4, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      ctx.strokeStyle = `rgba(245,239,201,${Math.random() * .08})`;
      ctx.lineWidth = 1 + Math.random() * 3;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 10 + Math.random() * 45, y + Math.random() * 7); ctx.stroke();
    }
  }, 3, 3, 768);
}

function buildStrip(curve, scene, width, yOffset, material, segments = 420) {
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments, p = curve.getPointAt(t), tangent = curve.getTangentAt(t);
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const y = terrainHeight(p.x, p.z) + yOffset;
    for (const sign of [-1, 1]) {
      positions.push(p.x + side.x * width * .5 * sign, y, p.z + side.z * width * .5 * sign);
      uvs.push(sign < 0 ? 0 : 1, t * 28);
    }
    if (i < segments) { const a = i * 2; indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setIndex(indices); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = true; mesh.castShadow = false; scene.add(mesh); return mesh;
}

function addRoad(curve, scene, quality) {
  const asphalt = new THREE.MeshPhysicalMaterial({
    map: createRoadTexture(), color: 0xffffff, roughness: .83, metalness: .05,
    clearcoat: .17, clearcoatRoughness: .55,
  });
  const shoulder = new THREE.MeshStandardMaterial({ color: 0xb3a98e, roughness: 1 });
  const edge = new THREE.MeshStandardMaterial({ color: 0xe8dfc6, roughness: .86 });
  buildStrip(curve, scene, 15.6, .12, shoulder, 420);
  buildStrip(curve, scene, 12.2, .24, asphalt, 420);
  for (const sign of [-1, 1]) {
    const points = [];
    for (let i = 0; i <= 420; i++) {
      const t = i / 420, p = curve.getPointAt(t), tangent = curve.getTangentAt(t);
      const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      points.push(new THREE.Vector3(p.x + side.x * 5.95 * sign, terrainHeight(p.x, p.z) + .34, p.z + side.z * 5.95 * sign));
    }
    const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 420, .075, 5, false), edge);
    scene.add(line);
  }
  // Reflector posts and amber road studs.
  const postGeo = new THREE.CylinderGeometry(.075, .11, 1.35, 7);
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf0ead8, roughness: .65 });
  const reflectorMat = new THREE.MeshStandardMaterial({ color: 0xf5bd64, emissive: 0x5e2b08, emissiveIntensity: .5 });
  const posts = new THREE.InstancedMesh(postGeo, postMat, 112);
  const reflectors = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .22, .08), reflectorMat, 112);
  const dummy = new THREE.Object3D(); let idx = 0;
  for (let i = 5; i < 420; i += 7) {
    const p = curve.getPointAt(i / 420), tangent = curve.getTangentAt(i / 420), side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    for (const s of [-1, 1]) {
      if (idx >= 112) break;
      const x = p.x + side.x * 8.8 * s, z = p.z + side.z * 8.8 * s, y = terrainHeight(x, z);
      dummy.position.set(x, y + .75, z); dummy.rotation.set(0, Math.atan2(tangent.x, tangent.z), 0); dummy.updateMatrix(); posts.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(x, y + 1.03, z); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); reflectors.setMatrixAt(idx, dummy.matrix); idx++;
    }
  }
  posts.count = idx; reflectors.count = idx; posts.instanceMatrix.needsUpdate = true; reflectors.instanceMatrix.needsUpdate = true; scene.add(posts, reflectors);
  return { asphalt, shoulder };
}

function makeSky(scene) {
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: {
      uDay: { value: .68 }, uSunDir: { value: new THREE.Vector3(-.5, .55, .3).normalize() },
      uCloud: { value: .28 },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uDay; uniform vec3 uSunDir; uniform float uCloud; varying vec3 vDir;
      void main(){
        float h=clamp(normalize(vDir).y*.5+.5,0.0,1.0);
        vec3 nightTop=vec3(0.018,0.035,0.085); vec3 nightHorizon=vec3(0.10,0.13,0.21);
        vec3 dayTop=vec3(0.17,0.43,0.66); vec3 dayHorizon=vec3(0.88,0.72,0.56);
        vec3 top=mix(nightTop,dayTop,uDay); vec3 horizon=mix(nightHorizon,dayHorizon,uDay);
        vec3 color=mix(horizon,top,pow(h,.72));
        float sun=pow(max(dot(normalize(vDir),normalize(uSunDir)),0.0),190.0);
        float glow=pow(max(dot(normalize(vDir),normalize(uSunDir)),0.0),9.0)*.38;
        color += vec3(1.0,.70,.40)*sun*(.55+uDay*.9) + vec3(1.0,.56,.33)*glow*(1.0-uDay*.42);
        color=mix(color,color*vec3(.82,.88,.95),uCloud*.28);
        gl_FragColor=vec4(color,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2600, 48, 32), skyMaterial); sky.renderOrder = -1000; scene.add(sky);
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(12, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffdca1 })); scene.add(sunDisc);
  const glowCanvas = document.createElement('canvas'); glowCanvas.width = glowCanvas.height = 256;
  const gctx = glowCanvas.getContext('2d'); const grd = gctx.createRadialGradient(128,128,8,128,128,124);
  grd.addColorStop(0,'rgba(255,232,184,.9)'); grd.addColorStop(.22,'rgba(255,210,150,.36)'); grd.addColorStop(1,'rgba(255,188,130,0)');
  gctx.fillStyle = grd; gctx.fillRect(0,0,256,256);
  const glowTex = new THREE.CanvasTexture(glowCanvas); glowTex.colorSpace = THREE.SRGBColorSpace;
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffdfb2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sunGlow.scale.set(135, 135, 1); scene.add(sunGlow);
  return { material: skyMaterial, sunDisc, sunGlow };
}

function makeWater(scene) {
  const material = new THREE.ShaderMaterial({
    transparent: false, depthWrite: true, uniforms: { uTime: { value: 0 }, uDay: { value: .7 }, uRain: { value: 0 } },
    vertexShader: `uniform float uTime; varying vec3 vWorld; varying vec2 vUv2;
      void main(){ vec3 p=position; float wave=sin(p.x*.018+uTime*.62)*.25+cos(p.y*.014-uTime*.46)*.18+sin((p.x+p.y)*.009+uTime*.24)*.20; p.z += wave; vec4 world=modelMatrix*vec4(p,1.0); vWorld=world.xyz; vUv2=uv; gl_Position=projectionMatrix*viewMatrix*world; }`,
    fragmentShader: `uniform float uTime; uniform float uDay; uniform float uRain; varying vec3 vWorld; varying vec2 vUv2;
      void main(){
        float a=sin(vWorld.x*.018+uTime*.56)*sin(vWorld.z*.016-uTime*.42);
        float b=sin(vWorld.x*.046-vWorld.z*.038+uTime*.34);
        float bands=smoothstep(.64,.98,a*.38+b*.16+.5);
        vec3 deep=vec3(.025,.18,.25); vec3 shallow=vec3(.11,.42,.49);
        vec3 col=mix(deep,shallow,.42+bands*.22);
        float glint=pow(max(0.0,sin(vWorld.x*.025+vWorld.z*.019+uTime*.8)),18.0)*(.08+uDay*.22);
        col += vec3(.58,.78,.75)*glint;
        col=mix(col,vec3(.17,.25,.31),uRain*.22);
        gl_FragColor=vec4(col,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000, 90, 90), material);
  ocean.rotation.x = -Math.PI / 2; ocean.position.y = -8.1; ocean.frustumCulled = false; scene.add(ocean);
  return { mesh: ocean, material };
}

function makeTerrain(scene, groundTex, quality) {
  const geo = new THREE.PlaneGeometry(1780, 1540, 190, 166); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, colors = [];
  const sand = new THREE.Color(0xcbb98c), grass = new THREE.Color(0x739a69), forest = new THREE.Color(0x426d53), rock = new THREE.Color(0x777a70), high = new THREE.Color(0x9a9c8c);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = terrainHeight(x, z);
    pos.setY(i, y);
    const radius = Math.sqrt((x / 760) ** 2 + (z / 650) ** 2);
    const color = new THREE.Color();
    if (radius > .82) color.copy(sand).lerp(grass, smooth(.82, 1.015, radius));
    else if (y > 28) color.copy(rock).lerp(high, smooth(28, 46, y));
    else color.copy(grass).lerp(forest, smooth(5, 28, y) * .58);
    const variation = (Math.sin(x*.021 + z*.014)*Math.cos(z*.017-x*.009))*.045;
    color.offsetHSL(variation*.25, variation, variation);
    colors.push(color.r, color.g, color.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: groundTex, vertexColors: true, roughness: .98, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; scene.add(mesh); return mesh;
}

function makeTreeInstances(scene, route, quality) {
  const random = randFactory(route.seed), roadSamples = [];
  for (let i = 0; i <= 170; i++) roadSamples.push(route.curve.getPointAt(i / 170));
  const farFromRoad = (x, z, min = 18) => {
    let best = Infinity;
    for (let i = 0; i < roadSamples.length; i += 3) best = Math.min(best, Math.hypot(x - roadSamples[i].x, z - roadSamples[i].z));
    return best > min;
  };
  const treeCount = quality === 'low' ? 125 : quality === 'high' ? 430 : 300;
  const trunkGeo = new THREE.CylinderGeometry(.22, .48, 5.2, 7);
  const leafGeo = new THREE.ConeGeometry(3.3, 8.6, 8);
  const broadGeo = new THREE.IcosahedronGeometry(3.6, 1);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x74533e, roughness: 1 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x3d7659, roughness: .94, flatShading: true });
  const broadMat = new THREE.MeshStandardMaterial({ color: 0x719a6d, roughness: .98, flatShading: true });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const pines = new THREE.InstancedMesh(leafGeo, pineMat, treeCount);
  const broad = new THREE.InstancedMesh(broadGeo, broadMat, Math.floor(treeCount * .32));
  const dummy = new THREE.Object3D(); let placed = 0, pineCount = 0, broadCount = 0, tries = 0;
  while (placed < treeCount && tries < treeCount * 30) {
    tries++;
    const x = (random() - .5) * 1400, z = (random() - .5) * 1150;
    const r = Math.sqrt((x / 760) ** 2 + (z / 650) ** 2), y = terrainHeight(x, z);
    if (r > .96 || y < -2 || y > 37 || !farFromRoad(x, z, 19 + random() * 10)) continue;
    const scale = .62 + random() * .92, broadleaf = random() < .27;
    dummy.position.set(x, y + 2.5 * scale, z); dummy.scale.set(scale, scale, scale); dummy.rotation.set(0, random() * Math.PI * 2, 0); dummy.updateMatrix(); trunks.setMatrixAt(placed, dummy.matrix);
    if (broadleaf) {
      if (broadCount < broad.count) { dummy.position.set(x, y + 6.5 * scale, z); dummy.scale.set(scale * 1.22, scale * .9, scale * 1.1); dummy.updateMatrix(); broad.setMatrixAt(broadCount++, dummy.matrix); }
    } else {
      dummy.position.set(x, y + 7.1 * scale, z); dummy.scale.set(scale, scale, scale); dummy.updateMatrix(); pines.setMatrixAt(pineCount++, dummy.matrix);
    }
    placed++;
  }
  trunks.count = placed; pines.count = pineCount; broad.count = broadCount;
  trunks.instanceMatrix.needsUpdate = true; pines.instanceMatrix.needsUpdate = true; broad.instanceMatrix.needsUpdate = true;
  scene.add(trunks, pines, broad);

  const rockCount = quality === 'low' ? 38 : quality === 'high' ? 145 : 90;
  const rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x8b978d, roughness: 1, flatShading: true }), rockCount);
  for (let i = 0; i < rockCount; i++) {
    const a = random() * Math.PI * 2, r = 380 + random() * 400, x = Math.cos(a) * r, z = Math.sin(a) * r;
    dummy.position.set(x, terrainHeight(x, z) + .4, z); dummy.rotation.set(random(), random(), random()); const s = .8 + random() * 3.5; dummy.scale.set(s, s * (.5 + random()), s * (.7 + random())); dummy.updateMatrix(); rock.setMatrixAt(i, dummy.matrix);
  }
  scene.add(rock);
  return { farFromRoad };
}

function addHouse(scene, x, z, colors = {}) {
  const y = terrainHeight(x, z), group = new THREE.Group(); group.position.set(x, y, z);
  const wallMat = new THREE.MeshStandardMaterial({ color: colors.wall || 0xe9d7b8, roughness: .9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: colors.roof || 0xb86f5e, roughness: .88 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(10, 5.8, 8), wallMat); wall.position.y = 2.9; wall.castShadow = true; wall.receiveShadow = true; group.add(wall);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.8, 4.2, 4), roofMat); roof.position.y = 7.8; roof.rotation.y = Math.PI / 4; roof.castShadow = true; group.add(roof);
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x8dc6c9, roughness: .17, metalness: .1, transparent: true, opacity: .88 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf3e6ca, roughness: .75 });
  for (const wx of [-3.1, 3.1]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.65, .12), glassMat); win.position.set(wx, 3.6, 4.08); group.add(win);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, .18), frameMat); frame.position.set(wx, 3.6, 4.04); frame.scale.z = .55; group.add(frame);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.7, .2), new THREE.MeshStandardMaterial({ color: 0x765446 })); door.position.set(0, 1.35, 4.08); group.add(door);
  const porch = new THREE.Mesh(new THREE.BoxGeometry(5.4, .22, 2.2), new THREE.MeshStandardMaterial({ color: 0x987653 })); porch.position.set(0, .18, 5.15); group.add(porch);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1, 3, 1), new THREE.MeshStandardMaterial({ color: 0x9f8f7c })); chimney.position.set(3.1, 8, -1.4); group.add(chimney);
  scene.add(group); return group;
}

function addLighthouse(scene, x, z) {
  const group = new THREE.Group(); group.position.set(x, terrainHeight(x, z), z);
  const stone = new THREE.MeshStandardMaterial({ color: 0xf0e5cf, roughness: .9 });
  const coral = new THREE.MeshStandardMaterial({ color: 0xc77768, roughness: .82 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.8, 26, 20), stone); body.position.y = 13; body.castShadow = true; group.add(body);
  for (const y of [5, 12, 19]) { const stripe = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.05, 1.2, 20), coral); stripe.position.y = y; group.add(stripe); }
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 6.3, .85, 24), new THREE.MeshStandardMaterial({ color: 0x526f69, metalness: .35, roughness: .5 })); gallery.position.y = 26.4; group.add(gallery);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 4.4, 16), new THREE.MeshPhysicalMaterial({ color: 0x9ec9c3, roughness: .15, metalness: .12, transparent: true, opacity: .75, emissive: 0x4b7770, emissiveIntensity: .3 })); lantern.position.y = 28.8; group.add(lantern);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.5, 3.8, 16), coral); roof.position.y = 33; group.add(roof);
  const lamp = new THREE.PointLight(0xffdf9c, 5, 100); lamp.position.y = 28; group.add(lamp);
  scene.add(group); return { group, lamp };
}

function addHarbor(scene) {
  const wood = new THREE.MeshStandardMaterial({ color: 0x98775a, roughness: .88 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x5d5144, roughness: 1 });
  const dock = new THREE.Mesh(new THREE.BoxGeometry(66, .75, 11), wood); dock.position.set(515, -6.6, 26); dock.rotation.y = -.2; dock.castShadow = true; scene.add(dock);
  for (let i = 0; i < 10; i++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.36, .44, 8, 8), darkWood); post.position.set(485 + i * 6, -8.1, 20); scene.add(post);
  }
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(2.8, 8, 4, 8), new THREE.MeshStandardMaterial({ color: 0xb86e5f, roughness: .55 })); hull.rotation.z = Math.PI / 2; hull.scale.y = .55; hull.position.y = -5.1; boat.add(hull);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.8, 4), new THREE.MeshStandardMaterial({ color: 0xe9dfc6, roughness: .6 })); cabin.position.set(0, -3.6, 0); boat.add(cabin);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.15, .08), new THREE.MeshStandardMaterial({ color: 0x78aeb0, metalness: .2, roughness: .2 })); glass.position.set(0, -3.35, 2.05); boat.add(glass);
  boat.position.set(540, 0, -2); boat.rotation.y = .9; scene.add(boat);
}

function addRoadSigns(scene, curve) {
  const makeSignTexture = (title, subtitle) => canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#275e5b'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e8d8b7'; ctx.lineWidth = 14; ctx.strokeRect(11, 11, w - 22, h - 22);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff4db'; ctx.font = 'bold 84px sans-serif'; ctx.fillText(title, w / 2, 150);
    ctx.fillStyle = '#c7e6d8'; ctx.font = '36px sans-serif'; ctx.fillText(subtitle, w / 2, 216);
  }, 1, 1, 512);
  const signData = [[.17, '海风湾', 'SEABREEZE BAY'], [.47, '灯塔方向', 'LIGHTHOUSE'], [.76, '慢行 · 看海', 'COASTAL ROAD']];
  for (const [t, title, subtitle] of signData) {
    const p = curve.getPointAt(t), tan = curve.getTangentAt(t), side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    const signGroup = new THREE.Group(); signGroup.position.set(p.x + side.x * 14, terrainHeight(p.x, p.z), p.z + side.z * 14);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x68756f, metalness: .45, roughness: .5 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.18, .22, 6.5, 8), poleMat); pole.position.y = 3.25; signGroup.add(pole);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 4.2), new THREE.MeshStandardMaterial({ map: makeSignTexture(title, subtitle), roughness: .7, side: THREE.DoubleSide }));
    sign.position.y = 7.3; sign.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI / 2; signGroup.add(sign); scene.add(signGroup);
  }
}

function makeClouds(scene, count, random) {
  const material = new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 1, transparent: true, opacity: .84, depthWrite: false });
  const clouds = [];
  for (let i = 0; i < count; i++) {
    const group = new THREE.Group();
    const lumps = 3 + Math.floor(random() * 4);
    for (let j = 0; j < lumps; j++) {
      const r = 5 + random() * 8; const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), material);
      puff.position.set((j - lumps / 2) * 8, random() * 3, (random() - .5) * 9); puff.scale.set(1.4, .55 + random() * .18, .7 + random() * .3); group.add(puff);
    }
    group.position.set((random() - .5) * 1600, 100 + random() * 85, (random() - .5) * 1400); group.userData.drift = .8 + random() * 2.0; scene.add(group); clouds.push(group);
  }
  return clouds;
}

function makeStars(scene, seed) {
  const random = randFactory(seed + 811);
  const vertices = [];
  for (let i = 0; i < 650; i++) {
    const theta = random() * Math.PI * 2, phi = .12 + random() * 1.05, r = 2300;
    vertices.push(Math.cos(theta) * Math.sin(phi) * r, Math.cos(phi) * r, Math.sin(theta) * Math.sin(phi) * r);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  const mat = new THREE.PointsMaterial({ color: 0xdde8ff, size: 3.2, transparent: true, opacity: 0, sizeAttenuation: false, depthWrite: false });
  const points = new THREE.Points(geo, mat); scene.add(points); return points;
}

function makeRain(scene, quality) {
  const count = quality === 'low' ? 300 : quality === 'high' ? 1100 : 650;
  const positions = new Float32Array(count * 3), velocity = new Float32Array(count);
  for (let i = 0; i < count; i++) { positions[i*3] = (Math.random()-.5)*180; positions[i*3+1] = Math.random()*100; positions[i*3+2] = (Math.random()-.5)*180; velocity[i] = 65 + Math.random()*70; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({ color: 0xd7e8ed, size: 1.7, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: false });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; scene.add(points);
  return { points, positions, velocity, count };
}

function makeCar() {
  const root = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: 0x4d9c91, metalness: .48, roughness: .25, clearcoat: 1, clearcoatRoughness: .17 });
  const cream = new THREE.MeshPhysicalMaterial({ color: 0xf2e4ca, metalness: .18, roughness: .34, clearcoat: .7 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x31545a, metalness: .24, roughness: .13, transparent: true, opacity: .88, clearcoat: 1 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x151a1b, roughness: .94 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xc4d0c7, metalness: .86, roughness: .22 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff0ca, emissive: 0xffd58b, emissiveIntensity: 1.4, roughness: .2 });
  const rearLamp = new THREE.MeshStandardMaterial({ color: 0xb83f37, emissive: 0x8d1913, emissiveIntensity: .7 });

  // Beveled van body and cabin create a smoother silhouette than stacked boxes.
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-1.65, .58); bodyShape.lineTo(-1.72, 1.1); bodyShape.quadraticCurveTo(-1.72, 1.42, -1.4, 1.48);
  bodyShape.lineTo(1.4, 1.48); bodyShape.quadraticCurveTo(1.72, 1.42, 1.72, 1.1); bodyShape.lineTo(1.65, .58); bodyShape.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, { depth: 5.7, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: .12, bevelThickness: .13, curveSegments: 8 }); bodyGeo.translate(0, 0, -2.85);
  const body = new THREE.Mesh(bodyGeo, paint); body.castShadow = true; body.receiveShadow = true; root.add(body);

  const cabinShape = new THREE.Shape(); cabinShape.moveTo(-1.38, 1.42); cabinShape.lineTo(-1.2, 2.7); cabinShape.quadraticCurveTo(-1.15, 2.92, -.88, 2.95);
  cabinShape.lineTo(.92, 2.95); cabinShape.quadraticCurveTo(1.22, 2.91, 1.32, 2.64); cabinShape.lineTo(1.45, 1.42); cabinShape.closePath();
  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, { depth: 2.85, bevelEnabled: true, bevelSegments: 3, bevelSize: .08, bevelThickness: .1 }); cabinGeo.translate(0, 0, -.25);
  const cabin = new THREE.Mesh(cabinGeo, cream); cabin.castShadow = true; root.add(cabin);

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(2.15, .88), glass); windshield.position.set(0, 2.34, 2.55); windshield.rotation.x = -.25; root.add(windshield);
  const rearWindow = new THREE.Mesh(new THREE.PlaneGeometry(2.05, .78), glass); rearWindow.position.set(0, 2.35, -2.35); rearWindow.rotation.x = Math.PI + .18; root.add(rearWindow);
  for (const side of [-1, 1]) {
    const sideWindow = new THREE.Mesh(new THREE.BoxGeometry(.055, .88, 1.88), glass); sideWindow.position.set(side * 1.39, 2.27, .12); root.add(sideWindow);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(.07, .08, 2.0), chrome); trim.position.set(side * 1.42, 1.78, .12); root.add(trim);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(.34, .22, .45), paint); mirror.position.set(side * 1.76, 2.05, 1.6); mirror.castShadow = true; root.add(mirror);
  }
  const roofRack = new THREE.Mesh(new THREE.BoxGeometry(2.2, .12, 2.0), chrome); roofRack.position.set(0, 3.02, -.25); root.add(roofRack);
  for (const x of [-.82, .82]) for (const z of [-.95, .75]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(.08, .12, 2.0), rubber); rail.position.set(x, 3.13, z); root.add(rail);
  }
  const parcel = new THREE.Mesh(new THREE.BoxGeometry(1.25, .78, 1.2), new THREE.MeshStandardMaterial({ color: 0xd5a25e, roughness: .92 })); parcel.position.set(0, 3.6, -.25); parcel.castShadow = true; root.add(parcel);
  const parcelBand = new THREE.Mesh(new THREE.BoxGeometry(1.28, .09, .12), new THREE.MeshStandardMaterial({ color: 0xf0dfb9, roughness: .85 })); parcelBand.position.set(0, 3.6, -.25); root.add(parcelBand);

  const wheels = [];
  for (const x of [-1.73, 1.73]) for (const z of [-1.82, 1.82]) {
    const wheel = new THREE.Group(); wheel.position.set(x, .62, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(.58, .58, .36, 28, 1), rubber); tire.rotation.z = Math.PI / 2; tire.castShadow = true; wheel.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .39, 20, 1), chrome); rim.rotation.z = Math.PI / 2; wheel.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .41, 16), new THREE.MeshStandardMaterial({ color: 0x687a79, metalness: .8, roughness: .28 })); hub.rotation.z = Math.PI / 2; wheel.add(hub);
    for (let k = 0; k < 8; k++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(.055, .54, .07), chrome); spoke.position.y = Math.cos(k*Math.PI/4)*.02; spoke.rotation.z = k*Math.PI/4; spoke.position.x = Math.sin(k*Math.PI/4)*.18; wheel.add(spoke);
    }
    wheel.userData.front = z > 0; root.add(wheel); wheels.push(wheel);
  }
  const bumperFront = new THREE.Mesh(new THREE.BoxGeometry(3.42, .28, .24), chrome); bumperFront.position.set(0, .73, 2.93); root.add(bumperFront);
  const bumperRear = new THREE.Mesh(new THREE.BoxGeometry(3.42, .28, .24), chrome); bumperRear.position.set(0, .73, -2.93); root.add(bumperRear);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.1, .52, .08), new THREE.MeshStandardMaterial({ color: 0x253a3c, metalness: .5, roughness: .48 })); grille.position.set(0, 1.15, 2.91); root.add(grille);
  const headlights = [];
  for (const x of [-1.15, 1.15]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(.64, .36, .08), lamp); h.position.set(x, 1.22, 2.91); root.add(h);
    const light = new THREE.PointLight(0xffe3b3, 0, 52, 2); light.position.set(x, 1.3, 3.15); root.add(light); headlights.push(light);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(.48, .38, .08), rearLamp); tail.position.set(x, 1.18, -2.91); root.add(tail);
  }
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.05, .25, .07), new THREE.MeshStandardMaterial({ color: 0xf3ead5 })); plate.position.set(0, .98, 2.94); root.add(plate);
  const plateText = canvasTexture((ctx,w,h)=>{ctx.fillStyle='#eee6d3';ctx.fillRect(0,0,w,h);ctx.fillStyle='#355b58';ctx.font='bold 72px sans-serif';ctx.textAlign='center';ctx.fillText('BAY 01',w/2,h*.72);},1,1,256);
  const textMesh = new THREE.Mesh(new THREE.PlaneGeometry(.82,.18),new THREE.MeshBasicMaterial({map:plateText,transparent:true})); textMesh.position.set(0,.98,2.985); root.add(textMesh);
  // Side door handles and a small badge.
  for (const side of [-1,1]) {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(.06,.09,.42), chrome); handle.position.set(side*1.75,1.55,.0); root.add(handle);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(.07,.45,.7), cream); badge.position.set(side*1.76,1.15,-1.0); root.add(badge);
  }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(2.5, 32), new THREE.MeshBasicMaterial({ color: 0x102326, transparent: true, opacity: .22, depthWrite: false })); shadow.rotation.x = -Math.PI/2; shadow.position.y = .08; root.add(shadow);
  return { group: root, wheels, headlights };
}

function weatherForDay(day) {
  const set = [
    { id: 'clear', name: '晴朗', cloud: .15, rain: 0, fog: .00115 },
    { id: 'cloud', name: '多云', cloud: .62, rain: 0, fog: .00165 },
    { id: 'mist', name: '海雾', cloud: .76, rain: 0, fog: .00315 },
    { id: 'rain', name: '细雨', cloud: .88, rain: 1, fog: .00245 },
  ];
  return set[(Math.max(1, day || 1) - 1) % set.length];
}

export function startDrive({ container, order, mode = 'delivery', quality = 'auto', day = 1, onComplete, onExit }) {
  const freeRide = mode === 'free' || !order;
  const route = ROUTES[freeRide ? 'free' : (order?.route || 'lighthouse')] || ROUTES.lighthouse;
  const weather = weatherForDay(day);
  const profile = quality === 'low'
    ? { dpr: 1, shadows: false, tree: 125, cloud: 12, grass: 0, antialias: false }
    : quality === 'high'
      ? { dpr: Math.min(window.devicePixelRatio || 1, 1.55), shadows: true, tree: 430, cloud: 24, grass: 1500, antialias: true }
      : { dpr: Math.min(window.devicePixelRatio || 1, 1.32), shadows: true, tree: 300, cloud: 18, grass: 850, antialias: true };
  const wrap = container;
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-label', '海风小镇 3D 海岸驾驶'); wrap.appendChild(canvas);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: profile.antialias, alpha: false, powerPreference: 'high-performance' }); }
  catch (error) { canvas.remove(); throw new Error('当前浏览器没有可用的 WebGL 2。请使用新版 Edge/Chrome 并开启硬件加速。'); }
  renderer.setPixelRatio(profile.dpr); renderer.setSize(Math.max(1, wrap.clientWidth), Math.max(1, wrap.clientHeight), false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = profile.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.info.autoReset = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(63, Math.max(1, wrap.clientWidth) / Math.max(1, wrap.clientHeight), .1, 3400);
  const sky = makeSky(scene); const water = makeWater(scene);
  scene.fog = new THREE.FogExp2(0xa6c7c7, weather.fog);
  const hemi = new THREE.HemisphereLight(0xe8f4ee, 0x506b58, 1.5); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffdcb1, 2.65); sun.position.set(-550, 390, -480); sun.castShadow = profile.shadows;
  sun.shadow.mapSize.set(quality === 'high' ? 1536 : 1024, quality === 'high' ? 1536 : 1024);
  sun.shadow.camera.left = -120; sun.shadow.camera.right = 120; sun.shadow.camera.top = 120; sun.shadow.camera.bottom = -120; sun.shadow.bias = -.00018; scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xa6d5dd, .65); fill.position.set(450, 140, 320); scene.add(fill);

  const curvePoints = route.points.map(p => new THREE.Vector3(p[0], terrainHeight(p[0], p[2]) + .35, p[2]));
  const curve = new THREE.CatmullRomCurve3(curvePoints, !!route.closed, 'centripetal', .42); route.curve = curve;
  const groundTexture = createGroundTexture(); const ground = makeTerrain(scene, groundTexture, quality);
  const roadMats = addRoad(curve, scene, quality);
  const { farFromRoad } = makeTreeInstances(scene, route, quality);
  const rng = randFactory(route.seed + 404);
  // Grass accents are instanced to stay efficient while adding richer roadside detail.
  if (profile.grass > 0) {
    const grassGeo = new THREE.ConeGeometry(.09, .62, 4); const grassMat = new THREE.MeshStandardMaterial({ color: 0x79a26f, roughness: 1, flatShading: true });
    const grass = new THREE.InstancedMesh(grassGeo, grassMat, profile.grass); const dummy = new THREE.Object3D(); let count = 0, tries = 0;
    while (count < profile.grass && tries < profile.grass * 25) {
      tries++; const x = (rng() - .5) * 1350, z = (rng() - .5) * 1100, r = Math.sqrt((x / 760) ** 2 + (z / 650) ** 2);
      if (r > .91 || terrainHeight(x, z) < -1 || !farFromRoad(x, z, 11)) continue;
      dummy.position.set(x, terrainHeight(x,z) + .28, z); dummy.rotation.y = rng()*Math.PI; const s=.55+rng()*1.3; dummy.scale.set(s,s,s); dummy.updateMatrix(); grass.setMatrixAt(count++,dummy.matrix);
    }
    grass.count = count; grass.instanceMatrix.needsUpdate = true; scene.add(grass);
  }
  // Flower clusters and low shrubs near scenic pull-offs.
  const flowerCount = quality === 'low' ? 0 : quality === 'high' ? 380 : 220;
  if (flowerCount) {
    const flowerGeo = new THREE.SphereGeometry(.25, 7, 6), flowerMat = new THREE.MeshStandardMaterial({ color: 0xf2c887, roughness: .72, emissive: 0x36220c, emissiveIntensity: .12 });
    const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount), dummy = new THREE.Object3D();
    const palette = [0xf0c97e,0xe7a59e,0xf0e9d6,0xb8c9a0];
    for(let i=0;i<flowerCount;i++){
      const t=rng(),p=curve.getPointAt(t),tan=curve.getTangentAt(t),side=new THREE.Vector3(-tan.z,0,tan.x).normalize(),sign=rng()<.5?-1:1;
      const x=p.x+side.x*sign*(12+rng()*28),z=p.z+side.z*sign*(12+rng()*28),y=terrainHeight(x,z);
      dummy.position.set(x,y+.22,z);const s=.45+rng()*.9;dummy.scale.set(s,s,s);dummy.rotation.y=rng()*Math.PI;dummy.updateMatrix();flowers.setMatrixAt(i,dummy.matrix);flowers.setColorAt(i,new THREE.Color(palette[i%palette.length]));
    }
    scene.add(flowers);
  }

  // Distant layered headlands make the horizon feel much deeper.
  const headlandMat = [0x6f9489,0x789b8f,0x8aa79a,0x9ab2a2].map(color=>new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }));
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * Math.PI * 2, r = 900 + rng() * 380, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const mountain = new THREE.Mesh(new THREE.ConeGeometry(75 + rng()*100, 120 + rng()*160, 7), headlandMat[i%headlandMat.length]);
    mountain.position.set(x, -18 + mountain.geometry.parameters.height*.22, z); mountain.rotation.y = rng()*Math.PI; mountain.rotation.z = (rng()-.5)*.14; scene.add(mountain);
  }
  // Small coastal settlement, lighthouse, harbour and a few scenic landmarks.
  addHouse(scene, -360, 340, { wall: 0xe9d8bd, roof: 0xc47d6d });
  addHouse(scene, -310, 290, { wall: 0xdac9a9, roof: 0x718f83 });
  addHouse(scene, -265, 350, { wall: 0xf0dfc2, roof: 0xb97963 });
  addHouse(scene, 370, 315, { wall: 0xe6d0ac, roof: 0x728d82 });
  addHouse(scene, 420, 360, { wall: 0xe9ddc8, roof: 0xb97967 });
  const lighthouse = addLighthouse(scene, 575, 395);
  addHarbor(scene); addRoadSigns(scene, curve);
  const clouds = makeClouds(scene, profile.cloud, rng); const stars = makeStars(scene, route.seed); const rain = makeRain(scene, quality);

  const car = makeCar(); scene.add(car.group);
  const start = curve.getPointAt(.012), startTangent = curve.getTangentAt(.016);
  car.group.position.set(start.x, terrainHeight(start.x, start.z), start.z); car.group.rotation.y = Math.atan2(startTangent.x, startTangent.z);
  let yaw = car.group.rotation.y, speed = 0, progress = 0, elapsed = 0, disposed = false, finished = false;
  let cameraMode = 0, cruise = false, maxMode = false, last = performance.now(), raf = 0, cameraShake = 0;
  const keys = new Set();
  const checkpoints = (route.checks || []).map(t => curve.getPointAt(t));
  const markers = [];
  for (let i = 0; i < checkpoints.length; i++) {
    const p = checkpoints[i], active = i === 0;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(5.2, .22, 12, 40), new THREE.MeshStandardMaterial({ color: i === checkpoints.length-1 ? 0xffd88d : 0x9ce9e2, emissive: i === checkpoints.length-1 ? 0x7c4218 : 0x1a706c, emissiveIntensity: active ? 1.6 : .72, roughness: .25, metalness: .25 }));
    ring.position.set(p.x, terrainHeight(p.x,p.z) + 8.2, p.z); ring.rotation.x = Math.PI/2; scene.add(ring); markers.push(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,13,8), new THREE.MeshBasicMaterial({ color: i===checkpoints.length-1?0xffd98d:0x9ce9e2, transparent:true, opacity:.17, depthWrite:false }));
    beam.position.set(p.x,terrainHeight(p.x,p.z)+5.8,p.z);scene.add(beam);
  }

  const controls = document.createElement('div'); controls.className = 'drive-toolbar';
  controls.innerHTML = `<span class="drive-weather-pill"><i></i><b>${weather.name}</b><small id="drive-clock">17:00</small></span><div class="drive-tool-buttons"><button type="button" data-drive="camera">视角：追尾</button><button type="button" data-drive="cruise">自动巡航：关</button><button type="button" data-drive="max">MAX</button></div>`;
  wrap.appendChild(controls);
  const cameraButton = controls.querySelector('[data-drive="camera"]');
  const cruiseButton = controls.querySelector('[data-drive="cruise"]');
  const maxButton = controls.querySelector('[data-drive="max"]');
  const clockEl = controls.querySelector('#drive-clock');
  cameraButton.addEventListener('click',()=>{cameraMode=(cameraMode+1)%3;cameraButton.textContent=['视角：追尾','视角：远景','视角：车头'][cameraMode];});
  cruiseButton.addEventListener('click',()=>{cruise=!cruise;cruiseButton.classList.toggle('active',cruise);cruiseButton.textContent=`自动巡航：${cruise?'开':'关'}`;});
  maxButton.addEventListener('click',()=>{maxMode=!maxMode;maxButton.classList.toggle('active',maxMode);maxButton.textContent=maxMode?'MAX 已开启':'MAX';});

  const destEl = document.getElementById('drive-destination'), objectiveEl = document.getElementById('drive-objective');
  const statusEl = document.getElementById('drive-status'), loadingEl = document.getElementById('drive-loading');
  const completeEl = document.getElementById('drive-complete'), speedEl = document.getElementById('speed-value'), progressEl = document.getElementById('route-progress');
  destEl.textContent = freeRide ? '海风环岛线' : route.name;
  objectiveEl.textContent = freeRide ? route.intro : (route.intro + ' 留意前方的蓝色路标。');
  statusEl.textContent = freeRide ? '自由兜风 · 没有比赛，没有倒计时' : `配送委托：${order.title}`;
  const hint = document.querySelector('.drive-hint'); if (hint) hint.textContent = 'W / ↑ 加速　S / ↓ 减速　A D / ← → 转向　C 切换视角　P 自动巡航　F MAX　R 回到公路　ESC 返回';

  const resize = () => {
    const w = Math.max(1, wrap.clientWidth), h = Math.max(1, wrap.clientHeight);
    camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false);
  };
  window.addEventListener('resize', resize);
  const resetCar = () => {
    const t = freeRide ? .02 : Math.max(.02, (route.checks[Math.max(0, progress - 1)] || .06) - .012);
    const p = curve.getPointAt(t), tan = curve.getTangentAt(t);
    car.group.position.set(p.x, terrainHeight(p.x,p.z), p.z); yaw = Math.atan2(tan.x,tan.z); speed = 0; car.group.rotation.y = yaw;
  };
  const down = e => {
    if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) { e.preventDefault(); keys.add(e.code); }
    if (e.code === 'KeyR') resetCar();
    if (e.code === 'KeyC') { cameraMode=(cameraMode+1)%3;cameraButton.textContent=['视角：追尾','视角：远景','视角：车头'][cameraMode]; }
    if (e.code === 'KeyP') cruiseButton.click();
    if (e.code === 'KeyF') maxButton.click();
    if (e.code === 'Escape') { e.preventDefault(); exit(); }
  };
  const up = e => keys.delete(e.code);
  const blur = () => keys.clear();
  window.addEventListener('keydown',down,{passive:false});window.addEventListener('keyup',up);window.addEventListener('blur',blur);

  const tempForward = new THREE.Vector3(), desiredCamera = new THREE.Vector3(), lookTarget = new THREE.Vector3();
  const mainFog = weather.fog;
  function updateTimeAndWeather(dt) {
    // A short scenic drive moves from late afternoon toward sunset and blue hour.
    const hour = (17 + elapsed * .027) % 24;
    const angle = ((hour - 6) / 12) * Math.PI;
    const sunHeight = Math.sin(angle), dayLight = smooth(-.18,.42,sunHeight);
    const sunX = Math.cos(angle) * -720, sunY = Math.max(-50, sunHeight * 680), sunZ = -260;
    sun.position.set(sunX,sunY,sunZ); sun.target.position.set(car.group.position.x,0,car.group.position.z);
    sun.intensity = .18 + dayLight * (weather.id === 'cloud' ? 2.2 : 2.85);
    hemi.intensity = .38 + dayLight * 1.45; fill.intensity = .12 + dayLight * .48;
    sky.material.uniforms.uDay.value = dayLight; sky.material.uniforms.uSunDir.value.copy(sun.position).normalize(); sky.material.uniforms.uCloud.value = weather.cloud;
    sky.sunDisc.position.copy(sun.position).normalize().multiplyScalar(1300); sky.sunGlow.position.copy(sky.sunDisc.position); sky.sunGlow.visible = dayLight > .08;
    sky.sunDisc.visible = dayLight > .08;
    stars.material.opacity = (1-dayLight)*.88; stars.position.copy(car.group.position);
    water.material.uniforms.uTime.value = elapsed; water.material.uniforms.uDay.value = dayLight; water.material.uniforms.uRain.value = weather.rain;
    scene.fog.color.set(dayLight > .42 ? 0xa5c6c7 : 0x26364a);
    scene.fog.density = mainFog + (weather.id==='mist'?.0011:weather.id==='rain'?.00045:0) + (1-dayLight)*.00055;
    roadMats.asphalt.roughness = weather.rain ? .34 : .83; roadMats.asphalt.clearcoat = weather.rain ? .78 : .17;
    roadMats.asphalt.color.set(weather.rain ? 0x858f91 : 0xffffff);
    car.headlights.forEach(light=>{light.intensity = dayLight < .38 ? 2.4 : .12;});
    if (lighthouse?.lamp) lighthouse.lamp.intensity = .8 + (1-dayLight)*5.2;
    clouds.forEach(cloud=>{cloud.position.x += cloud.userData.drift*dt; if(cloud.position.x>1100)cloud.position.x=-1100;});
    rain.points.visible = weather.rain > 0;
    rain.points.material.opacity = weather.rain ? .48 : 0;
    if (weather.rain) {
      for(let i=0;i<rain.count;i++){
        const j=i*3; rain.positions[j+1] -= rain.velocity[i]*dt;
        if(rain.positions[j+1]<-2){rain.positions[j+1]=70+Math.random()*35;rain.positions[j]= (Math.random()-.5)*170;rain.positions[j+2]=(Math.random()-.5)*170;}
      }
      rain.points.position.set(car.group.position.x,0,car.group.position.z);rain.points.geometry.attributes.position.needsUpdate=true;
    }
    const h = Math.floor(hour), m = Math.floor((hour-h)*60); clockEl.textContent = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
  }

  function exit() {
    if (disposed) return; disposed = true; cancelAnimationFrame(raf);
    window.removeEventListener('resize',resize);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);
    const textures = new Set(), materials = new Set(), geometries = new Set();
    scene.traverse(obj=>{
      if(obj.geometry)geometries.add(obj.geometry);
      if(obj.material){const list=Array.isArray(obj.material)?obj.material:[obj.material];for(const mat of list){materials.add(mat);for(const value of Object.values(mat)){if(value?.isTexture)textures.add(value);}}}
    });
    textures.forEach(t=>t.dispose());geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    renderer.dispose();canvas.remove();controls.remove();onExit?.();
  }

  function complete() {
    if(finished)return;finished=true;speed=0;cruise=false;completeEl.hidden=false;
    objectiveEl.textContent='包裹已经安全送到。';statusEl.textContent='配送完成';onComplete?.();
  }

  function findRoadDistance(x,z) {
    let best=Infinity,bestIndex=0;
    for(let i=0;i<=180;i+=2){const p=curve.getPointAt(i/180);const d=(x-p.x)**2+(z-p.z)**2;if(d<best){best=d;bestIndex=i;}}
    return {distance:Math.sqrt(best),index:bestIndex/180};
  }

  function tick(now) {
    if(disposed)return;raf=requestAnimationFrame(tick);
    const dt=Math.min(.045,Math.max(.001,(now-last)/1000));last=now;elapsed+=dt;
    const throttle = cruise || keys.has('KeyW') || keys.has('ArrowUp');
    const brake = keys.has('KeyS') || keys.has('ArrowDown') || keys.has('Space');
    const steer = (keys.has('KeyA')||keys.has('ArrowLeft')?-1:0)+(keys.has('KeyD')||keys.has('ArrowRight')?1:0);
    const topSpeed = maxMode ? 52 : 35;
    if(!finished){
      if(throttle)speed += (maxMode?22:17)*dt; else speed -= 2.25*dt;
      if(brake)speed -= 25*dt;
      speed=clamp(speed,-7,topSpeed);
      if(cruise&&!brake&&speed<26)speed=Math.min(26,speed+12*dt);
      yaw -= steer*dt*(.46+Math.abs(speed)*.027)*(speed<-.2?-1:1);
    }else{speed=0;}
    car.group.rotation.y=yaw;car.group.rotation.z=lerp(car.group.rotation.z,-steer*.065,1-Math.exp(-3.5*dt));
    tempForward.set(Math.sin(yaw),0,Math.cos(yaw));
    car.group.position.x += tempForward.x*speed*dt;car.group.position.z += tempForward.z*speed*dt;
    const road = findRoadDistance(car.group.position.x,car.group.position.z);
    if(road.distance>7.7)speed=Math.max(-4,speed-(road.distance>20?19:8)*dt);
    if(road.distance>55){speed*=.94;}
    car.group.position.y=terrainHeight(car.group.position.x,car.group.position.z)+Math.sin(elapsed*12)*Math.min(.025,Math.abs(speed)*.00055);
    car.wheels.forEach((wheel)=>{wheel.rotation.x -= speed*dt*1.45;wheel.rotation.y=wheel.userData.front?-steer*.34:0;});
    if(!freeRide&&!finished&&progress<checkpoints.length){const p=checkpoints[progress];if(Math.hypot(car.group.position.x-p.x,car.group.position.z-p.z)<11){progress++;if(progress>=checkpoints.length)complete();else objectiveEl.textContent=`路标 ${progress}/${checkpoints.length} 已经过，继续沿着海岸前进。`;}}
    markers.forEach((marker,i)=>{marker.rotation.z+=dt*.42;marker.material.emissiveIntensity=i===progress?1.85:.55;marker.scale.setScalar(i===progress?1+Math.sin(elapsed*2.7)*.055:1);});
    const kmh=Math.round(Math.abs(speed)*3.6);speedEl.textContent=String(kmh).padStart(2,'0');
    progressEl.style.width=freeRide?'0%':`${progress/checkpoints.length*100}%`;progressEl.parentElement.style.display=freeRide?'none':'';
    updateTimeAndWeather(dt);
    // Three view modes: chase camera, distant cinematic shot, and hood camera.
    const forward = tempForward;
    if(cameraMode===0){desiredCamera.set(car.group.position.x-forward.x*18,car.group.position.y+8.5,car.group.position.z-forward.z*18);lookTarget.set(car.group.position.x,car.group.position.y+1.3,car.group.position.z+forward.z*4);}
    else if(cameraMode===1){desiredCamera.set(car.group.position.x-forward.x*31,car.group.position.y+16,car.group.position.z-forward.z*31);lookTarget.set(car.group.position.x,car.group.position.y+1,car.group.position.z);}
    else{desiredCamera.set(car.group.position.x+forward.x*1.7,car.group.position.y+3.15,car.group.position.z+forward.z*2.1);lookTarget.set(car.group.position.x+forward.x*45,car.group.position.y+2.5,car.group.position.z+forward.z*45);}
    cameraShake=Math.max(0,cameraShake-dt*1.8);desiredCamera.x+=(Math.random()-.5)*cameraShake*.12;desiredCamera.y+=(Math.random()-.5)*cameraShake*.09;
    camera.position.lerp(desiredCamera,1-Math.exp(-4.0*dt));camera.lookAt(lookTarget);
    const speedFov=63+Math.min(10,kmh*.045)+(maxMode?3:0);camera.fov=lerp(camera.fov,speedFov,1-Math.exp(-2.5*dt));camera.updateProjectionMatrix();
    if(road.distance>7.7&&Math.abs(speed)>8)cameraShake=Math.min(1.1,cameraShake+dt*.7);
    renderer.render(scene,camera);
  }

  document.getElementById('drive-home').onclick=exit;
  resize();loadingEl?.classList.add('hidden');raf=requestAnimationFrame(tick);
  return { exit, getState:()=>({speed,progress,weather:weather.name,mode:freeRide?'free':'delivery'}) };
}
