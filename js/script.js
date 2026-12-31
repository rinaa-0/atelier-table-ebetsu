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
    '.hero__catch',
    '.hero__lead',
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
observeOnce(revealTargets, 'is-in', { threshold: 0.15, rootMargin: '0px 0px -20% 0px' });
/* ------------------------------------------------------------
1. FV：窓の一瞬縮小→全画面拡大→ぼかし→コピー浮上→LIFE遷移
------------------------------------------------------------ */
const heroPhotoGroups = [...document.querySelectorAll('.hero-gallery [data-slideshow]')];
const heroReduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let heroPhotoIndex = 0;

// 写真枠ごとに、同じ番号の写真を表示して一組として切り替えます。
heroPhotoGroups.forEach((group) => {
    group.querySelectorAll('img').forEach((image, index) => {
        const isActive = index === 0;
        image.classList.toggle('is-active', isActive);
        image.setAttribute('aria-hidden', String(!isActive));
    });
});

// 5秒ごとに3つの枠を同時に切り替えます。
// 「動きを減らす」設定の端末では、自動切り替えを止めます。
if (heroPhotoGroups.length > 0 && !heroReduceMotion) {
    window.setInterval(() => {
        // 別のタブを見ている間は切り替えを進めません。
        if (document.hidden) return;

        heroPhotoGroups.forEach((group) => {
            const photos = [...group.querySelectorAll('img')];
            if (photos.length < 2) return;

            const currentIndex = heroPhotoIndex % photos.length;
            const nextIndex = (currentIndex + 1) % photos.length;
            photos[currentIndex].classList.remove('is-active');
            photos[currentIndex].setAttribute('aria-hidden', 'true');
            photos[nextIndex].classList.add('is-active');
            photos[nextIndex].setAttribute('aria-hidden', 'false');
        });

        heroPhotoIndex += 1;
    }, 5000);
}

