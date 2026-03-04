/* ============================================================
   Gantt Chart — Application Logic
   ============================================================ */


// ── THEME ──────────────────────────────────────────────────────────────────
function toggleTheme() {
  const isLight = document.body.classList.toggle('light');
  document.getElementById('themeToggle').textContent = isLight ? '☾' : '☀︎';
  localStorage.setItem('gantt-theme', isLight ? 'light' : 'dark');
}

// Restore saved theme
(function() {
  const saved = localStorage.getItem('gantt-theme');
  if (saved === 'light') {
    document.body.classList.add('light');
    document.addEventListener('DOMContentLoaded', () => {
      const btn = document.getElementById('themeToggle');
      if (btn) btn.textContent = '☾';
    });
  }
})();

// ── RENDER ─────────────────────────────────────────────────────────────────
function render() {
  renderLegend();
  renderChart();
  renderDeliverables();
  updateSubtitle();
}

function updateSubtitle() {
  const totalP = phases.length;
  const totalT = phases.reduce((s, p) => s + p.tasks.length, 0);
  const phaseWord = totalP !== 1 ? 'phases' : 'phase';
  document.getElementById('subtitleEl').innerHTML =
    `Total duration: ${totalMonths} months &nbsp;·&nbsp; ${totalP} ${phaseWord} &nbsp;·&nbsp; ${totalT} tasks`;
  document.getElementById('monthCountLabel').textContent = totalMonths;
  // version badge in header
  let vbadge = document.getElementById('versionBadge');
  if (!vbadge) {
    vbadge = document.createElement('span');
    vbadge.id = 'versionBadge';
    vbadge.style.cssText = 'font-size:9px;padding:2px 7px;border-radius:3px;border:1px solid var(--border2);color:var(--muted);font-family:DM Mono,monospace;letter-spacing:0.08em;margin-left:10px;vertical-align:middle;';
    const titleEl = document.getElementById('projectTitleEl');
    titleEl.insertAdjacentElement('afterend', vbadge);
  }
  vbadge.textContent = APP_VERSION;
}

function renderLegend() {
  const el = document.getElementById('legendEl');
  el.innerHTML = phases.map(p => {
    const c = COLORS[p.colorIdx];
    return `<div class="legend-item">
      <div class="legend-dot" style="background:${c.bar}"></div>
      ${p.name}
    </div>`;
  }).join('') + `<div class="legend-item">
    <div class="legend-dot" style="background:transparent;border:1.5px solid #8090a8;transform:rotate(45deg);width:9px;height:9px;border-radius:0;"></div>
    Milestone / Deliverable
  </div>`;
}

let LABEL_COL_W = 210; // recalculated dynamically
const MIN_MONTH_W  = 50;

function getMonthColW() {
  const scrollEl = document.querySelector('.chart-scroll');
  if (!scrollEl) return 36;
  const available = scrollEl.clientWidth - LABEL_COL_W - 2;
  const ideal = Math.floor(available / totalMonths);
  return Math.max(ideal, MIN_MONTH_W);
}

function measureLabelWidth() {
  // Measure the pixel width of the longest task name using a hidden canvas
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.font = '11px DM Mono, monospace';
  let maxW = 120;
  phases.forEach(p => {
    p.tasks.forEach(t => {
      const w = ctx.measureText(t.name).width;
      if (w > maxW) maxW = w;
    });
  });
  // padding-left 20px + padding-right 10px + edit/del buttons ~36px + margin
  return Math.ceil(maxW) + 80;
}

function colTemplate() {
  LABEL_COL_W = measureLabelWidth();
  return `${LABEL_COL_W}px repeat(${totalMonths}, ${getMonthColW()}px)`;
}

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => renderChart(), 60);
});

// Track which phases are collapsed
const collapsedPhases = new Set();

