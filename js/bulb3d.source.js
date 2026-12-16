import * as THREE from './vendor/three.module.min.js';

const showcase = document.getElementById('bulbShowcase');
const container = document.getElementById('bulb3d-container');

if (showcase && container) {
    initBulb3D(showcase, container);
}

function initBulb3D(showcaseElement, containerElement) {
    const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = reduceMotionQuery.matches;
    const isSmallScreen = window.matchMedia('(max-width: 768px)').matches;
    const lowPowerDevice =
        (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4) ||
        (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4);

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance'
        });
    } catch (error) {
        console.warn('WebGL недоступен — остаётся статичная лампочка.', error);
        return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmallScreen || lowPowerDevice ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    containerElement.appendChild(canvas);

    /* --------------------------- Окружение для стекла ----------------------- */

    function createEnvironment() {
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x040812);

        const box = new THREE.BoxGeometry(1, 1, 1);

        const addPanel = (color, intensity, x, y, z, sx, sy, sz) => {
            const material = new THREE.MeshBasicMaterial();
            material.color.set(color).multiplyScalar(intensity);
            const mesh = new THREE.Mesh(box, material);
            mesh.position.set(x, y, z);
            mesh.scale.set(sx, sy, sz);
            envScene.add(mesh);
        };

        addPanel(0xffffff, 3.8, 0, 5, 0, 6, 0.1, 6);
        addPanel(0x9fc2ff, 2.6, -5, 2, 1, 0.1, 5, 6);
        addPanel(0x4d7cff, 2.4, 5, 1, -2, 0.1, 5, 6);
        addPanel(0x7a5cff, 1.6, 0, 3, -5, 5, 4, 0.1);
        addPanel(0x22356e, 1.4, 0, -5, 0, 6, 0.1, 6);

        const pmrem = new THREE.PMREMGenerator(renderer);
        const target = pmrem.fromScene(envScene, 0.04);
        pmrem.dispose();
        box.dispose();
        return target;
    }

    let environmentTarget = null;
    try {
        environmentTarget = createEnvironment();
        scene.environment = environmentTarget.texture;
    } catch (error) {
        console.warn('Не удалось построить окружение для лампочки.', error);
    }

    /* ------------------------------- Свет ---------------------------------- */

    scene.add(new THREE.AmbientLight(0x5f7bd8, 0.6));

    const keyLight = new THREE.DirectionalLight(0xe4eeff, 2.2);
    keyLight.position.set(3.5, 5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6e8cff, 1.9);
    rimLight.position.set(-4, 1.5, -4);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0x2d5bff, 7, 14, 2);
    fillLight.position.set(-3, -2, 3);
    scene.add(fillLight);

    const innerLight = new THREE.PointLight(0x7aa4ff, 12, 5, 2);
    innerLight.position.set(0, 0.45, 0.15);
    scene.add(innerLight);

    /* ---------------------------- Группа лампочки -------------------------- */

    const bulbGroup = new THREE.Group();
    const bulbBaseY = 0.16;
    bulbGroup.position.y = bulbBaseY;
    scene.add(bulbGroup);

    // Мягкий свет спереди, чтобы подчеркнуть рельеф извилин
    const brainLight = new THREE.PointLight(0xcfe0ff, 6.5, 4.5, 2);
    brainLight.position.set(0.85, 0.8, 1.55);
    bulbGroup.add(brainLight);

    /* ------------------------------- Стекло -------------------------------- */

    function createGlassProfile() {
        const bodyPoints = [
            new THREE.Vector3(0.31, -1.62, 0),
            new THREE.Vector3(0.32, -1.47, 0),
            new THREE.Vector3(0.37, -1.22, 0),
            new THREE.Vector3(0.49, -0.94, 0),
            new THREE.Vector3(0.66, -0.64, 0),
            new THREE.Vector3(0.84, -0.33, 0),
            new THREE.Vector3(0.96, -0.04, 0),
            new THREE.Vector3(1.02, 0.16, 0)
        ];

        const curve = new THREE.CatmullRomCurve3(bodyPoints, false, 'catmullrom', 0.35);
        const points = curve.getPoints(48).map((point) => new THREE.Vector2(point.x, point.y));

        const centerY = 0.16;
        const radiusX = 1.02;
        const radiusY = 1.42;
        const domeSteps = 30;

        for (let i = 1; i <= domeSteps; i += 1) {
            const angle = (i / domeSteps) * (Math.PI / 2);
            points.push(new THREE.Vector2(
                Math.max(0.0001, radiusX * Math.cos(angle)),
                centerY + radiusY * Math.sin(angle)
            ));
        }

        return points;
    }

    const glassGeometry = new THREE.LatheGeometry(createGlassProfile(), 96);
    const glassMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xdbe7ff,
        metalness: 0,
        roughness: 0.016,
        transmission: 1,
        thickness: 0.32,
        ior: 1.47,
        clearcoat: 1,
        clearcoatRoughness: 0.015,
        envMapIntensity: 1.35,
        attenuationColor: new THREE.Color(0xbcd4ff),
        attenuationDistance: 6,
        transparent: true,
        opacity: 0.17,
        side: THREE.DoubleSide,
        depthWrite: false
    });

    const glassEnvelope = new THREE.Mesh(glassGeometry, glassMaterial);
    glassEnvelope.renderOrder = 4;
    bulbGroup.add(glassEnvelope);

    /* ------------------------------ Цоколь E27 ----------------------------- */

    const metalMaterial = new THREE.MeshStandardMaterial({
        color: 0xc4cedf,
        metalness: 1,
        roughness: 0.26,
        envMapIntensity: 1.3
    });

    const darkCeramicMaterial = new THREE.MeshStandardMaterial({
        color: 0x121722,
        metalness: 0.25,
        roughness: 0.65,
        envMapIntensity: 0.4
    });

    const shell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.525, 0.58, 72, 1, true),
        metalMaterial
    );
    shell.position.y = -1.86;
    bulbGroup.add(shell);

    const collarProfile = [
        new THREE.Vector2(0.5, -1.58),
        new THREE.Vector2(0.525, -1.54),
        new THREE.Vector2(0.49, -1.48),
        new THREE.Vector2(0.41, -1.43),
        new THREE.Vector2(0.35, -1.41)
    ];

    const collar = new THREE.Mesh(new THREE.LatheGeometry(collarProfile, 64), metalMaterial);
    bulbGroup.add(collar);

    class HelixCurve extends THREE.Curve {
        constructor(radius, yStart, yEnd, turns) {
            super();
            this.radius = radius;
            this.yStart = yStart;
            this.yEnd = yEnd;
            this.turns = turns;
        }

        getPoint(t, target = new THREE.Vector3()) {
            const angle = this.turns * Math.PI * 2 * t;
            return target.set(
                Math.cos(angle) * this.radius,
                this.yStart + (this.yEnd - this.yStart) * t,
                Math.sin(angle) * this.radius
            );
        }
    }

    const thread = new THREE.Mesh(
        new THREE.TubeGeometry(new HelixCurve(0.515, -2.1, -1.62, 5.5), 320, 0.03, 8, false),
        metalMaterial
    );
    bulbGroup.add(thread);

    const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 14, 72), metalMaterial);
    topRim.rotation.x = Math.PI / 2;
    topRim.position.y = -1.575;
    bulbGroup.add(topRim);

    const bottomRim = new THREE.Mesh(new THREE.TorusGeometry(0.515, 0.032, 14, 72), metalMaterial);
    bottomRim.rotation.x = Math.PI / 2;
    bottomRim.position.y = -2.12;
    bulbGroup.add(bottomRim);

    const insulator = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.35, 0.09, 56),
        darkCeramicMaterial
    );
    insulator.position.y = -2.175;
    bulbGroup.add(insulator);

    const contact = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.17, 0.055, 40),
        metalMaterial
    );
    contact.position.y = -2.235;
    bulbGroup.add(contact);

    /* ------------------------------ Мозг 3D -------------------------------- */

    function createRng(seed) {
        let state = seed >>> 0;
        return () => {
            state = (state + 0x6D2B79F5) >>> 0;
            let value = state;
            value = Math.imul(value ^ (value >>> 15), value | 1);
            value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
            return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
        };
    }

    const brainGroup = new THREE.Group();
    const brainBaseY = 0.36;
    brainGroup.position.y = brainBaseY;
    bulbGroup.add(brainGroup);

    const hemiRadius = 0.56;
    const hemiScale = new THREE.Vector3(0.8, 0.98, 1.02);
    const ellipsoidA = hemiRadius * hemiScale.x;
    const ellipsoidB = hemiRadius * hemiScale.y;
    const ellipsoidC = hemiRadius * hemiScale.z;

    const brainPalette = [
        new THREE.Color('#040b20'),
        new THREE.Color('#0d2460'),
        new THREE.Color('#2452c4'),
        new THREE.Color('#c4dcff')
    ];

    const brainMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        vertexColors: true,
        emissive: new THREE.Color(0x1b3c9e),
        emissiveIntensity: 0.32,
        roughness: 0.42,
        metalness: 0.2,
        clearcoat: 0.35,
        clearcoatRoughness: 0.35,
        envMapIntensity: 1
    });

    const wrinkleMaterial = new THREE.MeshStandardMaterial({
        color: 0xcfe0ff,
        emissive: new THREE.Color(0x6f9cff),
        emissiveIntensity: 1.35,
        roughness: 0.35,
        metalness: 0.1
    });

    /* Гладкий 3D-шум для извилин мозга */
    function hash3(x, y, z) {
        let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        h ^= h >>> 16;
        return (h >>> 0) / 4294967295;
    }

    function smoothStepValue(t) {
        return t * t * (3 - 2 * t);
    }

    function lerpValue(a, b, t) {
        return a + (b - a) * t;
    }

    function noise3(x, y, z) {
        const x0 = Math.floor(x);
        const y0 = Math.floor(y);
        const z0 = Math.floor(z);
        const tx = smoothStepValue(x - x0);
        const ty = smoothStepValue(y - y0);
        const tz = smoothStepValue(z - z0);

        const n000 = hash3(x0, y0, z0);
        const n100 = hash3(x0 + 1, y0, z0);
        const n010 = hash3(x0, y0 + 1, z0);
        const n110 = hash3(x0 + 1, y0 + 1, z0);
        const n001 = hash3(x0, y0, z0 + 1);
        const n101 = hash3(x0 + 1, y0, z0 + 1);
        const n011 = hash3(x0, y0 + 1, z0 + 1);
        const n111 = hash3(x0 + 1, y0 + 1, z0 + 1);

        const lower = lerpValue(lerpValue(n000, n100, tx), lerpValue(n010, n110, tx), ty);
        const upper = lerpValue(lerpValue(n001, n101, tx), lerpValue(n011, n111, tx), ty);

        return lerpValue(lower, upper, tz);
    }

    function createDotTexture() {
        const dotCanvas = document.createElement('canvas');
        dotCanvas.width = 64;
        dotCanvas.height = 64;
        const ctx = dotCanvas.getContext('2d');
        const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);

        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.25, 'rgba(205, 225, 255, 0.95)');
        gradient.addColorStop(0.6, 'rgba(120, 165, 255, 0.3)');
        gradient.addColorStop(1, 'rgba(120, 165, 255, 0)');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(dotCanvas);
    }

    const dotTexture = createDotTexture();

    const neuronMaterial = new THREE.PointsMaterial({
        color: 0xd7e5ff,
        size: 0.075,
        map: dotTexture,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true
    });

    function surfacePoint(phi, lambda, offset = 1.065) {
        const cosPhi = Math.cos(phi);
        return new THREE.Vector3(
            ellipsoidA * offset * cosPhi * Math.cos(lambda),
            ellipsoidB * offset * Math.sin(phi),
            ellipsoidC * offset * cosPhi * Math.sin(lambda)
        );
    }

    function clampAngle(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function createHemisphereGeometry(seed) {
        const segments = isSmallScreen ? 76 : 104;
        const rings = isSmallScreen ? 56 : 76;
        const geometry = new THREE.SphereGeometry(hemiRadius, segments, rings);
        const position = geometry.attributes.position;
        const colors = new Float32Array(position.count * 3);
        const vector = new THREE.Vector3();
        const normal = new THREE.Vector3();
        const color = new THREE.Color();

        for (let i = 0; i < position.count; i += 1) {
            vector.fromBufferAttribute(position, i);
            normal.copy(vector).normalize();

            // Три октавы «гребневого» шума: крупные извилины + мелкие складки
            const n1 = noise3(
                normal.x * 4.0 + seed * 0.07,
                normal.y * 4.0 + seed * 0.11,
                normal.z * 4.0 - seed * 0.05
            );
            const n2 = noise3(
                normal.x * 8.4 - seed * 0.13,
                normal.y * 8.4 + seed * 0.17,
                normal.z * 8.4 + seed * 0.09
            );
            const n3 = noise3(
                normal.x * 15.0 + seed * 0.19,
                normal.y * 15.0 - seed * 0.07,
                normal.z * 15.0 + seed * 0.11
            );

            const ridge1 = 1 - Math.pow(Math.abs(n1 * 2 - 1), 0.62);
            const ridge2 = 1 - Math.pow(Math.abs(n2 * 2 - 1), 0.74);
            const ridge3 = 1 - Math.pow(Math.abs(n3 * 2 - 1), 0.85);
            const gyrus = ridge1 * 0.7 + ridge2 * 0.24 + ridge3 * 0.06;

            vector.multiplyScalar(1 + (gyrus - 0.5) * 0.28);
            position.setXYZ(i, vector.x, vector.y, vector.z);

            const t = Math.min(1, Math.max(0, (gyrus - 0.36) / 0.6));

            if (t < 0.45) {
                color.copy(brainPalette[0]).lerp(brainPalette[1], t / 0.45);
            } else if (t < 0.78) {
                color.copy(brainPalette[1]).lerp(brainPalette[2], (t - 0.45) / 0.33);
            } else {
                color.copy(brainPalette[2]).lerp(brainPalette[3], (t - 0.78) / 0.22);
            }

            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
        }

        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.computeVertexNormals();
        return geometry;
    }

    function addWrinkles(group, seed, ringCount, branchCount) {
        const random = createRng(seed);

        // Волнистые «извилины» вокруг полушария
        for (let k = 0; k < ringCount; k += 1) {
            const phiBase = -0.95 + (k / (ringCount - 1)) * 1.85;
            const amplitude = 0.15 + random() * 0.09;
            const frequency = 2.1 + (k % 3) * 0.65;
            const phase = random() * Math.PI * 2;
            const startLambda = random() * Math.PI * 2;
            const points = [];
            const steps = 28;

            for (let i = 0; i <= steps; i += 1) {
                const lambda = startLambda + (i / steps) * Math.PI * 2;
                const phi = clampAngle(
                    phiBase +
                    Math.sin(lambda * frequency + phase) * amplitude +
                    Math.sin(lambda * frequency * 2.1 + phase * 0.7) * amplitude * 0.35,
                    -1.32,
                    1.32
                );
                points.push(surfacePoint(phi, lambda));
            }

            const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5);
            const tube = new THREE.Mesh(
                new THREE.TubeGeometry(curve, 42, 0.0075, 5, false),
                wrinkleMaterial
            );
            group.add(tube);
        }

        // Короткие ветвящиеся извилины, чтобы рисунок не был «кольцами»
        for (let k = 0; k < branchCount; k += 1) {
            const startLambda = (k / Math.max(1, branchCount)) * Math.PI * 2 + seed * 0.37 + random() * 0.5;
            const phase = random() * Math.PI * 2;
            const points = [];
            let phi = -0.82 + random() * 0.2;

            for (let i = 0; i <= 10; i += 1) {
                const lambda =
                    startLambda +
                    Math.sin(phi * 3.1 + phase) * 0.3 +
                    Math.sin(phi * 6.2 + phase * 0.5) * 0.09;
                points.push(surfacePoint(phi, lambda, 1.04));
                phi = clampAngle(phi + 0.17, -1.2, 1.2);
            }

            const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5);
            const tube = new THREE.Mesh(
                new THREE.TubeGeometry(curve, 32, 0.0065, 5, false),
                wrinkleMaterial
            );
            group.add(tube);
        }
    }

    function addNeurons(group, seed, count) {
        const random = createRng(seed);
        const positions = new Float32Array(count * 3);

        for (let i = 0; i < count; i += 1) {
            const phi = (random() - 0.5) * 2.3;
            const lambda = random() * Math.PI * 2;
            const point = surfacePoint(phi, lambda, 1.045 + random() * 0.02);
            positions[i * 3] = point.x;
            positions[i * 3 + 1] = point.y;
            positions[i * 3 + 2] = point.z;
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        group.add(new THREE.Points(geometry, neuronMaterial));
    }

    const hemisphereConfigs = [
        { x: -0.22, seed: 137 },
        { x: 0.22, seed: 911 }
    ];

    hemisphereConfigs.forEach((config) => {
        const hemisphere = new THREE.Group();
        hemisphere.position.x = config.x;

        const mesh = new THREE.Mesh(createHemisphereGeometry(config.seed), brainMaterial);
        mesh.scale.copy(hemiScale);
        hemisphere.add(mesh);

        addWrinkles(hemisphere, config.seed, 0, 0);
        addNeurons(hemisphere, config.seed + 17, isSmallScreen ? 42 : 64);

        brainGroup.add(hemisphere);
    });

    // Ствол мозга, уходящий к цоколю
    const brainStemMaterial = new THREE.MeshStandardMaterial({
        color: 0x1e3f9e,
        emissive: new THREE.Color(0x122c78),
        emissiveIntensity: 0.4,
        roughness: 0.56,
        metalness: 0.12
    });

    const brainStemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.2, -0.07),
        new THREE.Vector3(0.015, -0.55, -0.11),
        new THREE.Vector3(-0.012, -1.02, -0.13),
        new THREE.Vector3(0, -1.55, -0.12),
        new THREE.Vector3(0, -1.78, -0.12)
    ]);

    const brainStem = new THREE.Mesh(
        new THREE.TubeGeometry(brainStemCurve, 36, 0.052, 10, false),
        brainStemMaterial
    );
    brainGroup.add(brainStem);

    // Продольная борозда между полушариями
    const fissureMaterial = new THREE.MeshStandardMaterial({
        color: 0x07112e,
        roughness: 0.85,
        metalness: 0.05
    });

    const fissureCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.48, 0.01),
        new THREE.Vector3(0, 0.42, 0.24),
        new THREE.Vector3(0, 0.3, 0.41),
        new THREE.Vector3(0, 0.1, 0.475),
        new THREE.Vector3(0, -0.08, 0.44),
        new THREE.Vector3(0, -0.22, 0.32),
        new THREE.Vector3(0, -0.33, 0.12)
    ]);

    const fissure = new THREE.Mesh(
        new THREE.TubeGeometry(fissureCurve, 28, 0.018, 6, false),
        fissureMaterial
    );
    brainGroup.add(fissure);

    // Тонкие светящиеся волокна вдоль ствола
    [-0.03, 0.03].forEach((offset, index) => {
        const fiberCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(offset, -0.36, 0.015 + index * 0.01),
            new THREE.Vector3(offset * 0.9, -0.7, 0.0),
            new THREE.Vector3(offset * 0.8, -1.1, -0.02),
            new THREE.Vector3(offset * 0.6, -1.5, -0.01)
        ]);
        const fiber = new THREE.Mesh(
            new THREE.TubeGeometry(fiberCurve, 24, 0.008, 5, false),
            wrinkleMaterial
        );
        brainGroup.add(fiber);
    });

    /* ---------------------- Частицы-электроны внутри колбы ----------------- */

    const orbitCount = isSmallScreen ? 16 : 26;
    const orbitPositions = new Float32Array(orbitCount * 3);
    const orbitData = [];
    const orbitRandom = createRng(2026);

    for (let i = 0; i < orbitCount; i += 1) {
        const data = {
            radius: 0.68 + orbitRandom() * 0.25,
            phase: orbitRandom() * Math.PI * 2,
            speed: (0.25 + orbitRandom() * 0.45) * (i % 2 === 0 ? 1 : -1),
            y: -0.18 + orbitRandom() * 0.75,
            yAmplitude: 0.04 + orbitRandom() * 0.11
        };
        orbitData.push(data);

        orbitPositions[i * 3] = Math.cos(data.phase) * data.radius;
        orbitPositions[i * 3 + 1] = data.y;
        orbitPositions[i * 3 + 2] = Math.sin(data.phase) * data.radius;
    }

    const orbitGeometry = new THREE.BufferGeometry();
    orbitGeometry.setAttribute('position', new THREE.BufferAttribute(orbitPositions, 3));

    const orbitMaterial = new THREE.PointsMaterial({
        color: 0xbfd4ff,
        size: 0.065,
        map: dotTexture,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true
    });

    const orbitPoints = new THREE.Points(orbitGeometry, orbitMaterial);
    brainGroup.add(orbitPoints);

    /* --------------------------- Свечение вокруг --------------------------- */

    function createGlowTexture() {
        const glowCanvas = document.createElement('canvas');
        glowCanvas.width = 256;
        glowCanvas.height = 256;
        const ctx = glowCanvas.getContext('2d');
        const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);

        gradient.addColorStop(0, 'rgba(210, 228, 255, 0.95)');
        gradient.addColorStop(0.28, 'rgba(125, 165, 255, 0.55)');
        gradient.addColorStop(0.62, 'rgba(77, 124, 255, 0.18)');
        gradient.addColorStop(1, 'rgba(77, 124, 255, 0)');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 256);
        return new THREE.CanvasTexture(glowCanvas);
    }

    const glowTexture = createGlowTexture();

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture,
        color: 0x6f9cff,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    }));
    halo.scale.set(5.3, 5.3, 1);
    halo.position.y = 0.4;
    bulbGroup.add(halo);

    const innerHalo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture,
        color: 0xd7e5ff,
        transparent: true,
        opacity: 0.26,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    }));
    innerHalo.scale.set(2.5, 2.5, 1);
    innerHalo.position.y = 0.42;
    bulbGroup.add(innerHalo);

    /* ----------------------------- Управление ------------------------------ */

    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let targetRotationY = 0;
    let targetRotationX = 0;
    let currentRotationY = 0;
    let currentRotationX = 0;
    let velocityY = 0;
    let velocityX = 0;
    let lastInteraction = performance.now() - 5000;
    let needsRender = true;

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

    function setDraggingClass(isActive) {
        showcaseElement.classList.toggle('is-dragging', isActive);
    }

    function onPointerDown(event) {
        if (event.pointerType === 'mouse' && event.button !== 0) return;

        isDragging = true;
        lastPointerX = event.clientX;
        lastPointerY = event.clientY;
        velocityX = 0;
        velocityY = 0;
        lastInteraction = performance.now();
        needsRender = true;
        setDraggingClass(true);

        if (canvas.setPointerCapture) {
            try {
                canvas.setPointerCapture(event.pointerId);
            } catch (error) {
                /* указатель уже отпущен */
            }
        }
    }

    function onPointerMove(event) {
        if (!isDragging) return;

        const deltaX = event.clientX - lastPointerX;
        const deltaY = event.clientY - lastPointerY;
        lastPointerX = event.clientX;
        lastPointerY = event.clientY;

        targetRotationY += deltaX * 0.008;
        targetRotationX = clamp(targetRotationX + deltaY * 0.006, -0.55, 0.55);
        velocityY = deltaX * 0.008;
        velocityX = deltaY * 0.006;
        lastInteraction = performance.now();
        needsRender = true;
    }

    function endDrag(event) {
        if (!isDragging) return;

        isDragging = false;
        setDraggingClass(false);
        lastInteraction = performance.now();

        if (prefersReducedMotion) {
            velocityX = 0;
            velocityY = 0;
        }

        if (canvas.releasePointerCapture && event.pointerId !== undefined) {
            try {
                canvas.releasePointerCapture(event.pointerId);
            } catch (error) {
                /* указатель уже отпущен */
            }
        }
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    showcaseElement.addEventListener('keydown', (event) => {
        let handled = true;

        switch (event.key) {
            case 'ArrowLeft':
                targetRotationY -= 0.14;
                break;
            case 'ArrowRight':
                targetRotationY += 0.14;
                break;
            case 'ArrowUp':
                targetRotationX = clamp(targetRotationX - 0.08, -0.55, 0.55);
                break;
            case 'ArrowDown':
                targetRotationX = clamp(targetRotationX + 0.08, -0.55, 0.55);
                break;
            case 'Home':
                targetRotationX = 0;
                targetRotationY = 0;
                break;
            default:
                handled = false;
        }

        if (!handled) return;

        event.preventDefault();
        lastInteraction = performance.now();
        needsRender = true;
    });

    /* ------------------------------ Размеры -------------------------------- */

    const FIT_HEIGHT = 4.35;
    const FIT_WIDTH = 2.85;

    function resize() {
        const width = Math.max(1, containerElement.clientWidth);
        const height = Math.max(1, containerElement.clientHeight);

        renderer.setSize(width, height, false);
        camera.aspect = width / height;

        const verticalFov = THREE.MathUtils.degToRad(camera.fov);
        const distanceByHeight = (FIT_HEIGHT / 2) / Math.tan(verticalFov / 2);
        const distanceByWidth = (FIT_WIDTH / 2) / (Math.tan(verticalFov / 2) * camera.aspect);
        const distance = Math.max(distanceByHeight, distanceByWidth) + 0.35;

        camera.position.set(0, 0.14, distance);
        camera.lookAt(0, 0.03, 0);
        camera.updateProjectionMatrix();

        needsRender = true;
    }

    resize();

    if ('ResizeObserver' in window) {
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(containerElement);
    } else {
        window.addEventListener('resize', resize);
    }

    /* ----------------------------- Видимость ------------------------------- */

    let isInView = true;
    let isPageVisible = !document.hidden;

    if ('IntersectionObserver' in window) {
        const visibilityObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                isInView = entry.isIntersecting;
                if (isInView) needsRender = true;
            });
        }, { threshold: 0.01 });

        visibilityObserver.observe(showcaseElement);
    }

    document.addEventListener('visibilitychange', () => {
        isPageVisible = !document.hidden;
        if (isPageVisible) needsRender = true;
    });

    // Поддержка смены системной настройки «меньше движения»
    const onMotionPreferenceChange = (event) => {
        prefersReducedMotion = event.matches;
        needsRender = true;
    };

    if (reduceMotionQuery.addEventListener) {
        reduceMotionQuery.addEventListener('change', onMotionPreferenceChange);
    } else if (reduceMotionQuery.addListener) {
        reduceMotionQuery.addListener(onMotionPreferenceChange);
    }

    /* ------------------------------ Анимация ------------------------------- */

    const clock = new THREE.Clock();
    let elapsed = 0;
    let firstFrame = true;
    let lastRenderTime = 0;

    function animate() {
        requestAnimationFrame(animate);

        if (!isInView || !isPageVisible) return;

        const now = performance.now();
        if (now - lastRenderTime < 15) return;
        lastRenderTime = now;

        const delta = Math.min(clock.getDelta(), 0.05);

        const settled = !isDragging &&
            Math.abs(velocityX) < 0.0003 && Math.abs(velocityY) < 0.0003 &&
            Math.abs(targetRotationX - currentRotationX) < 0.0004 &&
            Math.abs(targetRotationY - currentRotationY) < 0.0004;

        if (prefersReducedMotion && settled && !needsRender && !firstFrame) {
            return;
        }

        elapsed += delta;

        if (!isDragging) {
            targetRotationY += velocityY;
            targetRotationX = clamp(targetRotationX + velocityX, -0.55, 0.55);
            velocityY *= 0.94;
            velocityX *= 0.94;

            if (!prefersReducedMotion && now - lastInteraction > 2400) {
                const sway = Math.sin(elapsed * 0.42) * 0.4;
                targetRotationY += (sway - targetRotationY) * 0.006;
                targetRotationX += (0.04 - targetRotationX) * 0.006;
            }
        }

        currentRotationY += (targetRotationY - currentRotationY) * 0.085;
        currentRotationX += (targetRotationX - currentRotationX) * 0.085;

        bulbGroup.rotation.y = currentRotationY;
        bulbGroup.rotation.x = currentRotationX;

        if (!prefersReducedMotion) {
            bulbGroup.position.y = bulbBaseY + Math.sin(elapsed * 0.85) * 0.035;

            const pulse = Math.sin(elapsed * 2.1);
            innerLight.intensity = 11 + pulse * 2.2;
            brainLight.intensity = 6.5 + pulse * 1.2;
            brainMaterial.emissiveIntensity = 0.32 + pulse * 0.09;
            wrinkleMaterial.emissiveIntensity = 1.3 + pulse * 0.3;
            halo.material.opacity = 0.34 + Math.sin(elapsed * 1.6) * 0.06;
            halo.scale.setScalar(5.3 + Math.sin(elapsed * 1.6) * 0.14);
            innerHalo.material.opacity = 0.25 + pulse * 0.04;

            brainGroup.position.y = brainBaseY + Math.sin(elapsed * 0.9) * 0.018;
            brainGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.14;
            brainGroup.rotation.x = Math.sin(elapsed * 0.3) * 0.035;

            // Электроны, кружащие вокруг мозга внутри колбы
            const positions = orbitGeometry.attributes.position.array;
            for (let i = 0; i < orbitCount; i += 1) {
                const data = orbitData[i];
                const angle = data.phase + elapsed * data.speed;
                positions[i * 3] = Math.cos(angle) * data.radius;
                positions[i * 3 + 1] = data.y + Math.sin(angle * 1.4 + data.phase) * data.yAmplitude;
                positions[i * 3 + 2] = Math.sin(angle) * data.radius;
            }
            orbitGeometry.attributes.position.needsUpdate = true;
        }

        renderer.render(scene, camera);
        needsRender = false;

        if (firstFrame) {
            firstFrame = false;
            showcaseElement.classList.add('bulb-ready');
        }
    }

    animate();

    window.addEventListener('pagehide', () => {
        if (environmentTarget) environmentTarget.dispose();
        glassGeometry.dispose();
        glassMaterial.dispose();
        renderer.dispose();
    }, { once: true });
}
