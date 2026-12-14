document.documentElement.classList.add('js');

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!prefersReduced) {
    document.documentElement.classList.add('motion');
}

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const range = (value, from, to) => clamp((value - from) / (to - from));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/* ---------- 共通：画面に入ったら、クラスを付ける ---------- */
function observeOnce(elements, className, options) {
    if (!elements.length) return;
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add(className);
                observer.unobserve(entry.target);
            }
        });
    }, options);

    elements.forEach((el) => observer.observe(el));
}

/* ---------- ロードマップ：順に表示 ---------- */
observeOnce(document.querySelectorAll('.roadmap__step'), 'is-visible', { threshold: 0.4 });

/* ---------- 飾りのイラスト：画面に入ったら、ぴょこっと現れる ---------- */
observeOnce(document.querySelectorAll('.deco'), 'is-pop', { threshold: 0.2 });

/* ---------- 各セクション：スクロールで、ふわっと現れる ---------- */
const revealTargets = document.querySelectorAll([
    '.section-head',
    '.life__slider',
    '.life__features',
    '.story__item',
    '.marche__description',
    '.marche-item',
    '.marche-report',
    '.marche__bridge',
    '.area-card',
    '.cost-table',
    '.sim',
    '.solution > .arrow-link',
    '.cta'
].join(','));

revealTargets.forEach((el) => el.classList.add('reveal'));
observeOnce(revealTargets, 'is-in', { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
/* ------------------------------------------------------------
1. FV：窓の一瞬縮小→全画面拡大→ぼかし→コピー浮上→LIFE遷移
------------------------------------------------------------ */
const hero = document.querySelector('.hero');
const heroSticky = document.querySelector('.hero__sticky');
const heroScrollBtn = document.getElementById('heroScrollBtn');

function updateHero() {
    if (!hero || !heroSticky) return;

    const total = hero.offsetHeight - heroSticky.offsetHeight;
    if (total <= 0) return;

    const stickyTop = parseFloat(getComputedStyle(heroSticky).top) || 0;
    const raw = clamp((stickyTop - hero.getBoundingClientRect().top) / total);

    // 1. しっかり縮小（0〜0.14で 1.0 → 0.74）してから拡大（0.14〜0.42で 0.74 → 画面いっぱい）
    const shrinkAmount = 0.26; // 縮小幅（例: 1.0 - 0.26 = 0.74 まで縮む）
    const minScale = 1 - shrinkAmount;

    const shrinkPhase = ease(range(raw, 0.0, 0.14));
    const expandPhase = ease(range(raw, 0.14, 0.42));

    // 画面高さと窓サイズの比率から、画面を完全に覆う拡大率を自動計算
    const coverScale = Math.max(window.innerHeight / 340, window.innerWidth / 260, 2.5);

    // 1.0 → minScale まで縮み、expandPhase に応じて minScale → coverScale まで拡大
    const winScale = 1 - shrinkPhase * shrinkAmount + expandPhase * (coverScale - minScale);

    // 2. ぼかし＆背景ベール（0.34〜0.52）
    const blurPhase = ease(range(raw, 0.32, 0.50));

    // 3. リード文4行（0.46〜0.74）＆CTAボタン（0.70〜0.84)
    const leadPhase = range(raw, 0.44, 0.70);
    const ctaProgress = ease(range(raw, 0.64, 0.76));

    // 4. 終盤（0.86〜1.00）でLIFEセクションへ滑らかにバトンタッチ
    const exitPhase = ease(range(raw, 0.89, 1.0));
    hero.style.setProperty('--win-scale', winScale.toFixed(3));
    hero.style.setProperty('--g', expandPhase.toFixed(3));
    hero.style.setProperty('--b', blurPhase.toFixed(3));
    hero.style.setProperty('--l', leadPhase.toFixed(3));
    hero.style.setProperty('--c', ctaProgress.toFixed(3));
    hero.style.setProperty('--exit', exitPhase.toFixed(3));

    if (heroScrollBtn) {
        heroScrollBtn.classList.toggle('is-active', ctaProgress > 0.4);
    }

    const floatPhase = ease(range(raw, 0.05, 0.36));
    hero.style.setProperty('--f', floatPhase.toFixed(3));
}

// 「江別、のぞいてみる」タップで LIFE セクションへスムーズスクロール
if (heroScrollBtn) {
    heroScrollBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const lifeSection = document.getElementById('life');
        if (lifeSection) {
            const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 56;
            const targetY = lifeSection.getBoundingClientRect().top + window.scrollY - headerH + 8;
            window.scrollTo({ top: targetY, behavior: 'smooth' });
        }
    });
}