function renderChart() {
  const wrapper = document.getElementById('chartWrapper');
  const tpl = colTemplate();

  // Set grid on the WRAPPER (single grid for all rows)
  wrapper.style.gridTemplateColumns = tpl;

  // Month header
  const mh = document.getElementById('monthHeader');
  mh.style.gridTemplateColumns = '';   // clear — wrapper owns the grid now
  mh.innerHTML = `<div class="corner">Task</div>`;
  for (let m = 1; m <= totalMonths; m++) {
    const phase = phases.find(p => m >= p.start && m <= p.end);
    const c = phase ? COLORS[phase.colorIdx] : null;
    const style = c ? `color:${c.bar};background:${c.header};` : '';
    mh.innerHTML += `<div class="month-cell" style="${style}" title="M${m}">M${m}</div>`;
  }

  // Chart body
  const body = document.getElementById('chartBody');
  body.innerHTML = '';

  phases.forEach(phase => {
    const c = COLORS[phase.colorIdx];
    const isCollapsed = collapsedPhases.has(phase.id);

    // Phase header row
    const phr = document.createElement('div');
    phr.className = 'phase-header-row';
    phr.style.gridTemplateColumns = '';  // wrapper owns grid
    phr.dataset.phaseId = phase.id;

    let cells = '';
    for (let m = 1; m <= totalMonths; m++) {
      const inPhase = m >= phase.start && m <= phase.end;
      cells += `<div class="phase-cell" style="${inPhase ? `background:${c.dim}` : ''}"></div>`;
    }

    phr.innerHTML = `
      <div class="phase-label" style="color:${c.bar}">
        <button class="collapse-btn" onclick="togglePhase('${phase.id}')" title="${isCollapsed ? 'Expand' : 'Collapse'} fase">
          <svg class="chevron ${isCollapsed ? 'collapsed' : ''}" width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <div class="dot" style="background:${c.bar}"></div>
        <span>${phase.name}</span>
        <div class="phase-controls">
          <button class="phase-ctrl-btn" onclick="editPhase('${phase.id}')" title="Edit phase">✎</button>
          <button class="phase-ctrl-btn" onclick="addTaskToPhase('${phase.id}')" title="Add task">+</button>
          <button class="phase-ctrl-btn" style="color:var(--danger)" onclick="deletePhase('${phase.id}')" title="Delete phase">✕</button>
        </div>
      </div>
      ${cells}
    `;
    body.appendChild(phr);

    if (isCollapsed) return;

    phase.tasks.forEach(task => {
      const tr = document.createElement('div');
      tr.className = 'task-row';
      tr.style.gridTemplateColumns = '';  // wrapper owns grid
      tr.dataset.taskId = task.id;

      let taskCells = '';
      for (let m = 1; m <= totalMonths; m++) {
        const inRange = task.start <= m && m <= task.end;
        let barHtml = '';
        if (inRange) {
          if (task.type === 'milestone') {
            barHtml = `<div class="milestone" style="border-color:${c.bar};background:${c.dim}"></div>`;
          } else {
            const isStart = m === task.start;
            const isEnd   = m === task.end;
            const radius  = isStart && isEnd ? '2px' : isStart ? '2px 0 0 2px' : isEnd ? '0 2px 2px 0' : '0';
            const left    = isStart ? '2px' : '0';
            const right   = isEnd   ? '2px' : '0';
            barHtml = `<div class="bar" style="background:${c.bar};opacity:.85;border-radius:${radius};left:${left};right:${right}"></div>`;
          }
        }
        taskCells += `<div class="task-cell" data-month="${m}" data-phase="${phase.id}" data-task="${task.id}" onclick="handleCellClick(this)">${barHtml}</div>`;
      }

      tr.innerHTML = `
        <div class="task-name" title="${task.name}">
          <span>${task.name}</span>
          <span class="edit-btn" onclick="openEditTask('${task.id}')" title="Edit">✎</span>
          <span class="del-btn" onclick="deleteTask('${phase.id}', '${task.id}')" title="Delete">✕</span>
        </div>
        ${taskCells}
      `;
      body.appendChild(tr);
    });
  });
}

