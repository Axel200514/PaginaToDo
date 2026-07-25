let tasks = [];
let currentFilter = 'all';
let searchQuery = '';
let currentPage = 1;
const TASKS_PER_PAGE = 5;
const STORAGE_KEY = 'advanced_todo_tasks_v2';

const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const categoryDropdown = document.getElementById('category-dropdown');
const priorityDropdown = document.getElementById('priority-dropdown');
const customDropdowns = document.querySelectorAll('.custom-dropdown');
const searchInput = document.getElementById('search-input');
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const taskStats = document.getElementById('task-stats');
const filterBtns = document.querySelectorAll('.filter-btn');
const btnExport = document.getElementById('btn-export');
const inputImport = document.getElementById('input-import');
const progressCircle = document.getElementById('progress-circle');
const progressText = document.getElementById('progress-text');
const toastContainer = document.getElementById('toast-container');
const editModal = document.getElementById('edit-modal');
const editTaskInput = document.getElementById('edit-task-input');
const btnCancelEdit = document.getElementById('btn-cancel-edit');
const btnSaveEdit = document.getElementById('btn-save-edit');
const taskTemplate = document.getElementById('task-template');

const btnPrevPage = document.getElementById('btn-prev-page');
const btnNextPage = document.getElementById('btn-next-page');
const pageIndicator = document.getElementById('page-indicator');
const paginationControls = document.getElementById('pagination-controls');

const btnSettings = document.getElementById('btn-settings');
const btnCloseSettings = document.getElementById('btn-close-settings');
const settingsModal = document.getElementById('settings-modal');
const statsCard = document.querySelector('.stats-card');

const btnTutorial = document.getElementById('btn-tutorial');

let currentEditId = null;
let tourGuide = null;

function init() {
    loadTasks();
    renderTasks();
    setupEventListeners();
    
    tourGuide = new TourGuide();
    
    // Auto-show tutorial on first visit
    if (!localStorage.getItem('tutorialShown')) {
        setTimeout(() => {
            tourGuide.start();
        }, 1000);
    }
}

function setupEventListeners() {
    const btnAddTask = document.getElementById('btn-add-task');
    btnAddTask.addEventListener('click', handleAddTask);
    taskForm.addEventListener('submit', handleAddTask);
    
    taskList.addEventListener('click', (e) => {
        const target = e.target;
        const taskItem = target.closest('.task-item');
        if (!taskItem) return;

        const id = taskItem.dataset.id;

        if (target.closest('.btn-delete')) {
            deleteTask(id);
        } else if (target.closest('.btn-edit')) {
            currentEditId = id;
            const currentText = tasks.find(t => t.id === id).text;
            editTaskInput.value = currentText;
            editModal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
            editTaskInput.focus();
        }
    });

    taskList.addEventListener('change', (e) => {
        if (e.target.classList.contains('task-checkbox')) {
            const id = e.target.closest('.task-item').dataset.id;
            toggleTask(id);
        }
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            currentPage = 1;
            renderTasks();
        });
    });

    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        currentPage = 1;
        renderTasks();
    });

    if (btnPrevPage) {
        btnPrevPage.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                renderTasks();
            }
        });
        btnNextPage.addEventListener('click', () => {
            currentPage++;
            renderTasks();
        });
    }

    btnExport.addEventListener('click', exportTasks);
    inputImport.addEventListener('change', importTasks);
    
    const btnExportDesktop = document.getElementById('btn-export-desktop');
    const inputImportDesktop = document.getElementById('input-import-desktop');
    if (btnExportDesktop) btnExportDesktop.addEventListener('click', exportTasks);
    if (inputImportDesktop) inputImportDesktop.addEventListener('change', importTasks);
    
    btnSettings.addEventListener('click', () => {
        settingsModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    });
    btnCloseSettings.addEventListener('click', () => {
        settingsModal.classList.add('hidden');
        document.body.style.overflow = '';
    });

    // Tutorial Modal Events
    if (btnTutorial) {
        btnTutorial.addEventListener('click', () => {
            tourGuide.start();
        });
    }
    statsCard.addEventListener('click', () => {
        if (window.innerWidth <= 600) {
            statsCard.classList.toggle('expanded');
        }
    });

    const btnToggleCreation = document.getElementById('btn-toggle-creation');
    const creationSection = document.querySelector('.creation-section');

    if (btnToggleCreation) {
        btnToggleCreation.addEventListener('click', () => {
            creationSection.classList.toggle('show');
            if (creationSection.classList.contains('show')) {
                taskInput.focus();
            } else {
                taskInput.blur();
            }
        });
    }

    customDropdowns.forEach(dropdown => {
        const selected = dropdown.querySelector('.dropdown-selected');
        const options = dropdown.querySelectorAll('.dropdown-option');
        const textSpan = dropdown.querySelector('.selected-text');

        selected.addEventListener('click', (e) => {
            e.stopPropagation();
            customDropdowns.forEach(d => {
                if (d !== dropdown) d.classList.remove('open');
            });
            dropdown.classList.toggle('open');
        });

        options.forEach(option => {
            option.addEventListener('click', () => {
                const value = option.dataset.value;
                const text = option.textContent;
                
                options.forEach(opt => opt.classList.remove('active'));
                option.classList.add('active');

                textSpan.textContent = text;
                dropdown.dataset.value = value;
                dropdown.classList.remove('open');
            });
        });
    });

    document.addEventListener('click', () => {
        customDropdowns.forEach(dropdown => dropdown.classList.remove('open'));
    });

    btnCancelEdit.addEventListener('click', () => {
        editModal.classList.add('hidden');
        document.body.style.overflow = '';
        currentEditId = null;
    });

    btnSaveEdit.addEventListener('click', () => {
        const newText = editTaskInput.value.trim();
        if (newText && currentEditId) {
            editTask(currentEditId, newText);
            showToast('Task updated', 'success');
        }
        editModal.classList.add('hidden');
        document.body.style.overflow = '';
        currentEditId = null;
    });
}

