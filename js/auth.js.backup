(function () {
    'use strict';

    const PASSWORD_HASH = 'd00beec91cf1ac735c31b7d2130ff8c9e14b3b8e0c662ffd2033a89dcb4b29ad';
    const STORAGE_KEY = 'bitrixArchiveAuthorized';

    const form = document.getElementById('authForm');
    const input = document.getElementById('authPassword');
    const error = document.getElementById('authError');
    const authScreen = document.getElementById('archiveAuth');
    const app = document.getElementById('app');

    if (!authScreen || !app) {
        console.error('Bitrix Archive: не найдены элементы страницы.');
        return;
    }

    function loadArchive() {
        authScreen.remove();
        document.body.classList.remove('auth-page');
        app.classList.remove('auth-locked');

        const script = document.createElement('script');
        script.src = 'js/app.js';
        script.onerror = function () {
            console.error('Bitrix Archive: не удалось загрузить js/app.js');
        };

        document.body.appendChild(script);
    }

    // Если пользователь уже входил, повторно пароль не запрашиваем.
    try {
        if (localStorage.getItem(STORAGE_KEY) === '1') {
            loadArchive();
            return;
        }
    } catch (exception) {
        console.warn('Bitrix Archive: localStorage недоступен.', exception);
    }

    if (!form || !input || !error) {
        console.error('Bitrix Archive: не найдены элементы формы.');
        return;
    }

    form.addEventListener('submit', async function (event) {
        event.preventDefault();
        error.textContent = '';

        if (!window.crypto || !window.crypto.subtle) {
            error.textContent = 'Проверка пароля доступна только через HTTPS или localhost.';
            return;
        }

        try {
            const encoded = new TextEncoder().encode(input.value);
            const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);

            const hash = Array.from(new Uint8Array(hashBuffer))
                .map(function (byte) {
                    return byte.toString(16).padStart(2, '0');
                })
                .join('');

            if (hash !== PASSWORD_HASH) {
                error.textContent = 'Неверный пароль. Попробуйте ещё раз.';
                input.value = '';
                input.focus();
                return;
            }

            try {
                localStorage.setItem(STORAGE_KEY, '1');
            } catch (exception) {
                console.warn('Bitrix Archive: не удалось сохранить авторизацию.', exception);
            }

            loadArchive();

        } catch (exception) {
            console.error('Bitrix Archive: ошибка проверки пароля.', exception);
            error.textContent = 'Не удалось проверить пароль. Попробуйте ещё раз.';
        }
    });
})();
