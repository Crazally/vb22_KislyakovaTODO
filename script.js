const textInput = document.querySelector('.task-input');
const btnAdd = document.querySelector('.task-add');
const list = document.querySelector('.task-list');
const btnDelTasks = document.querySelector('.tasks-clear');
const selectAllCheckbox = document.getElementById('select-all-checkbox');
const tabs = document.querySelectorAll('.tab');
const tabCounters = document.querySelectorAll('.tab-counter');
const pagesList = document.querySelector('.pages-list');

const itemsPerPage = 5;
let currentPage = 1;
let allTasks = [];
let currentFilter = 'all';

const API_URL = window.location.origin;

// Загружает задачи с сервера
async function loadTasksFromServer() {
    try {
        const response = await fetch(API_URL + '/tasks?filter=' + currentFilter + '&page=' + currentPage + '&limit=' + itemsPerPage);
        const tasks = await response.json();
        
        const countResponse = await fetch(API_URL + '/tasks/count?filter=' + currentFilter);
        const countData = await countResponse.json();
        
        allTasks = tasks;
        window.totalTasksCount = countData.count || tasks.length;
        
        render();
    } catch (error) {
        console.error('Ошибка загрузки задач:', error);
    }
}

// Добавляет новую задачу на сервер
async function addTask(text) {
    try {
        const response = await fetch(API_URL + '/tasks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: text, completed: false })
        });
        
        if (response.ok) {
            textInput.value = '';
            textInput.focus();
            await loadTasksFromServer();
        }
    } catch (error) {
        console.error('Ошибка добавления задачи:', error);
    }
}

// Переключает статус выполнения задачи
async function toggleTaskCompletion(taskId) {
    try {
        const task = allTasks.find(t => t.id === taskId);
        if (!task) return;
        
        await fetch(API_URL + '/tasks/' + taskId, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completed: !task.completed })
        });
        
        await loadTasksFromServer();
    } catch (error) {
        console.error('Ошибка обновления задачи:', error);
    }
}

// Удаляет одну задачу по ID
async function removeTask(taskId) {
    try {
        await fetch(API_URL + '/tasks/selected/' + taskId, {
            method: 'DELETE'
        });
        
        await loadTasksFromServer();
    } catch (error) {
        console.error('Ошибка удаления задачи:', error);
    }
}

// Получает общее количество выполненных задач с сервера
async function getCompletedTasksCount() {
    try {
        const response = await fetch(API_URL + '/tasks/count?filter=completed');
        const data = await response.json();
        return data.count || 0;
    } catch (error) {
        console.error('Ошибка получения количества выполненных задач:', error);
        return 0;
    }
}

// Удаляет все выполненные задачи из базы данных
async function removeCompletedTasks() {
    try {
        await fetch(API_URL + '/tasks/completed', {
            method: 'DELETE'
        });
        
        await loadTasksFromServer();
    } catch (error) {
        console.error('Ошибка удаления выполненных задач:', error);
    }
}

// Устанавливает всем задачам одинаковый статус выполнения
async function toggleSelectAll(isChecking) {
    try {
        await fetch(API_URL + '/tasks/select-all', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completed: isChecking })
        });
        
        await loadTasksFromServer();
    } catch (error) {
        console.error('Ошибка обновления всех задач:', error);
    }
}

// Сохраняет отредактированный текст задачи
async function saveEditedTask(taskId, editInput, taskTextSpan, originalText) {
    const newText = editInput.value;

    if (newText.length > 0 && newText !== originalText) {
        try {
            await fetch(API_URL + '/tasks/' + taskId, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: newText })
            });
            
            await loadTasksFromServer();
        } catch (error) {
            console.error('Ошибка редактирования задачи:', error);
            cancelEditing(editInput, taskTextSpan, originalText);
        }
    } else {
        cancelEditing(editInput, taskTextSpan, originalText);
    }
}

// Отменяет редактирование задачи и возвращает исходный текст
function cancelEditing(editInput, taskTextSpan, originalText) {
    taskTextSpan.innerHTML = originalText;
    taskTextSpan.style.display = 'inline';
    editInput.remove();
}

