// 全局变量
let currentDate = new Date();
let currentYear = currentDate.getFullYear();
let currentMonth = currentDate.getMonth();
let tasks = {};
let isLoggedIn = false;
let selectedDay = currentDate.getDate();
let hoverTimeout = null;

// 月份名称
const monthNames = [
    "一月", "二月", "三月", "四月", "五月", "六月",
    "七月", "八月", "九月", "十月", "十一月", "十二月"
];

// 星期名称
const dayNames = ["日", "一", "二", "三", "四", "五", "六"];

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    initializeCalendar();
    setupEventListeners();
    loadTasks();
    updateSelectedDateInfo();
    
    // 添加"今天"按钮
    addTodayButton();
});

// 初始化日历
function initializeCalendar() {
    updateCalendarHeader();
    renderCalendar();
}

// 更新日历头部
function updateCalendarHeader() {
    document.getElementById('current-year').textContent = currentYear;
    document.getElementById('current-month').textContent = monthNames[currentMonth];
}

// 渲染日历
function renderCalendar() {
    const calendar = document.getElementById('calendar');
    calendar.innerHTML = '';
    
    // 获取当月第一天和最后一天
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const firstDayIndex = firstDay.getDay();
    const lastDate = lastDay.getDate();
    const prevLastDate = new Date(currentYear, currentMonth, 0).getDate();
    const today = new Date();
    
    // 添加上个月末尾的日期
    for (let i = firstDayIndex; i > 0; i--) {
        const date = prevLastDate - i + 1;
        const dayElement = createDayElement(date, 'prev-month');
        calendar.appendChild(dayElement);
    }
    
    // 添加当月日期
    for (let i = 1; i <= lastDate; i++) {
        const isToday = i === today.getDate() && 
                        currentMonth === today.getMonth() && 
                        currentYear === today.getFullYear();
        const dayElement = createDayElement(i, 'current-month', isToday);
        calendar.appendChild(dayElement);
    }
    
    // 添加下个月开始的日期
    const nextDays = 42 - (firstDayIndex + lastDate); // 6行 * 7天 = 42个格子
    for (let i = 1; i <= nextDays; i++) {
        const dayElement = createDayElement(i, 'next-month');
        calendar.appendChild(dayElement);
    }
    
    // 更新选中的日期
    selectDay(selectedDay);
}