// 「江別の暮らしを見る」を押すと、LIFEセクションへ移動します。
const heroNext = document.querySelector('.hero__next');
if (heroNext) {
    heroNext.addEventListener('click', (event) => {
        const life = document.getElementById('life');
        if (!life) return;

        event.preventDefault();
        const headerHeight = parseFloat(
            getComputedStyle(document.documentElement).getPropertyValue('--header-height')
        ) || 56;
        const targetY = life.getBoundingClientRect().top + window.scrollY - headerHeight + 8;
        window.scrollTo({
            top: targetY,
            behavior: heroReduceMotion ? 'auto' : 'smooth'
        });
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
// id="lifeFeatures" の要素を探す（見つからない場合は null になる）
const featuresBox = document.getElementById('lifeFeatures');

// 特徴カードのアニメーションをもう始めたかどうか
// false = まだ、true = もう始めた
let featuresAnimated = false;

// 数字を0から目標の数まで増やして表示する関数
// duration はアニメーションにかける時間（ミリ秒）
function animateCount(el, duration = 1200) {
    // HTMLの data-target に書かれた値を数字として取り出す
    // 例：<span data-target="120"> → target は 120
    const target = Number(el.dataset.target);

    // アニメーションを始めた時刻を記録する
    const startTime = performance.now();

    // 数字を少しずつ更新する処理
    function step(now) {
        // 始めてからどれくらい時間がたったかを、0〜1の割合にする
        // duration を過ぎたら 1 にする
        const p = Math.min((now - startTime) / duration, 1);

        // 最初は速く、最後はゆっくり数字が目標値に近づくようにする
        const eased = 1 - Math.pow(1 - p, 3);

        // 今の割合に合わせた数字を画面に表示する
        el.textContent = Math.round(target * eased);

        // まだ目標値に届いていなければ、次の画面更新でもう一度実行する
        if (p < 1) requestAnimationFrame(step);
    }

    // 次の画面更新から数字の更新を始める
    requestAnimationFrame(step);
}

// 特徴カードが画面に入ったかを確認する関数
function checkFeatures() {
    // 対象の要素がない、またはアニメーション済みなら何もしない
    if (!featuresBox || featuresAnimated) return;

    // 対象要素の画面上の位置や大きさを調べる
    const rect = featuresBox.getBoundingClientRect();

    // 要素の上端が、画面下から60pxの位置より上に来たら
    // 「画面に入ってきた」と判断する
    if (rect.top < window.innerHeight - 120) {
        // 同じアニメーションを何度も始めないよう、開始済みにする
        featuresAnimated = true;

        // 特徴カードをすべて探す
        const items = featuresBox.querySelectorAll('.feature');

        // カードを1枚ずつ処理する
        items.forEach((item, idx) => {
            // 1枚目はすぐ、2枚目は180ms後、3枚目は360ms後に表示する
            setTimeout(() => {
                // カードにクラスを付けて、CSSの表示アニメーションを開始する
                item.classList.add('is-shown');

                // カード内に数字表示用の要素があるか探す
                const num = item.querySelector('.count-num');

                // 数字要素があり、動きを減らす設定も使われていなければ
                // 数字をカウントアップする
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

/* ---------- MARCHE：レポート写真の拡大 ---------- */
if ('IntersectionObserver' in window && !prefersReduced) {
    observeOnce(
        document.querySelectorAll('.marche-report__photo-wrap'),
        'is-inview',
        { threshold: 0.3 }
    );
}

/* ---------- スクロールのたびに、1フレームに1回だけ更新 ---------- */
let ticking = false;

function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
        // updateHero();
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
    const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    ).matches;

    const parse = (value) => value.trim().split(/\s+/).map(Number);

    const data = {
        sapporo: {
            initial: parse(sim.dataset.sapporoInitial),
            rent: parse(sim.dataset.sapporoRent)
        },
        ebetsu: {
            initial: parse(sim.dataset.ebetsuInitial),
            rent: parse(sim.dataset.ebetsuRent)
        }
    };

    const areas = ['sapporo', 'ebetsu'];
    const levelLabels = ['安め', 'ふつう', '高め'];

    const pick = (selector) => sim.querySelector(selector);
    const format = (number) => number.toLocaleString('ja-JP');

    // 全条件の最大金額を基準に、グラフの目盛りを固定
    const maxCost = Math.max(
        ...areas.flatMap((area) =>
            data[area].initial.map((initial, level) =>
                initial + data[area].rent[level] * 12 * 3
            )
        )
    );

    // 費用を計算
    function calculate(years, level) {
        const result = {};

        areas.forEach((area) => {
            const initial = data[area].initial[level];
            const rent = data[area].rent[level];
            const totalRent = rent * 12 * years;

            result[area] = {
                initial,
                rent,
                totalRent,
                total: initial + totalRent
            };
        });

        result.diff = result.sapporo.total - result.ebetsu.total;

        return result;
    }

    // 数字を滑らかに変化させる
    function animateNumber(el, target) {
        if (!el) return;

        const from = Number(el.dataset.shown ?? target);
        const token = (el._token = (el._token || 0) + 1);

        if (reducedMotion || from === target) {
            el.dataset.shown = target;
            el.textContent = format(target);
            return;
        }

        const start = performance.now();
        const duration = 600;

        function step(now) {
            if (el._token !== token) return;

            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const value = Math.round(from + (target - from) * eased);

            el.dataset.shown = value;
            el.textContent = format(value);

            if (progress < 1) {
                requestAnimationFrame(step);
            }
        }

        requestAnimationFrame(step);
    }

    // 画面を更新
    function render() {
        const yearsInput = pick('input[name="sim-years"]:checked');
        const levelInput = pick('input[name="sim-level"]:checked');

        if (!yearsInput || !levelInput) return;

        const years = Number(yearsInput.value);
        const level = Number(levelInput.value);

        const result = calculate(years, level);

        areas.forEach((area) => {
            const cost = result[area];

            const num = pick(`[data-sim-num="${area}"]`);
            const initialBar = pick(`[data-sim-initial="${area}"]`);
            const rentBar = pick(`[data-sim-rent="${area}"]`);
            const detail = pick(`[data-sim-detail="${area}"]`);

            animateNumber(num, Math.round(cost.total));

            // 初期費用の幅
            initialBar.style.setProperty(
                '--w',
                `${cost.initial / maxCost * 100}%`
            );

            // 月額家賃の幅
            rentBar.style.setProperty(
                '--w',
                `${cost.totalRent / maxCost * 100}%`
            );

            // 費用の内訳
            detail.textContent =
                `初期費用${cost.initial}万円 ＋ ` +
                `家賃${cost.rent}万円 × ${years * 12}か月`;
        });

        // 差額を更新
        const diff = pick('[data-sim-num="diff"]');

        animateNumber(diff, Math.round(result.diff));

        // タイトルの期間を更新
        pick('[data-sim-years]').textContent = `${years}年間`;

        // 読み上げ用の比較結果
        const summary = pick('[data-sim-summary]');

        summary.textContent =
            `${years}年間、${levelLabels[level]}の見積もりでは、` +
            `札幌が約${format(Math.round(result.sapporo.total))}万円、` +
            `江別が約${format(Math.round(result.ebetsu.total))}万円。` +
            `差額は約${format(Math.round(result.diff))}万円です。`;
    }

    // 選択が変わったら更新
    sim.addEventListener('change', render);

    // 最初の表示
    render();
}