// Переводит задачу в режим редактирования
function editTask(taskId, taskElement) {
    const task = allTasks.find(t => t.id === taskId);
    if (!task) return;

    const taskTextSpan = taskElement.querySelector('.task-text');
    const currentText = task.text;

    const editInput = document.createElement('input');
    editInput.type = 'text';
    editInput.classList.add('task-edit-input');
    editInput.value = currentText;
    editInput.dataset.taskId = taskId;

    taskTextSpan.style.display = 'none';
    taskElement.insertBefore(editInput, taskTextSpan);
    editInput.focus();
    editInput.select();

    editInput.addEventListener('blur', () => {
        setTimeout(() => {
            if (editInput.parentNode) {
                saveEditedTask(taskId, editInput, taskTextSpan, currentText);
            }
        }, 150);
    });

    editInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            saveEditedTask(taskId, editInput, taskTextSpan, currentText);
        } else if (event.key === 'Escape') {
            event.preventDefault();
            cancelEditing(editInput, taskTextSpan, currentText);
        }
    });
}

// Создает DOM-элемент для отображения одной задачи
function createListItem(task) {
    const li = document.createElement('li');
    li.classList.add('task-item');
    li.dataset.id = task.id;

    if (task.completed === 1 || task.completed === true) {
        li.classList.add('completed');
    }

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed === 1 || task.completed === true;
    checkbox.addEventListener('change', () => toggleTaskCompletion(task.id));

    const span = document.createElement('span');
    span.classList.add('task-text');
    span.innerHTML = task.text;

    const btnDelTask = document.createElement('button');
    btnDelTask.innerHTML = 'X';
    btnDelTask.classList.add('task-delete-button');
    btnDelTask.addEventListener('click', (e) => {
        e.stopPropagation();
        removeTask(task.id);
    });

    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(btnDelTask);

    li.addEventListener('click', (e) => {
        if (e.target !== checkbox && e.target !== btnDelTask && !e.target.classList.contains('task-edit-input')) {
            const isEditing = e.currentTarget.querySelector('.task-edit-input');
            if (!isEditing) {
                editTask(task.id, li);
            }
        }
    });

    return li;
}

// Отображает задачи на текущей странице
function renderPage() {
    list.innerHTML = '';

    allTasks.forEach(task => {
        const listItem = createListItem(task);
        list.appendChild(listItem);
    });
}

// Создает элементы пагинации
function renderPagination() {
    pagesList.innerHTML = '';
    const totalPages = Math.ceil((window.totalTasksCount || allTasks.length) / itemsPerPage);

    for (let i = 1; i <= totalPages; i++) {
        const pageButton = document.createElement('button');
        pageButton.innerHTML = i;
        pageButton.classList.add('page-button');

        if (i === currentPage) {
            pageButton.classList.add('active');
        }

        pageButton.addEventListener('click', () => {
            currentPage = i;
            loadTasksFromServer();
        });
        pagesList.appendChild(pageButton);
    }
}

// Обновляет стиль активной кнопки пагинации
function setActivePageButton() {
    const buttons = pagesList.querySelectorAll('.page-button');
    buttons.forEach(button => {
        if (parseInt(button.innerHTML) === currentPage) {
            button.classList.add('active');
        } else {
            button.classList.remove('active');
        }
    });
}

// Обновляет счетчики задач
async function updateCounters() {
    try {
        const allResponse = await fetch(API_URL + '/tasks/count?filter=all');
        const activeResponse = await fetch(API_URL + '/tasks/count?filter=active');
        const completedResponse = await fetch(API_URL + '/tasks/count?filter=completed');
        
        const allData = await allResponse.json();
        const activeData = await activeResponse.json();
        const completedData = await completedResponse.json();
        
        tabCounters[0].innerHTML = '(' + (allData.count || 0) + ')';
        tabCounters[1].innerHTML = '(' + (activeData.count || 0) + ')';
        tabCounters[2].innerHTML = '(' + (completedData.count || 0) + ')';
        
        if (allTasks.length > 0) {
            const allTasksCompleted = allTasks.every(task => task.completed === 1 || task.completed === true);
            selectAllCheckbox.checked = allTasksCompleted;
        } else {
            selectAllCheckbox.checked = false;
        }
    } catch (error) {
        console.error('Ошибка обновления счетчиков:', error);
    }
}

// Главная функция отрисовки
function render() {
    renderPage();
    renderPagination();
    setActivePageButton();
    updateCounters();
}

// Обработчик добавления задачи по клику на кнопку
btnAdd.addEventListener('click', (e) => {
    e.preventDefault();
    const text = textInput.value;
    if (text.length > 0) {
        addTask(text);
    }
});