// 创建日期格子元素
function createDayElement(date, monthType, isToday = false) {
    const day = document.createElement('div');
    day.className = `day ${monthType}`;
    if (isToday) day.classList.add('today');
    
    // 计算实际日期
    let actualYear = currentYear;
    let actualMonth = currentMonth;
    
    if (monthType === 'prev-month') {
        actualMonth--;
        if (actualMonth < 0) {
            actualMonth = 11;
            actualYear--;
        }
    } else if (monthType === 'next-month') {
        actualMonth++;
        if (actualMonth > 11) {
            actualMonth = 0;
            actualYear++;
        }
    }
    
    const dayOfWeek = new Date(actualYear, actualMonth, date).getDay();
    const dateKey = `${actualYear}-${actualMonth + 1}-${date}`;
    const dayTasks = tasks[dateKey] || [];
    const completedTasks = dayTasks.filter(task => task.completed).length;
    
    // 日期格子内容
    day.innerHTML = `
        <div class="day-header">
            <div class="date-number">${date}</div>
            <div class="day-of-week">${dayNames[dayOfWeek]}</div>
        </div>
        <div class="task-input">
            <textarea 
                placeholder="点击添加任务，按回车换行" 
                maxlength="200"
                data-date="${dateKey}"
                oninput="updateTaskCounter(this)"
            >${dayTasks.map(task => task.text).join('\n')}</textarea>
            <div class="task-counter ${dayTasks.length >= 95 ? 'limit-reached' : dayTasks.length >= 90 ? 'near-limit' : ''}">
                ${dayTasks.length}/99
            </div>
        </div>
    `;
    
    // 添加任务完成标记
    if (dayTasks.length > 0) {
        const taskList = document.createElement('div');
        taskList.className = 'task-list';
        
        // 只显示前5个任务
        const displayTasks = dayTasks.slice(0, 5);
        displayTasks.forEach((task, index) => {
            const taskItem = document.createElement('div');
            taskItem.className = 'mini-task';
            taskItem.innerHTML = `
                <input type="checkbox" ${task.completed ? 'checked' : ''} 
                       data-date="${dateKey}" data-index="${index}"
                       onchange="toggleTaskCompletion(this)">
                <span class="${task.completed ? 'completed' : ''}">${task.text}</span>
            `;
            taskList.appendChild(taskItem);
        });
        
        // 如果有超过5个任务，添加提示
        if (dayTasks.length > 5) {
            const extraCount = dayTasks.length - 5;
            const extraInfo = document.createElement('div');
            extraInfo.className = 'extra-tasks';
            extraInfo.textContent = `还有 ${extraCount} 个任务...`;
            extraInfo.setAttribute('data-date', dateKey);
            extraInfo.onmouseenter = showTaskTooltip;
            extraInfo.onmouseleave = hideTaskTooltip;
            taskList.appendChild(extraInfo);
        }
        
        day.appendChild(taskList);
    }
    
    // 点击日期时选中
    day.addEventListener('click', function(e) {
        if (!e.target.closest('textarea') && !e.target.closest('input[type="checkbox"]')) {
            selectedDay = date;
            if (monthType === 'current-month') {
                selectDay(date);
                updateSelectedDateInfo();
            }
        }
    });
    
    // 为textarea添加事件监听
    const textarea = day.querySelector('textarea');
    textarea.addEventListener('keydown', handleTaskInput);
    textarea.addEventListener('blur', handleTextareaBlur);
    
    return day;
}

// 选择日期
function selectDay(day) {
    // 移除之前选中的样式
    document.querySelectorAll('.day.selected').forEach(el => {
        el.classList.remove('selected');
    });
    
    // 添加选中样式
    const days = document.querySelectorAll('.day.current-month');
    days.forEach(dayEl => {
        const dateNumber = parseInt(dayEl.querySelector('.date-number').textContent);
        if (dateNumber === day) {
            dayEl.classList.add('selected');
        }
    });
}

// 更新选中的日期信息
function updateSelectedDateInfo() {
    const selectedDate = new Date(currentYear, currentMonth, selectedDay);
    const dateString = `${currentYear}年${currentMonth + 1}月${selectedDay}日 星期${dayNames[selectedDate.getDay()]}`;
    document.getElementById('selected-date').textContent = dateString;
    
    const dateKey = `${currentYear}-${currentMonth + 1}-${selectedDay}`;
    const dayTasks = tasks[dateKey] || [];
    document.getElementById('task-count').textContent = dayTasks.length;
    
    renderTaskList(dayTasks);
}

// 渲染任务列表
function renderTaskList(dayTasks) {
    const tasksContainer = document.getElementById('tasks-container');
    
    if (dayTasks.length === 0) {
        tasksContainer.innerHTML = `
            <div class="no-tasks">
                <i class="fas fa-tasks" style="font-size: 3rem; margin-bottom: 15px; color: #ccc; display: block;"></i>
                <p>今天还没有任务<br>点击左侧日历中的日期格子添加任务</p>
            </div>
        `;
        return;
    }
    
    let tasksHTML = '';
    dayTasks.forEach((task, index) => {
        const dateKey = `${currentYear}-${currentMonth + 1}-${selectedDay}`;
        tasksHTML += `
            <div class="task-item">
                <div class="task-checkbox">
                    <input type="checkbox" ${task.completed ? 'checked' : ''} 
                           data-date="${dateKey}" data-index="${index}"
                           onchange="toggleTaskCompletion(this)">
                </div>
                <div class="task-content">
                    <div class="task-text ${task.completed ? 'completed' : ''}">${task.text}</div>
                    <div class="task-time">添加时间: ${task.time}</div>
                </div>
            </div>
        `;
    });
    
    tasksContainer.innerHTML = tasksHTML;
}

