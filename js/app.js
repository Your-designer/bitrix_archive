
'use strict';

/* =========================================================
   BITRIX ARCHIVE
   Main application — JSON + Custom Employee Dropdown
   ========================================================= */

const DATA_URLS = {
    employees: 'data/employees.json',
    users: 'data/users.json'
};

const state = {
    employees: [],
    users: [],
    selectedEmployeeId: null,
    chats: [],
    activeChatId: null,
    activeMessages: [],
    chatFilter: 'all',
    chatSearch: '',
    messageSearch: '',
    sortDescending: true
};

const elements = {
    app: document.getElementById('app'),

    employeeSelect: document.getElementById('employeeSelect'),
    employeeAvatar: document.getElementById('employeeAvatar'),
    employeeMeta: document.getElementById('employeeMeta'),
    employeeSelector: document.getElementById('employeeSelector'),
    employeeSelectButton: document.getElementById('employeeSelectButton'),
    employeeName: document.getElementById('employeeName'),
    employeeDropdown: document.getElementById('employeeDropdown'),
    employeeDropdownSearch: document.getElementById('employeeDropdownSearch'),
    employeeOptions: document.getElementById('employeeOptions'),

    chatList: document.getElementById('chatList'),
    chatCount: document.getElementById('chatCount'),
    chatSearch: document.getElementById('chatSearch'),
    chatFilters: document.getElementById('chatFilters'),
    sortChats: document.getElementById('sortChats'),

    emptyConversation: document.getElementById('emptyConversation'),
    conversationHeader: document.getElementById('conversationHeader'),
    activeChatAvatar: document.getElementById('activeChatAvatar'),
    activeChatName: document.getElementById('activeChatName'),
    activeChatMeta: document.getElementById('activeChatMeta'),

    messagesArea: document.getElementById('messagesArea'),
    messagesList: document.getElementById('messagesList'),

    messageSearch: document.getElementById('messageSearch'),
    messageSearchInput: document.getElementById('messageSearchInput'),
    messageSearchButton: document.getElementById('messageSearchButton'),
    closeMessageSearch: document.getElementById('closeMessageSearch'),

    detailsButton: document.getElementById('detailsButton'),
    detailsPanel: document.getElementById('detailsPanel'),
    closeDetails: document.getElementById('closeDetails'),
    chatDetailsContent: document.getElementById('chatDetailsContent'),

    mobileBack: document.getElementById('mobileBack'),
    archiveInfo: document.getElementById('archiveInfo')
};

/* ---------------------------------------------------------
   Общие функции
--------------------------------------------------------- */

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function getInitials(name = '') {
    return name.trim().split(/\s+/).slice(0, 2)
        .map(part => part.charAt(0)).join('').toUpperCase();
}
function getUserById(userId) {
    return state.users.find(
        user => Number(user.id) === Number(userId)
    );
}
function getUserByName(name = '') {
    const normalizedName = name.trim().toLowerCase();

    return state.users.find(
        user => user.name.trim().toLowerCase() === normalizedName
    );
}

function createUserAvatar(userId, fallbackName = '', className = '') {
    const user = getUserById(userId) || getUserByName(fallbackName);
    const name = user?.name || fallbackName;

    const avatar = createElement(
        'div',
        className,
        getInitials(name)
    );

    if (user?.avatar) {
        const image = createElement('img');

        image.src = user.avatar;
        image.alt = name;
        image.loading = 'lazy';

        image.addEventListener('error', () => {
            image.remove();
            avatar.textContent = getInitials(name);
        });

        avatar.textContent = '';
        avatar.appendChild(image);
    }

    return avatar;
}

function createChatAvatar(chat) {
    if (chat.type === 'private') {
        const employee = state.employees.find(
            item => Number(item.id) === Number(state.selectedEmployeeId)
        );

        const interlocutor = (chat.participants || []).find(
            person => Number(person.id) !== Number(employee?.id)
        );

        if (interlocutor) {
            return createUserAvatar(
                interlocutor.id,
                interlocutor.name,
                'chat-avatar'
            );
        }
    }

    return createElement(
        'div',
        'chat-avatar',
        getInitials(chat.title)
    );
}

