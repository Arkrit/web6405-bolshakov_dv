'use strict';

const tableBody = document.getElementById('spells-body');
const statusBox = document.getElementById('spells-status');
const refreshButton = document.getElementById('refresh-spells');
let loading = false;

async function loadSpells() {
    if (loading) return;
    loading = true;
    refreshButton.disabled = true;
    statusBox.textContent = 'Загрузка заклинаний...';
    statusBox.classList.remove('hint--error');

    try {
        const response = await fetch('http://localhost:8000/spells', { cache: 'no-store' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const result = await response.json();
        if (!Array.isArray(result.data)) throw new Error('Некорректные данные');

        const rows = document.createDocumentFragment();
        for (const spell of result.data) {
            const values = [spell.name, spell.level, spell.casting, spell.school, spell.distance];
            if (values.some(value => typeof value !== 'string')) {
                throw new Error('Некорректная запись в каталоге');
            }
            const row = document.createElement('tr');
            values.forEach((value, index) => {
                const cell = document.createElement('td');
                if (index === 0 && typeof spell.id === 'string' && document.getElementById(spell.id)) {
                    const link = document.createElement('a');
                    link.href = '#' + spell.id;
                    link.textContent = value;
                    cell.appendChild(link);
                } else {
                    cell.textContent = value;
                }
                if (index === 1 || index === 2) cell.className = 'center';
                if (index === 4) cell.className = 'right';
                row.appendChild(cell);
            });
            rows.appendChild(row);
        }
        tableBody.replaceChildren(rows);
        statusBox.textContent = 'Обновлено: ' + new Date().toLocaleTimeString('ru-RU');
    } catch (error) {
        statusBox.textContent = 'Ошибка загрузки. Проверьте сервер. ' + error.message;
        statusBox.classList.add('hint--error');
    } finally {
        loading = false;
        refreshButton.disabled = false;
    }
}

refreshButton.addEventListener('click', loadSpells);
loadSpells();
setInterval(loadSpells, 300000);
