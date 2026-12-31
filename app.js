// DevWriter — comportamento partilhado por todas as páginas (sem dependências)

// URLs limpos: esconde .html na barra de endereço; em file:// acrescenta-o aos links
(function () {
    if (location.protocol.startsWith('http')) {
        const path = location.pathname;
        if (path.endsWith('.html') || path.endsWith('/index')) {
            const clean = path.replace(/\.html$/, '').replace(/\/index$/, '/');
            history.replaceState(null, '', clean + location.search + location.hash);
        }
    } else if (location.protocol === 'file:') {
        document.querySelectorAll('a[href]').forEach((a) => {
            const href = a.getAttribute('href');
            if (/^(https?:|#|mailto:)/.test(href) || href.includes('.html')) return;
            const [page, hash] = href.split('#');
            a.setAttribute('href', (page === './' ? 'index.html' : page + '.html') + (hash ? '#' + hash : ''));
        });
    }
})();

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* modo privado */ } };

// ---------- cor dinâmica e tema ----------
const HUES = [215, 155, 45, 300];
const swatches = document.querySelectorAll('.sw');
const currentHue = () => Number(root.dataset.hue || HUES[0]);
function setHue(h) {
    root.dataset.hue = h;
    root.style.setProperty('--h', h);
    save('hue', h);
    swatches.forEach((s) => s.setAttribute('aria-pressed', String(Number(s.dataset.hue) === h)));
}
swatches.forEach((s) => {
    s.setAttribute('aria-pressed', String(Number(s.dataset.hue) === currentHue()));
    s.addEventListener('click', () => setHue(Number(s.dataset.hue)));
});
document.getElementById('hueBtn').addEventListener('click', () => {
    setHue(HUES[(HUES.indexOf(currentHue()) + 1) % HUES.length]);
});
document.getElementById('themeBtn').addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    const apply = () => { root.dataset.theme = next; save('theme', next); };
    if (document.startViewTransition && !calm) document.startViewTransition(apply); else apply();
});

// ---------- ripple ----------
if (!calm) document.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('.btn');
    if (!btn) return;
    const box = btn.getBoundingClientRect();
    const r = document.createElement('span');
    r.className = 'ripple';
    r.style.left = e.clientX - box.left + 'px';
    r.style.top = e.clientY - box.top + 'px';
    r.addEventListener('animationend', () => r.remove());
    btn.append(r);
});

// ---------- hero: Compose ao vivo ----------
const demo = document.querySelector('.demo');
if (demo && !calm) {
    let at = 500;
    const shown = {};
    demo.querySelectorAll('.ln').forEach((ln) => {
        const text = ln.firstElementChild;
        const chars = Math.max(text.textContent.length, 1);
        text.style.setProperty('--c', chars);
        text.style.setProperty('--at', at);
        at += chars * 17 + 60;
        if (ln.dataset.n) shown[ln.dataset.n] = at;
    });
    demo.querySelectorAll('.ui').forEach((el) => el.style.setProperty('--at', shown[el.dataset.n]));
    const play = () => {
        demo.classList.remove('run', 'wait');
        void demo.offsetWidth;
        demo.classList.add('run');
    };
    demo.classList.add('wait');
    new IntersectionObserver((entries, io) => {
        if (entries.some((e) => e.isIntersecting)) { io.disconnect(); play(); }
    }, { threshold: 0.1 }).observe(demo);
    demo.querySelector('.replay').addEventListener('click', play);
} else if (demo) {
    demo.querySelector('.replay').hidden = true;
}

// letras do nome engordam/emagrecem conforme a distância ao ponteiro
const nameEl = document.querySelector('.name');
if (nameEl && !calm && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const chars = [...nameEl.querySelectorAll('.ch')];
    let x = 0, queued = false;
    const paint = () => {
        queued = false;
        // lê tudo antes de escrever, para não forçar vários layouts
        const mids = chars.map((c) => { const b = c.getBoundingClientRect(); return b.left + b.width / 2; });
        chars.forEach((c, i) => {
            const near = Math.max(0, 1 - Math.abs(x - mids[i]) / 260);
            c.style.setProperty('--w', Math.round(780 - near * 480));
            c.style.setProperty('--wd', Math.round(118 - near * 38));
        });
    };
    nameEl.addEventListener('pointermove', (e) => {
        x = e.clientX;
        if (!queued) { queued = true; requestAnimationFrame(paint); }
    });
    nameEl.addEventListener('pointerleave', () => { x = -9999; requestAnimationFrame(paint); });
}

// ---------- demos que arrancam ao entrar no ecrã ----------
const live = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('on'); live.unobserve(e.target); }
}), { threshold: 0.3 });
document.querySelectorAll('.live').forEach((el) => live.observe(el));

// ---------- hora em Luanda ----------
const clocks = document.querySelectorAll('[data-clock]');
if (clocks.length) {
    const fmt = new Intl.DateTimeFormat('pt', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Luanda' });
    const tick = () => clocks.forEach((c) => { c.textContent = fmt.format(new Date()); });
    tick();
    setInterval(tick, 10000);
}

// ---------- formulário de contato ----------
const form = document.getElementById('contato-form');
if (form) form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    const label = btn.querySelector('.label');
    const msg = document.getElementById('form-msg');
    btn.disabled = true;
    label.textContent = 'Enviando…';
    msg.textContent = '';
    try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(res.status);
        form.reset();
        msg.className = 'msg good';
        msg.textContent = 'Obrigado! Sua mensagem foi enviada com sucesso.';
    } catch (err) {
        msg.className = 'msg bad';
        msg.textContent = 'Não foi possível enviar. Tente de novo ou escreva para eduardomateustvs@gmail.com.';
    }
    btn.disabled = false;
    label.textContent = 'Enviar mensagem';
});
