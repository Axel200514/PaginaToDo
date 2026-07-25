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
let mainDatePicker = null;
let editDatePicker = null;

function init() {
    loadTasks();
    renderTasks();
    setupEventListeners();
    
    mainDatePicker = new CustomDatePicker('task-datepicker');
    editDatePicker = new CustomDatePicker('edit-task-datepicker');
    
    tourGuide = new TourGuide();
    
    // Auto-show tutorial on first visit
    if (!localStorage.getItem('tutorialShown')) {
        setTimeout(() => {
            tourGuide.start();
        }, 1000);
    }
    
    setTimeout(() => {
        requestNotifications();
        notifyPendingTasks();
    }, 2000);
}

function requestNotifications() {
    if ("Notification" in window) {
        if (Notification.permission !== "granted" && Notification.permission !== "denied") {
            Notification.requestPermission();
        }
    }
}

function notifyPendingTasks() {
    if ("Notification" in window && Notification.permission === "granted") {
        const todayStr = new Date().toISOString().split('T')[0];
        const pendingToday = tasks.filter(t => {
            const taskDate = t.date || (t.createdAt ? t.createdAt.split('T')[0] : '');
            return !t.completed && taskDate === todayStr;
        });
        
        if (pendingToday.length > 0) {
            const notif = new Notification("Pro Tasks Reminder", {
                body: `You have ${pendingToday.length} pending task(s) for today! Let's crush them! 🚀`,
                icon: './Styles/Images/favicon.jpg'
            });
            
            notif.onclick = function(e) {
                e.preventDefault();
                window.focus();
                this.close();
            };
        }
    }
}