// Обработчик добавления задачи по нажатию Enter
textInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        const text = textInput.value;
        if (text.length > 0) {
            addTask(text);
        }
    } else if (e.key === 'Escape') {
        textInput.value = '';
    }
});

// Обработчик удаления выполненных задач
btnDelTasks.addEventListener('click', async (e) => {
    e.preventDefault();
    
    const completedCount = await getCompletedTasksCount();
    
    if (completedCount > 0) {
        if (confirm('Вы уверены, что хотите удалить все ' + completedCount + ' выполненных задач?')) {
            await removeCompletedTasks();
        }
    } else {
        alert('Нет выполненных задач для удаления.');
    }
});

// Обработчик чекбокса "Выбрать все"
selectAllCheckbox.addEventListener('change', (e) => {
    const isChecked = e.target.checked;
    toggleSelectAll(isChecked);
});

// Обработчики переключения вкладок
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const filter = tab.dataset.tab;
        if (currentFilter !== filter) {
            currentFilter = filter;
            currentPage = 1;
            
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            loadTasksFromServer();
        }
    });
});

// Инициализация приложения при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    loadTasksFromServer();
});











// const textInput = document.querySelector('.task-input');
// const btnAdd = document.querySelector('.task-add');
// const list = document.querySelector('.task-list');
// const btnDelTasks = document.querySelector('.tasks-clear');
// const selectAllCheckbox = document.getElementById('select-all-checkbox');
// const tabs = document.querySelectorAll('.tab');
// const tabCounters = document.querySelectorAll('.tab-counter');
// const pagesList = document.querySelector('.pages-list');

// const itemsPerPage = 5;
// let currentPage = 1;
// let allTasks = [];
// let currentFilter = 'all';

// // Добавляет новую задачу в массив allTasks
// function addTask(text) {
//     const newTask = {
//         id: Date.now(),
//         text: text.trim(),
//         completed: false,
//     };
//     allTasks.unshift(newTask);
//     updateCounters();
//     render();
//     textInput.focus();
// }

// // Переключает статус выполнения задачи (выполнено/не выполнено)
// function toggleTaskCompletion(taskId) {
//     const task = allTasks.find(t => t.id === taskId);
//     if (task) {
//         task.completed = !task.completed;
//         updateCounters();
//         render();
//     }
// }

// // Удаляет одну задачу по ID
// function removeTask(taskId) {
//     allTasks = allTasks.filter(t => t.id !== taskId);
//     updateCounters();
//     const filteredTasks = getFilteredTasks();
//     const totalPages = Math.ceil(filteredTasks.length / itemsPerPage);
//     if (currentPage > totalPages && totalPages > 0) {
//         currentPage = totalPages;
//     } else if (totalPages === 0) {
//         currentPage = 1;
//     }
//     render();
// }

// // Удаляет все выполненные задачи
// function removeCompletedTasks() {
//     allTasks = allTasks.filter(t => !t.completed);
//     updateCounters();
//     const filteredTasks = getFilteredTasks();
//     const totalPages = Math.ceil(filteredTasks.length / itemsPerPage);
//     if (currentPage > totalPages && totalPages > 0) {
//         currentPage = totalPages;
//     } else if (totalPages === 0) {
//         currentPage = 1;
//     }
//     render();
// }

// // Устанавливает всем задачам одинаковый статус выполнения
// function toggleSelectAll(isChecking) {
//     allTasks.forEach(task => {
//         task.completed = isChecking;
//     });
//     updateCounters();
//     render();
// }

// // Переводит задачу в режим редактирования (заменяет текст на поле ввода)
// function editTask(taskId, taskElement) {
//     const task = allTasks.find(t => t.id === taskId);
//     if (!task) return;

//     const taskTextSpan = taskElement.querySelector('.task-text');
//     const currentText = task.text;

//     const editInput = document.createElement('input');
//     editInput.type = 'text';
//     editInput.classList.add('task-edit-input');
//     editInput.value = currentText;
//     editInput.dataset.taskId = taskId;

//     taskTextSpan.style.display = 'none';
//     taskElement.insertBefore(editInput, taskTextSpan);
//     editInput.focus();
//     editInput.select();

//     editInput.addEventListener('blur', () => {
//         saveEditedTask(taskId, editInput, taskTextSpan);
//     });