function renderDeliverables() {
  const el = document.getElementById('deliverablesEl');
  const phasesWithResume = phases.filter(p => p.resume && p.resume.trim());

  if (phasesWithResume.length === 0) {
    el.innerHTML = `<div style="font-size:11px;color:var(--muted);padding:16px 0;font-style:italic;">Summary cards will appear here when you add a description while creating or editing a phase.</div>`;
    return;
  }

  el.innerHTML = phasesWithResume.map(p => {
    const c = COLORS[p.colorIdx];
    // Tasks list (non-milestone, deduplicated by name)
    const taskItems = p.tasks
      .filter(t => t.type !== 'milestone')
      .map(t => `<li>${t.name}</li>`).join('');
    const milestones = p.tasks
      .filter(t => t.type === 'milestone')
      .map(t => `<li>${t.name}</li>`).join('');

    return `<div class="deliverable-card">
      <div style="position:absolute;top:0;left:0;right:0;height:2px;background:${c.bar}"></div>
      <button class="card-del-btn" onclick="editPhase('${p.id}')" title="Edit phase">✎</button>
      <div class="phase-tag" style="color:${c.bar}">${p.name}</div>
      <h3>${p.title}</h3>
      <p class="card-resume">${p.resume}</p>
      ${milestones ? `<ul class="card-milestones" style="--mc:${c.bar}">${milestones}</ul>` : ''}
    </div>`;
  }).join('');
}

// ── PHASE CRUD ─────────────────────────────────────────────────────────────
function openModal(type) {
  if (type === 'task') {
    const sel = document.getElementById('taskPhase');
    sel.innerHTML = phases.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    if (addingTaskPhaseId) sel.value = addingTaskPhaseId;
    document.getElementById('taskError').style.display = 'none';
    onTaskPhaseChange();
  }
  if (type === 'deliverable') {
    const sel = document.getElementById('milestonePhase');
    sel.innerHTML = phases.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    document.getElementById('milestoneError').style.display = 'none';
    onMilestonePhaseChange();
  }
  if (type === 'phase') {
    document.getElementById('phaseError').style.display = 'none';
    if (!editingPhaseId) {
      document.getElementById('phaseNumber').value = '';
      document.getElementById('phaseName').value = '';
      document.getElementById('phaseDuration').value = 6;
      document.getElementById('phaseResume').value = '';
      document.getElementById('phaseModalTitle').textContent = 'New Phase';
      initColorPicker(0);
    }
  }
  const modalId = 'modal' + type.charAt(0).toUpperCase() + type.slice(1);
  const el = document.getElementById(modalId);
  if (el) el.classList.add('active');
}

function closeModal(type) {
  document.getElementById('modal' + type.charAt(0).toUpperCase() + type.slice(1)).classList.remove('active');
  addingTaskPhaseId = null;
  editingPhaseId = null;
}

function initColorPicker(selectedIdx) {
  const picker = document.getElementById('colorPicker');
  picker.innerHTML = COLORS.map((c, i) =>
    `<div class="color-swatch${i === selectedIdx ? ' selected' : ''}"
      style="background:${c.bar}"
      title="Cor ${i + 1}"
      onclick="selectColor(${i})"></div>`
  ).join('');
  document.getElementById('phaseColor').value = selectedIdx;
}

function selectColor(idx) {
  document.getElementById('phaseColor').value = idx;
  document.querySelectorAll('.color-swatch').forEach((s, i) => {
    s.classList.toggle('selected', i === idx);
  });
}

