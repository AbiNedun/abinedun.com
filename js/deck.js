document.addEventListener('DOMContentLoaded', () => {
    const deck = document.getElementById('deck');
    if (!deck) return;

    const TOTAL = 61;
    const pad = (n) => String(n).padStart(2, '0');
    const slideSrc = (n) => `images/rear-wing-presentation/slide-${pad(n)}.jpg`;
    const thumbSrc = (n) => `images/rear-wing-presentation/thumbs/slide-${pad(n)}.jpg`;

    const image = document.getElementById('deck-image');
    const prevBtn = document.getElementById('deck-prev');
    const nextBtn = document.getElementById('deck-next');
    const currentEl = document.getElementById('deck-current');
    const totalEl = document.getElementById('deck-total');
    const progressEl = document.getElementById('deck-progress');
    const thumbsEl = document.getElementById('deck-thumbs');

    let index = 1;

    // Build the thumbnail rail
    const thumbs = [];
    for (let i = 1; i <= TOTAL; i++) {
        const btn = document.createElement('button');
        btn.className = 'deck-thumb';
        btn.type = 'button';
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-label', `Go to slide ${i}`);

        const img = document.createElement('img');
        img.src = thumbSrc(i);
        img.alt = `Slide ${i} thumbnail`;
        img.loading = 'lazy';

        const num = document.createElement('span');
        num.className = 'deck-thumb-num';
        num.textContent = i;

        btn.appendChild(img);
        btn.appendChild(num);
        btn.addEventListener('click', () => show(i));

        thumbsEl.appendChild(btn);
        thumbs.push(btn);
    }

    totalEl.textContent = TOTAL;

    // Preload neighbours so stepping through feels instant
    function preload(n) {
        [n - 1, n + 1].forEach((i) => {
            if (i >= 1 && i <= TOTAL) new Image().src = slideSrc(i);
        });
    }

    function show(n, opts = {}) {
        const { updateHash = true, smooth = true } = opts;
        index = Math.min(Math.max(n, 1), TOTAL);

        const target = index;
        image.classList.add('is-swapping');
        const next = new Image();
        let swapped = false;
        const swap = () => {
            // A newer click may have landed while this image was loading
            if (swapped || target !== index) return;
            swapped = true;
            image.src = next.src;
            image.alt = `Slide ${target} of ${TOTAL}`;
            image.classList.remove('is-swapping');
        };
        next.onload = swap;
        next.src = slideSrc(index);
        // Cached images can already be complete before onload is attached
        if (next.complete) swap();

        currentEl.textContent = index;
        progressEl.style.width = `${(index / TOTAL) * 100}%`;

        prevBtn.disabled = index === 1;
        nextBtn.disabled = index === TOTAL;

        thumbs.forEach((t, i) => {
            const active = i + 1 === index;
            t.classList.toggle('is-active', active);
            t.setAttribute('aria-selected', active ? 'true' : 'false');
        });

        // Keep the active thumbnail in view without yanking the page around
        const active = thumbs[index - 1];
        const railLeft = thumbsEl.scrollLeft;
        const railRight = railLeft + thumbsEl.clientWidth;
        if (active.offsetLeft < railLeft || active.offsetLeft + active.offsetWidth > railRight) {
            thumbsEl.scrollTo({
                left: active.offsetLeft - (thumbsEl.clientWidth - active.offsetWidth) / 2,
                behavior: smooth ? 'smooth' : 'auto'
            });
        }

        if (updateHash) history.replaceState(null, '', `#slide-${index}`);
        preload(index);
    }

    prevBtn.addEventListener('click', () => show(index - 1));
    nextBtn.addEventListener('click', () => show(index + 1));

    document.addEventListener('keydown', (e) => {
        if (e.target.matches('input, textarea')) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
        if (e.key === 'Home') { e.preventDefault(); show(1); }
        if (e.key === 'End') { e.preventDefault(); show(TOTAL); }
    });

    // Swipe on touch devices
    let touchX = null;
    const stage = deck.querySelector('.deck-stage');
    stage.addEventListener('touchstart', (e) => { touchX = e.changedTouches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', (e) => {
        if (touchX === null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 45) show(dx < 0 ? index + 1 : index - 1);
        touchX = null;
    }, { passive: true });

    // Deep link support: #slide-7
    const fromHash = parseInt((location.hash.match(/^#slide-(\d+)$/) || [])[1], 10);
    show(Number.isInteger(fromHash) ? fromHash : 1, { updateHash: false, smooth: false });
});