function formatTime(dateString) {
    return new Intl.DateTimeFormat('ru-RU', {
        hour: '2-digit',
        minute: '2-digit'
    }).format(new Date(dateString));
}

function formatDate(dateString) {
    return new Intl.DateTimeFormat('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    }).format(new Date(dateString));
}

function formatShortDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const difference = Math.round((today - target) / 86400000);

    if (difference === 0) return formatTime(dateString);
    if (difference === 1) return 'Вчера';

    return new Intl.DateTimeFormat('ru-RU', {
        day: '2-digit',
        month: '2-digit'
    }).format(date);
}

function getWordForm(number, words) {
    const value = Math.abs(number) % 100;
    const lastDigit = value % 10;
    if (value > 10 && value < 20) return words[2];
    if (lastDigit > 1 && lastDigit < 5) return words[1];
    if (lastDigit === 1) return words[0];
    return words[2];
}

function getChatById(id) {
    return state.chats.find(chat => Number(chat.id) === Number(id));
}

async function fetchJSON(url) {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) {
        throw new Error(`Не удалось загрузить ${url}: HTTP ${response.status}`);
    }
    return response.json();
}

function showError(container, message) {
    container.replaceChildren(createElement('div', 'no-results', message));
}

/* ---------------------------------------------------------
   Аватарки сотрудников
--------------------------------------------------------- */

function setEmployeeAvatar(employee) {
    elements.employeeAvatar.replaceChildren();

    if (employee.avatar) {
        const image = document.createElement('img');
        image.src = employee.avatar;
        image.alt = '';
        image.loading = 'lazy';

        image.addEventListener('error', () => {
            image.remove();
            elements.employeeAvatar.textContent = getInitials(employee.name);
        });

        elements.employeeAvatar.appendChild(image);
    } else {
        elements.employeeAvatar.textContent = getInitials(employee.name);
    }
}

function createEmployeeAvatar(employee) {
    const avatar = createElement(
        'div',
        'employee-option-avatar',
        getInitials(employee.name)
    );

    if (employee.avatar) {
        const image = document.createElement('img');
        image.src = employee.avatar;
        image.alt = '';
        image.loading = 'lazy';

        image.addEventListener('error', () => {
            image.remove();
            avatar.textContent = getInitials(employee.name);
        });

        avatar.textContent = '';
        avatar.appendChild(image);
    }

    return avatar;
}

/* ---------------------------------------------------------
   Кастомный выбор сотрудника
--------------------------------------------------------- */

function renderEmployeeDropdown() {
    const query = elements.employeeDropdownSearch.value
        .trim()
        .toLocaleLowerCase('ru');

    const filteredEmployees = state.employees.filter(employee =>
        employee.name.toLocaleLowerCase('ru').includes(query)
    );

    elements.employeeOptions.replaceChildren();

    if (filteredEmployees.length === 0) {
        elements.employeeOptions.appendChild(
            createElement(
                'div',
                'employee-dropdown-empty',
                'Сотрудники не найдены'
            )
        );
        return;
    }

    filteredEmployees.forEach(employee => {
        const isSelected =
            Number(employee.id) === Number(state.selectedEmployeeId);

        const option = createElement(
            'button',
            'employee-option' + (isSelected ? ' selected' : '')
        );

        option.type = 'button';
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', String(isSelected));

        const avatar = createEmployeeAvatar(employee);

        const info = createElement('span', 'employee-option-info');

        info.append(
            createElement(
                'span',
                'employee-option-name',
                employee.name
            ),
            createElement(
                'span',
                'employee-option-position',
                employee.position || 'Сотрудник архива'
            )
        );

        const check = createElement(
            'span',
            'employee-option-check',
            '✓'
        );

        option.append(avatar, info, check);

        option.addEventListener('click', async () => {
            closeEmployeeDropdown();
            await selectEmployee(employee.id);
        });

        elements.employeeOptions.appendChild(option);
    });
}

