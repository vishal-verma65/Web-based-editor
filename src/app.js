// App core functionality with proper exports
import { createElement, updateProperties, toggleLockElement, deleteSelected } from './element.js';
import { updateLayers } from './layers.js';
import { loadThemePreference } from './theme.js';

// Loading animation
const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const targetText = 'Give shapes to your imagination';
const loadingText = document.getElementById('loadingText');
let iteration = 0;

function scrambleText() {
    loadingText.textContent = targetText
        .split('')
        .map((char, index) => {
            if (char === ' ') return ' ';
            if (index < iteration) return targetText[index];
            return chars[Math.floor(Math.random() * chars.length)];
        })
        .join('');

    if (iteration < targetText.length) {
        iteration += 0.5;
        setTimeout(scrambleText, 10);
    }
}

scrambleText();

// State management - exported for use in other modules
export let elements = [];
export let selectedElement = null;
export let currentTool = 'select';
export let nextId = 1;
export let isDragging = false;
export let isResizing = false;
export let isRotating = false;
export let resizeHandle = null;
export let dragStart = { x: 0, y: 0 };
export let elementStart = { x: 0, y: 0, width: 0, height: 0, rotation: 0 };
export let rotationCenter = { x: 0, y: 0 };

// Setters for state that needs to be modified from other modules
export function setElements(newElements) {
    elements = newElements;
}

export function setSelectedElement(element) {
    selectedElement = element;
}

export function setCurrentTool(tool) {
    currentTool = tool;
}

export function setNextId(id) {
    nextId = id;
}

export function setIsDragging(value) {
    isDragging = value;
}

export function setIsResizing(value) {
    isResizing = value;
}

export function setIsRotating(value) {
    isRotating = value;
}

export function setResizeHandle(handle) {
    resizeHandle = handle;
}

export function setDragStart(value) {
    dragStart = value;
}

export function setElementStart(value) {
    elementStart = value;
}

export function setRotationCenter(value) {
    rotationCenter = value;
}

// Undo/Redo
let history = [];
let historyIndex = -1;
const MAX_HISTORY = 50;

export function saveState() {
    history = history.slice(0, historyIndex + 1);
    history.push(JSON.parse(JSON.stringify(elements)));
    
    if (history.length > MAX_HISTORY) {
        history.shift();
    } else {
        historyIndex++;
    }
    
    updateUndoRedoButtons();
}

export function undo() {
    if (historyIndex > 0) {
        historyIndex--;
        restoreState(history[historyIndex]);
        updateUndoRedoButtons();
    }
}

export function redo() {
    if (historyIndex < history.length - 1) {
        historyIndex++;
        restoreState(history[historyIndex]);
        updateUndoRedoButtons();
    }
}

function restoreState(state) {
    elements = JSON.parse(JSON.stringify(state));
    canvas.innerHTML = '<div class="resize-handle" id="canvasResizeHandle"></div>';
    deselectAll();
    elements.forEach(el => renderElement(el));
    updateLayers();
}

export function updateUndoRedoButtons() {
    document.getElementById('undoBtn').disabled = historyIndex <= 0;
    document.getElementById('redoBtn').disabled = historyIndex >= history.length - 1;
}

export const canvas = document.getElementById('canvas');
const propertiesPanel = document.getElementById('propertiesPanel');
const canvasColorPicker = document.getElementById('canvasColorPicker');

// Canvas color change
canvasColorPicker.addEventListener('input', (e) => {
    canvas.style.backgroundColor = e.target.value;
    saveCanvasSettings();
});

function saveCanvasSettings() {
    const settings = {
        backgroundColor: canvas.style.backgroundColor || '#ffffff'
    };
    localStorage.setItem('canvasSettings', JSON.stringify(settings));
}

function loadCanvasSettings() {
    const saved = localStorage.getItem('canvasSettings');
    if (saved) {
        const settings = JSON.parse(saved);
        canvas.style.backgroundColor = settings.backgroundColor;
        canvasColorPicker.value = rgbToHex(settings.backgroundColor);
    }
}

function rgbToHex(rgb) {
    if (rgb.startsWith('#')) return rgb;
    const values = rgb.match(/\d+/g);
    if (!values) return '#ffffff';
    return '#' + values.map(x => {
        const hex = parseInt(x).toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    }).join('');
}

// Tool selection
document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentTool = btn.dataset.tool;
    });
});

