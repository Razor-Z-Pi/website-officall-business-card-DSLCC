(function initPartnersCarousel() {
    function start() {
        const carouselElement = document.getElementById('partnersCarousel');
        if (!carouselElement || typeof bootstrap === 'undefined') return;

        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const carousel = new bootstrap.Carousel(carouselElement, {
            interval: prefersReducedMotion ? false : 4500,
            ride: prefersReducedMotion ? false : 'carousel',
            pause: 'hover',
            touch: true,
            wrap: true
        });

        // Останавливаем прокрутку, когда клавиатурный фокус находится внутри карусели
        carouselElement.addEventListener('focusin', () => carousel.pause());
        carouselElement.addEventListener('focusout', () => {
            if (!prefersReducedMotion) carousel.cycle();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