function openEmployeeDropdown() {
    if (elements.employeeSelect.disabled) return;

    elements.employeeDropdown.hidden = false;
    elements.employeeSelector.classList.add('open');

    elements.employeeSelectButton.setAttribute(
        'aria-expanded',
        'true'
    );

    elements.employeeDropdownSearch.value = '';
    renderEmployeeDropdown();

    requestAnimationFrame(() => {
        elements.employeeDropdownSearch.focus();
    });
}

function closeEmployeeDropdown() {
    elements.employeeDropdown.hidden = true;
    elements.employeeSelector.classList.remove('open');

    elements.employeeSelectButton.setAttribute(
        'aria-expanded',
        'false'
    );
}

function toggleEmployeeDropdown() {
    if (elements.employeeDropdown.hidden) {
        openEmployeeDropdown();
    } else {
        closeEmployeeDropdown();
    }
}

function updateEmployeeSelector(employee) {
    setEmployeeAvatar(employee);

    elements.employeeName.textContent = employee.name;
    elements.employeeMeta.textContent =
        employee.position || 'Архив сотрудника';

    elements.employeeSelect.value = String(employee.id);

    renderEmployeeDropdown();
}

/* ---------------------------------------------------------
   Сотрудники
--------------------------------------------------------- */
async function loadUsers() {
    const data = await fetchJSON(DATA_URLS.users);

    state.users = Array.isArray(data.users)
        ? data.users
        : [];

    console.log('Users loaded:', state.users.length);
}
async function loadEmployees() {
    const data = await fetchJSON(DATA_URLS.employees);
    state.employees = Array.isArray(data.employees) ? data.employees : [];

    elements.employeeSelect.replaceChildren();

    state.employees.forEach(employee => {
        const option = document.createElement('option');
        option.value = employee.id;
        option.textContent = employee.name;
        elements.employeeSelect.appendChild(option);
    });

    if (state.employees.length === 0) {
        elements.employeeSelect.appendChild(
            new Option('Нет сотрудников в архиве', '')
        );

        elements.employeeSelect.disabled = true;
        elements.employeeSelectButton.disabled = true;
        elements.employeeName.textContent = 'Нет сотрудников';
        elements.employeeMeta.textContent = 'Список сотрудников пуст';
        return;
    }

    elements.employeeSelect.disabled = false;
    elements.employeeSelectButton.disabled = false;

    await selectEmployee(state.employees[0].id);
}

function getSelectedEmployee() {
    return state.employees.find(
        employee => Number(employee.id) === Number(state.selectedEmployeeId)
    ) || null;
}

async function selectEmployee(employeeId) {
    const employee = state.employees.find(
        item => Number(item.id) === Number(employeeId)
    );

    if (!employee) return;

    state.selectedEmployeeId = Number(employee.id);
    state.activeChatId = null;
    state.activeMessages = [];
    state.chatSearch = '';
    state.messageSearch = '';

    elements.chatSearch.value = '';
    elements.messageSearchInput.value = '';
    elements.messageSearch.hidden = true;
    elements.detailsPanel.hidden = true;
    elements.conversationHeader.hidden = true;
    elements.messagesArea.hidden = true;
    elements.emptyConversation.hidden = false;
    elements.app.classList.remove('chat-open');

    updateEmployeeSelector(employee);

    elements.chatList.replaceChildren(
        createElement('div', 'loading-state', 'Загрузка переписок...')
    );

    try {
        const data = await fetchJSON(employee.chatsUrl);

        if (state.selectedEmployeeId !== Number(employee.id)) return;

        state.chats = Array.isArray(data.chats) ? data.chats : [];
        renderChatList();

        elements.archiveInfo.textContent =
            `${employee.name} · ${state.chats.length} ${getWordForm(state.chats.length, ['чат', 'чата', 'чатов'])}`;

        elements.emptyConversation.querySelector('h2').textContent =
            `Архив: ${employee.name}`;

        elements.emptyConversation.querySelector('p').textContent =
            'Выберите чат из списка слева, чтобы просмотреть историю сообщений.';

    } catch (error) {
        console.error(error);
        state.chats = [];
        showError(elements.chatList, 'Не удалось загрузить список чатов');
        elements.chatCount.textContent = '0';
        elements.archiveInfo.textContent = 'Ошибка загрузки архива';
    }
}

