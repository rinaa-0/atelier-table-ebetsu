document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('hamburgerBtn');
    const menu = document.getElementById('spMenu');
    if (!btn || !menu) return;

    const links = menu.querySelectorAll('.sp-menu__link');
    let isOpen = false;

    function toggleMenu(forceState) {
        isOpen = typeof forceState === 'boolean' ? forceState : !isOpen;

        btn.classList.toggle('is-open', isOpen);
        menu.classList.toggle('is-open', isOpen);

        btn.setAttribute('aria-expanded', String(isOpen));
        btn.setAttribute('aria-label', isOpen ? 'メニューを閉じる' : 'メニューを開く');
        menu.setAttribute('aria-hidden', String(!isOpen));

        // メニュー展開中は背景のスクロールをロック
        document.body.style.overflow = isOpen ? 'hidden' : '';
    }

    // ボタンタップで開閉
    btn.addEventListener('click', () => toggleMenu());

    // メニュー項目タップで閉じてから対象セクションへスムーズスクロール
    links.forEach((link) => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            toggleMenu(false);

            if (href && href.startsWith('#')) {
                const target = document.querySelector(href);
                if (target) {
                    e.preventDefault();
                    const headerH = parseFloat(
                        getComputedStyle(document.documentElement).getPropertyValue('--header-height')
                    ) || 56;
                    const targetY = target.getBoundingClientRect().top + window.scrollY - headerH;

                    setTimeout(() => {
                        window.scrollTo({ top: targetY, behavior: 'smooth' });
                    }, 220);
                }
            }
        });
    });

    // カード外側の背景タップでも閉じる
    menu.addEventListener('click', (e) => {
        if (e.target === menu) toggleMenu(false);
    });

    // Escキー対応
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isOpen) toggleMenu(false);
    });
});