function loadTasks() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        try { tasks = JSON.parse(saved); } 
        catch (e) { tasks = []; }
    }
}

function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    updateStats();
}

function updateStats() {
    const total = tasks.length;
    const pending = tasks.filter(t => !t.completed).length;
    const completed = total - pending;
    
    taskStats.textContent = `${pending} pending, ${completed} completed`;

    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    progressText.textContent = `${percent}%`;
    
    const circumference = 326.7;
    const offset = circumference - (percent / 100) * circumference;
    progressCircle.style.strokeDashoffset = offset;
}

function handleAddTask(e) {
    e.preventDefault();
    const text = taskInput.value.trim();
    const category = categoryDropdown.dataset.value;
    const priority = priorityDropdown.dataset.value;

    if (!text) {
        showToast('Please write a goal before adding.', 'warning');
        return;
    }

    const newTask = {
        id: Date.now().toString(36) + Math.random().toString(36).substring(2, 9),
        text,
        category,
        priority,
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.unshift(newTask);
    saveTasks();
    currentPage = 1;
    renderTasks();
    showToast('Task added', 'success');
    
    taskInput.value = '';
    
    if (window.innerWidth <= 1050) {
        taskInput.blur();
        const creationSection = document.querySelector('.creation-section');
        if (creationSection) {
            creationSection.classList.remove('show');
        }
        
        setTimeout(() => {
            const filtersContainer = document.querySelector('.filters-container');
            if (filtersContainer) {
                filtersContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 150);
    } else {
        taskInput.focus();
    }
}

function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        saveTasks();
        
        const taskElement = document.querySelector(`.task-item[data-id="${id}"]`);
        if (taskElement) {
            taskElement.classList.toggle('completed', task.completed);
            const checkbox = taskElement.querySelector('.task-checkbox');
            if (checkbox) checkbox.disabled = true;
        }

        setTimeout(() => {
            renderTasks();
        }, 600);
        
        showToast(task.completed ? 'Task completed 🎉' : 'Task pending', 'success');
    }
}

function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
    showToast('Task deleted', 'success');
}