/* ---------------------------------------------------------
   Список чатов
--------------------------------------------------------- */

function getLastMessage(chat) {
    return chat.lastMessage || null;
}

function getLastActivity(chat) {
    const lastMessage = getLastMessage(chat);
    return lastMessage ? new Date(lastMessage.date).getTime() : 0;
}

function getFilteredChats() {
    let chats = [...state.chats];

    if (state.chatFilter !== 'all') {
        chats = chats.filter(chat => chat.type === state.chatFilter);
    }

    if (state.chatSearch.trim()) {
        const query = state.chatSearch.toLocaleLowerCase('ru');

        chats = chats.filter(chat => {
            const participantNames = (chat.participants || [])
                .map(person => person.name).join(' ');

            const lastMessage = getLastMessage(chat);

            const searchableText = [
                chat.title,
                participantNames,
                lastMessage?.text || '',
                lastMessage?.author || ''
            ].join(' ').toLocaleLowerCase('ru');

            return searchableText.includes(query);
        });
    }

    chats.sort((a, b) => {
        const difference = getLastActivity(a) - getLastActivity(b);
        return state.sortDescending ? -difference : difference;
    });

    return chats;
}

function renderChatList() {
    const chats = getFilteredChats();

    elements.chatList.replaceChildren();
    elements.chatCount.textContent = state.chats.length;

    if (chats.length === 0) {
        elements.chatList.appendChild(
            createElement('div', 'no-results', 'Чаты не найдены')
        );
        return;
    }

    chats.forEach(chat => {
        const lastMessage = getLastMessage(chat);

        const item = createElement(
            'div',
            'chat-item' + (
                Number(chat.id) === Number(state.activeChatId)
                    ? ' active'
                    : ''
            )
        );

        item.dataset.chatId = chat.id;
        item.setAttribute('role', 'button');
        item.tabIndex = 0;
        item.setAttribute('aria-label', `Открыть чат: ${chat.title}`);

        const avatar = createChatAvatar(chat);

        const info = createElement('div', 'chat-item-info');
        const name = createElement('div', 'chat-item-name', chat.title);

        const preview = createElement(
            'div',
            'chat-item-preview',
            lastMessage
                ? `${lastMessage.author}: ${lastMessage.text}`
                : 'Нет сообщений'
        );

        info.append(name, preview);

        const meta = createElement('div', 'chat-item-meta');

        const date = createElement(
            'div',
            'chat-item-date',
            lastMessage ? formatShortDate(lastMessage.date) : ''
        );

        const type = createElement(
            'div',
            'chat-type-indicator',
            chat.type === 'group' ? 'Группа' : 'Личный'
        );

        meta.append(date, type);
        item.append(avatar, info, meta);

        item.addEventListener('click', () => openChat(chat.id));

        item.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openChat(chat.id);
            }
        });

        elements.chatList.appendChild(item);
    });
}

/* ---------------------------------------------------------
   Открытие чата и загрузка сообщений
--------------------------------------------------------- */

async function openChat(chatId) {
    const chat = getChatById(chatId);
    if (!chat) return;

    state.activeChatId = Number(chatId);
    state.activeMessages = [];
    state.messageSearch = '';

    elements.messageSearchInput.value = '';
    elements.messageSearch.hidden = true;
    elements.emptyConversation.hidden = true;
    elements.conversationHeader.hidden = false;
    elements.messagesArea.hidden = false;
    elements.detailsPanel.hidden = true;

    elements.messagesList.replaceChildren(
        createElement('div', 'loading-state', 'Загрузка сообщений...')
    );

    const headerAvatar = createChatAvatar(chat);

elements.activeChatAvatar.replaceChildren(
    ...headerAvatar.childNodes
);

if (!elements.activeChatAvatar.querySelector('img')) {
    elements.activeChatAvatar.textContent = headerAvatar.textContent;
}
    elements.activeChatName.textContent = chat.title;

    const participantCount = (chat.participants || []).length;

    elements.activeChatMeta.textContent =
        `${chat.type === 'group' ? 'Групповая переписка' : 'Личная переписка'} · ` +
        `${participantCount} ${getWordForm(participantCount, ['участник', 'участника', 'участников'])}`;

    elements.app.classList.add('chat-open');
    renderChatList();

    try {
        const data = await fetchJSON(chat.messagesUrl);

        if (state.activeChatId !== Number(chatId)) return;

        state.activeMessages = Array.isArray(data.messages)
            ? data.messages
            : [];

        renderMessages(chat);

    } catch (error) {
        console.error(error);

        if (state.activeChatId === Number(chatId)) {
            showError(
                elements.messagesList,
                'Не удалось загрузить сообщения этого чата'
            );
        }
    }
}

