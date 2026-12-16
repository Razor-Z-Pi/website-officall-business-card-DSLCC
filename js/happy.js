(function initLogoEasterEgg() {
    const trigger = document.getElementById('trigger');
    const object = document.getElementById('object');

    if (!trigger || !object) return;

    let timeoutId;

    trigger.addEventListener('mouseenter', () => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
            object.classList.add('show');
        }, 100);
    });

    trigger.addEventListener('mouseleave', () => {
        clearTimeout(timeoutId);
        object.classList.remove('show');
    });
})();