function savePhase() {
  const errEl = document.getElementById('phaseError');
  errEl.style.display = 'none';

  const phaseNum = parseInt(document.getElementById('phaseNumber').value);
  const title = document.getElementById('phaseName').value.trim();
  const duration = parseInt(document.getElementById('phaseDuration').value);
  const colorIdx = parseInt(document.getElementById('phaseColor').value);

  if (isNaN(phaseNum) || phaseNum < 1) { showPhaseError('Please enter a valid phase number.'); return; }
  if (!title) { showPhaseError('Please enter a phase title.'); return; }
  if (isNaN(duration) || duration < 1) { showPhaseError('Please enter a valid duration (in months).'); return; }

  // Check if phase number already used (unless editing that same phase)
  const existingByNum = phases.find(p => p.phaseNum === phaseNum && p.id !== editingPhaseId);
  if (existingByNum) {
    showPhaseError('Phase ' + phaseNum + ' already exists: "' + existingByNum.title + '".. Choose a different number.');
    return;
  }

  // Calculate start based on phases with lower numbers
  const lowerPhases = phases.filter(p => p.phaseNum < phaseNum && p.id !== editingPhaseId);
  const start = lowerPhases.reduce((sum, p) => sum + (p.end - p.start + 1), 0) + 1;
  const end = start + duration - 1;

  // Check overlap
  const overlap = phases.find(p => p.id !== editingPhaseId && !(end < p.start || start > p.end));
  if (overlap) {
    showPhaseError('Conflict with "' + overlap.name + '" (M' + overlap.start + '–M' + overlap.end + '). Adjust the duration or phase number.');
    return;
  }

  const name = 'Phase ' + phaseNum + ' · M' + start + '–M' + end;
  const resume = document.getElementById('phaseResume').value.trim();

  if (editingPhaseId) {
    const p = phases.find(p => p.id === editingPhaseId);
    if (p) { p.name = name; p.phaseNum = phaseNum; p.title = title; p.resume = resume; p.start = start; p.end = end; p.colorIdx = colorIdx; }
  } else {
    if (end > totalMonths) totalMonths = end;
    phases.push({ id: uid(), name, phaseNum, title, resume, colorIdx, start, end, tasks: [] });
    phases.sort((a, b) => a.phaseNum - b.phaseNum);
  }

  closeModal('phase');
  render();
}

function showPhaseError(msg) {
  const el = document.getElementById('phaseError');
  el.textContent = msg;
  el.style.display = 'block';
}

function editPhase(id) {
  editingPhaseId = id;
  const p = phases.find(p => p.id === id);
  document.getElementById('phaseNumber').value = p.phaseNum || '';
  document.getElementById('phaseName').value = p.title || p.name;
  document.getElementById('phaseDuration').value = p.end - p.start + 1;
  document.getElementById('phaseResume').value = p.resume || '';
  initColorPicker(p.colorIdx || 0);
  document.getElementById('phaseError').style.display = 'none';
  document.getElementById('phaseModalTitle').textContent = 'Edit Phase';
  document.getElementById('modalPhase').classList.add('active');
}

function deletePhase(id) {
  if (!confirm('Delete this phase and all its tasks?')) return;
  phases = phases.filter(p => p.id !== id);
  render();
}

function togglePhase(id) {
  if (collapsedPhases.has(id)) {
    collapsedPhases.delete(id);
  } else {
    collapsedPhases.add(id);
  }
  renderChart();
}

// ── TASK CRUD ──────────────────────────────────────────────────────────────
function updateTaskBoundsHint(phaseId, boundsElId, startElId, endElId) {
  const p = phases.find(p => p.id === phaseId);
  if (!p) return;
  const el = document.getElementById(boundsElId);
  if (el) el.textContent = `Phase ${p.phaseNum}: M${p.start} → M${p.end}`;
  if (startElId) {
    const s = document.getElementById(startElId);
    s.min = p.start; s.max = p.end;
    if (parseInt(s.value) < p.start || parseInt(s.value) > p.end) s.value = p.start;
  }
  if (endElId) {
    const e = document.getElementById(endElId);
    e.min = p.start; e.max = p.end;
    if (parseInt(e.value) < p.start || parseInt(e.value) > p.end) e.value = p.end;
  }
}

function onTaskPhaseChange() {
  const phaseId = document.getElementById('taskPhase').value;
  document.getElementById('taskError').style.display = 'none';
  updateTaskBoundsHint(phaseId, 'taskPhaseBounds', 'taskStart', 'taskEnd');
}