// Canvas click to create elements
canvas.addEventListener('click', (e) => {
    if (e.target === canvas && currentTool !== 'select') {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left - 50;
        const y = e.clientY - rect.top - 50;
        createElement(currentTool, x, y);
    } else if (e.target === canvas) {
        deselectAll();
    }
});

// Remove all elements
export function removeAllElements() {
    if (elements.length === 0) {
        alert('No elements to remove');
        return;
    }
    
    if (confirm('Are you sure you want to remove all elements? This action cannot be undone.')) {
        elements = [];
        canvas.innerHTML = '<div class="resize-handle" id="canvasResizeHandle"></div>';
        deselectAll();
        updateLayers();
        saveState();
    }
}

// Mouse move for dragging and resizing
document.addEventListener('mousemove', (e) => {
    if (isDragging && selectedElement && !selectedElement.locked) {
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;
        
        const newX = Math.max(0, Math.min(elementStart.x + dx, canvas.offsetWidth - selectedElement.width));
        const newY = Math.max(0, Math.min(elementStart.y + dy, canvas.offsetHeight - selectedElement.height));
        
        selectedElement.x = newX;
        selectedElement.y = newY;
        
        const el = document.getElementById(selectedElement.id);
        el.style.left = newX + 'px';
        el.style.top = newY + 'px';
        
        updateHandlePositions();
        updateProperties();
    } else if (isResizing && selectedElement && !selectedElement.locked) {
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;
        
        let newWidth = selectedElement.width;
        let newHeight = selectedElement.height;
        let newX = selectedElement.x;
        let newY = selectedElement.y;

        if (resizeHandle === 'se') {
            newWidth = Math.max(50, elementStart.width + dx);
            newHeight = Math.max(50, elementStart.height + dy);
        } else if (resizeHandle === 'sw') {
            newWidth = Math.max(50, elementStart.width - dx);
            newHeight = Math.max(50, elementStart.height + dy);
            newX = elementStart.x + (elementStart.width - newWidth);
        } else if (resizeHandle === 'ne') {
            newWidth = Math.max(50, elementStart.width + dx);
            newHeight = Math.max(50, elementStart.height - dy);
            newY = elementStart.y + (elementStart.height - newHeight);
        } else if (resizeHandle === 'nw') {
            newWidth = Math.max(50, elementStart.width - dx);
            newHeight = Math.max(50, elementStart.height - dy);
            newX = elementStart.x + (elementStart.width - newWidth);
            newY = elementStart.y + (elementStart.height - newHeight);
        }

        selectedElement.width = newWidth;
        selectedElement.height = newHeight;
        selectedElement.x = newX;
        selectedElement.y = newY;

        const el = document.getElementById(selectedElement.id);
        el.style.width = newWidth + 'px';
        el.style.height = newHeight + 'px';
        el.style.left = newX + 'px';
        el.style.top = newY + 'px';
        
        updateHandlePositions();
        updateProperties();
    } else if (isRotating && selectedElement && !selectedElement.locked) {
        const centerX = rotationCenter.x;
        const centerY = rotationCenter.y;
        
        const angle = Math.atan2(e.clientY - centerY, e.clientX - centerX);
        const degrees = angle * (180 / Math.PI) + 90;
        
        selectedElement.rotation = Math.round(degrees);
        
        const el = document.getElementById(selectedElement.id);
        el.style.transform = `rotate(${selectedElement.rotation}deg)`;
        
        updateProperties();
    }
});

document.addEventListener('mouseup', () => {
    if (isDragging || isResizing || isRotating) {
        saveState();
    }
    isDragging = false;
    isResizing = false;
    isRotating = false;
    resizeHandle = null;
});

// Selection
export function selectElement(id) {
    deselectAll();
    selectedElement = elements.find(el => el.id === id);
    
    if (selectedElement) {
        const el = document.getElementById(id);
        el.classList.add('selected');
        if (!selectedElement.locked) {
            createHandles(el);
        }
        updateProperties();
        updateLayers();
        scrollToLayer(id);
    }
}

export function deselectAll() {
    selectedElement = null;
    document.querySelectorAll('.element').forEach(el => el.classList.remove('selected'));
    document.querySelectorAll('.handle, .rotate-handle, .rotate-line').forEach(h => h.remove());
    updateProperties();
    updateLayers();
}

