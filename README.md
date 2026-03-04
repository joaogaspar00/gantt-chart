# Gantt Chart

An interactive Gantt chart built with vanilla HTML, CSS and JavaScript — no frameworks, no build step.

**Live:** [joaogaspar00.github.io/gantt-chart](https://joaogaspar00.github.io/gantt-chart)

## Features

- Create and manage phases, tasks and milestones
- Click-to-draw tasks directly on the chart
- Light / dark theme toggle
- Save and load projects as JSON
- Export to PDF
- Version badge displayed in the app header
- Fully client-side — no backend required

## Project Structure

```
gantt-chart/
├── index.html          # Main HTML entry point
├── css/
│   └── styles.css      # All styles (dark/light theme, layout, components)
├── js/
│   ├── data.js         # Initial state, phase/task data, color palette, version
│   └── app.js          # All application logic (render, modals, export, theme)
├── assets/
│   └── favicon.svg     # App icon
└── README.md
```

## Usage

Open `index.html` in any modern browser — no build step required.

## Versioning

The current version is defined in `js/data.js`:

```js
const APP_VERSION = 'v1.0.0';
```

Change this value to update the version badge shown in the app header and footer.

## License

© João Gaspar