/* ---------------------------------------------------------
   Сообщения
--------------------------------------------------------- */

function decodeBitrixEmojis(text) {
    return String(text).replace(/:([0-9a-fA-F]{8,}):/g, (match, hex) => {
        if (hex.length % 2 !== 0) {
            return match;
        }

        try {
            const bytes = new Uint8Array(
                hex.match(/.{2}/g).map(byte => parseInt(byte, 16))
            );

            return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        } catch (error) {
            return match;
        }
    });
}

function appendHighlightedText(container, text, query) {
    const decodedText = decodeBitrixEmojis(text);

    if (!query) {
        container.appendChild(document.createTextNode(decodedText));
        return;
    }

    const lowerText = decodedText.toLocaleLowerCase('ru');
    const lowerQuery = query.toLocaleLowerCase('ru');
    let position = 0;

    while (position < decodedText.length) {
        const index = lowerText.indexOf(lowerQuery, position);

        if (index === -1) {
            container.appendChild(
                document.createTextNode(decodedText.slice(position))
            );
            break;
        }

        if (index > position) {
            container.appendChild(
                document.createTextNode(decodedText.slice(position, index))
            );
        }

        container.appendChild(createElement(
            'mark',
            'message-highlight',
            decodedText.slice(index, index + query.length)
        ));

        position = index + query.length;
    }
}
/* =========================================================
   IMAGE LIGHTBOX
   Просмотр изображений поверх переписки
   ========================================================= */

let imageLightbox = null;
let lightboxImage = null;
let lightboxScale = 1;
let lightboxTouchStartY = 0;
let lightboxPreviousOverflow = '';

function createImageLightbox() {
    if (imageLightbox) return;

    imageLightbox = document.createElement('div');
    imageLightbox.className = 'image-lightbox';
    imageLightbox.hidden = true;

    const closeButton = document.createElement('button');
    closeButton.className = 'image-lightbox__close';
    closeButton.type = 'button';
    closeButton.textContent = '×';
    closeButton.setAttribute('aria-label', 'Закрыть');

    const toolbar = document.createElement('div');
    toolbar.className = 'image-lightbox__toolbar';

    const zoomOut = document.createElement('button');
    zoomOut.type = 'button';
    zoomOut.textContent = '−';
    zoomOut.setAttribute('aria-label', 'Уменьшить');

    const zoomReset = document.createElement('button');
    zoomReset.type = 'button';
    zoomReset.textContent = 'Сбросить';

    const zoomIn = document.createElement('button');
    zoomIn.type = 'button';
    zoomIn.textContent = '+';
    zoomIn.setAttribute('aria-label', 'Увеличить');

    toolbar.append(zoomOut, zoomReset, zoomIn);

    const imageContainer = document.createElement('div');
    imageContainer.className = 'image-lightbox__image-container';

    lightboxImage = document.createElement('img');
    lightboxImage.className = 'image-lightbox__image';
    lightboxImage.alt = '';

    imageContainer.appendChild(lightboxImage);

    imageLightbox.append(closeButton, toolbar, imageContainer);
    document.body.appendChild(imageLightbox);

    function updateZoom() {
        lightboxImage.style.transform = `scale(${lightboxScale})`;
    }

    function changeZoom(amount) {
        lightboxScale = Math.min(5, Math.max(0.5, lightboxScale + amount));
        updateZoom();
    }

    function resetZoom() {
        lightboxScale = 1;
        updateZoom();
    }

    closeButton.addEventListener('click', closeImageLightbox);

    zoomIn.addEventListener('click', () => changeZoom(0.25));
    zoomOut.addEventListener('click', () => changeZoom(-0.25));
    zoomReset.addEventListener('click', resetZoom);

    imageLightbox.addEventListener('click', event => {
    if (
        event.target === imageLightbox ||
        event.target === imageContainer
    ) {
        closeImageLightbox();
    }
});

    imageContainer.addEventListener('wheel', event => {
        event.preventDefault();
        changeZoom(event.deltaY < 0 ? 0.15 : -0.15);
    }, { passive: false });

    imageContainer.addEventListener('touchstart', event => {
        lightboxTouchStartY = event.touches[0].clientY;
    }, { passive: true });

    imageContainer.addEventListener('touchend', event => {
        const touchEndY = event.changedTouches[0].clientY;
        const distance = touchEndY - lightboxTouchStartY;

        if (distance > 100 && lightboxScale <= 1) {
            closeImageLightbox();
        }
    }, { passive: true });

    imageLightbox._resetZoom = resetZoom;
}