/* ------------------------------------------------------------
2. LIFE スライダー（スワイプ・矢印・4本バーインジケーター連動）
------------------------------------------------------------ */
function initLifeSlider() {
    const viewport = document.querySelector('.slider__viewport');
    const slides = document.querySelectorAll('.slider__slide');
    const dotsWrap = document.querySelector('.slider__dots');
    const prevBtn = document.querySelector('.slider__arrow--prev');
    const nextBtn = document.querySelector('.slider__arrow--next');

    if (!viewport || !slides.length || !dotsWrap) return;

    dotsWrap.innerHTML = '';

    slides.forEach((_, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'slider__dot';
        dot.setAttribute('aria-label', `${idx + 1}枚目の写真へ`);
        if (idx === 0) dot.setAttribute('aria-current', 'true');
        dot.addEventListener('click', () => {
            const step = viewport.clientWidth + 16;
            viewport.scrollTo({ left: idx * step, behavior: 'smooth' });
        });
        dotsWrap.appendChild(dot);
    });

    const dots = dotsWrap.querySelectorAll('.slider__dot');

    function updateSliderUI() {
        const step = viewport.clientWidth + 16;
        if (step <= 16) return;
        const current = Math.max(0, Math.min(slides.length - 1, Math.round(viewport.scrollLeft / step)));
        dots.forEach((d, i) => d.setAttribute('aria-current', i === current ? 'true' : 'false'));
        if (prevBtn) prevBtn.disabled = current <= 0;
        if (nextBtn) nextBtn.disabled = current >= slides.length - 1;
    }

    viewport.addEventListener('scroll', updateSliderUI, { passive: true });
    window.addEventListener('resize', updateSliderUI);

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            const step = viewport.clientWidth + 16;
            viewport.scrollBy({ left: -step, behavior: 'smooth' });
        });
    }
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            const step = viewport.clientWidth + 16;
            viewport.scrollBy({ left: step, behavior: 'smooth' });
        });
    }
    updateSliderUI();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLifeSlider);
} else {
    initLifeSlider();
}

/* ------------------------------------------------------------
3. LIFE 特徴カード：画面に入ったらふわっと出現＆数字カウントアップ
------------------------------------------------------------ */
const featuresBox = document.getElementById('lifeFeatures');
let featuresAnimated = false;

