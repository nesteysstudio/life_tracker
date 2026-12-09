function setTaskFilter(f) {
  taskFilter = f;
  document.getElementById('tf-day').classList.toggle('active', f === 'day');
  document.getElementById('tf-all').classList.toggle('active', f === 'all');
  renderTasksList();
}

function addTask() {
  const inp = document.getElementById('task-text');
  const text = inp.value.trim();
  if (!text) return;
  state.tasks.unshift({ id: Date.now(), date: selectedDate, text, done: false });
  inp.value = '';
  closeModal();
  saveAndRender();
  showToast('Задача добавлена');
}

function toggleTask(id) {
  const t = state.tasks.find(x => x.id === id);
  if (t) {
    t.done = !t.done;
    saveAndRender();
  }
}

function renderTasksList() {
  const tasks = taskFilter === 'day'
    ? state.tasks.filter(t => t.date === selectedDate)
    : state.tasks;

  document.getElementById('tasks-list').innerHTML = tasks.length ? tasks.map(t => `
    <div class="item">
      <button class="check ${t.done ? 'checked' : ''}" onclick="toggleTask(${t.id})">${t.done ? '✓' : ''}</button>
      <div class="item-main">
        <div class="item-title ${t.done ? 'done' : ''}">${esc(t.text)}</div>
        <div class="item-sub">${esc(prettyDate(t.date))}</div>
      </div>
      <button class="del" onclick="delItem('tasks', ${t.id})">×</button>
    </div>
  `).join('') : '<div class="empty">Задач пока нет</div>';
} 