function editTask(id, newText) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.text = newText;
        saveTasks();
        renderTasks();
    }
}

function renderTasks() {
    let filteredTasks = tasks;
    
    if (currentFilter === 'pending') filteredTasks = tasks.filter(t => !t.completed);
    else if (currentFilter === 'completed') filteredTasks = tasks.filter(t => t.completed);

    if (searchQuery) {
        filteredTasks = filteredTasks.filter(t => t.text.toLowerCase().includes(searchQuery));
    }

    const priorityWeight = { high: 3, medium: 2, low: 1 };
    filteredTasks.sort((a, b) => {
        if (a.completed === b.completed) {
            return priorityWeight[b.priority] - priorityWeight[a.priority];
        }
        return a.completed ? 1 : -1;
    });

    const totalPages = Math.max(1, Math.ceil(filteredTasks.length / TASKS_PER_PAGE));
    if (currentPage > totalPages) currentPage = totalPages;
    const startIdx = (currentPage - 1) * TASKS_PER_PAGE;
    const paginatedTasks = filteredTasks.slice(startIdx, startIdx + TASKS_PER_PAGE);

    taskList.innerHTML = '';
    
    if (paginatedTasks.length === 0) {
        emptyState.classList.remove('hidden');
        if (paginationControls) paginationControls.style.display = 'none';
    } else {
        emptyState.classList.add('hidden');
        if (paginationControls) {
            paginationControls.style.display = filteredTasks.length > TASKS_PER_PAGE ? 'flex' : 'none';
            if (pageIndicator) pageIndicator.textContent = `${currentPage} / ${totalPages}`;
            if (btnPrevPage) btnPrevPage.disabled = currentPage === 1;
            if (btnNextPage) btnNextPage.disabled = currentPage === totalPages;
        }

        const fragment = document.createDocumentFragment();
        
        paginatedTasks.forEach((task, index) => {
            const li = createTaskElement(task);
            li.style.animationDelay = `${index * 0.05}s`;
            fragment.appendChild(li);
        });
        
        taskList.appendChild(fragment);
    }
    
    updateStats();
}

function createTaskElement(task) {
    const clone = taskTemplate.content.cloneNode(true);
    const li = clone.querySelector('li');
    
    li.dataset.id = task.id;
    if (task.completed) {
        li.classList.add('completed');
        li.querySelector('.task-checkbox').checked = true;
    }

    const dateStr = new Date(task.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const catClass = `badge-${task.category.toLowerCase().replace(' ', '')}`;

    li.querySelector('.task-text').textContent = task.text;
    
    const indicator = li.querySelector('.priority-indicator');
    indicator.classList.add(`prio-${task.priority}`);
    indicator.title = `Priority: ${task.priority}`;
    
    const badge = li.querySelector('.category-badge');
    badge.classList.add(catClass);
    badge.textContent = task.category;
    
    li.querySelector('.date-text').textContent = dateStr;

    return li;
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = '';
    if(type === 'success') icon = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="var(--color-success)" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    else if(type === 'error') icon = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
    
    toast.innerHTML = `${icon} <span>${message}</span>`;
    toastContainer.appendChild(toast);
    
    requestAnimationFrame(() => toast.classList.add('show'));
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, 1000);
}

function exportTasks() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(tasks, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "pro_tasks_backup.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
}

function importTasks(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
        try {
            const importedTasks = JSON.parse(event.target.result);
            if (Array.isArray(importedTasks)) {
                const currentIds = new Set(tasks.map(t => t.id));
                const newTasks = importedTasks.filter(t => t.id && !currentIds.has(t.id));
                
                newTasks.forEach(t => { if(!t.priority) t.priority = 'medium'; });

                tasks = [...tasks, ...newTasks];
                saveTasks();
                renderTasks();
                showToast('Backup imported successfully!', 'success');
            } else {
                showToast('Invalid JSON format.', 'error');
            }
        } catch (err) {
            console.error(err);
            showToast('Error reading file.', 'error');
        }
        inputImport.value = '';
    };
    reader.readAsText(file);
}

