// Element creation, rendering, and interaction management
import { 
    getElements, 
    setElements,
    getSelectedElement, 
    setSelectedElement,
    getCurrentTool,
    getNextId,
    setNextId,
    setIsDragging,
    setIsResizing,
    setIsRotating,
    setResizeHandle,
    setDragStart,
    setElementStart,
    setRotationCenter,
    getCanvas,
    getPropertiesPanel,
    saveState,
    selectElement as selectElementApp,
    deselectAll as deselectAllApp
} from './app.js';
import { updateLayers } from './layers.js';

// Create element
export function createElement(type, x, y) {
    const elements = getElements();
    const nextId = getNextId();
    
    const element = {
        id: `element-${nextId}`,
        type: type,
        x: Math.max(0, x),
        y: Math.max(0, y),
        width: type === 'text' ? 150 : 100,
        height: type === 'text' ? 50 : 100,
        rotation: 0,
        backgroundColor: getDefaultColor(type),
        text: type === 'text' ? 'Double click to edit' : '',
        zIndex: elements.length,
        locked: false
    };

    elements.push(element);
    setNextId(nextId + 1);
    renderElement(element);
    updateLayers();
    selectElementApp(element.id);
    saveState();
}

function getDefaultColor(type) {
    const colors = {
        rectangle: '#e0e0e0',
        circle: '#ffcccb',
        triangle: '#ffd700',
        pentagon: '#98fb98',
        hexagon: '#87ceeb',
        star: '#dda0dd',
        text: 'transparent'
    };
    return colors[type] || '#e0e0e0';
}

// Render element
export function renderElement(element) {
    const canvas = getCanvas();
    const div = document.createElement('div');
    div.className = `element ${element.type}`;
    div.id = element.id;
    div.style.left = element.x + 'px';
    div.style.top = element.y + 'px';
    div.style.width = element.width + 'px';
    div.style.height = element.height + 'px';
    div.style.transform = `rotate(${element.rotation}deg)`;
    div.style.zIndex = element.zIndex;

    if (element.locked) {
        div.classList.add('locked');
    }

    if (element.type === 'text') {
        div.textContent = element.text;
        div.style.color = '#000';
        div.style.fontSize = '16px';
    } else if (['triangle', 'pentagon', 'hexagon', 'star'].includes(element.type)) {
        div.innerHTML = createSVGShape(element.type, element.backgroundColor);
    } else {
        div.style.backgroundColor = element.backgroundColor;
    }

    div.addEventListener('mousedown', (e) => handleElementMouseDown(e, element));
    
    if (element.type === 'text' && !element.locked) {
        div.addEventListener('dblclick', () => {
            div.contentEditable = true;
            div.focus();
        });
        div.addEventListener('blur', () => {
            div.contentEditable = false;
            element.text = div.textContent;
            saveState();
        });
    }

    // Add hover tooltip functionality
    div.addEventListener('mouseenter', (e) => showElementTooltip(e, element));
    div.addEventListener('mousemove', (e) => updateTooltipPosition(e));
    div.addEventListener('mouseleave', hideElementTooltip);

    canvas.appendChild(div);
}