//     editInput.addEventListener('keydown', (event) => {
//         if (event.key === 'Enter') {
//             saveEditedTask(taskId, editInput, taskTextSpan);
//         } else if (event.key === 'Escape') {
//             cancelEditing(editInput, taskTextSpan);
//         }
//     });
// }

// // Сохраняет отредактированный текст задачи
// function saveEditedTask(taskId, editInput, taskTextSpan) {
//     const newText = editInput.value.trim();

//     if (newText) {
//         const task = allTasks.find(t => t.id === taskId);
//         if (task) {
//             task.text = newText;
//             taskTextSpan.textContent = newText;
//             taskTextSpan.style.display = 'inline';
//             editInput.remove();

//             updateCounters();
//             renderPage(currentPage);
//             saveTasksToLocalStorage();
//         }
//     } else {
//         cancelEditing(editInput, taskTextSpan);
//     }
// }

// // Отменяет редактирование задачи и возвращает исходный текст
// function cancelEditing(editInput, taskTextSpan) {
//     editInput.remove();
//     taskTextSpan.style.display = 'inline';
// }

// // Создает DOM-элемент для отображения одной задачи
// function createListItem(task) {
//     const li = document.createElement('li');
//     li.classList.add('task-item');
//     li.dataset.id = task.id;

//     if (task.completed) {
//         li.classList.add('completed');
//     }

//     const checkbox = document.createElement('input');
//     checkbox.type = 'checkbox';
//     checkbox.checked = task.completed;
//     checkbox.addEventListener('change', () => toggleTaskCompletion(task.id));

//     const span = document.createElement('span');
//     span.classList.add('task-text');
//     span.textContent = task.text;

//     const btnDelTask = document.createElement('button');
//     btnDelTask.innerHTML = 'X';
//     btnDelTask.classList.add('task-delete-button');
//     btnDelTask.addEventListener('click', (e) => {
//         e.stopPropagation();
//         removeTask(task.id);
//     });

//     li.appendChild(checkbox);
//     li.appendChild(span);
//     li.appendChild(btnDelTask);

//     li.addEventListener('click', (e) => {
//         if (e.target !== checkbox && e.target !== btnDelTask && !e.target.classList.contains('task-edit-input')) {
//             const isEditing = e.currentTarget.querySelector('.task-edit-input');
//             if (!isEditing) {
//                 editTask(task.id, li);
//             }
//         }
//     });

//     return li;
// }

// // Отображает задачи на текущей странице с учетом фильтра и пагинации
// function renderPage(page) {
//     list.innerHTML = '';

//     const filteredTasks = getFilteredTasks();
//     const totalPages = Math.ceil(filteredTasks.length / itemsPerPage);

//     if (totalPages === 0) {
//         currentPage = 1;
//     } else if (page > totalPages) {
//         currentPage = totalPages;
//     } else {
//         currentPage = page;
//     }

//     const startIndex = (currentPage - 1) * itemsPerPage;
//     const endIndex = startIndex + itemsPerPage;
//     const pageTasks = filteredTasks.slice(startIndex, endIndex);

//     pageTasks.forEach(task => {
//         const listItem = createListItem(task);
//         list.appendChild(listItem);
//     });
// }

// // Создает элементы пагинации (кнопки для переключения страниц)
// function renderPagination() {
//     pagesList.innerHTML = '';
//     const filteredTasks = getFilteredTasks();
//     const totalPages = Math.ceil(filteredTasks.length / itemsPerPage);

//     for (let i = 1; i <= totalPages; i++) {
//         const pageButton = document.createElement('button');
//         pageButton.textContent = i;
//         pageButton.classList.add('page-button');

//         if (i === currentPage) {
//             pageButton.classList.add('active');
//         }

//         pageButton.addEventListener('click', () => {
//             currentPage = i;
//             renderPage(currentPage);
//             setActivePageButton();
//         });
//         pagesList.appendChild(pageButton);
//     }
// }

// // Обновляет стиль активной кнопки пагинации
// function setActivePageButton() {
//     const buttons = pagesList.querySelectorAll('.page-button');
//     buttons.forEach(button => {
//         if (parseInt(button.textContent) === currentPage) {
//             button.classList.add('active');
//         } else {
//             button.classList.remove('active');
//         }
//     });
// }

// // Обновляет счетчики задач и состояние чекбокса "Выбрать все"
// function updateCounters() {
//     const activeCount = allTasks.filter(t => !t.completed).length;
//     const completedCount = allTasks.filter(t => t.completed).length;