function onMilestonePhaseChange() {
  const phaseId = document.getElementById('milestonePhase').value;
  document.getElementById('milestoneError').style.display = 'none';
  const p = phases.find(p => p.id === phaseId);
  if (!p) return;
  document.getElementById('milestonePhaseBounds').textContent = `Phase ${p.phaseNum}: M${p.start} → M${p.end}`;
  const m = document.getElementById('milestoneMonth');
  m.min = p.start; m.max = p.end;
  if (parseInt(m.value) < p.start || parseInt(m.value) > p.end) m.value = p.end;
}

function addTaskToPhase(phaseId) {
  addingTaskPhaseId = phaseId;
  document.getElementById('taskModalTitle').textContent = 'Nova Tarefa';
  document.getElementById('taskName').value = '';
  document.getElementById('taskError').style.display = 'none';
  const sel = document.getElementById('taskPhase');
  sel.innerHTML = phases.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
  sel.value = phaseId;
  updateTaskBoundsHint(phaseId, 'taskPhaseBounds', 'taskStart', 'taskEnd');
  document.getElementById('modalTask').classList.add('active');
}

function startAddTask() {
  addingTaskPhaseId = null;
  document.getElementById('taskModalTitle').textContent = 'Nova Tarefa';
  document.getElementById('taskName').value = '';
  document.getElementById('taskError').style.display = 'none';
  openModal('task');
}

function saveTask() {
  const name    = document.getElementById('taskName').value.trim();
  const phaseId = document.getElementById('taskPhase').value;
  const start   = parseInt(document.getElementById('taskStart').value);
  const end     = parseInt(document.getElementById('taskEnd').value);
  const type    = document.getElementById('taskType').value;
  const errEl   = document.getElementById('taskError');
  errEl.style.display = 'none';

  if (!name)   { errEl.textContent = 'Please enter a task name.'; errEl.style.display = 'block'; return; }
  if (!phaseId){ errEl.textContent = 'Please select a phase.';       errEl.style.display = 'block'; return; }
  if (isNaN(start) || isNaN(end)) { errEl.textContent = 'Invalid months.'; errEl.style.display = 'block'; return; }

  const phase = phases.find(p => p.id === phaseId);
  if (start < phase.start || start > phase.end || end < phase.start || end > phase.end) {
    errEl.textContent = `Outside the phase range (M${phase.start}–M${phase.end}).`;
    errEl.style.display = 'block'; return;
  }
  if (start > end) {
    errEl.textContent = 'Start month cannot be after end month.';
    errEl.style.display = 'block'; return;
  }

  phase.tasks.push({ id: uid(), name, start, end, type });
  closeModal('task');
  render();
}

function toggleDelivFields() {} // no longer needed

function saveMilestone() { saveDeliverable(); }

// ── DELIVERABLES ───────────────────────────────────────────────────────────
function saveDeliverable() {
  const name    = document.getElementById('milestoneName').value.trim();
  const phaseId = document.getElementById('milestonePhase').value;
  const month   = parseInt(document.getElementById('milestoneMonth').value);
  const errEl   = document.getElementById('milestoneError');
  errEl.style.display = 'none';

  if (!name)   { errEl.textContent = 'Please enter a milestone name.'; errEl.style.display = 'block'; return; }
  if (!phaseId){ errEl.textContent = 'Please select a phase.';      errEl.style.display = 'block'; return; }
  if (isNaN(month)) { errEl.textContent = 'Invalid month.'; errEl.style.display = 'block'; return; }

  const phase = phases.find(p => p.id === phaseId);
  if (month < phase.start || month > phase.end) {
    errEl.textContent = `Month ${month} is outside the phase range (M${phase.start}–M${phase.end}).`;
    errEl.style.display = 'block'; return;
  }

  phase.tasks.push({ id: uid(), name, start: month, end: month, type: 'milestone' });
  document.getElementById('milestoneName').value = '';
  closeModal('deliverable');
  render();
}


