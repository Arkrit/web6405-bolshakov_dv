'use strict';

const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const CONSOLE_COLORS = {
    accent: cssVar('--color-accent') || '#624b91',
    primary: cssVar('--color-primary') || '#49366f',
    muted: cssVar('--color-text-muted') || '#6b6284'
};

class SpellApplication {
    static count = 0;

    constructor({ name, email, password, agreement }) {
        this.name = name;
        this.email = email;
        this.password = password;
        this.agreement = agreement;
        this.createdAt = new Date();
        this.id = ++SpellApplication.count;
    }

    get maskedPassword() {
        return '*'.repeat(this.password.length);
    }

    get formattedDate() {
        return this.createdAt.toLocaleString('ru-RU');
    }

    printFormatted() {
        console.groupCollapsed(`%cЗаявка №${this.id} — ${this.name}`, `color: ${CONSOLE_COLORS.accent}; font-weight: bold;`);
        const rows = [
            ['Имя мага', this.name],
            ['Почта', this.email],
            ['Пароль', this.maskedPassword],
            ['Согласие', this.agreement ? 'дано' : 'не дано'],
            ['Создана', this.formattedDate]
        ];
        rows.forEach(([label, value]) => {
            console.log(`%c${label}:%c ${value}`, `color: ${CONSOLE_COLORS.primary}; font-weight: bold;`, `color: ${CONSOLE_COLORS.accent};`);
        });
        console.table(Object.fromEntries(rows));
        console.log(`%cВсего заявок: ${SpellApplication.count}`, `color: ${CONSOLE_COLORS.muted};`);
        console.groupEnd();
    }

    getSummary() {
        return `Заявка №${this.id}: ${this.name} (${this.email})`;
    }
}

const form = document.getElementById('application-form');
const statusBox = document.getElementById('form-status');
const submitButton = form.querySelector('button[type="submit"]');
const fields = [form.elements.name, form.elements.email,
                form.elements.password, form.elements.agreement];

function validateField(field) {
    let error = '';
    switch (field.name) {
        case 'name':
            if (field.value.trim().length < 2) error = 'Введите имя (не менее 2 символов).';
            break;
        case 'email':
            if (!field.value.trim() || field.validity.typeMismatch) error = 'Введите корректную электронную почту.';
            break;
        case 'password':
            if (field.value.length < 6) error = 'Пароль должен содержать не менее 6 символов.';
            break;
        case 'agreement':
            if (!field.checked) error = 'Необходимо согласие на обработку данных.';
            break;
    }
    const hint = document.getElementById(field.id + '-hint');
    hint.textContent = error || 'Заполнено верно.';
    hint.classList.toggle('hint--error', Boolean(error));
    hint.classList.toggle('hint--success', !error);
    field.classList.toggle('field--error', Boolean(error));
    field.setAttribute('aria-invalid', String(Boolean(error)));
    return !error;
}

function showStatus(message, error = false) {
    statusBox.textContent = message;
    statusBox.classList.add('form-status--visible');
    statusBox.classList.toggle('status--error', error);
}

fields.forEach(field => {
    field.addEventListener(field.type === 'checkbox' ? 'change' : 'input', () => {
        validateField(field);
        statusBox.classList.remove('form-status--visible');
    });
    field.addEventListener('blur', () => validateField(field));
});

form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitButton.disabled) return;

    const results = fields.map(validateField);
    if (results.includes(false)) {
        showStatus('Исправьте ошибки в форме.', true);
        fields[results.indexOf(false)].focus();
        return;
    }

    const data = {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        password: form.elements.password.value,
        agreement: form.elements.agreement.checked
    };
    submitButton.disabled = true;
    fields.forEach(field => field.disabled = true);
    showStatus('Отправка заявки...');

    try {
        const response = await fetch('http://localhost:8000/applications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const result = await response.json();
        if (result.success !== true) throw new Error('Неожиданный ответ сервера');

        const application = new SpellApplication(data);
        application.printFormatted();
        showStatus(application.getSummary() + '. Заявка отправлена.');
        form.reset();
        fields.forEach(field => {
            const hint = document.getElementById(field.id + '-hint');
            hint.textContent = '';
            hint.classList.remove('hint--error', 'hint--success');
            field.classList.remove('field--error');
            field.removeAttribute('aria-invalid');
        });
    } catch (error) {
        showStatus('Не удалось отправить заявку. Проверьте сервер. ' + error.message, true);
    } finally {
        submitButton.disabled = false;
        fields.forEach(field => field.disabled = false);
    }
});