function animateCount(el, duration = 900) {
    const target = Number(el.dataset.target);
    const startTime = performance.now();
    function step(now) {
        const p = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased);
        if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

function checkFeatures() {
    if (!featuresBox || featuresAnimated) return;
    const rect = featuresBox.getBoundingClientRect();
    if (rect.top < window.innerHeight - 60) {
        featuresAnimated = true;
        const items = featuresBox.querySelectorAll('.feature');
        items.forEach((item, idx) => {
            setTimeout(() => {
                item.classList.add('is-shown');
                const num = item.querySelector('.count-num');
                if (num && !prefersReduced) animateCount(num, 850);
            }, idx * 180);
        });
    }
}

/* ---------- PC：左パネルのイラストが、セクションが変わるたびに1つ跳ねる ---------- */
const panelDecos = [...document.querySelectorAll('.pc-brand .deco')];
let hopIndex = 0;

panelDecos.forEach((el) => {
    el.addEventListener('animationend', () => el.classList.remove('is-hop'));
});

function hopDeco() {
    if (prefersReduced || !panelDecos.length) return;
    const el = panelDecos[hopIndex++ % panelDecos.length];
    el.classList.remove('is-hop');
    void el.offsetWidth;
    el.classList.add('is-hop');
}

/* ---------- PC右の目次：現在地と、スクロールの進み具合 ---------- */
const indexEl = document.querySelector('.pc-index');
const indexLinks = [...document.querySelectorAll('.pc-index__list a')];
const indexTargets = indexLinks.map((link) => document.querySelector(link.getAttribute('href')));

function updateIndex() {
    if (!indexEl) return;

    const line = window.innerHeight * 0.4;
    let current = -1;

    indexTargets.forEach((target, i) => {
        if (target && target.getBoundingClientRect().top <= line) current = i;
    });

    indexLinks.forEach((link, i) => {
        link.classList.toggle('is-current', i === current);
        if (i === current) {
            link.setAttribute('aria-current', 'location');
        } else {
            link.removeAttribute('aria-current');
        }
    });

    const id = current >= 0 ? indexTargets[current].id : 'top';
    if (document.body.dataset.section !== id) {
        const isFirst = document.body.dataset.section === undefined;
        document.body.dataset.section = id;
        if (!isFirst) hopDeco();
    }

    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? clamp(window.scrollY / max) : 0;
    indexEl.style.setProperty('--progress', progress.toFixed(4));
}
/* ------------------------------------------------------------
4. MARCHE 
------------------------------------------------------------ */
/* MARCHE-ITEM 写真：1つ目は枠内ズーム、2つ目は3枚時間差 */
const culturePhoto = document.querySelector('.marche-item__photo-frame .marche-item__photo');
const vegetableGallery = document.querySelector('.marche-item__gallery');

if ('IntersectionObserver' in window && !prefersReduced) {
    const popObserver = new IntersectionObserver(
        (entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;

                if (entry.target.classList.contains('marche-item__gallery')) {
                    entry.target
                        .querySelectorAll('.marche-item__photo')
                        .forEach((img) => img.classList.add('is-pop-in'));
                } else {
                    entry.target.classList.add('is-pop-in');
                }

                observer.unobserve(entry.target);
            });
        },
        {
            threshold: 0.25,
            rootMargin: '0px 0px -20px 0px'
        }
    );

    if (culturePhoto) popObserver.observe(culturePhoto);
    if (vegetableGallery) popObserver.observe(vegetableGallery);
} else {
    document
        .querySelectorAll('.marche-item__photo')
        .forEach((img) => img.classList.add('is-pop-in'));
}

/* MARCHE カード：左右から交互にスライドイン */
const marcheCards = document.querySelectorAll('.marche-cards > .marche-card');

if (marcheCards.length) {
    if ('IntersectionObserver' in window && !prefersReduced) {
        const marcheObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('is-slide-in');
                    observer.unobserve(entry.target);
                });
            },
            {
                threshold: 0.2,
                rootMargin: '0px 0px -40px 0px'
            }
        );

        marcheCards.forEach((card) => marcheObserver.observe(card));
    } else {
        marcheCards.forEach((card) => card.classList.add('is-slide-in'));
    }
}

/* ---------- スクロールのたびに、1フレームに1回だけ更新 ---------- */
let ticking = false;

function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
        updateHero();
        checkFeatures();
        updateIndex();
        ticking = false;
    });
}

function onResizeAndLoad() {
    onScroll();
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onResizeAndLoad);
window.addEventListener('load', onResizeAndLoad);
onResizeAndLoad();



/* ---------- SOLUTION：費用シミュレーター ---------- */
const sim = document.querySelector('.sim');