function openEditTask(taskId) {
  let task = null, parentPhase = null;
  for (const p of phases) {
    task = p.tasks.find(t => t.id === taskId);
    if (task) { parentPhase = p; break; }
  }
  if (!task) return;
  document.getElementById('editTaskName').value  = task.name;
  document.getElementById('editTaskStart').value = task.start;
  document.getElementById('editTaskEnd').value   = task.end;
  document.getElementById('editTaskId').value    = taskId;
  document.getElementById('editTaskError').style.display = 'none';
  if (parentPhase) {
    document.getElementById('editTaskBounds').textContent = `Phase ${parentPhase.phaseNum}: M${parentPhase.start} → M${parentPhase.end}`;
    document.getElementById('editTaskStart').min = parentPhase.start;
    document.getElementById('editTaskStart').max = parentPhase.end;
    document.getElementById('editTaskEnd').min   = parentPhase.start;
    document.getElementById('editTaskEnd').max   = parentPhase.end;
  }
  document.getElementById('modalEditTask').classList.add('active');
}

function saveEditTask() {
  const id    = document.getElementById('editTaskId').value;
  const name  = document.getElementById('editTaskName').value.trim();
  const start = parseInt(document.getElementById('editTaskStart').value);
  const end   = parseInt(document.getElementById('editTaskEnd').value);
  const errEl = document.getElementById('editTaskError');
  errEl.style.display = 'none';

  if (!name || isNaN(start) || isNaN(end)) {
    errEl.textContent = 'Please fill in all fields.'; errEl.style.display = 'block'; return;
  }
  if (start > end) {
    errEl.textContent = 'Start month cannot be after end month.';
    errEl.style.display = 'block'; return;
  }

  let parentPhase = null;
  for (const p of phases) {
    if (p.tasks.find(t => t.id === id)) { parentPhase = p; break; }
  }

  if (parentPhase && (start < parentPhase.start || end > parentPhase.end)) {
    errEl.textContent = `Outside the phase range (M${parentPhase.start}–M${parentPhase.end}).`;
    errEl.style.display = 'block'; return;
  }

  for (const p of phases) {
    const t = p.tasks.find(t => t.id === id);
    if (t) { t.name = name; t.start = start; t.end = end; break; }
  }
  closeModal('editTask');
  render();
}

function deleteTask(phaseId, taskId) {
  const phase = phases.find(p => p.id === phaseId);
  if (phase) phase.tasks = phase.tasks.filter(t => t.id !== taskId);
  render();
}

// ── CLICK-TO-DRAW ──────────────────────────────────────────────────────────
function handleCellClick(cell) {
  const phaseId = cell.dataset.phase;
  const month = parseInt(cell.dataset.month);
  const taskId = cell.dataset.task;

  // If in select mode (adding new task via click)
  if (selectState) {
    if (selectState.phaseId !== phaseId && phaseId !== selectState.phaseId) {
      // Allow cross-month within same phase
    }
    if (!selectState.startMonth) {
      selectState.startMonth = month;
      selectState.phaseId = phaseId;
      // highlight
      document.querySelectorAll('.task-cell.selecting').forEach(c => c.classList.remove('selecting'));
      cell.classList.add('selecting');
    } else {
      const start = Math.min(selectState.startMonth, month);
      const end = Math.max(selectState.startMonth, month);
      // Open quick-name modal instead of prompt
      selectState.pendingStart = start;
      selectState.pendingEnd   = end;
      document.getElementById('quickTaskName').value = '';
      document.getElementById('quickTaskError').style.display = 'none';
      document.getElementById('modalQuickTask').classList.add('active');
      setTimeout(() => document.getElementById('quickTaskName').focus(), 50);
    }
    return;
  }
}