function scrollToLayer(id) {
    const layerItem = document.querySelector(`.layer-item[data-id="${id}"]`);
    if (layerItem) {
        layerItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.contentEditable === 'true') return;
    
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
    } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        redo();
    }
    
    if (e.key === 'Delete' && selectedElement) {
        deleteSelected();
    } else if (e.key.startsWith('Arrow') && selectedElement && !selectedElement.locked) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 5;
        
        if (e.key === 'ArrowLeft') selectedElement.x = Math.max(0, selectedElement.x - step);
        else if (e.key === 'ArrowRight') selectedElement.x = Math.min(canvas.offsetWidth - selectedElement.width, selectedElement.x + step);
        else if (e.key === 'ArrowUp') selectedElement.y = Math.max(0, selectedElement.y - step);
        else if (e.key === 'ArrowDown') selectedElement.y = Math.min(canvas.offsetHeight - selectedElement.height, selectedElement.y + step);
        
        const el = document.getElementById(selectedElement.id);
        el.style.left = selectedElement.x + 'px';
        el.style.top = selectedElement.y + 'px';
        updateHandlePositions();
        updateProperties();
    }
    
    if (e.key.toLowerCase() === 'v') setTool('select');
    else if (e.key.toLowerCase() === 'r') setTool('rectangle');
    else if (e.key.toLowerCase() === 'c') setTool('circle');
    else if (e.key.toLowerCase() === 't') setTool('triangle');
    else if (e.key.toLowerCase() === 'p') setTool('pentagon');
    else if (e.key.toLowerCase() === 'h') setTool('hexagon');
    else if (e.key.toLowerCase() === 's') setTool('star');
    else if (e.key.toLowerCase() === 'x') setTool('text');
});

function setTool(tool) {
    currentTool = tool;
    document.querySelectorAll('.tool-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tool === tool);
    });
}

// Canvas resizing
let isResizingCanvas = false;
let canvasResizeStart = { width: 0, height: 0, mouseX: 0, mouseY: 0 };

document.addEventListener('mousedown', (e) => {
    if (e.target.id === 'canvasResizeHandle') {
        e.stopPropagation();
        isResizingCanvas = true;
        canvasResizeStart.width = canvas.offsetWidth;
        canvasResizeStart.height = canvas.offsetHeight;
        canvasResizeStart.mouseX = e.clientX;
        canvasResizeStart.mouseY = e.clientY;
    }
});

document.addEventListener('mousemove', (e) => {
    if (isResizingCanvas) {
        const dx = e.clientX - canvasResizeStart.mouseX;
        const dy = e.clientY - canvasResizeStart.mouseY;
        
        const newWidth = Math.max(400, canvasResizeStart.width + dx);
        const newHeight = Math.max(300, canvasResizeStart.height + dy);
        
        canvas.style.width = newWidth + 'px';
        canvas.style.height = newHeight + 'px';
        
        document.getElementById('canvasSize').textContent = `${newWidth} × ${newHeight}`;
    }
});

document.addEventListener('mouseup', () => {
    if (isResizingCanvas) {
        isResizingCanvas = false;
    }
});

// Save and Load
export function saveLayout() {
    const data = {
        canvasWidth: canvas.offsetWidth,
        canvasHeight: canvas.offsetHeight,
        canvasColor: canvas.style.backgroundColor || '#ffffff',
        elements: elements
    };
    localStorage.setItem('designLayout', JSON.stringify(data));
    alert('Layout saved successfully!');
}

export function loadLayout() {
    const saved = localStorage.getItem('designLayout');
    if (!saved) {
        alert('No saved layout found');
        return;
    }
    
    const data = JSON.parse(saved);
    
    elements = [];
    canvas.innerHTML = '<div class="resize-handle" id="canvasResizeHandle"></div>';
    deselectAll();
    
    canvas.style.width = data.canvasWidth + 'px';
    canvas.style.height = data.canvasHeight + 'px';
    canvas.style.backgroundColor = data.canvasColor || '#ffffff';
    canvasColorPicker.value = rgbToHex(data.canvasColor || '#ffffff');
    document.getElementById('canvasSize').textContent = `${data.canvasWidth} × ${data.canvasHeight}`;
    
    elements = data.elements;
    elements.forEach(el => renderElement(el));
    
    if (elements.length > 0) {
        const maxId = Math.max(...elements.map(el => parseInt(el.id.split('-')[1])));
        nextId = maxId + 1;
    }
    
    updateLayers();
    saveState();
    alert('Layout loaded successfully!');
}

