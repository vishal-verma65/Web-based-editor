// Layers panel management

function updateLayers() {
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
                <button class="layer-btn" onclick="moveLayer('${element.id}', 'up')" title="Bring forward">▲</button>
                <button class="layer-btn" onclick="moveLayer('${element.id}', 'down')" title="Send backward">▼</button>
                <button class="layer-btn" onclick="toggleLayerLock('${element.id}')" title="${element.locked ? 'Unlock' : 'Lock'}">${element.locked ? '🔒' : '🔓'}</button>
                <button class="layer-btn" onclick="deleteElement('${element.id}')" title="Delete">✕</button>
            </div>
        `;
        
        item.addEventListener('click', (e) => {
            if (!e.target.classList.contains('layer-btn')) {
                selectElement(element.id);
            }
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

function deleteElement(id) {
    elements = elements.filter(el => el.id !== id);
    const el = document.getElementById(id);
    if (el) el.remove();
    
    if (selectedElement && selectedElement.id === id) {
        deselectAll();
    }
    
    updateLayers();
    saveState();
}