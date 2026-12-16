(function initAtomBackground() {
    'use strict';

    const canvas = document.getElementById('atomBg');
    if (!canvas) return;

    const context = canvas.getContext('2d', { alpha: true });
    if (!context) return;

    const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = reduceMotionQuery.matches;

    const TAU = Math.PI * 2;
    const FRAME_INTERVAL = 1000 / 24; // 24 кадра в секунду — плавно и экономно
    const COLORS = [
        [120, 146, 231],
        [165, 184, 255],
        [104, 164, 255],
        [139, 123, 240]
    ];

    let width = 0;
    let height = 0;
    let dpr = 1;
    let atoms = [];
    let animationFrame = null;
    let lastFrameTime = 0;
    let lastDrawTime = 0;
    let elapsed = 0;
    let isPageVisible = !document.hidden;

    function random(min, max) {
        return min + Math.random() * (max - min);
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function buildAtoms() {
        const count = clamp(Math.round((width * height) / 170000), 4, 10);
        const scale = clamp(width / 1200, 0.62, 1.05);
        const columns = Math.max(1, Math.ceil(Math.sqrt(count * (width / Math.max(height, 1)))));
        const rows = Math.ceil(count / columns);
        const cellWidth = width / columns;
        const cellHeight = height / rows;

        atoms = [];

        for (let i = 0; i < count; i += 1) {
            const column = i % columns;
            const row = Math.floor(i / columns);
            const color = COLORS[i % COLORS.length];

            atoms.push({
                x: (column + random(0.14, 0.86)) * cellWidth,
                y: (row + random(0.14, 0.86)) * cellHeight,
                size: random(34, 72) * scale,
                rotation: random(0, TAU),
                rotationSpeed: random(-0.055, 0.055),
                phase: random(0, TAU),
                speed: random(0.4, 0.85),
                color,
                alpha: random(0.55, 0.85)
            });
        }
    }

    function resize() {
        width = Math.max(1, window.innerWidth);
        height = Math.max(1, window.innerHeight);
        dpr = Math.min(window.devicePixelRatio || 1, 1.25);

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        context.setTransform(dpr, 0, 0, dpr, 0, 0);
        buildAtoms();

        if (reducedMotion) {
            drawStatic(0);
        }
    }

    function drawElectron(x, y, color, alpha, radius) {
        const [r, g, b] = color;

        context.fillStyle = `rgb(${r}, ${g}, ${b})`;

        // Мягкое свечение вокруг электрона
        context.globalAlpha = alpha * 0.18;
        context.beginPath();
        context.arc(x, y, radius * 3.2, 0, TAU);
        context.fill();

        // Сам электрон
        context.globalAlpha = alpha;
        context.beginPath();
        context.arc(x, y, radius, 0, TAU);
        context.fill();
    }

    function drawAtom(atom) {
        const [r, g, b] = atom.color;
        const size = atom.size;
        const squash = 0.4;

        context.save();
        context.translate(atom.x, atom.y);

        // Ядро атома
        context.fillStyle = `rgb(${r}, ${g}, ${b})`;
        context.globalAlpha = atom.alpha * 0.16;
        context.beginPath();
        context.arc(0, 0, size * 0.19, 0, TAU);
        context.fill();

        context.globalAlpha = atom.alpha * 0.38;
        context.beginPath();
        context.arc(0, 0, size * 0.095, 0, TAU);
        context.fill();

        context.globalAlpha = atom.alpha;
        context.beginPath();
        context.arc(0, 0, Math.max(2, size * 0.045), 0, TAU);
        context.fill();

        // Три эллиптические орбиты
        context.strokeStyle = `rgb(${r}, ${g}, ${b})`;
        context.lineWidth = 1;

        for (let orbit = 0; orbit < 3; orbit += 1) {
            const orbitAngle = atom.rotation + (orbit * Math.PI) / 3;
            const orbitAlpha = atom.alpha * (orbit === 1 ? 0.34 : 0.26);

            context.save();
            context.rotate(orbitAngle);
            context.globalAlpha = orbitAlpha;
            context.beginPath();
            context.ellipse(0, 0, size, size * squash, 0, 0, TAU);
            context.stroke();
            context.restore();

            // Электрон на орбите
            const direction = orbit % 2 === 0 ? 1 : -1;
            const angle = atom.phase + elapsed * atom.speed * direction + orbit * 2.094;
            const localX = Math.cos(angle) * size;
            const localY = Math.sin(angle) * size * squash;
            const cos = Math.cos(orbitAngle);
            const sin = Math.sin(orbitAngle);

            const electronX = localX * cos - localY * sin;
            const electronY = localX * sin + localY * cos;

            drawElectron(electronX, electronY, atom.color, atom.alpha, Math.max(1.7, size * 0.036));
        }

        context.restore();
    }

    function drawStatic(time) {
        context.clearRect(0, 0, width, height);
        context.globalAlpha = 1;

        const savedElapsed = elapsed;
        elapsed = time;
        atoms.forEach(drawAtom);
        elapsed = savedElapsed;

        context.globalAlpha = 1;
    }

    function loop(timestamp) {
        animationFrame = requestAnimationFrame(loop);

        if (!isPageVisible || reducedMotion) return;
        if (timestamp - lastFrameTime < FRAME_INTERVAL) return;

        const delta = Math.min((timestamp - (lastDrawTime || timestamp)) / 1000, 0.05);
        lastFrameTime = timestamp;
        lastDrawTime = timestamp;
        elapsed += delta;

        drawAtomsAnimated(delta);
    }

    function drawAtomsAnimated(delta) {
        context.clearRect(0, 0, width, height);
        context.globalAlpha = 1;

        atoms.forEach((atom) => {
            atom.rotation += atom.rotationSpeed * delta;
            drawAtom(atom);
        });

        context.globalAlpha = 1;
    }

    function start() {
        stop();
        canvas.classList.add('is-ready');

        if (reducedMotion) {
            drawStatic(elapsed);
            return;
        }

        lastFrameTime = 0;
        lastDrawTime = 0;
        animationFrame = requestAnimationFrame(loop);
    }

    function stop() {
        if (animationFrame !== null) {
            cancelAnimationFrame(animationFrame);
            animationFrame = null;
        }
    }

    document.addEventListener('visibilitychange', () => {
        isPageVisible = !document.hidden;

        if (isPageVisible) {
            start();
        } else {
            stop();
        }
    });

    const onMotionPreferenceChange = (event) => {
        reducedMotion = event.matches;
        start();
    };

    if (reduceMotionQuery.addEventListener) {
        reduceMotionQuery.addEventListener('change', onMotionPreferenceChange);
    } else if (reduceMotionQuery.addListener) {
        reduceMotionQuery.addListener(onMotionPreferenceChange);
    }

    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            resize();
            if (reducedMotion) drawStatic(elapsed);
        }, 150);
    });

    resize();
    start();
})();
