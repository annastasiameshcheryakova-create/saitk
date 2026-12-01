const STORAGE_KEY = 'granit03_to_requests';

const defaultRequests = [
    {
        id: 101,
        equipment: 'Дробарка щокова СМД-110',
        description: 'Планова заміна футерувальних плит та перевірка підшипників (Дробильно-сортувальний цех)',
        assignee: 'Коваленко О.В.',
        priority: 'Високий',
        status: 'В роботі',
        date: '2026-11-26'
    },
    {
        id: 102,
        equipment: 'Конвеєр стрічковий №3',
        description: 'Регулювання натягу стрічки та заміна двох роликоопор (Дробильно-сортувальний цех)',
        assignee: 'Бондаренко І.М.',
        priority: 'Середній',
        status: 'Виконано',
        date: '2026-11-25'
    },
    {
        id: 103,
        equipment: 'Екскаватор кар’єрний ЕКГ-5А',
        description: 'Діагностика гідросистеми та долив мастила (Кар’єрне управління)',
        assignee: 'Мельник С.П.',
        priority: 'Високий',
        status: 'Нова',
        date: '2026-11-28'
    },
    {
        id: 104,
        equipment: 'Насосна станція водовідливу',
        description: 'Профілактичний огляд електродвигуна №2 (Енергомеханічна служба)',
        assignee: 'Коваленко О.В.',
        priority: 'Низький',
        status: 'Виконано',
        date: '2026-11-24'
    }
];

let requests = JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultRequests;

function startCountdown() {
    let totalSeconds = (2 * 86400) + (14 * 3600) + (45 * 60) + 30;

    setInterval(() => {
        if (totalSeconds <= 0) return;
        totalSeconds--;

        const days = Math.floor(totalSeconds / 86400);
        const hours = Math.floor((totalSeconds % 86400) / 3600);
        const mins = Math.floor((totalSeconds % 3600) / 60);
        const secs = totalSeconds % 60;

        const elDays = document.getElementById('cd-days');
        if (elDays) {
            elDays.textContent = String(days).padStart(2, '0');
            document.getElementById('cd-hours').textContent = String(hours).padStart(2, '0');
            document.getElementById('cd-mins').textContent = String(mins).padStart(2, '0');
            document.getElementById('cd-secs').textContent = String(secs).padStart(2, '0');
        }
    }, 1000);
}

window.orderService = function(serviceName) {
    switchTab('create');
    const equipInput = document.getElementById('pubEquipment');
    if (equipInput) {
        equipInput.value = serviceName;
        equipInput.focus();
    }
};

window.scrollToServices = function() {
    const el = document.getElementById('servicesSection');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
};

window.switchTab = function(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.add('hidden');
        tab.style.animation = 'none';
        tab.offsetHeight;
        tab.style.animation = null;
    });

    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    const targetTab = document.getElementById(`tab-${tabName}`);
    if (targetTab) targetTab.classList.remove('hidden');

    const activeBtn = document.querySelector(`.nav-btn[data-tab="${tabName}"]`);
    if (activeBtn) activeBtn.classList.add('active');

    if (tabName !== 'create') {
        document.getElementById('successAlert').classList.add('hidden');
    }

    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

function saveToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
}

function updateStatsAndChart() {
    const total = requests.length;
    const newCount = requests.filter(r => r.status === 'Нова').length;
    const progressCount = requests.filter(r => r.status === 'В роботі').length;
    const doneCount = requests.filter(r => r.status === 'Виконано').length;

    document.getElementById('totalCount').textContent = total;
    document.getElementById('newCount').textContent = newCount;
    document.getElementById('progressCount').textContent = progressCount;
    document.getElementById('doneCount').textContent = doneCount;

    const navBadge = document.getElementById('navTotalBadge');
    if (navBadge) navBadge.textContent = total;

    const chartData = [
        { label: 'Виконано', count: doneCount, color: '#10b981' },
        { label: 'В роботі', count: progressCount, color: '#f59e0b' },
        { label: 'Нові', count: newCount, color: '#3b82f6' }
    ];

    const chartContainer = document.getElementById('chartContainer');
    chartContainer.innerHTML = chartData.map(item => {
        const percent = total > 0 ? Math.round((item.count / total) * 100) : 0;
        return `
            <div class="chart-row">
                <span class="chart-label">${item.label}</span>
                <div class="chart-bar-bg">
                    <div class="chart-bar-fill" style="width: ${percent}%; background: ${item.color};"></div>
                </div>
                <span class="chart-val">${item.count} (${percent}%)</span>
            </div>
        `;
    }).join('');
}