class TourGuide {
    constructor() {
        this.overlay = document.getElementById('tour-overlay');
        this.tooltip = document.getElementById('tour-tooltip');
        this.title = document.getElementById('tour-title');
        this.text = document.getElementById('tour-text');
        this.btnNext = document.getElementById('btn-tour-next');
        this.btnSkip = document.getElementById('btn-tour-skip');
        
        this.steps = [
            {
                title: "Welcome to Pro Tasks ✨",
                text: "Let's take a quick interactive tour of your new premium dashboard.",
                target: null
            },
            {
                title: "Add Goals 🎯",
                text: "Type your tasks here. You can assign them a category and priority level.",
                target: () => window.matchMedia('(max-width: 1050px)').matches ? '#btn-toggle-creation' : '#task-form'
            },
            {
                title: "Track Progress 📈",
                text: "Watch this ring fill up with dopamine as you crush your daily tasks.",
                target: '.stats-card',
                shape: 'circle'
            },
            {
                title: "Keep it Safe 💾",
                text: "Everything is saved in your browser. Use settings to export or import backups.",
                target: () => !window.matchMedia('(max-width: 1050px)').matches ? '.sidebar-actions' : '#btn-settings'
            }
        ];
        
        this.currentStep = 0;
        this.activeElement = null;
        
        if (this.btnNext) this.btnNext.addEventListener('click', () => this.next());
        if (this.btnSkip) this.btnSkip.addEventListener('click', () => this.end());
    }
    
    start() {
        if (!this.overlay || !this.tooltip) return;
        this.currentStep = 0;
        this.overlay.classList.add('show');
        this.renderStep();
    }
    
    next() {
        this.currentStep++;
        if (this.currentStep >= this.steps.length) {
            this.end();
        } else {
            this.renderStep();
        }
    }
    
    end() {
        this.overlay.classList.remove('show');
        this.tooltip.classList.remove('show');
        this.clearHighlight();
        localStorage.setItem('tutorialShown', 'true');
    }
    
    clearHighlight() {
        if (this.activeElement) {
            this.activeElement.classList.remove('tour-highlight', 'tour-highlight-circle', 'tour-highlight-fallback', 'tour-highlight-static');
            this.activeElement = null;
        }
    }
    
    renderStep() {
        this.clearHighlight();
        const step = this.steps[this.currentStep];
        
        this.title.textContent = step.title;
        this.text.textContent = step.text;
        this.btnNext.textContent = this.currentStep === this.steps.length - 1 ? 'Finish' : 'Next';
        
        this.tooltip.classList.remove('show');
        
        setTimeout(() => {
            let targetSelector = typeof step.target === 'function' ? step.target() : step.target;
            
            if (targetSelector) {
                this.activeElement = document.querySelector(targetSelector);
                if (this.activeElement) {
                    const computedStyle = window.getComputedStyle(this.activeElement);
                    if (computedStyle.position === 'static') {
                        this.activeElement.classList.add('tour-highlight-static');
                    }
                    this.activeElement.classList.add('tour-highlight');
                    if (step.shape === 'circle') this.activeElement.classList.add('tour-highlight-circle');
                    else if (!this.activeElement.style.borderRadius) this.activeElement.classList.add('tour-highlight-fallback');
                    
                    const rect = this.activeElement.getBoundingClientRect();
                    
                    let top = rect.bottom + 20;
                    let left = rect.left;
                    
                    if (left + 350 > window.innerWidth) left = window.innerWidth - 370;
                    if (left < 10) left = 10;
                    if (top + 150 > window.innerHeight) top = rect.top - 180;
                    
                    this.tooltip.style.top = `${top}px`;
                    this.tooltip.style.left = `${left}px`;
                }
            } else {
                this.tooltip.style.top = `${(window.innerHeight - 200) / 2}px`;
                this.tooltip.style.left = `${(window.innerWidth - Math.min(350, window.innerWidth - 20)) / 2}px`;
            }
            
            this.tooltip.classList.add('show');
        }, 150);
    }
}

init();
