/* ============================================================
   お問い合わせフォーム
   やっていること
1. 「その他」にチェックが入ったら、メッセージを必須にする
2. 送信ボタンを押したら、入力をチェックして、エラーを出す
3. エラーがなければ、thanks.html へ移動する
   ============================================================ */

const form = document.querySelector('#contact-form');

const otherCheck = document.querySelector('#topic-other');
const otherHint = document.querySelector('#other-hint');
const message = document.querySelector('#message');
const messageBadge = document.querySelector('#message-badge');


/* ---------- 1. エラーを出す／消す ---------- */

function getField(name) {
    return form.querySelector(`[data-field="${name}"]`);
}

function showError(field, text) {
    const error = field.querySelector('.field__error');
    field.classList.add('is-error');
    error.textContent = text;
    error.hidden = false;

    field.querySelectorAll('input, textarea').forEach((el) => {
        el.setAttribute('aria-invalid', 'true');
    });
}

function clearError(field) {
    const error = field.querySelector('.field__error');
    field.classList.remove('is-error');
    error.hidden = true;

    field.querySelectorAll('input, textarea').forEach((el) => {
        el.removeAttribute('aria-invalid');
    });
}


/* ---------- 2. 入力のチェック（OKなら true、だめなら false） ---------- */

function checkText(name, emptyText, invalidText) {
    const field = getField(name);
    const input = field.querySelector('input, textarea');
    const value = input.value.trim();

    if (value === '') {
        if (input.required) {
            showError(field, emptyText);
            return false;
        }
        clearError(field);
        return true;
    }

    if (invalidText && !isValidFormat(name, input)) {
        showError(field, invalidText);
        return false;
    }

    clearError(field);
    return true;
}

function isValidFormat(name, input) {
    if (name === 'email') {
        return input.checkValidity();
    }
    if (name === 'tel') {
        return /^[0-9+\-() ]{9,15}$/.test(input.value.trim());
    }
    return true;
}

function checkChoice(name, errorText) {
    const field = getField(name);

    if (!field.querySelector('input:checked')) {
        showError(field, errorText);
        return false;
    }

    clearError(field);
    return true;
}

const rules = {
    fullname: () => checkText('fullname', 'お名前を入力してください'),
    email: () => checkText('email', 'メールアドレスを入力してください', 'メールアドレスの形式で入力してください'),
    tel: () => checkText('tel', '', '電話番号の形式で入力してください'),
    topics: () => checkChoice('topics', 'ひとつ以上選択してください'),
    stage: () => checkChoice('stage', 'ひとつ選択してください'),
    residence: () => checkChoice('residence', 'ひとつ選択してください'),
    message: () => checkText('message', 'メッセージを入力してください')
};


/* ---------- 3. 「その他」を選んだら、メッセージを必須にする ---------- */

function syncOther() {
    const isOn = otherCheck.checked;

    otherHint.hidden = !isOn;
    message.required = isOn;
    messageBadge.textContent = isOn ? '必須' : '任意';
    messageBadge.classList.toggle('badge--required', isOn);
    messageBadge.classList.toggle('badge--optional', !isOn);

    if (!isOn) {
        clearError(getField('message'));
    }
}

otherCheck.addEventListener('change', syncOther);
syncOther();


/* ---------- 4. 入力しなおしたら、その項目のエラーをチェックし直す ---------- */

function recheck(event) {
    const field = event.target.closest('.field');

    if (field && field.classList.contains('is-error')) {
        const check = rules[field.dataset.field];
        if (check) check();
    }
}

form.addEventListener('input', recheck);
form.addEventListener('change', recheck);


/* ---------- 5. 送信ボタンを押したとき ---------- */

form.addEventListener('submit', (event) => {
    event.preventDefault();

    const results = Object.values(rules).map((check) => check());

    if (results.includes(false)) {
        const firstError = form.querySelector('.is-error');
        firstError.querySelector('input, textarea').focus();
        return;
    }

    // エラーがなければサンクスページへ遷移する
    showDone();
});

function showDone() {
    window.location.href = '../thanks.html';
}
/* ------------------------------------------------------------
   PC左パネル装飾：サブページ用のさりげない連動
------------------------------------------------------------ */
{
    document.documentElement.classList.add('js');

    const isReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const subDecos = [...document.querySelectorAll('.pc-brand .deco')];
    let subHopIndex = 0;

    // 1. ページ表示時に野菜をぴょこっと出現させる
    if (subDecos.length) {
        requestAnimationFrame(() => {
            subDecos.forEach((el) => el.classList.add('is-pop'));
        });

        subDecos.forEach((el) => {
            el.addEventListener('animationend', () => el.classList.remove('is-hop'));
        });
    }

    function hopSubDeco() {
        if (isReducedMotion || !subDecos.length) return;
        const el = subDecos[subHopIndex++ % subDecos.length];
        el.classList.remove('is-hop');
        void el.offsetWidth;
        el.classList.add('is-hop');
    }

    // 2. お問い合わせフォームの入力欄を切り替えるたびに1つ跳ねる
    const contactForm = document.querySelector('form');
    if (contactForm) {
        let lastFocused = null;
        contactForm.addEventListener('focusin', (e) => {
            if (!e.target.matches('input, textarea, select')) return;
            if (e.target === lastFocused) return;
            lastFocused = e.target;
            hopSubDeco();
        });
    }

    // 3. 完了ページ（thanks.html）なら、表示直後に順番に軽く挨拶する
    if (document.body.classList.contains('page-thanks') || location.pathname.includes('thanks')) {
        subDecos.forEach((_, idx) => {
            setTimeout(() => hopSubDeco(), 500 + idx * 160);
        });
    }
}