// 处理任务输入
function handleTaskInput(e) {
    const textarea = e.target;
    const dateKey = textarea.getAttribute('data-date');
    
    // 检查登录状态
    if (!isLoggedIn && document.activeElement === textarea) {
        // 如果正在输入，允许继续
        return;
    }
    
    if (e.key === 'Enter') {
        e.preventDefault();
        
        const tasksText = textarea.value.trim();
        if (!tasksText) return;
        
        const tasksArray = tasksText.split('\n').filter(task => task.trim());
        
        // 检查任务数量限制
        const existingTasks = tasks[dateKey] || [];
        if (existingTasks.length + tasksArray.length > 99) {
            alert('每天最多只能创建99条任务！');
            return;
        }
        
        // 保存任务
        if (!tasks[dateKey]) tasks[dateKey] = [];
        
        tasksArray.forEach(taskText => {
            tasks[dateKey].push({
                text: taskText.trim(),
                completed: false,
                time: getCurrentTime()
            });
        });
        
        // 更新textarea显示
        textarea.value = tasks[dateKey].map(task => task.text).join('\n');
        
        // 更新计数器
        updateTaskCounter(textarea);
        
        // 保存到本地存储
        saveTasks();
        
        // 重新渲染日历和任务列表
        renderCalendar();
        updateSelectedDateInfo();
    }
}

// 处理textarea失去焦点
function handleTextareaBlur(e) {
    const textarea = e.target;
    const dateKey = textarea.getAttribute('data-date');
    
    // 如果未登录且textarea有内容，显示登录弹窗
    if (!isLoggedIn && textarea.value.trim()) {
        setTimeout(() => {
            if (document.activeElement !== textarea) {
                showLoginModal();
            }
        }, 100);
    }
    
    // 更新任务
    updateTasksFromTextarea(textarea);
}

// 从textarea更新任务
function updateTasksFromTextarea(textarea) {
    const dateKey = textarea.getAttribute('data-date');
    const tasksText = textarea.value.trim();
    
    if (!tasksText) {
        // 如果没有内容，清空任务
        if (tasks[dateKey]) {
            delete tasks[dateKey];
            saveTasks();
            renderCalendar();
            updateSelectedDateInfo();
        }
        return;
    }
    
    const tasksArray = tasksText.split('\n').filter(task => task.trim());
    
    // 检查任务数量限制
    if (tasksArray.length > 99) {
        alert('每天最多只能创建99条任务！');
        // 截取前99个任务
        tasksArray.splice(99);
    }
    
    // 更新任务
    const existingTasks = tasks[dateKey] || [];
    const newTasks = [];
    
    tasksArray.forEach((taskText, index) => {
        // 如果已有任务，保持完成状态
        if (existingTasks[index] && existingTasks[index].text === taskText) {
            newTasks.push(existingTasks[index]);
        } else {
            newTasks.push({
                text: taskText.trim(),
                completed: false,
                time: getCurrentTime()
            });
        }
    });
    
    tasks[dateKey] = newTasks;
    
    // 保存到本地存储
    saveTasks();
    
    // 重新渲染日历
    renderCalendar();
    
    // 如果这是选中的日期，更新任务列表
    const dateParts = dateKey.split('-');
    if (parseInt(dateParts[0]) === currentYear && 
        parseInt(dateParts[1]) === currentMonth + 1 && 
        parseInt(dateParts[2]) === selectedDay) {
        updateSelectedDateInfo();
    }
}

