document.addEventListener('DOMContentLoaded', () => {
    const taskInput = document.getElementById('task-input');
    const addBtn = document.getElementById('add-btn');
    const taskList = document.getElementById('task-list');
    const itemsLeft = document.getElementById('items-left');
    const clearCompletedBtn = document.getElementById('clear-completed');

    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    let activityLog = JSON.parse(localStorage.getItem('activityLog')) || {};

    // Initialize
    renderTasks();
    renderDashboard();

    // Event Listeners
    addBtn.addEventListener('click', addTask);

    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });

    clearCompletedBtn.addEventListener('click', () => {
        tasks = tasks.filter(task => !task.completed);
        saveAndRender();
    });

    // Functions
    function addTask() {
        const text = taskInput.value.trim();
        if (text === '') return;

        const newTask = {
            id: Date.now(),
            text: text,
            completed: false
        };

        tasks.push(newTask);
        saveAndRender();
        taskInput.value = '';
        taskInput.focus();
    }

    function toggleComplete(id) {
        tasks = tasks.map(task => {
            if (task.id === id) {
                const isCompleted = !task.completed;
                if (isCompleted) {
                    logActivity();
                } else {
                    // Optional: Remove activity if unchecked? 
                    // For now, let's keep activity once logged to encourage progress.
                    // Or we can decrement. Let's decrement for accuracy.
                    removeActivity();
                }
                return { ...task, completed: isCompleted };
            }
            return task;
        });
        saveAndRender();
    }

    function logActivity() {
        const today = new Date().toISOString().split('T')[0];
        activityLog[today] = (activityLog[today] || 0) + 1;
        localStorage.setItem('activityLog', JSON.stringify(activityLog));
        renderDashboard();
    }

    function removeActivity() {
        const today = new Date().toISOString().split('T')[0];
        if (activityLog[today] && activityLog[today] > 0) {
            activityLog[today]--;
            localStorage.setItem('activityLog', JSON.stringify(activityLog));
            renderDashboard();
        }
    }

    function deleteTask(id) {
        // Add fade-out animation before removing
        const taskElement = document.querySelector(`[data-id="${id}"]`);
        if (taskElement) {
            taskElement.style.opacity = '0';
            taskElement.style.transform = 'translateX(20px)';
            setTimeout(() => {
                tasks = tasks.filter(task => task.id !== id);
                saveAndRender();
            }, 300);
        } else {
            tasks = tasks.filter(task => task.id !== id);
            saveAndRender();
        }
    }

    function saveAndRender() {
        localStorage.setItem('tasks', JSON.stringify(tasks));
        renderTasks();
    }

    function renderDashboard() {
        renderHeatmap();
        renderStats();
    }

    function renderStats() {
        // Calculate Total Completed
        const totalCompleted = Object.values(activityLog).reduce((a, b) => a + b, 0);
        document.getElementById('total-completed').textContent = totalCompleted;

        // Calculate Streak
        let streak = 0;
        const today = new Date();
        // Check backwards from today
        for (let i = 0; i < 365; i++) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];

            if (activityLog[dateStr] > 0) {
                streak++;
            } else if (i === 0 && activityLog[dateStr] === 0 || activityLog[dateStr] === undefined) {
                // If today is 0, we don't break streak yet, unless yesterday was also 0.
                // Actually standard streak logic: if today 0, streak is from yesterday.
                continue;
            } else {
                break;
            }
        }
        document.getElementById('current-streak').textContent = streak;
    }

    function renderHeatmap() {
        const grid = document.getElementById('heatmap-grid');
        grid.innerHTML = '';

        // We want to show 52 weeks (approx 1 year)
        // To align correctly (GitHub style), we need to find the "Sunday" of 52 weeks ago.
        const today = new Date();
        const oneYearAgo = new Date(today);
        oneYearAgo.setDate(today.getDate() - 364); // Approx 52 weeks

        // Find the Sunday before or on oneYearAgo
        let startDay = new Date(oneYearAgo);
        const dayOfWeek = startDay.getDay(); // 0 is Sunday
        startDay.setDate(startDay.getDate() - dayOfWeek);

        // Determine End Date (Next Saturday after Today to finish the week row?)
        // Or just render exactly 52 * 7 = 364 cells.
        // Let's render 53 weeks to be safe and cover "today" fully.
        const totalDays = 53 * 7;

        for (let i = 0; i < totalDays; i++) {
            const d = new Date(startDay);
            d.setDate(startDay.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            const count = activityLog[dateStr] || 0;

            const cell = document.createElement('div');
            cell.className = 'heatmap-cell';

            // Assign level class
            if (count === 0) cell.classList.add('level-0');
            else if (count <= 2) cell.classList.add('level-1');
            else if (count <= 4) cell.classList.add('level-2');
            else if (count <= 6) cell.classList.add('level-3');
            else cell.classList.add('level-4');

            // Format title
            const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
            cell.title = `${count} tasks on ${d.toLocaleDateString('en-US', options)}`;

            // Highlight today
            if (dateStr === new Date().toISOString().split('T')[0]) {
                cell.style.border = '1px solid #fff';
            }

            // Don't render future days? 
            if (d > today) {
                cell.style.opacity = '0.3';
            }

            grid.appendChild(cell);
        }
    }

    function renderTasks() {
        taskList.innerHTML = '';

        // Count active tasks
        const activeCount = tasks.filter(t => !t.completed).length;
        itemsLeft.textContent = `${activeCount} item${activeCount !== 1 ? 's' : ''} left`;

        // Create elements
        tasks.slice().reverse().forEach(task => {
            const li = document.createElement('li');
            li.className = `task-item ${task.completed ? 'completed' : ''}`;
            li.setAttribute('data-id', task.id);

            const checkBtn = document.createElement('button');
            checkBtn.className = 'btn-check';
            checkBtn.innerHTML = '<i class="fas fa-check"></i>';
            checkBtn.onclick = () => toggleComplete(task.id);

            const span = document.createElement('span');
            span.className = 'task-text';
            span.textContent = task.text;
            span.onclick = () => toggleComplete(task.id);

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn-delete';
            deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
            deleteBtn.onclick = () => deleteTask(task.id);

            li.appendChild(checkBtn);
            li.appendChild(span);
            li.appendChild(deleteBtn);

            taskList.appendChild(li);
        });
    }
});