function openImageLightbox(src, alt = '') {

    createImageLightbox();

    lightboxImage.src = src;
    lightboxImage.alt = alt;

    imageLightbox._resetZoom();

    lightboxPreviousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    imageLightbox.hidden = false;
}

function closeImageLightbox() {
    if (!imageLightbox || imageLightbox.hidden) return;

    imageLightbox.hidden = true;
    lightboxImage.src = '';

    document.body.style.overflow = lightboxPreviousOverflow;
}

function renderMessages(chat) {
    const query = state.messageSearch.trim();

    let messages = [...state.activeMessages].sort(
        (a, b) => new Date(a.date) - new Date(b.date)
    );

    if (query) {
        const normalizedQuery = query.toLocaleLowerCase('ru');

        messages = messages.filter(message =>
            (message.text || '').toLocaleLowerCase('ru').includes(normalizedQuery) ||
            (message.author || '').toLocaleLowerCase('ru').includes(normalizedQuery)
        );
    }

    elements.messagesList.replaceChildren();

    if (messages.length === 0) {
        elements.messagesList.appendChild(createElement(
            'div',
            'no-results',
            query
                ? 'Сообщения по вашему запросу не найдены'
                : 'В этом чате пока нет сообщений'
        ));
        return;
    }

    let previousDate = '';

    messages.forEach(message => {
        const dateKey = new Date(message.date).toLocaleDateString('ru-RU');

        if (dateKey !== previousDate) {
            const separator = createElement('div', 'message-date');

            separator.appendChild(
                createElement('span', '', formatDate(message.date))
            );

            elements.messagesList.appendChild(separator);
            previousDate = dateKey;
        }

        const isSelectedEmployee =
            Number(message.authorId) === Number(state.selectedEmployeeId);

        const messageElement = createElement(
            'article',
            'message' + (isSelectedEmployee ? ' target-employee' : '')
        );

        const avatar = createUserAvatar(
            message.authorId,
            message.author,
            'message-avatar'
        );

        const content = createElement('div', 'message-content');

        const author = createElement(
            'div',
            'message-author',
            message.author || 'Неизвестный участник'
        );

        const bubble = createElement('div', 'message-bubble');

        appendHighlightedText(bubble, message.text || '', query);
        content.append(author, bubble);

        if (Array.isArray(message.attachments) && message.attachments.length > 0) {
            const attachments = createElement('div', 'message-attachments');

            message.attachments.forEach(file => {
                const name = file.name || 'Файл';
                const extension = getFileExtension(name).toLowerCase();
                const mime = (file.contentType || '').toLowerCase();

                const sizeBytes = Number(file.size);
                let sizeLabel = 'Размер неизвестен';

                if (Number.isFinite(sizeBytes) && sizeBytes > 0) {
                    if (sizeBytes < 1024) {
                        sizeLabel = sizeBytes + ' Б';
                    } else if (sizeBytes < 1024 * 1024) {
                        sizeLabel = (sizeBytes / 1024).toFixed(1) + ' КБ';
                    } else {
                        sizeLabel = (sizeBytes / (1024 * 1024)).toFixed(1) + ' МБ';
                    }
                }

                const filePath = typeof file.path === 'string'
                    ? file.path
                    : '';

                const safePath =
                    filePath &&
                    !filePath.startsWith('/') &&
                    !filePath.split('/').includes('..');

                const isImage =
                    mime.startsWith('image/') ||
                    ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(extension);

                const isAudio =
                    mime.startsWith('audio/') ||
                    ['mp3', 'm4a', 'wav', 'ogg', 'oga', 'aac'].includes(extension);

                const isVideo =
                    mime.startsWith('video/') ||
                    ['mp4', 'webm', 'ogv', 'mov'].includes(extension);

                if (!safePath) {
                    const attachment = createElement('div', 'attachment attachment-unavailable');
                    const icon = createElement('div', 'attachment-icon', getFileExtension(name));
                    const info = createElement('div', 'attachment-info');
                    info.append(
                        createElement('div', 'attachment-name', name),
                        createElement('div', 'attachment-size', 'Файл недоступен в архиве')
                    );
                    attachment.append(icon, info);
                    attachments.appendChild(attachment);
                    return;
                }

                if (isImage) {
                    const preview = createElement('a', 'attachment-image-link');
                    preview.href = filePath;

                    preview.addEventListener('click', event => {
                        event.preventDefault();
                        openImageLightbox(filePath, name);
                    });

                    const image = createElement('img', 'attachment-preview');
                    image.src = filePath;
                    image.alt = name;
                    image.loading = 'lazy';

                    preview.appendChild(image);
                    attachments.appendChild(preview);

                    const info = createElement(
                        'div',
                        'attachment-info attachment-media-info'
                    );

                    info.append(
                        createElement('div', 'attachment-name', name),
                        createElement('div', 'attachment-size', sizeLabel)
                    );

                    attachments.appendChild(info);

                } else if (isAudio || isVideo) {
                    const mediaBlock = createElement('div', 'attachment-media');

                    const info = createElement(
                        'div',
                        'attachment-info attachment-media-info'
                    );

                    info.append(
                        createElement('div', 'attachment-name', name),
                        createElement('div', 'attachment-size', sizeLabel)
                    );

                    const player = createElement(
                        isAudio ? 'audio' : 'video',
                        isAudio ? 'attachment-audio' : 'attachment-video'
                    );

                    player.src = filePath;
                    player.controls = true;
                    player.preload = 'metadata';

                    if (isVideo) {
                        player.playsInline = true;
                    }

                    mediaBlock.append(info, player);
                    attachments.appendChild(mediaBlock);

                } else {
                    const attachment = createElement('a', 'attachment');
                    attachment.href = filePath;
                    attachment.target = '_blank';
                    attachment.rel = 'noopener noreferrer';

                    const icon = createElement(
                        'div',
                        'attachment-icon',
                        getFileExtension(name)
                    );

                    const info = createElement('div', 'attachment-info');

                    info.append(
                        createElement('div', 'attachment-name', name),
                        createElement('div', 'attachment-size', sizeLabel)
                    );

                    attachment.append(icon, info);
                    attachments.appendChild(attachment);
                }
            });

            content.appendChild(attachments);
        }

        content.appendChild(
            createElement('div', 'message-time', formatTime(message.date))
        );

        messageElement.append(avatar, content);
        elements.messagesList.appendChild(messageElement);
    });
}