// 切换任务完成状态
function toggleTaskCompletion(checkbox) {
    const dateKey = checkbox.getAttribute('data-date');
    const taskIndex = parseInt(checkbox.getAttribute('data-index'));
    
    if (tasks[dateKey] && tasks[dateKey][taskIndex]) {
        tasks[dateKey][taskIndex].completed = checkbox.checked;
        
        // 保存到本地存储
        saveTasks();
        
        // 重新渲染日历
        renderCalendar();
        
        // 如果这是选中的日期，更新任务列表
        const dateParts = dateKey.split('-');
        if (parseInt(dateParts[0]) === currentYear && 
            parseInt(dateParts[1]) === currentMonth + 1 && 
            parseInt(dateParts[2]) === selectedDay) {
            updateSelectedDateInfo();
        }
    }
}

// 更新任务计数器
function updateTaskCounter(textarea) {
    const dateKey = textarea.getAttribute('data-date');
    const tasksText = textarea.value;
    const taskCount = tasksText.split('\n').filter(task => task.trim()).length;
    const counter = textarea.nextElementSibling;
    
    counter.textContent = `${taskCount}/99`;
    counter.className = 'task-counter';
    
    if (taskCount >= 95) {
        counter.classList.add('limit-reached');
    } else if (taskCount >= 90) {
        counter.classList.add('near-limit');
    }
}

// 显示任务提示
function showTaskTooltip(e) {
    const dateKey = e.target.getAttribute('data-date');
    const dayTasks = tasks[dateKey] || [];
    
    if (dayTasks.length <= 5) return;
    
    const tooltip = document.getElementById('task-tooltip');
    const extraTasks = dayTasks.slice(5);
    
    let tooltipHTML = '<div style="font-weight: bold; margin-bottom: 5px;">更多任务:</div>';
    extraTasks.forEach(task => {
        tooltipHTML += `<div style="margin-bottom: 3px;">• ${task.text}</div>`;
    });
    
    tooltip.innerHTML = tooltipHTML;
    
    // 设置位置
    const rect = e.target.getBoundingClientRect();
    tooltip.style.left = rect.left + 'px';
    tooltip.style.top = rect.top - tooltip.offsetHeight - 10 + 'px';
    
    tooltip.classList.add('active');
}

// 隐藏任务提示
function hideTaskTooltip() {
    if (hoverTimeout) clearTimeout(hoverTimeout);
    
    hoverTimeout = setTimeout(() => {
        const tooltip = document.getElementById('task-tooltip');
        tooltip.classList.remove('active');
    }, 100);
}

// 显示登录弹窗
function showLoginModal() {
    document.getElementById('login-modal').classList.add('active');
}

// 隐藏登录弹窗
function hideLoginModal() {
    document.getElementById('login-modal').classList.remove('active');
}

// 登录功能
function login() {
    isLoggedIn = true;
    document.getElementById('login-button').innerHTML = '<i class="fas fa-user-check"></i> 已登录';
    hideLoginModal();
    
    // 在实际应用中，这里会发送登录请求
    console.log('用户已登录');
}

// 获取当前时间
function getCurrentTime() {
    const now = new Date();
    return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
}

// 保存任务到本地存储
function saveTasks() {
    localStorage.setItem('taskCalendarTasks', JSON.stringify(tasks));
}

// 从本地存储加载任务
function loadTasks() {
    const savedTasks = localStorage.getItem('taskCalendarTasks');
    if (savedTasks) {
        tasks = JSON.parse(savedTasks);
        
        // 将未完成的任务转移到第二天
        transferUncompletedTasks();
    }
}

