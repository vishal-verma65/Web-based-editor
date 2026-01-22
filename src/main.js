// Main entry point - imports all modules and sets up event listeners
import { initApp, undo, redo, removeAllElements, saveLayout, loadLayout, exportJSON, exportHTML } from './app.js';
import { toggleTheme } from './theme.js';

// Initialize the app
initApp();

// Set up event listeners for header buttons
document.getElementById('undoBtn').addEventListener('click', undo);
document.getElementById('redoBtn').addEventListener('click', redo);
document.getElementById('removeAllBtn').addEventListener('click', removeAllElements);
document.getElementById('saveBtn').addEventListener('click', saveLayout);
document.getElementById('loadBtn').addEventListener('click', loadLayout);
document.getElementById('exportJSONBtn').addEventListener('click', exportJSON);
document.getElementById('exportHTMLBtn').addEventListener('click', exportHTML);
document.getElementById('themeBtn').addEventListener('click', toggleTheme);