function getFileExtension(filename) {
    const extension = filename.split('.').pop();
    return extension ? extension.slice(0, 4).toUpperCase() : 'FILE';
}

/* ---------------------------------------------------------
   Информация о чате
--------------------------------------------------------- */

function renderChatDetails(chat) {
    elements.chatDetailsContent.replaceChildren();

    const participantsSection = createElement('div', 'details-section');

    participantsSection.appendChild(createElement(
        'div',
        'details-section-title',
        `Участники · ${(chat.participants || []).length}`
    ));

    (chat.participants || []).forEach(person => {
        const participant = createElement('div', 'participant');

        participant.append(
            createElement(
                'div',
                'participant-avatar',
                getInitials(person.name)
            ),
            createElement('div', 'participant-name', person.name)
        );

        participantsSection.appendChild(participant);
    });

    const infoSection = createElement('div', 'details-section');

    infoSection.appendChild(
        createElement('div', 'details-section-title', 'Информация')
    );

    infoSection.appendChild(createElement(
        'div',
        'participant-name',
        chat.type === 'group' ? 'Групповой чат' : 'Личная переписка'
    ));

    infoSection.appendChild(createElement(
        'div',
        'participant-name',
        `Сообщений: ${chat.messageCount ?? state.activeMessages.length}`
    ));

    elements.chatDetailsContent.append(participantsSection, infoSection);
}