function setupEventListeners() {
    const btnAddTask = document.getElementById('btn-add-task');
    btnAddTask.addEventListener('click', handleAddTask);
    taskForm.addEventListener('submit', handleAddTask);
    
    // Prevent Enter from adding new lines in the textarea, unless Shift is pressed
    taskInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleAddTask(e);
        }
    });

    editTaskInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            btnSaveEdit.click();
        }
    });
    
    taskList.addEventListener('click', (e) => {
        const target = e.target;
        const taskItem = target.closest('.task-item');
        if (!taskItem) return;

        const id = taskItem.dataset.id;

        if (target.closest('.btn-delete')) {
            deleteTask(id);
        } else if (target.closest('.btn-edit')) {
            currentEditId = id;
            const task = tasks.find(t => t.id === id);
            editTaskInput.value = task.text;
            const taskDate = task.date || (task.createdAt ? task.createdAt.split('T')[0] : '');
            editDatePicker.setDate(taskDate);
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

    function scrollToTasks() {
        const listContainer = document.querySelector('.task-list-container');
        if (listContainer) {
            listContainer.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }

    if (btnPrevPage) {
        btnPrevPage.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                renderTasks();
                scrollToTasks();
            }
        });
        btnNextPage.addEventListener('click', () => {
            currentPage++;
            renderTasks();
            scrollToTasks();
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

    document.addEventListener('click', (e) => {
        customDropdowns.forEach(dropdown => dropdown.classList.remove('open'));
        if (mainDatePicker && !e.target.closest('#task-datepicker')) mainDatePicker.close();
        if (editDatePicker && !e.target.closest('#edit-task-datepicker')) editDatePicker.close();
    });

    btnCancelEdit.addEventListener('click', () => {
        editModal.classList.add('hidden');
        document.body.style.overflow = '';
        currentEditId = null;
    });

    btnSaveEdit.addEventListener('click', () => {
        const newText = editTaskInput.value.trim();
        const newDate = editDatePicker.value;
        if (newText && currentEditId) {
            editTask(currentEditId, newText, newDate);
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
        try { 
            tasks = JSON.parse(saved); 
            
            // Clean up completed tasks older than 1 hour
            const oneHour = 60 * 60 * 1000;
            const now = Date.now();
            let changed = false;
            
            tasks = tasks.filter(t => {
                if (t.completed && t.completedAt) {
                    if (now - new Date(t.completedAt).getTime() > oneHour) {
                        changed = true;
                        return false;
                    }
                }
                return true;
            });
            
            if (changed) saveTasks();
            
        } 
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
        date: mainDatePicker.value || new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString()
    };

    tasks.unshift(newTask);
    saveTasks();
    currentPage = 1;
    renderTasks();
    showToast('Task added', 'success');
    
    taskInput.value = '';
    mainDatePicker.setDate('');
    
    if (window.innerWidth <= 1050) {
        taskInput.blur();
        const creationSection = document.querySelector('.creation-section');
        if (creationSection) {
            creationSection.classList.remove('show');
        }
        
        setTimeout(() => {
            const listContainer = document.querySelector('.task-list-container');
            if (listContainer) {
                listContainer.scrollTo({ top: 0, behavior: 'smooth' });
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
        if (task.completed) {
            task.completedAt = new Date().toISOString();
        } else {
            delete task.completedAt;
        }
        
        saveTasks();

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

function editTask(id, newText, newDate) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.text = newText;
        task.date = newDate || task.date || (task.createdAt ? task.createdAt.split('T')[0] : '');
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

    const rawDate = task.date || (task.createdAt ? task.createdAt.split('T')[0] : new Date().toISOString().split('T')[0]);
    // Fix timezone offset issue when parsing YYYY-MM-DD
    const dateObj = new Date(rawDate + 'T12:00:00');
    const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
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

class CustomDatePicker {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) return;
        
        this.selectedEl = this.container.querySelector('.datepicker-selected');
        this.backdropEl = this.container.querySelector('.calendar-backdrop');
        this.textEl = this.container.querySelector('.selected-date-text');
        this.calendarEl = this.container.querySelector('.datepicker-calendar');
        this.daysContainer = this.container.querySelector('.calendar-days');
        this.monthYearText = this.container.querySelector('.calendar-month-year');
        this.btnPrev = this.container.querySelector('.btn-cal-prev');
        this.btnNext = this.container.querySelector('.btn-cal-next');
        
        this.currentDate = new Date(); // Month being viewed
        this.value = ''; // YYYY-MM-DD selected value
        
        this.init();
    }
    
    init() {
        this.selectedEl.addEventListener('click', (e) => {
            e.stopPropagation();
            this.calendarEl.classList.toggle('hidden');
            this.backdropEl.classList.toggle('hidden');
            this.container.classList.toggle('open');
            if (!this.calendarEl.classList.contains('hidden')) {
                this.renderCalendar();
            }
        });
        
        this.backdropEl.addEventListener('click', (e) => {
            e.stopPropagation();
            this.close();
        });
        
        this.btnPrev.addEventListener('click', (e) => {
            e.stopPropagation();
            this.currentDate.setMonth(this.currentDate.getMonth() - 1);
            this.renderCalendar();
        });
        
        this.btnNext.addEventListener('click', (e) => {
            e.stopPropagation();
            this.currentDate.setMonth(this.currentDate.getMonth() + 1);
            this.renderCalendar();
        });
        
        this.calendarEl.addEventListener('click', (e) => e.stopPropagation());
    }
    
    close() {
        this.calendarEl.classList.add('hidden');
        this.backdropEl.classList.add('hidden');
        this.container.classList.remove('open');
    }
    
    setDate(dateStr) {
        this.value = dateStr;
        if (!dateStr) {
            this.textEl.textContent = '📅 Today';
            this.currentDate = new Date();
        } else {
            const dateObj = new Date(dateStr + 'T12:00:00');
            this.textEl.textContent = '📅 ' + dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            this.currentDate = new Date(dateObj);
        }
    }
    
    renderCalendar() {
        this.daysContainer.innerHTML = '';
        
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        this.monthYearText.textContent = new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const today = new Date();
        today.setHours(0,0,0,0);
        
        // Blank days for start of month
        for (let i = 0; i < firstDay; i++) {
            const blank = document.createElement('div');
            this.daysContainer.appendChild(blank);
        }
        
        // Render days
        for (let i = 1; i <= daysInMonth; i++) {
            const dayDiv = document.createElement('div');
            dayDiv.className = 'calendar-day';
            dayDiv.textContent = i;
            
            const cellDate = new Date(year, month, i);
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            
            if (cellDate < today) {
                dayDiv.classList.add('disabled-date');
            } else {
                dayDiv.addEventListener('click', () => {
                    this.setDate(dateStr);
                    this.close();
                });
            }
            
            if (this.value === dateStr) {
                dayDiv.classList.add('selected');
            }
            
            this.daysContainer.appendChild(dayDiv);
        }
    }
}

init();