function confirmQuickTask() {
  const name = document.getElementById('quickTaskName').value.trim();
  if (!name) {
    document.getElementById('quickTaskError').style.display = 'block';
    return;
  }
  const phase = phases.find(p => p.id === selectState.phaseId);
  if (phase) {
    phase.tasks.push({ id: uid(), name, start: selectState.pendingStart, end: selectState.pendingEnd, type: 'bar' });
  }
  document.getElementById('modalQuickTask').classList.remove('active');
  endSelectMode();
  render();
}

function endSelectMode() {
  selectState = null;
  document.body.classList.remove('select-mode');
  document.getElementById('selectHint').classList.remove('active');
  document.querySelectorAll('.task-cell.selecting').forEach(c => c.classList.remove('selecting'));
}

// ESC to cancel
document.getElementById('quickTaskName').addEventListener('keydown', e => {
  if (e.key === 'Enter') confirmQuickTask();
});

document.getElementById('monthsInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') confirmMonths();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    endSelectMode();
    document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
  }
});

// Close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.remove('active');
  });
});

// ── MONTHS ─────────────────────────────────────────────────────────────────
function changeMonths() {
  document.getElementById('monthsInput').value = totalMonths;
  document.getElementById('modalMonths').classList.add('active');
  setTimeout(() => {
    const inp = document.getElementById('monthsInput');
    inp.focus();
    inp.select();
  }, 50);
}

function confirmMonths() {
  const n = parseInt(document.getElementById('monthsInput').value);
  if (!isNaN(n) && n >= 1) {
    totalMonths = n;
    closeModal('months');
    render();
  }
}


// ── FILENAME MODAL ────────────────────────────────────────────────────────
let _pendingExportType = null;

function openFilenameModal(type) {
  _pendingExportType = type;
  const isPDF = type === 'pdf';
  const title = (document.getElementById('projectTitleEl').textContent || 'gantt')
    .trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-').replace(/[^a-z0-9\-]/g, '') || 'gantt';
  document.getElementById('filenameModalTitle').textContent = isPDF ? 'Export PDF' : 'Save JSON';
  document.getElementById('filenameInput').value = title;
  document.getElementById('filenameExt').textContent = 'Ficheiro: ' + title + (isPDF ? '.pdf' : '.json');
  document.getElementById('filenameConfirmBtn').textContent = isPDF ? 'Export' : 'Save';
  // Update extension preview on input
  document.getElementById('filenameInput').oninput = function() {
    const val = this.value.trim() || 'gantt';
    document.getElementById('filenameExt').textContent = 'File: ' + val + (isPDF ? '.pdf' : '.json');
  };
  document.getElementById('modalFilename').classList.add('active');
  setTimeout(() => document.getElementById('filenameInput').select(), 50);
}

function confirmFilename() {
  const raw = document.getElementById('filenameInput').value.trim();
  const slug = raw.replace(/\s+/g, '-').replace(/[^a-z0-9\-_]/gi, '') || 'gantt';
  closeModal('filename');
  if (_pendingExportType === 'pdf') {
    exportPDF(slug);
  } else {
    exportJSON(slug);
  }
  _pendingExportType = null;
}