export function createSVGShape(type, color) {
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

// Element interaction
function handleElementMouseDown(e, element) {
    if (e.target.classList.contains('handle') || e.target.classList.contains('rotate-handle')) return;
    if (element.locked) {
        e.stopPropagation();
        selectElementApp(element.id);
        return;
    }
    
    e.stopPropagation();
    selectElementApp(element.id);

    if (getCurrentTool() === 'select') {
        setIsDragging(true);
        setDragStart({ x: e.clientX, y: e.clientY });
        setElementStart({ x: element.x, y: element.y });
    }
}

// Tooltip functionality
const tooltip = document.getElementById('elementTooltip');
let tooltipTimeout;

function showElementTooltip(e, element) {
    clearTimeout(tooltipTimeout);
    
    tooltipTimeout = setTimeout(() => {
        const lockStatus = element.locked ? '🔒 Locked' : '🔓 Unlocked';
        const info = `
            <div><strong>${element.type.charAt(0).toUpperCase() + element.type.slice(1)}</strong> #${element.id.split('-')[1]}</div>
            <div style="font-size: 11px; margin-top: 4px; opacity: 0.9;">
                ${Math.round(element.width)} × ${Math.round(element.height)} px | 
                ${Math.round(element.rotation)}° | 
                ${lockStatus}
            </div>
        `;
        
        tooltip.innerHTML = info;
        tooltip.classList.add('show');
        updateTooltipPosition(e);
    }, 500);
}

function updateTooltipPosition(e) {
    if (!tooltip.classList.contains('show')) return;
    
    const offsetX = 15;
    const offsetY = 15;
    
    let x = e.clientX + offsetX;
    let y = e.clientY + offsetY;
    
    const tooltipRect = tooltip.getBoundingClientRect();
    if (x + tooltipRect.width > window.innerWidth) {
        x = e.clientX - tooltipRect.width - offsetX;
    }
    if (y + tooltipRect.height > window.innerHeight) {
        y = e.clientY - tooltipRect.height - offsetY;
    }
    
    tooltip.style.left = x + 'px';
    tooltip.style.top = y + 'px';
}

function hideElementTooltip() {
    clearTimeout(tooltipTimeout);
    tooltip.classList.remove('show');
}

// Resize and rotation handles
export function createHandles(element) {
    const canvas = getCanvas();
    document.querySelectorAll('.handle, .rotate-handle, .rotate-line').forEach(h => h.remove());
    
    const positions = ['nw', 'ne', 'sw', 'se'];
    positions.forEach(pos => {
        const handle = document.createElement('div');
        handle.className = `handle ${pos}`;
        handle.addEventListener('mousedown', (e) => {
            const selectedElement = getSelectedElement();
            e.stopPropagation();
            setIsResizing(true);
            setResizeHandle(pos);
            setDragStart({ x: e.clientX, y: e.clientY });
            setElementStart({
                width: selectedElement.width,
                height: selectedElement.height,
                x: selectedElement.x,
                y: selectedElement.y
            });
        });
        canvas.appendChild(handle);
    });
    
    const rotateHandle = document.createElement('div');
    rotateHandle.className = 'rotate-handle';
    rotateHandle.addEventListener('mousedown', (e) => {
        const selectedElement = getSelectedElement();
        e.stopPropagation();
        setIsRotating(true);
        
        const rect = element.getBoundingClientRect();
        setRotationCenter({
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2
        });
        
        setElementStart({ rotation: selectedElement.rotation });
    });
    canvas.appendChild(rotateHandle);
    
    const rotateLine = document.createElement('div');
    rotateLine.className = 'rotate-line';
    canvas.appendChild(rotateLine);
    
    updateHandlePositions();
}

export function updateHandlePositions() {
    const selectedElement = getSelectedElement();
    if (!selectedElement) return;
    
    const handles = {
        nw: document.querySelector('.handle.nw'),
        ne: document.querySelector('.handle.ne'),
        sw: document.querySelector('.handle.sw'),
        se: document.querySelector('.handle.se')
    };
    
    if (handles.nw) {
        handles.nw.style.left = selectedElement.x - 5 + 'px';
        handles.nw.style.top = selectedElement.y - 5 + 'px';
    }
    if (handles.ne) {
        handles.ne.style.left = (selectedElement.x + selectedElement.width - 5) + 'px';
        handles.ne.style.top = selectedElement.y - 5 + 'px';
    }
    if (handles.sw) {
        handles.sw.style.left = selectedElement.x - 5 + 'px';
        handles.sw.style.top = (selectedElement.y + selectedElement.height - 5) + 'px';
    }
    if (handles.se) {
        handles.se.style.left = (selectedElement.x + selectedElement.width - 5) + 'px';
        handles.se.style.top = (selectedElement.y + selectedElement.height - 5) + 'px';
    }
    
    const rotateHandle = document.querySelector('.rotate-handle');
    const rotateLine = document.querySelector('.rotate-line');
    
    if (rotateHandle) {
        rotateHandle.style.left = (selectedElement.x + selectedElement.width / 2) + 'px';
        rotateHandle.style.top = (selectedElement.y - 30) + 'px';
    }
    
    if (rotateLine) {
        rotateLine.style.left = (selectedElement.x + selectedElement.width / 2) + 'px';
        rotateLine.style.top = (selectedElement.y - 25) + 'px';
    }
}

// Properties panel
export function updateProperties() {
    const selectedElement = getSelectedElement();
    const propertiesPanel = getPropertiesPanel();
    
    if (!selectedElement) {
        propertiesPanel.innerHTML = '<div style="text-align: center; color: var(--text-secondary); padding: 20px;">No element selected</div>';
        return;
    }

    const isText = selectedElement.type === 'text';
    const lockBtnText = selectedElement.locked ? '🔓 Unlock' : '🔒 Lock';
    
    propertiesPanel.innerHTML = `
        <div class="property-group">
            <div class="property-label">Position</div>
            <div class="property-row">
                <input type="number" class="property-input" id="propX" value="${Math.round(selectedElement.x)}" placeholder="X" ${selectedElement.locked ? 'disabled' : ''}>
                <input type="number" class="property-input" id="propY" value="${Math.round(selectedElement.y)}" placeholder="Y" ${selectedElement.locked ? 'disabled' : ''}>
            </div>
        </div>
        <div class="property-group">
            <div class="property-label">Size</div>
            <div class="property-row">
                <input type="number" class="property-input" id="propWidth" value="${Math.round(selectedElement.width)}" placeholder="W" ${selectedElement.locked ? 'disabled' : ''}>
                <input type="number" class="property-input" id="propHeight" value="${Math.round(selectedElement.height)}" placeholder="H" ${selectedElement.locked ? 'disabled' : ''}>
            </div>
        </div>
        <div class="property-group">
            <div class="property-label">Rotation</div>
            <input type="number" class="property-input" id="propRotation" value="${selectedElement.rotation}" placeholder="Degrees" ${selectedElement.locked ? 'disabled' : ''}>
        </div>
        ${!isText ? `
        <div class="property-group">
            <div class="property-label">Fill Color</div>
            <input type="color" class="property-input" id="propColor" value="${selectedElement.backgroundColor}" ${selectedElement.locked ? 'disabled' : ''}>
        </div>
        ` : `
        <div class="property-group">
            <div class="property-label">Text Content</div>
            <input type="text" class="property-input" id="propText" value="${selectedElement.text}" ${selectedElement.locked ? 'disabled' : ''}>
        </div>
        `}
        <div class="property-row" style="gap: 8px;">
            <button class="header-btn lock-btn" id="toggleLockBtn" style="flex: 1;">${lockBtnText}</button>
            <button class="header-btn delete-btn" id="deleteSelectedBtn" style="flex: 1;">🗑 Delete</button>
        </div>
    `;

    // Add event listeners
    document.getElementById('toggleLockBtn').addEventListener('click', toggleLockElement);
    document.getElementById('deleteSelectedBtn').addEventListener('click', deleteSelected);

    if (!selectedElement.locked) {
        document.getElementById('propX').addEventListener('input', (e) => updateElementProperty('x', parseFloat(e.target.value)));
        document.getElementById('propY').addEventListener('input', (e) => updateElementProperty('y', parseFloat(e.target.value)));
        document.getElementById('propWidth').addEventListener('input', (e) => updateElementProperty('width', parseFloat(e.target.value)));
        document.getElementById('propHeight').addEventListener('input', (e) => updateElementProperty('height', parseFloat(e.target.value)));
        document.getElementById('propRotation').addEventListener('input', (e) => updateElementProperty('rotation', parseFloat(e.target.value)));
        
        if (!isText) {
            document.getElementById('propColor').addEventListener('input', (e) => updateElementProperty('backgroundColor', e.target.value));
        } else {
            document.getElementById('propText').addEventListener('input', (e) => updateElementProperty('text', e.target.value));
        }
    }
}

function updateElementProperty(prop, value) {
    const selectedElement = getSelectedElement();
    if (!selectedElement || selectedElement.locked) return;
    
    selectedElement[prop] = value;
    const el = document.getElementById(selectedElement.id);
    
    if (prop === 'x') el.style.left = value + 'px';
    else if (prop === 'y') el.style.top = value + 'px';
    else if (prop === 'width') el.style.width = value + 'px';
    else if (prop === 'height') el.style.height = value + 'px';
    else if (prop === 'rotation') el.style.transform = `rotate(${value}deg)`;
    else if (prop === 'backgroundColor') {
        if (['triangle', 'pentagon', 'hexagon', 'star'].includes(selectedElement.type)) {
            el.innerHTML = createSVGShape(selectedElement.type, value);
        } else {
            el.style.backgroundColor = value;
        }
    } else if (prop === 'text') el.textContent = value;
    
    updateHandlePositions();
}

// Lock/Unlock element
export function toggleLockElement() {
    const selectedElement = getSelectedElement();
    if (!selectedElement) return;
    
    selectedElement.locked = !selectedElement.locked;
    const el = document.getElementById(selectedElement.id);
    
    if (selectedElement.locked) {
        el.classList.add('locked');
        document.querySelectorAll('.handle, .rotate-handle, .rotate-line').forEach(h => h.remove());
    } else {
        el.classList.remove('locked');
        createHandles(el);
    }
    
    updateProperties();
    updateLayers();
    saveState();
}

// Delete element
export function deleteSelected() {
    const selectedElement = getSelectedElement();
    if (selectedElement) {
        deleteElement(selectedElement.id);
    }
}

function deleteElement(id) {
    const elements = getElements();
    const newElements = elements.filter(el => el.id !== id);
    setElements(newElements);
    
    const el = document.getElementById(id);
    if (el) el.remove();
    
    const selectedElement = getSelectedElement();
    if (selectedElement && selectedElement.id === id) {
        deselectAllApp();
    }
    
    updateLayers();
    saveState();
}