// 将未完成的任务转移到第二天
function transferUncompletedTasks() {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const yesterdayKey = `${yesterday.getFullYear()}-${yesterday.getMonth() + 1}-${yesterday.getDate()}`;
    const todayKey = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
    
    if (tasks[yesterdayKey]) {
        const uncompletedTasks = tasks[yesterdayKey].filter(task => !task.completed);
        
        if (uncompletedTasks.length > 0) {
            if (!tasks[todayKey]) tasks[todayKey] = [];
            
            // 只转移前99个任务（考虑今天可能已有任务）
            const availableSlots = 99 - tasks[todayKey].length;
            const tasksToTransfer = uncompletedTasks.slice(0, availableSlots);
            
            tasksToTransfer.forEach(task => {
                task.time = '从昨日转移';
                tasks[todayKey].push(task);
            });
            
            // 从昨天移除已转移的任务
            tasks[yesterdayKey] = tasks[yesterdayKey].filter(task => task.completed);
            
            // 如果昨天没有任务了，删除键
            if (tasks[yesterdayKey].length === 0) {
                delete tasks[yesterdayKey];
            }
            
            saveTasks();
        }
    }
}

// 添加"今天"按钮
function addTodayButton() {
    const todayBtn = document.createElement('button');
    todayBtn.innerHTML = '<i class="fas fa-calendar-day"></i> 今天';
    todayBtn.style.cssText = `
        background: rgba(255, 255, 255, 0.2);
        border: 2px solid rgba(255, 255, 255, 0.5);
        color: white;
        padding: 10px 20px;
        border-radius: 50px;
        font-size: 1rem;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.3s ease;
        margin-left: 15px;
    `;
    todayBtn.addEventListener('mouseenter', function() {
        this.style.background = 'rgba(255, 255, 255, 0.3)';
    });
    todayBtn.addEventListener('mouseleave', function() {
        this.style.background = 'rgba(255, 255, 255, 0.2)';
    });
    todayBtn.addEventListener('click', function() {
        const today = new Date();
        currentYear = today.getFullYear();
        currentMonth = today.getMonth();
        selectedDay = today.getDate();
        updateCalendarHeader();
        renderCalendar();
        updateSelectedDateInfo();
    });
    
    document.querySelector('.date-navigation').appendChild(todayBtn);
}

// 设置事件监听器
function setupEventListeners() {
    // 年份导航
    document.getElementById('prev-year').addEventListener('click', function() {
        currentYear--;
        updateCalendarHeader();
        renderCalendar();
    });
    
    document.getElementById('next-year').addEventListener('click', function() {
        currentYear++;
        updateCalendarHeader();
        renderCalendar();
    });
    
    // 月份导航
    document.getElementById('prev-month').addEventListener('click', function() {
        currentMonth--;
        if (currentMonth < 0) {
            currentMonth = 11;
            currentYear--;
        }
        updateCalendarHeader();
        renderCalendar();
    });
    
    document.getElementById('next-month').addEventListener('click', function() {
        currentMonth++;
        if (currentMonth > 11) {
            currentMonth = 0;
            currentYear++;
        }
        updateCalendarHeader();
        renderCalendar();
    });
    
    // 登录按钮
    document.getElementById('login-button').addEventListener('click', function() {
        if (isLoggedIn) {
            // 已登录，显示用户菜单
            alert('您已登录！在实际应用中，这里会显示用户菜单。');
        } else {
            showLoginModal();
        }
    });
    
    // 关闭弹窗按钮
    document.getElementById('close-modal').addEventListener('click', hideLoginModal);
    
    // 点击弹窗外部关闭
    document.getElementById('login-modal').addEventListener('click', function(e) {
        if (e.target === this) {
            hideLoginModal();
        }
    });
    
    // 模拟微信扫码登录
    document.querySelector('.qrcode').addEventListener('click', function() {
        // 在实际应用中，这里会调用微信扫码API
        // 这里模拟登录成功
        if (confirm('模拟微信扫码登录成功！是否绑定手机号？')) {
            login();
        }
    });
}

// 使函数在全局可访问
window.updateTaskCounter = updateTaskCounter;
window.toggleTaskCompletion = toggleTaskCompletion;
window.showTaskTooltip = showTaskTooltip;
window.hideTaskTooltip = hideTaskTooltip;