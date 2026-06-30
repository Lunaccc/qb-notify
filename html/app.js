/* ============================================================
   Luna Notify — app.js
   'notify' mesajını al → toast oluştur/diz/say/otomatik kapat.
   Kuyruk (maxVisible), hover-pause, dört konum desteği.
   ============================================================ */
(function () {
    'use strict';

    // —— durum ——
    var wrap = document.getElementById('luna-notify-wrap');
    var cfg = {
        position: 'top-right',
        maxVisible: 4,
        defaultDuration: 5000,
        animMs: 350,
        newestOnTop: true,
        sound: false
    };
    var queue = [];          // maxVisible aşılınca bekleyen bildirimler
    var TYPES = ['success', 'error', 'warning', 'primary', 'info'];

    // —— inline SVG ikonlar (CDN yok) ——
    var ICONS = {
        success: '<path d="M4 12.5l5 5L20 6"/>',
        error:   '<path d="M6 6l12 12M18 6L6 18"/>',
        warning: '<path d="M12 3.5l9.5 16.5H2.5z"/><path d="M12 10v4.2"/><path d="M12 17.5h.01"/>',
        primary: '<circle cx="12" cy="12" r="9.2"/><path d="M12 8h.01"/><path d="M12 11.5v5"/>'
    };
    ICONS.info = ICONS.primary;

    // —— yardımcılar ——
    function activeCount() {
        return wrap.querySelectorAll('.luna-toast:not(.out)').length;
    }

    function normType(t) {
        return TYPES.indexOf(t) !== -1 ? t : 'primary';
    }

    function setConfig(c) {
        if (!c) return;
        if (c.position) cfg.position = c.position;
        if (typeof c.maxVisible === 'number') cfg.maxVisible = c.maxVisible;
        if (typeof c.animMs === 'number') cfg.animMs = c.animMs;
        if (typeof c.newestOnTop === 'boolean') cfg.newestOnTop = c.newestOnTop;
        if (typeof c.sound === 'boolean') cfg.sound = c.sound;
        wrap.className = 'pos-' + cfg.position;
    }

    // —— toast oluştur ——
    function buildCard(data) {
        var type = normType(data.type);
        var side = cfg.position.indexOf('left') !== -1 ? 'left' : 'right';
        var dur = Math.max(800, parseInt(data.length, 10) || cfg.defaultDuration);

        var card = document.createElement('div');
        card.className = 'luna-toast type-' + type + ' side-' + side;
        card.style.setProperty('--dur', dur + 'ms');
        card.style.setProperty('--anim', cfg.animMs + 'ms');

        var strip = document.createElement('span');
        strip.className = 'luna-strip';

        var ic = document.createElement('div');
        ic.className = 'luna-ic';
        ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[type] || ICONS.primary) + '</svg>';

        var body = document.createElement('div');
        body.className = 'luna-body';
        if (data.title) {
            var t = document.createElement('div');
            t.className = 'luna-title';
            t.textContent = data.title;          // textContent → XSS yok
            body.appendChild(t);
        }
        var txt = document.createElement('div');
        txt.className = 'luna-text';
        txt.textContent = data.text != null ? String(data.text) : '';
        body.appendChild(txt);

        var close = document.createElement('button');
        close.className = 'luna-close';
        close.type = 'button';
        close.setAttribute('aria-label', 'Kapat');
        close.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
        close.addEventListener('click', function () { beginClose(card); });

        var bar = document.createElement('div');
        bar.className = 'luna-bar';

        card.appendChild(strip);
        card.appendChild(ic);
        card.appendChild(body);
        card.appendChild(close);
        card.appendChild(bar);

        // Tek dinleyici: sayaç bitince kapat, çıkış animasyonu bitince DOM'dan sil.
        card.addEventListener('animationend', function (e) {
            if (e.target === bar && e.animationName === 'luna-bar-shrink') {
                beginClose(card);
            } else if (e.target === card &&
                       (e.animationName === 'luna-out-right' || e.animationName === 'luna-out-left')) {
                removeCard(card);
            }
        });

        return card;
    }

    // —— DOM'a yerleştir (konum + yeni-üstte mantığı) ——
    function insertCard(card) {
        var bottom = cfg.position.indexOf('bottom') === 0;
        // bottom-* konteyneri column-reverse: appendChild görsel olarak ÜSTE basar.
        if (cfg.newestOnTop) {
            if (bottom) wrap.appendChild(card); else wrap.insertBefore(card, wrap.firstChild);
        } else {
            if (bottom) wrap.insertBefore(card, wrap.firstChild); else wrap.appendChild(card);
        }
    }

    function render(data) {
        var card = buildCard(data);
        insertCard(card);
        if (cfg.sound) blip();
    }

    function beginClose(card) {
        if (card.classList.contains('out')) return;
        card.classList.add('out');
    }

    function removeCard(card) {
        if (card.parentNode) card.parentNode.removeChild(card);
        if (queue.length) render(queue.shift());
    }

    function notify(data) {
        data = data || {};
        if (activeCount() >= cfg.maxVisible) { queue.push(data); return; }
        render(data);
    }

    // —— opsiyonel NUI içi 'tik' sesi (WebAudio, asset yok) ——
    var actx;
    function blip() {
        try {
            actx = actx || new (window.AudioContext || window.webkitAudioContext)();
            var o = actx.createOscillator(), g = actx.createGain();
            o.type = 'sine';
            o.frequency.value = 660;
            g.gain.setValueAtTime(0.0001, actx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.06, actx.currentTime + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.12);
            o.connect(g); g.connect(actx.destination);
            o.start(); o.stop(actx.currentTime + 0.13);
        } catch (e) { /* sesi olmayan ortamlarda sessizce geç */ }
    }

    // —— Lua → NUI mesaj köprüsü ——
    window.addEventListener('message', function (ev) {
        var msg = ev.data || {};
        if (msg.action === 'notify') notify(msg.data || {});
        else if (msg.action === 'config') setConfig(msg.data || {});
    });

    // —— NUI hazır: client'tan config iste ——
    function ready() {
        var res = (typeof GetParentResourceName === 'function') ? GetParentResourceName() : 'qb-notify';
        fetch('https://' + res + '/ready', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: '{}'
        }).catch(function () { /* tarayıcı testinde sessizce geç */ });
    }
    ready();
})();