const publicRequestForm = document.getElementById('publicRequestForm');
publicRequestForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const applicant = document.getElementById('pubApplicant').value.trim();
    const department = document.getElementById('pubDepartment').value;
    const equipment = document.getElementById('pubEquipment').value.trim();
    const description = document.getElementById('pubDescription').value.trim();
    const priority = document.getElementById('pubPriority').value;
    const assigneeRaw = document.getElementById('pubAssignee').value.trim();

    const newId = requests.length > 0 ? Math.max(...requests.map(r => r.id)) + 1 : 101;
    const today = new Date().toISOString().split('T')[0];

    requests.unshift({
        id: newId,
        equipment: equipment,
        description: `${description} [${department}, замовник: ${applicant}]`,
        assignee: assigneeRaw || 'Призначається диспетчером',
        priority: priority,
        status: 'Нова',
        date: today
    });

    saveToStorage();
    renderAll();
    publicRequestForm.reset();

    const alertBox = document.getElementById('successAlert');
    alertBox.classList.remove('hidden');
});

const tableBody = document.getElementById('requestsTableBody');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const priorityFilter = document.getElementById('priorityFilter');

function renderTable() {
    const query = searchInput.value.toLowerCase();
    const statusVal = statusFilter.value;
    const priorityVal = priorityFilter.value;

    const filtered = requests.filter(req => {
        const matchesSearch =
            req.equipment.toLowerCase().includes(query) ||
            req.description.toLowerCase().includes(query) ||
            req.assignee.toLowerCase().includes(query);
        const matchesStatus = statusVal === 'all' || req.status === statusVal;
        const matchesPriority = priorityVal === 'all' || req.priority === priorityVal;

        return matchesSearch && matchesStatus && matchesPriority;
    });

    if (filtered.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:#64748b;">Заявок не знайдено</td></tr>`;
        return;
    }

    tableBody.innerHTML = filtered.map(req => `
        <tr>
            <td><strong>#${req.id}</strong></td>
            <td>${req.equipment}</td>
            <td>${req.description}</td>
            <td>${req.assignee}</td>
            <td><span class="priority-${req.priority}">${req.priority}</span></td>
            <td><span class="badge status-${req.status}">${req.status}</span></td>
            <td>${req.date}</td>
            <td class="actions-cell">
                <button class="btn-sm btn-edit" onclick="editRequest(${req.id})">Ред.</button>
                <button class="btn-sm btn-delete" onclick="deleteRequest(${req.id})">Вид.</button>
            </td>
        </tr>
    `).join('');
}

const modal = document.getElementById('requestModal');
const requestForm = document.getElementById('requestForm');

function closeModal() {
    modal.classList.add('hidden');
    requestForm.reset();
}

document.getElementById('closeModalBtn').addEventListener('click', closeModal);
document.getElementById('cancelBtn').addEventListener('click', closeModal);

window.editRequest = function(id) {
    const req = requests.find(r => r.id === id);
    if (!req) return;

    document.getElementById('requestId').value = req.id;
    document.getElementById('equipmentInput').value = req.equipment;
    document.getElementById('descriptionInput').value = req.description;
    document.getElementById('assigneeInput').value = req.assignee;
    document.getElementById('priorityInput').value = req.priority;
    document.getElementById('statusInput').value = req.status;

    modal.classList.remove('hidden');
};

requestForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const idVal = Number(document.getElementById('requestId').value);
    const index = requests.findIndex(r => r.id === idVal);

    if (index !== -1) {
        requests[index] = {
            ...requests[index],
            equipment: document.getElementById('equipmentInput').value.trim(),
            description: document.getElementById('descriptionInput').value.trim(),
            assignee: document.getElementById('assigneeInput').value.trim(),
            priority: document.getElementById('priorityInput').value,
            status: document.getElementById('statusInput').value
        };
        saveToStorage();
        renderAll();
    }
    closeModal();
});

window.deleteRequest = function(id) {
    if (confirm(`Видалити заявку #${id}?`)) {
        requests = requests.filter(r => r.id !== id);
        saveToStorage();
        renderAll();
    }
};

searchInput.addEventListener('input', renderTable);
statusFilter.addEventListener('change', renderTable);
priorityFilter.addEventListener('change', renderTable);

function renderAll() {
    updateStatsAndChart();
    renderTable();
}

startCountdown();
renderAll();
