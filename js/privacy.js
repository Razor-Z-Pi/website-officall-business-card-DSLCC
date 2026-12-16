(function initPrivacyPage() {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const $ = (selector, scope = document) => scope.querySelector(selector);
    const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

    function syncHeaderOffset() {
        const header = document.querySelector('header');
        if (!header) return;

        const offset = Math.round(header.getBoundingClientRect().height) + 16;
        document.documentElement.style.setProperty('--header-offset', `${offset}px`);
    }

    syncHeaderOffset();
    window.addEventListener('resize', syncHeaderOffset);
    window.addEventListener('load', syncHeaderOffset);
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(syncHeaderOffset);
    }

    /* ------------------------------- Reveal -------------------------------- */

    const revealElements = $$('.reveal');

    if ('IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });

        revealElements.forEach((element) => revealObserver.observe(element));
    } else {
        revealElements.forEach((element) => element.classList.add('active'));
    }

    requestAnimationFrame(() => {
        revealElements.forEach((element) => {
            if (element.getBoundingClientRect().top < window.innerHeight - 40) {
                element.classList.add('active');
            }
        });
    });

    const tocLinks = $$('.privacy-toc a[href^="#"]');

    if (tocLinks.length) {
        const targets = tocLinks
            .map((link) => {
                const id = link.getAttribute('href').slice(1);
                const target = document.getElementById(id);
                return target ? { link, target } : null;
            })
            .filter(Boolean);

        if (targets.length) {
            let ticking = false;

            const updateActive = () => {
                ticking = false;

                const offset = window.scrollY + 150;
                let current = targets[0];

                targets.forEach((item) => {
                    const top = item.target.getBoundingClientRect().top + window.scrollY;
                    if (top <= offset) current = item;
                });

                targets.forEach((item) => {
                    item.link.classList.toggle('active', item === current);
                });
            };

            const requestUpdate = () => {
                if (ticking) return;
                ticking = true;
                requestAnimationFrame(updateActive);
            };

            window.addEventListener('scroll', requestUpdate, { passive: true });
            window.addEventListener('resize', requestUpdate);
            updateActive();
        }
    }

    document.addEventListener('click', (event) => {
        const anchor = event.target.closest('a[href^="#"]');
        if (!anchor) return;

        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;

        const target = document.getElementById(href.slice(1));
        if (!target) return;

        event.preventDefault();

        target.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'start'
        });

        const revealTarget = target.classList.contains('reveal') ? target : target.closest('.reveal');
        if (revealTarget) revealTarget.classList.add('active');

        if (history.replaceState) history.replaceState(null, '', href);
    });

    const backToTop = document.getElementById('backToTop');

    if (backToTop) {
        let ticking = false;

        const update = () => {
            ticking = false;
            backToTop.classList.toggle('show', window.scrollY > 600);
        };

        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(update);
        }, { passive: true });

        backToTop.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: prefersReducedMotion ? 'auto' : 'smooth'
            });
        });
    }
})();