//     tabCounters[0].textContent = `(${allTasks.length})`;
//     tabCounters[1].textContent = `(${activeCount})`;
//     tabCounters[2].textContent = `(${completedCount})`;

//     const allTasksPresent = allTasks.length > 0;
//     const allTasksAreCompleted = allTasks.every(task => task.completed);
//     selectAllCheckbox.checked = allTasksPresent && allTasksAreCompleted;
// }

// // Возвращает задачи, отфильтрованные в соответствии с текущей вкладкой
// function getFilteredTasks() {
//     switch (currentFilter) {
//         case 'active':
//             return allTasks.filter(task => !task.completed);
//         case 'completed':
//             return allTasks.filter(task => task.completed);
//         default:
//             return allTasks;
//     }
// }

// // Главная функция отрисовки интерфейса
// function render() {
//     renderPage(currentPage);
//     renderPagination();
//     setActivePageButton();
//     updateCounters();
// }

// // Обработчик добавления задачи по клику на кнопку
// btnAdd.addEventListener('click', (e) => {
//     e.preventDefault();
//     const text = textInput.value;
//     if (text.trim().length > 0) {
//         addTask(text);
//         textInput.value = '';
//         textInput.focus();
//     }
// });

// // Обработчик добавления задачи по нажатию Enter
// textInput.addEventListener('keydown', (e) => {
//     if (e.key === 'Enter') {
//         e.preventDefault();
//         const text = textInput.value;
//         if (text.trim().length > 0) {
//             addTask(text);
//             textInput.value = '';
//             textInput.focus();
//         }
//     } else if (e.key === 'Escape') {
//         textInput.value = '';
//     }
// });

// // Обработчик удаления выполненных задач
// btnDelTasks.addEventListener('click', (e) => {
//     e.preventDefault();
//     const completedTasks = allTasks.filter(task => task.completed);
//     if (completedTasks.length > 0) {
//         if (confirm(`Вы уверены, что хотите удалить ${completedTasks.length} выполненных задач?`)) {
//             removeCompletedTasks();
//         }
//     } else {
//         alert('Нет выполненных задач для удаления.');
//     }
// });

// // Обработчик чекбокса "Выбрать все"
// selectAllCheckbox.addEventListener('change', (e) => {
//     const isChecked = e.target.checked;
//     toggleSelectAll(isChecked);
// });

// // Обработчики переключения вкладок (фильтрация задач)
// tabs.forEach(tab => {
//     tab.addEventListener('click', () => {
//         const filter = tab.dataset.tab;
//         if (currentFilter !== filter) {
//             currentFilter = filter;
//             currentPage = 1;
//             render();

//             tabs.forEach(t => t.classList.remove('active'));
//             tab.classList.add('active');
//         }
//     });
// });

// // Сохраняет задачи и состояние приложения в LocalStorage
// function saveTasksToLocalStorage() {
//     localStorage.setItem('tasks', JSON.stringify(allTasks));
//     localStorage.setItem('currentFilter', currentFilter);
//     localStorage.setItem('currentPage', currentPage);
// }

// // Загружает задачи и состояние приложения из LocalStorage
// function loadTasksFromLocalStorage() {
//     const savedTasks = localStorage.getItem('tasks');
//     if (savedTasks) {
//         try {
//             allTasks = JSON.parse(savedTasks);
//         } catch (e) {
//             console.error("Ошибка при парсинге сохраненных задач:", e);
//             allTasks = [];
//         }
//     }

//     const savedFilter = localStorage.getItem('currentFilter');
//     if (savedFilter) {
//         currentFilter = savedFilter;
//         tabs.forEach(t => {
//             if (t.dataset.tab === currentFilter) {
//                 t.classList.add('active');
//             } else {
//                 t.classList.remove('active');
//             }
//         });
//     }

//     const savedPage = localStorage.getItem('currentPage');
//     if (savedPage) {
//         currentPage = parseInt(savedPage, 10);
//     }
// }

// // Инициализация приложения при загрузке страницы
// document.addEventListener('DOMContentLoaded', () => {
//     loadTasksFromLocalStorage();
//     render();
//     updateCounters();
// });

// // Автосохранение в LocalStorage каждые 2 секунды
// setInterval(saveTasksToLocalStorage, 2000);