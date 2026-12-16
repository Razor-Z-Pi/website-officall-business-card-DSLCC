(function initNeuralBackground() {
    'use strict';

    const canvas = document.getElementById('neuralBg');
    if (!canvas) return;

    const context = canvas.getContext('2d', { alpha: true });
    if (!context) return;

    const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointerQuery = window.matchMedia('(pointer: fine)');
    let reduceMotion = reduceMotionQuery.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let nodes = [];
    let animationFrame = null;
    let lastFrameTime = 0;
    let isPageVisible = !document.hidden;

    const pointer = { x: -9999, y: -9999, active: false };
    const FRAME_INTERVAL = 1000 / 30;
    const LINK_DISTANCE = 150;
    const POINTER_DISTANCE = 190;

    function random(min, max) {
        return min + Math.random() * (max - min);
    }

    function buildNodes() {
        const area = width * height;
        const targetCount = Math.round(area / 24000);
        const count = Math.max(24, Math.min(86, targetCount));
        const columns = Math.max(1, Math.round(Math.sqrt(count * (width / Math.max(height, 1)))));
        const rows = Math.ceil(count / columns);
        const cellWidth = width / columns;
        const cellHeight = height / rows;

        nodes = [];

        for (let i = 0; i < count; i += 1) {
            const column = i % columns;
            const row = Math.floor(i / columns);

            nodes.push({
                x: (column + random(0.15, 0.85)) * cellWidth,
                y: (row + random(0.15, 0.85)) * cellHeight,
                vx: random(-0.16, 0.16),
                vy: random(-0.12, 0.12),
                radius: random(1.1, 2.3),
                phase: random(0, Math.PI * 2),
                speed: random(0.6, 1.4)
            });
        }
    }

    function resize() {
        width = Math.max(1, window.innerWidth);
        height = Math.max(1, window.innerHeight);
        dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        context.setTransform(dpr, 0, 0, dpr, 0, 0);
        buildNodes();

        if (reduceMotion) {
            drawFrame(0, true);
        }
    }

    function updateNodes(delta) {
        const time = performance.now() * 0.001;

        nodes.forEach((node) => {
            node.x += node.vx * delta;
            node.y += node.vy * delta;

            if (node.x < -20) node.x = width + 20;
            if (node.x > width + 20) node.x = -20;
            if (node.y < -20) node.y = height + 20;
            if (node.y > height + 20) node.y = -20;

            node.pulse = 0.55 + Math.sin(time * node.speed + node.phase) * 0.45;
        });
    }

    function drawFrame(delta, still) {
        context.clearRect(0, 0, width, height);

        if (!still) updateNodes(delta);

        // Связи между нейронами
        context.lineWidth = 1;
        context.strokeStyle = '#7892e7';

        for (let i = 0; i < nodes.length; i += 1) {
            const a = nodes[i];

            for (let j = i + 1; j < nodes.length; j += 1) {
                const b = nodes[j];
                const dx = a.x - b.x;
                const dy = a.y - b.y;
                const distanceSquared = dx * dx + dy * dy;

                if (distanceSquared > LINK_DISTANCE * LINK_DISTANCE) continue;

                const distance = Math.sqrt(distanceSquared);
                const strength = 1 - distance / LINK_DISTANCE;
                const pulse = still ? 0.5 : (a.pulse + b.pulse) * 0.5;

                context.globalAlpha = strength * 0.2 * pulse;
                context.beginPath();
                context.moveTo(a.x, a.y);
                context.lineTo(b.x, b.y);
                context.stroke();
            }

            // Реакция на курсор
            if (pointer.active && finePointerQuery.matches) {
                const dx = a.x - pointer.x;
                const dy = a.y - pointer.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < POINTER_DISTANCE) {
                    const strength = 1 - distance / POINTER_DISTANCE;
                    context.globalAlpha = strength * 0.42;
                    context.beginPath();
                    context.moveTo(a.x, a.y);
                    context.lineTo(pointer.x, pointer.y);
                    context.stroke();
                }
            }
        }

        // Сами нейроны
        context.fillStyle = '#c3d2ff';

        nodes.forEach((node) => {
            const pulse = still ? 0.6 : node.pulse;
            let brightness = 0.32 + pulse * 0.45;

            if (pointer.active && finePointerQuery.matches) {
                const dx = node.x - pointer.x;
                const dy = node.y - pointer.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < POINTER_DISTANCE) {
                    brightness += (1 - distance / POINTER_DISTANCE) * 0.45;
                }
            }

            context.globalAlpha = Math.min(1, brightness);
            context.beginPath();
            context.arc(node.x, node.y, node.radius * (0.85 + pulse * 0.3), 0, Math.PI * 2);
            context.fill();
        });

        // Мягкое свечение вокруг курсора
        if (pointer.active && finePointerQuery.matches) {
            const gradient = context.createRadialGradient(
                pointer.x, pointer.y, 0,
                pointer.x, pointer.y, 130
            );
            gradient.addColorStop(0, 'rgba(122, 162, 255, 0.10)');
            gradient.addColorStop(1, 'rgba(122, 162, 255, 0)');

            context.globalAlpha = 1;
            context.fillStyle = gradient;
            context.beginPath();
            context.arc(pointer.x, pointer.y, 130, 0, Math.PI * 2);
            context.fill();
        }

        context.globalAlpha = 1;
    }

    function loop(timestamp) {
        animationFrame = requestAnimationFrame(loop);

        if (!isPageVisible) return;

        const delta = Math.min((timestamp - lastFrameTime) / 16.67, 2.2);

        if (lastFrameTime && timestamp - lastFrameTime < FRAME_INTERVAL) return;

        lastFrameTime = timestamp;
        drawFrame(delta, false);
    }

    function start() {
        stop();
        canvas.classList.add('is-ready');

        if (reduceMotion) {
            drawFrame(0, true);
            return;
        }

        lastFrameTime = 0;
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

    if (finePointerQuery.matches) {
        window.addEventListener('pointermove', (event) => {
            pointer.x = event.clientX;
            pointer.y = event.clientY;
            pointer.active = true;
        }, { passive: true });

        window.addEventListener('pointerleave', () => {
            pointer.active = false;
        });
    }

    const onMotionPreferenceChange = (event) => {
        reduceMotion = event.matches;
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
            if (reduceMotion) drawFrame(0, true);
        }, 150);
    });

    resize();
    start();
})();
