/* ============================================================
   Gantt Chart — Initial Data & State
   ============================================================ */

// ── STATE ──────────────────────────────────────────────────────────────────
const COLORS = [
  { bar: '#5b8dee', dim: 'rgba(91,141,238,0.14)',  header: 'rgba(91,141,238,0.10)'  },  // 0  azul principal
  { bar: '#4ecdc4', dim: 'rgba(78,205,196,0.14)',  header: 'rgba(78,205,196,0.10)'  },  // 1  ciano
  { bar: '#a0b4c8', dim: 'rgba(160,180,200,0.14)', header: 'rgba(160,180,200,0.10)' },  // 2  cinza-azul
  { bar: '#7eb8f0', dim: 'rgba(126,184,240,0.14)', header: 'rgba(126,184,240,0.10)' },  // 3  azul claro
  { bar: '#e05c6a', dim: 'rgba(224,92,106,0.14)',  header: 'rgba(224,92,106,0.10)'  },  // 4  vermelho suave
  { bar: '#8ab4d8', dim: 'rgba(138,180,216,0.14)', header: 'rgba(138,180,216,0.10)' },  // 5  slate-azul
  { bar: '#6ec8b8', dim: 'rgba(110,200,184,0.14)', header: 'rgba(110,200,184,0.10)' },  // 6  teal
  { bar: '#c4c4c4', dim: 'rgba(196,196,196,0.14)', header: 'rgba(196,196,196,0.10)' },  // 7  cinza neutro
  { bar: '#3b82c4', dim: 'rgba(59,130,196,0.14)',  header: 'rgba(59,130,196,0.10)'  },  // 8  azul médio
  { bar: '#90b8e0', dim: 'rgba(144,184,224,0.14)', header: 'rgba(144,184,224,0.10)' },  // 9  azul pálido
  { bar: '#f0a04a', dim: 'rgba(240,160,74,0.14)',  header: 'rgba(240,160,74,0.10)'  },  // 10 laranja (acento)
  { bar: '#7ab8a0', dim: 'rgba(122,184,160,0.14)', header: 'rgba(122,184,160,0.10)' },  // 11 verde-cinza
  { bar: '#b0c4d8', dim: 'rgba(176,196,216,0.14)', header: 'rgba(176,196,216,0.10)' },  // 12 azul-gelo
  { bar: '#d88a9a', dim: 'rgba(216,138,154,0.14)', header: 'rgba(216,138,154,0.10)' },  // 13 rosa suave
  { bar: '#4a9ecc', dim: 'rgba(74,158,204,0.14)',  header: 'rgba(74,158,204,0.10)'  },  // 14 céu
  { bar: '#a8d4e8', dim: 'rgba(168,212,232,0.14)', header: 'rgba(168,212,232,0.10)' },  // 15 azul-gelo claro
  { bar: '#8888cc', dim: 'rgba(136,136,204,0.14)', header: 'rgba(136,136,204,0.10)' },  // 16 lavanda
  { bar: '#58a8a0', dim: 'rgba(88,168,160,0.14)',  header: 'rgba(88,168,160,0.10)'  },  // 17 teal escuro
  { bar: '#d4d4d4', dim: 'rgba(212,212,212,0.14)', header: 'rgba(212,212,212,0.10)' },  // 18 prata
  { bar: '#6a9ec0', dim: 'rgba(106,158,192,0.14)', header: 'rgba(106,158,192,0.10)' },  // 19 azul-acinzentado
];

let totalMonths = 12;
let editingPhaseId = null;
let addingTaskPhaseId = null;
let selectState = null; // { phaseId, startMonth }

let phases = [
  {
    id: 'p1', name: 'Phase 1 · M1–M3', phaseNum: 1, title: 'Start', colorIdx: 0, start: 1, end: 3,
    resume: 'First phase of the project. Add a description of the objectives and expected results here.',
    tasks: [
      { id: 't1', name: 'Task 1', start: 1, end: 2, type: 'bar' },
      { id: 't2', name: 'Task 2', start: 1, end: 3, type: 'bar' },
      { id: 't3', name: 'Task 3', start: 2, end: 3, type: 'bar' },
      { id: 't4', name: 'Milestone 1', start: 3, end: 3, type: 'milestone' },
    ]
  },
  {
    id: 'p2', name: 'Phase 2 · M4–M7', phaseNum: 2, title: 'Development', colorIdx: 1, start: 4, end: 7,
    resume: 'Second phase of the project. Add a description of the objectives and expected results here.',
    tasks: [
      { id: 't5', name: 'Task 4', start: 4, end: 5, type: 'bar' },
      { id: 't6', name: 'Task 5', start: 4, end: 6, type: 'bar' },
      { id: 't7', name: 'Task 6', start: 5, end: 7, type: 'bar' },
      { id: 't8', name: 'Task 7', start: 6, end: 7, type: 'bar' },
      { id: 't9', name: 'Milestone 2', start: 7, end: 7, type: 'milestone' },
    ]
  },
  {
    id: 'p3', name: 'Phase 3 · M8–M10', phaseNum: 3, title: 'Validation', colorIdx: 2, start: 8, end: 10,
    resume: 'Third phase of the project. Add a description of the objectives and expected results here.',
    tasks: [
      { id: 't10', name: 'Task 8', start: 8, end: 9, type: 'bar' },
      { id: 't11', name: 'Task 9', start: 8, end: 10, type: 'bar' },
      { id: 't12', name: 'Task 10', start: 9, end: 10, type: 'bar' },
      { id: 't13', name: 'Milestone 3', start: 10, end: 10, type: 'milestone' },
    ]
  },
  {
    id: 'p4', name: 'Phase 4 · M11–M12', phaseNum: 4, title: 'Conclusion', colorIdx: 3, start: 11, end: 12,
    resume: 'Final phase of the project. Add a description of the objectives and expected results here.',
    tasks: [
      { id: 't14', name: 'Task 11', start: 11, end: 12, type: 'bar' },
      { id: 't15', name: 'Task 12', start: 11, end: 11, type: 'bar' },
      { id: 't16', name: 'Final Milestone', start: 12, end: 12, type: 'milestone' },
    ]
  }
];

let nextId = 100;
const uid = () => 'id' + (nextId++);

// ── VERSION ────────────────────────────────────────────────────────────────
const APP_VERSION = 'v1.0.0';