// Export functions
export function exportJSON() {
    const data = {
        canvasWidth: canvas.offsetWidth,
        canvasHeight: canvas.offsetHeight,
        canvasColor: canvas.style.backgroundColor || '#ffffff',
        elements: elements
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'design-export.json';
    a.click();
    URL.revokeObjectURL(url);
}

export function exportHTML() {
    let html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Exported Design</title>
    <style>
        body { margin: 0; padding: 20px; background: #f0f0f0; }
        .canvas { 
            width: ${canvas.offsetWidth}px; 
            height: ${canvas.offsetHeight}px; 
            background: ${canvas.style.backgroundColor || '#ffffff'}; 
            position: relative; 
            margin: 0 auto;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .element { position: absolute; }
    </style>
</head>
<body>
    <div class="canvas">
`;

    elements.forEach(el => {
        let styles = `left: ${el.x}px; top: ${el.y}px; width: ${el.width}px; height: ${el.height}px; transform: rotate(${el.rotation}deg); z-index: ${el.zIndex};`;
        
        if (el.type === 'text') {
            html += `        <div class="element" style="${styles} color: #000; font-size: 16px; padding: 10px;">${el.text}</div>\n`;
        } else if (['triangle', 'pentagon', 'hexagon', 'star'].includes(el.type)) {
            html += `        <div class="element" style="${styles}">${createSVGShape(el.type, el.backgroundColor)}</div>\n`;
        } else {
            let extraStyle = el.type === 'circle' ? ' border-radius: 50%;' : '';
            html += `        <div class="element" style="${styles} background-color: ${el.backgroundColor};${extraStyle}"></div>\n`;
        }
    });

    html += `    </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'design-export.html';
    a.click();
    URL.revokeObjectURL(url);
}

// Helper functions needed by export
function createSVGShape(type, color) {
    if (type === 'triangle') {
        return `<svg viewBox="0 0 100 100"><polygon points="50,10 90,90 10,90" fill="${color}"/></svg>`;
    } else if (type === 'pentagon') {
        return `<svg viewBox="0 0 100 100"><polygon points="50,5 95,35 80,90 20,90 5,35" fill="${color}"/></svg>`;
    } else if (type === 'hexagon') {
        return `<svg viewBox="0 0 100 100"><polygon points="50,5 90,25 90,75 50,95 10,75 10,25" fill="${color}"/></svg>`;
    } else if (type === 'star') {
        return `<svg viewBox="0 0 100 100"><polygon points="50,5 61,35 92,35 67,55 78,85 50,65 22,85 33,55 8,35 39,35" fill="${color}"/></svg>`;
    }
    return '';
}

// Import renderElement from element.js
import { renderElement, createHandles, updateHandlePositions } from './element.js';

// Initialize
export function initApp() {
    canvas.style.width = '800px';
    canvas.style.height = '600px';

    const saved = localStorage.getItem('designLayout');
    if (saved) {
        const data = JSON.parse(saved);
        canvas.style.width = data.canvasWidth + 'px';
        canvas.style.height = data.canvasHeight + 'px';
        canvas.style.backgroundColor = data.canvasColor || '#ffffff';
        canvasColorPicker.value = rgbToHex(data.canvasColor || '#ffffff');
        document.getElementById('canvasSize').textContent = `${data.canvasWidth} × ${data.canvasHeight}`;
        elements = data.elements || [];
        elements.forEach(el => {
            if (el.locked === undefined) el.locked = false;
            renderElement(el);
        });
        if (elements.length > 0) {
            const maxId = Math.max(...elements.map(el => parseInt(el.id.split('-')[1])));
            nextId = maxId + 1;
        }
        updateLayers();
    }

    loadCanvasSettings();
    loadThemePreference();
    saveState();
    updateUndoRedoButtons();
}

// Export getters for state that needs to be read from other modules
export function getElements() {
    return elements;
}

export function getSelectedElement() {
    return selectedElement;
}

export function getCurrentTool() {
    return currentTool;
}

export function getNextId() {
    return nextId;
}

export function getCanvas() {
    return canvas;
}

export function getPropertiesPanel() {
    return propertiesPanel;
}