/* ---------------------------------------------------------
   Обработчики событий
--------------------------------------------------------- */

// Кастомный селект сотрудников

elements.employeeSelectButton.addEventListener(
    'click',
    toggleEmployeeDropdown
);

elements.employeeDropdownSearch.addEventListener(
    'input',
    renderEmployeeDropdown
);

document.addEventListener('click', event => {
    if (!elements.employeeSelector.contains(event.target)) {
        closeEmployeeDropdown();
    }
});

// Синхронизация скрытого select

elements.employeeSelect.addEventListener('change', event => {
    selectEmployee(Number(event.target.value));
});

// Поиск чатов

elements.chatSearch.addEventListener('input', event => {
    state.chatSearch = event.target.value;
    renderChatList();
});

// Фильтры

elements.chatFilters.addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;

    state.chatFilter = button.dataset.filter;

    elements.chatFilters.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.toggle('active', tab === button);
    });

    renderChatList();
});

// Сортировка

elements.sortChats.addEventListener('click', () => {
    state.sortDescending = !state.sortDescending;

    elements.sortChats.textContent = state.sortDescending
        ? 'Сначала новые ↓'
        : 'Сначала старые ↑';

    renderChatList();
});

// Поиск сообщений

elements.messageSearchButton.addEventListener('click', () => {
    elements.messageSearch.hidden = !elements.messageSearch.hidden;

    if (!elements.messageSearch.hidden) {
        elements.messageSearchInput.focus();
    } else {
        state.messageSearch = '';
        elements.messageSearchInput.value = '';

        const chat = getChatById(state.activeChatId);
        if (chat) renderMessages(chat);
    }
});

elements.messageSearchInput.addEventListener('input', event => {
    state.messageSearch = event.target.value;

    const chat = getChatById(state.activeChatId);
    if (chat) renderMessages(chat);
});

elements.closeMessageSearch.addEventListener('click', () => {
    state.messageSearch = '';
    elements.messageSearchInput.value = '';
    elements.messageSearch.hidden = true;

    const chat = getChatById(state.activeChatId);
    if (chat) renderMessages(chat);
});

// Информация о чате

elements.detailsButton.addEventListener('click', () => {
    const chat = getChatById(state.activeChatId);
    if (!chat) return;

    renderChatDetails(chat);
    elements.detailsPanel.hidden = !elements.detailsPanel.hidden;
});

elements.closeDetails.addEventListener('click', () => {
    elements.detailsPanel.hidden = true;
});

// Мобильная навигация

elements.mobileBack.addEventListener('click', () => {
    elements.app.classList.remove('chat-open');
});

// Глобальные клавиши

document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        elements.chatSearch.focus();
    }

    if (event.key === 'Escape') {
        closeEmployeeDropdown();

        elements.detailsPanel.hidden = true;

        if (!elements.messageSearch.hidden) {
            elements.closeMessageSearch.click();
        }
    }
});

/* ---------------------------------------------------------
   Запуск
--------------------------------------------------------- */

async function initApp() {
    try {
        await loadUsers();
        await loadEmployees();

        console.log('Bitrix Archive initialized');
        console.log('Employees:', state.employees.length);

    } catch (error) {
        console.error(error);

        elements.employeeSelect.replaceChildren(
            new Option('Ошибка загрузки сотрудников', '')
        );

        elements.employeeSelect.disabled = true;
        elements.employeeSelectButton.disabled = true;

        showError(
            elements.chatList,
            'Не удалось загрузить данные архива'
        );

        elements.archiveInfo.textContent = 'Ошибка загрузки данных';
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