if (sim) {
    const parse = (value) => value.trim().split(/\s+/).map(Number);
    const data = {
        sapporo: { initial: parse(sim.dataset.sapporoInitial), rent: parse(sim.dataset.sapporoRent) },
        ebetsu: { initial: parse(sim.dataset.ebetsuInitial), rent: parse(sim.dataset.ebetsuRent) }
    };
    const levelLabels = ['安め', 'ふつう', '高め'];
    const areas = ['sapporo', 'ebetsu'];

    const pick = (selector) => sim.querySelector(selector);
    const nums = {
        sapporo: pick('[data-sim-num="sapporo"]'),
        ebetsu: pick('[data-sim-num="ebetsu"]'),
        diff: pick('[data-sim-num="diff"]')
    };
    const bars = {
        sapporo: pick('[data-sim-bar="sapporo"]'),
        ebetsu: pick('[data-sim-bar="ebetsu"]')
    };
    const details = {
        sapporo: pick('[data-sim-detail="sapporo"]'),
        ebetsu: pick('[data-sim-detail="ebetsu"]')
    };
    const yearsLabel = pick('[data-sim-years]');
    const summary = pick('[data-sim-summary]');

    const format = (n) => n.toLocaleString('ja-JP');

    function tween(el, to, duration = 700) {
        if (!el) return;
        const from = Number(el.dataset.shown ?? 0);
        const token = (el._token = (el._token || 0) + 1);

        if (prefersReduced || from === to) {
            el.dataset.shown = to;
            el.textContent = format(to);
            return;
        }

        const start = performance.now();

        function step(now) {
            if (el._token !== token) return;
            const t = clamp((now - start) / duration);
            const value = Math.round(from + (to - from) * ease(t));
            el.dataset.shown = value;
            el.textContent = format(value);
            if (t < 1) requestAnimationFrame(step);
        }

        requestAnimationFrame(step);
    }

    function calculate(years, level) {
        const result = {};

        areas.forEach((area) => {
            const initial = data[area].initial[level];
            const rent = data[area].rent[level];
            result[area] = { initial, rent, total: Math.round(initial + rent * 12 * years) };
        });

        result.diff = result.sapporo.total - result.ebetsu.total;
        return result;
    }

    function render({ bump = false } = {}) {
        const yearsInput = pick('input[name="sim-years"]:checked');
        const levelInput = pick('input[name="sim-level"]:checked');
        if (!yearsInput || !levelInput) return;

        const years = Number(yearsInput.value);
        const level = Number(levelInput.value);
        const r = calculate(years, level);
        const max = Math.max(r.sapporo.total, r.ebetsu.total);

        areas.forEach((area) => {
            tween(nums[area], r[area].total);
            if (bars[area]) {
                bars[area].style.setProperty('--w', `${((r[area].total / max) * 100).toFixed(1)}%`);
            }
            if (details[area]) {
                details[area].textContent =
                    `初期費用${r[area].initial}万円 ＋ 家賃${r[area].rent}万円 × ${years * 12}か月`;
            }
        });

        tween(nums.diff, r.diff);
        if (yearsLabel) yearsLabel.textContent = `${years}年間`;

        if (bump && !prefersReduced && nums.diff) {
            nums.diff.classList.remove('is-bump');
            void nums.diff.offsetWidth;
            nums.diff.classList.add('is-bump');
        }

        if (summary) {
            summary.textContent =
                `${years}年間の合計は、札幌が約${format(r.sapporo.total)}万円、江別が約${format(r.ebetsu.total)}万円。` +
                `江別のほうが約${format(r.diff)}万円安くなる見込みです（${levelLabels[level]}の見積もり）。`;
        }
    }

    sim.addEventListener('change', () => render({ bump: true }));

    if (prefersReduced) {
        render();
    } else {
        Object.values(nums).forEach((el) => {
            if (el) {
                el.dataset.shown = 0;
                el.textContent = '0';
            }
        });
        Object.values(bars).forEach((el) => {
            if (el) el.style.setProperty('--w', '0%');
        });

        const simObserver = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                render();
                simObserver.disconnect();
            }
        }, { threshold: 0.35 });

        simObserver.observe(sim);
    }
}