(function () {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const $ = (selector, scope = document) => scope.querySelector(selector);
    const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

    const portfolioData = [
        {
            title: 'Интернет-магазин «Строп-Сибирь»',
            desc: 'Высоконагруженный e-commerce с фильтрами.',
            icon: './image/project/strop.png',
            link: 'https://xn----btbub0agfgbeg3k.xn--p1ai/',
            tag: 'E-commerce'
        },
        {
            title: 'Сайт «Автопрокат-42»',
            desc: 'Аренда автомобилей.',
            icon: './image/project/autopr.png',
            link: 'https://xn--42-6kcaj2c1aaiktg.xn--p1ai/',
            tag: 'Аренда автомобилей'
        },
        {
            title: 'Сайт «БТИ-19»',
            desc: 'Официальный сайт для ГУП РХ УТИ.',
            icon: './image/project/bti19.png',
            link: 'https://bti19.ru/',
            tag: 'Госучреждение'
        },
        {
            title: 'Сайт сервис-центра «Админ»',
            desc: 'Официальный сайт для сервис-центра «Админ».',
            icon: './image/project/admin-center.png',
            link: 'https://scadmin.ru/',
            tag: 'Сервисный центр'
        },
        {
            title: 'Сайт «Сибиряк»',
            desc: 'Официальный сайт для МБУ ДО СШ «Сибиряк».',
            icon: './image/project/Sibir.png',
            link: 'https://sibiryak19.ru/',
            tag: 'Спортивная школа'
        },
        {
            title: 'Сайт «Колосок»',
            desc: 'Официальный сайт для детского сада «Колосок».',
            icon: './image/project/Colosok.png',
            link: 'https://dou.dskolosok.ru/',
            tag: 'Детский сад'
        },
        {
            title: 'Сайт «Рябинка»',
            desc: 'Официальный сайт для детского сада «Рябинка».',
            icon: './image/project/Ribinka.png',
            link: 'https://dsryabinka.ru/',
            tag: 'Детский сад'
        },
        {
            title: 'Сайт клиники «Титова»',
            desc: 'Официальный сайт для медицинской клиники.',
            icon: './image/project/Medic-Titov.png',
            link: 'https://xn----7sbbh1aaclchxr4cb.xn--p1ai/',
            tag: 'Медицинская клиника'
        },
        {
            title: 'Сайт «Радиодетали19»',
            desc: 'Официальный сайт для компании по скупки радиодеталей.',
            icon: './image/project/radiodetali19.png',
            link: 'https://www.radiodetali19.ru/',
            tag: 'Скупка радиодеталей'
        },
    ];

    function initNavigation() {
        const burger = document.getElementById('burgerMenu');
        const nav = document.getElementById('navLinks');
        const overlay = document.getElementById('navOverlay');

        if (!nav) return;

        function setMenuOpen(isOpen) {
            nav.classList.toggle('show', isOpen);
            if (overlay) overlay.classList.toggle('show', isOpen);
            document.body.classList.toggle('nav-open', isOpen);

            if (burger) {
                burger.setAttribute('aria-expanded', String(isOpen));
                burger.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');

                const icon = burger.querySelector('i');
                if (icon) icon.className = isOpen ? 'fas fa-times' : 'fas fa-bars';
            }
        }

        if (burger) {
            burger.addEventListener('click', (event) => {
                event.stopPropagation();
                setMenuOpen(!nav.classList.contains('show'));
            });
        }

        if (overlay) {
            overlay.addEventListener('click', () => setMenuOpen(false));
        }

        nav.addEventListener('click', (event) => {
            if (event.target.closest('a')) setMenuOpen(false);
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') setMenuOpen(false);
        });

        const desktopQuery = window.matchMedia('(min-width: 1200px)');
        const closeOnDesktop = (event) => {
            if (event.matches) setMenuOpen(false);
        };

        if (desktopQuery.addEventListener) {
            desktopQuery.addEventListener('change', closeOnDesktop);
        } else if (desktopQuery.addListener) {
            desktopQuery.addListener(closeOnDesktop);
        }

        setMenuOpen(false);
    }

    function initActiveNavigation() {
        const links = $$('.nav-link[href^="#"]');
        if (!links.length) return;

        const sectionMap = new Map();

        links.forEach((link) => {
            const id = link.getAttribute('href').slice(1);
            const section = document.getElementById(id);
            if (!section) return;

            if (!sectionMap.has(section)) sectionMap.set(section, []);
            sectionMap.get(section).push(link);
        });

        const sections = Array.from(sectionMap.keys());
        if (!sections.length) return;

        let ticking = false;

        function updateActiveLink() {
            ticking = false;

            const offset = window.scrollY + 140;
            let currentSection = sections[0];

            sections.forEach((section) => {
                const top = section.getBoundingClientRect().top + window.scrollY;
                if (top <= offset) currentSection = section;
            });

            // Если страница прокручена до самого низа — подсвечиваем последний раздел
            const documentHeight = document.documentElement.scrollHeight;
            if (window.scrollY + window.innerHeight >= documentHeight - 4) {
                currentSection = sections[sections.length - 1];
            }

            links.forEach((link) => {
                const isActive = sectionMap.get(currentSection)?.includes(link);
                link.classList.toggle('active', Boolean(isActive));
                if (isActive) {
                    link.setAttribute('aria-current', 'true');
                } else {
                    link.removeAttribute('aria-current');
                }
            });
        }

        function requestUpdate() {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(updateActiveLink);
        }

        window.addEventListener('scroll', requestUpdate, { passive: true });
        window.addEventListener('resize', requestUpdate);
        updateActiveLink();
    }

    function initSmoothScroll() {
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
    }

    function observeReveals() {
        const elements = $$('.reveal');
        if (!elements.length) return;

        if (!('IntersectionObserver' in window)) {
            elements.forEach((element) => element.classList.add('active'));
            return;
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.12,
            rootMargin: '0px 0px -8% 0px'
        });

        elements.forEach((element) => observer.observe(element));

        // Страховка для блоков, которые уже видны на первом экране
        requestAnimationFrame(() => {
            elements.forEach((element) => {
                const rect = element.getBoundingClientRect();
                if (rect.top < window.innerHeight - 40) element.classList.add('active');
            });
        });
    }

    function initTechTabs() {
        const tabs = $$('.tab-btn');
        const panels = $$('.tab-content');

        if (!tabs.length || !panels.length) return;

        function activateTab(tab) {
            const targetId = tab.dataset.tab;

            tabs.forEach((button) => {
                const isActive = button === tab;
                button.classList.toggle('active', isActive);
                button.setAttribute('aria-selected', String(isActive));
                button.setAttribute('tabindex', isActive ? '0' : '-1');
            });

            panels.forEach((panel) => {
                const isActive = panel.id === targetId;
                panel.classList.toggle('active', isActive);
                panel.setAttribute('aria-hidden', String(!isActive));
            });
        }

        tabs.forEach((tab, index) => {
            tab.addEventListener('click', () => activateTab(tab));

            tab.addEventListener('keydown', (event) => {
                let nextIndex = null;

                if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                    nextIndex = (index + 1) % tabs.length;
                } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
                    nextIndex = (index - 1 + tabs.length) % tabs.length;
                } else if (event.key === 'Home') {
                    nextIndex = 0;
                } else if (event.key === 'End') {
                    nextIndex = tabs.length - 1;
                }

                if (nextIndex === null) return;

                event.preventDefault();
                activateTab(tabs[nextIndex]);
                tabs[nextIndex].focus();
            });
        });

        activateTab(tabs.find((tab) => tab.classList.contains('active')) || tabs[0]);
    }

    function renderPortfolio() {
        const grid = document.getElementById('portfolioGrid');
        if (!grid) return;

        grid.innerHTML = portfolioData.map((project, index) => `
            <article class="portfolio-item reveal" style="--i: ${index}">
                <a class="portfolio-preview" href="${project.link}" target="_blank" rel="noopener noreferrer"
                    aria-label="Открыть сайт «${project.title}» в новой вкладке">
                    <div class="portfolio-browser">
                        <span class="portfolio-dots" aria-hidden="true"><i></i><i></i><i></i></span>
                        <span class="portfolio-tag">${project.tag}</span>
                        <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i>
                    </div>
                    <div class="portfolio-img">
                        <img src="${project.icon}" alt="Сайт «${project.title}»" loading="lazy" decoding="async" width="640" height="360">
                        <span class="portfolio-hover"><span>Открыть сайт <i class="fas fa-arrow-right" aria-hidden="true"></i></span></span>
                    </div>
                </a>
                <div class="portfolio-info">
                    <h3>${project.title}</h3>
                    <p>${project.desc}</p>
                    <div class="portfolio-footer">
                        <a href="${project.link}" target="_blank" rel="noopener noreferrer" class="project-link">
                            Посмотреть проект <i class="fas fa-arrow-right" aria-hidden="true"></i>
                        </a>
                    </div>
                </div>
            </article>
        `).join('');
    }

    function initContactForm() {
        const form = document.getElementById('contactForm');
        if (!form) return;

        const formMessage = document.getElementById('formMessage');
        const submitButton = document.getElementById('submitBtn');
        const consentCheckbox = document.getElementById('privacyConsent');

        function showMessage(text, isError = false) {
            if (!formMessage) return;

            formMessage.textContent = text;
            formMessage.classList.toggle('is-error', isError);
            formMessage.classList.toggle('is-success', !isError);
            formMessage.setAttribute('role', 'status');
        }

        function setLoading(isLoading) {
            if (!submitButton) return;

            submitButton.disabled = isLoading;
            submitButton.classList.toggle('is-loading', isLoading);
            submitButton.innerHTML = isLoading
                ? 'Отправляем... <i class="fas fa-spinner fa-pulse" aria-hidden="true"></i>'
                : 'Отправить запрос <i class="fas fa-paper-plane" aria-hidden="true"></i>';
        }

        form.addEventListener('submit', async (event) => {
            event.preventDefault();

            const name = form.querySelector('#userName')?.value.trim() || '';
            const email = form.querySelector('#userEmail')?.value.trim() || '';
            const message = form.querySelector('#userMessage')?.value.trim() || '';
            const consentGiven = Boolean(consentCheckbox?.checked);

            if (!name) {
                showMessage('Пожалуйста, укажите ваше имя.', true);
                form.querySelector('#userName')?.focus();
                return;
            }

            if (name.length < 2) {
                showMessage('Имя должно содержать хотя бы 2 символа.', true);
                form.querySelector('#userName')?.focus();
                return;
            }

            const emailPattern = /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/;
            if (!emailPattern.test(email)) {
                showMessage('Пожалуйста, введите корректный e-mail.', true);
                form.querySelector('#userEmail')?.focus();
                return;
            }

            if (message.length < 10) {
                showMessage('Опишите задачу подробнее — хотя бы 10 символов.', true);
                form.querySelector('#userMessage')?.focus();
                return;
            }

            if (!consentGiven) {
                showMessage('Дайте согласие на обработку персональных данных.', true);
                consentCheckbox?.focus();
                return;
            }

            setLoading(true);
            showMessage('');

            try {
                const payload = new URLSearchParams({
                    name,
                    email,
                    message,
                    consent: 'yes'
                });

                const response = await fetch('sendmail.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
                    },
                    body: payload.toString()
                });

                const result = await response.json();

                if (response.ok && result.success) {
                    showMessage('Спасибо! Сообщение отправлено — мы свяжемся с вами в ближайшее время.');
                    form.reset();
                } else {
                    showMessage(result.message || 'Не удалось отправить сообщение. Попробуйте ещё раз.', true);
                }
            } catch (error) {
                console.error('Ошибка отправки формы:', error);
                showMessage('Ошибка соединения. Напишите нам на e@digital19.ru или позвоните по телефону +7 (3902) 24-81-58.', true);
            } finally {
                setLoading(false);
            }
        });
    }


    function initScrollProgress() {
        const bar = document.getElementById('scrollProgress');
        if (!bar) return;

        let ticking = false;

        function update() {
            ticking = false;
            const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
            const progress = scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;
            bar.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
        }

        function requestUpdate() {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(update);
        }

        window.addEventListener('scroll', requestUpdate, { passive: true });
        window.addEventListener('resize', requestUpdate);
        update();
    }


    function initBackToTop() {
        const button = document.getElementById('backToTop');
        if (!button) return;

        let ticking = false;

        function update() {
            ticking = false;
            button.classList.toggle('show', window.scrollY > 600);
        }

        function requestUpdate() {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(update);
        }

        window.addEventListener('scroll', requestUpdate, { passive: true });
        update();

        button.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: prefersReducedMotion ? 'auto' : 'smooth'
            });
        });
    }


    function initCursorGlow() {
        const glow = document.getElementById('cursorGlow');
        if (!glow || !window.matchMedia('(pointer: fine)').matches) return;

        document.addEventListener('pointermove', (event) => {
            glow.style.transform = `translate3d(calc(${event.clientX}px - 50%), calc(${event.clientY}px - 50%), 0)`;
            glow.classList.add('is-visible');
        }, { passive: true });

        document.addEventListener('pointerleave', () => {
            glow.classList.remove('is-visible');
        });
    }


    function initTechAnimations() {
        $$('.tech-grid').forEach((grid) => {
            Array.from(grid.querySelectorAll('.tech-item')).forEach((item, index) => {
                item.style.setProperty('--tech-index', index);
            });
        });
    }


    function initCopyButtons() {
        const buttons = $$('[data-copy-target]');
        if (!buttons.length) return;

        buttons.forEach((button) => {
            button.addEventListener('click', async () => {
                const target = document.querySelector(button.dataset.copyTarget);
                if (!target) return;

                const text = target.textContent.replace(/\n{3,}/g, '\n\n').trim();
                let copied = false;

                try {
                    if (navigator.clipboard && window.isSecureContext) {
                        await navigator.clipboard.writeText(text);
                        copied = true;
                    }
                } catch (error) {
                    copied = false;
                }

                if (!copied) {
                    const textarea = document.createElement('textarea');
                    textarea.value = text;
                    textarea.setAttribute('readonly', '');
                    textarea.style.position = 'fixed';
                    textarea.style.opacity = '0';
                    document.body.appendChild(textarea);
                    textarea.select();

                    try {
                        copied = document.execCommand('copy');
                    } catch (error) {
                        copied = false;
                    }

                    textarea.remove();
                }

                if (!copied) {
                    button.classList.add('is-error');
                    return;
                }

                if (!button.dataset.originalLabel) {
                    button.dataset.originalLabel = button.innerHTML;
                }

                button.classList.remove('is-error');
                button.classList.add('is-copied');
                button.innerHTML = '<i class="fas fa-check" aria-hidden="true"></i> Скопировано';

                setTimeout(() => {
                    button.classList.remove('is-copied');
                    button.innerHTML = button.dataset.originalLabel;
                }, 2000);
            });
        });
    }

    function syncHeaderOffset() {
        const header = document.querySelector('header');
        if (!header) return;

        const offset = Math.round(header.getBoundingClientRect().height) + 16;
        document.documentElement.style.setProperty('--header-offset', `${offset}px`);
    }

    function boot() {
        syncHeaderOffset();
        initNavigation();
        initActiveNavigation();
        initSmoothScroll();
        initTechAnimations();
        initTechTabs();
        renderPortfolio();
        observeReveals();
        initContactForm();
        initScrollProgress();
        initBackToTop();
        initCursorGlow();
        initCopyButtons();

        window.addEventListener('resize', syncHeaderOffset);
        window.addEventListener('load', syncHeaderOffset);
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(syncHeaderOffset);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
