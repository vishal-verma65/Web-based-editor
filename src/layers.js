// Layers panel management
import { getElements, setElements, getSelectedElement, selectElement as selectElementApp, deselectAll as deselectAllApp, saveState } from './app.js';
import { createHandles, updateProperties } from './element.js';

const layersList = document.getElementById('layersList');

export function updateLayers() {
    const elements = getElements();
    const selectedElement = getSelectedElement();
    
    layersList.innerHTML = '';
    
    const sortedElements = [...elements].sort((a, b) => b.zIndex - a.zIndex);
    
    sortedElements.forEach(element => {
        const item = document.createElement('div');
        item.className = 'layer-item';
        item.dataset.id = element.id;
        if (selectedElement && selectedElement.id === element.id) {
            item.classList.add('selected');
        }
        
        const icon = getLayerIcon(element.type);
        const lockIcon = element.locked ? '🔒' : '';
        
        item.innerHTML = `
            <div class="layer-info">
                <span class="layer-icon">${icon}</span>
                <span class="layer-name">${element.type} ${element.id.split('-')[1]} ${lockIcon}</span>
            </div>
            <div class="layer-actions">
                <button class="layer-btn layer-move-up" data-id="${element.id}" title="Bring forward">▲</button>
                <button class="layer-btn layer-move-down" data-id="${element.id}" title="Send backward">▼</button>
                <button class="layer-btn layer-toggle-lock" data-id="${element.id}" title="${element.locked ? 'Unlock' : 'Lock'}">${element.locked ? '🔒' : '🔓'}</button>
                <button class="layer-btn layer-delete" data-id="${element.id}" title="Delete">✕</button>
            </div>
        `;
        
        item.addEventListener('click', (e) => {
            if (!e.target.classList.contains('layer-btn')) {
                selectElementApp(element.id);
            }
        });
        
        // Add event listeners to buttons
        item.querySelector('.layer-move-up').addEventListener('click', (e) => {
            e.stopPropagation();
            moveLayer(element.id, 'up');
        });
        
        item.querySelector('.layer-move-down').addEventListener('click', (e) => {
            e.stopPropagation();
            moveLayer(element.id, 'down');
        });
        
        item.querySelector('.layer-toggle-lock').addEventListener('click', (e) => {
            e.stopPropagation();
            toggleLayerLock(element.id);
        });
        
        item.querySelector('.layer-delete').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteElement(element.id);
        });
        
        layersList.appendChild(item);
    });
}

function getLayerIcon(type) {
    const icons = {
        rectangle: '▭',
        circle: '●',
        triangle: '▲',
        pentagon: '⬠',
        hexagon: '⬡',
        star: '★',
        text: 'T'
    };
    return icons[type] || '■';
}

function moveLayer(id, direction) {
    const elements = getElements();
    const element = elements.find(el => el.id === id);
    if (!element) return;
    
    const currentZ = element.zIndex;
    
    if (direction === 'up') {
        const higher = elements.find(el => el.zIndex === currentZ + 1);
        if (higher) {
            higher.zIndex = currentZ;
            element.zIndex = currentZ + 1;
        }
    } else {
        const lower = elements.find(el => el.zIndex === currentZ - 1);
        if (lower) {
            lower.zIndex = currentZ;
            element.zIndex = currentZ - 1;
        }
    }
    
    elements.forEach(el => {
        const domEl = document.getElementById(el.id);
        if (domEl) domEl.style.zIndex = el.zIndex;
    });
    
    updateLayers();
    saveState();
}

function toggleLayerLock(id) {
    const elements = getElements();
    const selectedElement = getSelectedElement();
    const element = elements.find(el => el.id === id);
    if (!element) return;
    
    element.locked = !element.locked;
    const el = document.getElementById(id);
    
    if (element.locked) {
        el.classList.add('locked');
        if (selectedElement && selectedElement.id === id) {
            document.querySelectorAll('.handle, .rotate-handle, .rotate-line').forEach(h => h.remove());
        }
    } else {
        el.classList.remove('locked');
        if (selectedElement && selectedElement.id === id) {
            createHandles(el);
        }
    }
    
    updateLayers();
    if (selectedElement && selectedElement.id === id) {
        updateProperties();
    }
    saveState();
}

export function deleteElement(id) {
    const elements = getElements();
    const selectedElement = getSelectedElement();
    
    const newElements = elements.filter(el => el.id !== id);
    setElements(newElements);
    
    const el = document.getElementById(id);
    if (el) el.remove();
    
    if (selectedElement && selectedElement.id === id) {
        deselectAllApp();
    }
    
    updateLayers();
    saveState();
}