// ── PDF EXPORT ─────────────────────────────────────────────────────────────
async function exportPDF(filename) {
  const btn = document.getElementById('pdfBtn');
  const originalText = btn.innerHTML;
  btn.innerHTML = '⏳ A gerar...';
  btn.disabled = true;

  const isLight = document.body.classList.contains('light');
  const bgColor = isLight ? '#f7f5f0' : '#0d0f14';

  // Disable transitions during capture so html2canvas gets clean computed styles
  const styleTag = document.createElement('style');
  styleTag.id = 'pdf-notransition';
  styleTag.textContent = '* { transition: none !important; }';
  document.head.appendChild(styleTag);

  // Hide UI-only elements
  const toolbar     = document.querySelector('.toolbar');
  const selectHint  = document.getElementById('selectHint');
  document.querySelectorAll('.edit-btn, .del-btn, .card-del-btn, .phase-controls, .collapse-btn').forEach(el => el.style.visibility = 'hidden');
  toolbar.style.display    = 'none';
  selectHint.style.display = 'none';

  const prevScroll = window.scrollY;
  window.scrollTo(0, 0);

  // Let the DOM settle
  await new Promise(r => setTimeout(r, 80));

  // Temporarily expand chart-scroll so the full chart (no scroll clipping) renders
  const chartScroll = document.querySelector('.chart-scroll');
  const prevOverflow = chartScroll.style.overflow;
  chartScroll.style.overflow = 'visible';

  try {
    const { jsPDF } = window.jspdf;

    // Capture the entire page content at high resolution
    const canvas = await html2canvas(document.body, {
      backgroundColor: bgColor,
      scale: 2,
      useCORS: true,
      logging: false,
      scrollX: 0,
      scrollY: 0,
      width:  document.body.scrollWidth,
      height: document.body.scrollHeight,
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.95);

    // Convert px → mm at 96dpi × scale 2
    const PX_PER_MM = 96 / 25.4 * 2;
    const mmW = canvas.width  / PX_PER_MM;
    const mmH = canvas.height / PX_PER_MM;

    // Single page sized exactly to the content
    const doc = new jsPDF({
      orientation: mmW >= mmH ? 'landscape' : 'portrait',
      unit: 'mm',
      format: [mmW, mmH],
    });

    doc.addImage(imgData, 'JPEG', 0, 0, mmW, mmH);

    doc.save((filename || 'gantt') + '.pdf');

  } catch (err) {
    console.error('PDF export error:', err);
    alert('Erro ao gerar PDF: ' + err.message);
  } finally {
    chartScroll.style.overflow = prevOverflow;
    // Remove the no-transition override
    const nt = document.getElementById('pdf-notransition');
    if (nt) nt.remove();
    toolbar.style.display    = '';
    selectHint.style.display = '';
    document.querySelectorAll('.edit-btn, .del-btn, .card-del-btn, .phase-controls, .collapse-btn').forEach(el => el.style.visibility = '');
    window.scrollTo(0, prevScroll);
    btn.innerHTML = originalText;
    btn.disabled  = false;
  }
}

// ── JSON SAVE / LOAD ───────────────────────────────────────────────────────
function exportJSON(filename) {
  const title = document.getElementById('projectTitleEl').textContent.trim() || 'gantt';
  const label = document.getElementById('projectLabelEl').textContent.trim() || '';
  const payload = {
    version: 1,
    title,
    label,
    totalMonths,
    phases,
  };
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = (filename || 'gantt') + '.json';
  a.click();
  URL.revokeObjectURL(url);
}

function importJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      if (!data.phases || !Array.isArray(data.phases)) {
        alert('Ficheiro JSON inválido: estrutura não reconhecida.');
        return;
      }
      // Restore state
      phases = data.phases;
      totalMonths = data.totalMonths || 12;
      if (data.title) document.getElementById('projectTitleEl').textContent = data.title;
      if (data.label) document.getElementById('projectLabelEl').textContent = data.label;
      // Reset nextId to avoid collisions
      let maxId = 99;
      phases.forEach(p => {
        const pid = parseInt(p.id.replace(/\D/g, ''));
        if (!isNaN(pid) && pid > maxId) maxId = pid;
        p.tasks.forEach(t => {
          const tid = parseInt(t.id.replace(/\D/g, ''));
          if (!isNaN(tid) && tid > maxId) maxId = tid;
        });
      });
      nextId = maxId + 1;
      collapsedPhases.clear();
      render();
    } catch(err) {
      alert('Erro ao ler o ficheiro: ' + err.message);
    }
  };
  reader.readAsText(file);
  // Reset input so same file can be re-imported
  event.target.value = '';
}

// ── INIT ───────────────────────────────────────────────────────────────────
render();

// Sticky column shadow on scroll
const chartScroll = document.querySelector('.chart-scroll');
chartScroll.addEventListener('scroll', () => {
  chartScroll.classList.toggle('is-scrolled', chartScroll.scrollLeft > 4);
});
