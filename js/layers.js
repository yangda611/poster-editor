/**
 * 图层面板模块
 * 管理图层列表、显示隐藏、锁定、重命名、拖拽排序、多选操作
 */

class LayersPanel {
    constructor(elementManager, canvasManager, historyManager) {
        this.elementManager = elementManager;
        this.canvasManager = canvasManager;
        this.historyManager = historyManager;
        
        this.selectedIds = new Set();
        this.draggedId = null;
        this.dragOverId = null;
        this.isEditing = false;
        
        this.container = null;
        this.init();
    }

    init() {
        this.container = document.getElementById('layersPanel');
        this.bindEvents();
    }

    bindEvents() {
        document.addEventListener('element:added', () => this.render());
        document.addEventListener('element:removed', () => this.render());
        document.addEventListener('element:updated', () => this.render());
        document.addEventListener('selection:changed', (e) => this.handleSelectionChange(e.detail));
    }

    render() {
        if (!this.container) return;
        
        const elements = [...this.elementManager.elements].sort((a, b) => b.zIndex - a.zIndex);
        
        if (elements.length === 0) {
            this.container.innerHTML = `
                <div class="layers-empty">
                    <svg viewBox="0 0 24 24" width="32" height="32">
                        <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                    </svg>
                    <p>暂无图层</p>
                </div>
            `;
            return;
        }
        
        this.container.innerHTML = elements.map(el => this.createLayerItem(el)).join('');
        this.bindLayerEvents();
    }

    createLayerItem(element) {
        const isSelected = this.selectedIds.has(element.id) || this.elementManager.selectedId === element.id;
        const isLocked = element.locked || false;
        const isHidden = element.hidden || false;
        const typeName = this.getElementTypeName(element.type);
        
        return `
            <div class="layer-item ${isSelected ? 'selected' : ''} ${isLocked ? 'locked' : ''} ${isHidden ? 'hidden-layer' : ''}"
                 data-id="${element.id}"
                 draggable="true">
                <div class="layer-drag-handle" title="拖拽排序">
                    <svg viewBox="0 0 24 24" width="14" height="14">
                        <path fill="currentColor" d="M11 18c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm-2-8c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm6 4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
                    </svg>
                </div>
                <div class="layer-icon">
                    ${this.getLayerIcon(element.type)}
                </div>
                <div class="layer-name" data-id="${element.id}" title="${element.name || typeName}">
                    <span class="layer-name-text">${element.name || typeName}</span>
                </div>
                <div class="layer-actions">
                    <button class="layer-action-btn visibility-btn ${isHidden ? 'active' : ''}" 
                            data-action="visibility" 
                            data-id="${element.id}"
                            title="${isHidden ? '显示图层' : '隐藏图层'}">
                        <svg viewBox="0 0 24 24" width="14" height="14">
                            ${isHidden ? 
                                '<path fill="currentColor" d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/>' :
                                '<path fill="currentColor" d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>'
                            }
                        </svg>
                    </button>
                    <button class="layer-action-btn lock-btn ${isLocked ? 'active' : ''}" 
                            data-action="lock" 
                            data-id="${element.id}"
                            title="${isLocked ? '解锁图层' : '锁定图层'}">
                        <svg viewBox="0 0 24 24" width="14" height="14">
                            ${isLocked ?
                                '<path fill="currentColor" d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>' :
                                '<path fill="currentColor" d="M12 17c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-9h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6h1.9c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm0 12H6V10h12v10z"/>'
                            }
                        </svg>
                    </button>
                </div>
            </div>
        `;
    }

    getLayerIcon(type) {
        const icons = {
            [ElementType.TEXT]: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M5 4v3h5.5v12h3V7H19V4z"/></svg>',
            [ElementType.RECT]: '<svg viewBox="0 0 24 24" width="16" height="16"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
            [ElementType.CIRCLE]: '<svg viewBox="0 0 24 24" width="16" height="16"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
            [ElementType.LINE]: '<svg viewBox="0 0 24 24" width="16" height="16"><line x1="3" y1="21" x2="21" y2="3" stroke="currentColor" stroke-width="2"/></svg>',
            [ElementType.IMAGE]: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>',
            [ElementType.GROUP]: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M16 11h1c1.1 0 2 .9 2 2v5c0 1.1-.9 2-2 2h-5c-1.1 0-2-.9-2-2v-1h-1v1c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2v-5c0-1.1.9-2 2-2h1v-1H4c-1.1 0-2-.9-2-2V5c0-1.1.9-2 2-2h5c1.1 0 2 .9 2 2v1h1V5c0-1.1.9-2 2-2h5c1.1 0 2 .9 2 2v4c0 1.1-.9 2-2 2h-1v1zm-5-1v1h2v-1h-2zm6-5h-5v4h5V5zM4 5v4h5V5H4zm0 8v5h5v-5H4zm11 5h5v-5h-5v5z"/></svg>'
        };
        return icons[type] || icons[ElementType.RECT];
    }

    getElementTypeName(type) {
        const names = {
            [ElementType.TEXT]: '文本',
            [ElementType.RECT]: '矩形',
            [ElementType.CIRCLE]: '圆形',
            [ElementType.LINE]: '线条',
            [ElementType.IMAGE]: '图片',
            [ElementType.GROUP]: '组合'
        };
        return names[type] || '元素';
    }

    bindLayerEvents() {
        const items = this.container.querySelectorAll('.layer-item');
        
        items.forEach(item => {
            const id = item.dataset.id;
            
            item.addEventListener('click', (e) => this.handleLayerClick(e, id));
            item.addEventListener('dblclick', (e) => this.handleLayerDoubleClick(e, id));
            item.addEventListener('dragstart', (e) => this.handleDragStart(e, id));
            item.addEventListener('dragend', (e) => this.handleDragEnd(e));
            item.addEventListener('dragover', (e) => this.handleDragOver(e, id));
            item.addEventListener('dragleave', (e) => this.handleDragLeave(e));
            item.addEventListener('drop', (e) => this.handleDrop(e, id));
        });
        
        const actionBtns = this.container.querySelectorAll('.layer-action-btn');
        actionBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = btn.dataset.action;
                const id = btn.dataset.id;
                this.handleAction(action, id);
            });
        });
    }

    handleLayerClick(e, id) {
        if (this.isEditing) return;
        
        if (e.ctrlKey || e.metaKey) {
            if (this.selectedIds.has(id)) {
                this.selectedIds.delete(id);
            } else {
                this.selectedIds.add(id);
            }
        } else if (e.shiftKey && this.elementManager.selectedId) {
            this.selectRange(this.elementManager.selectedId, id);
        } else {
            this.selectedIds.clear();
            this.selectedIds.add(id);
        }
        
        const firstId = this.selectedIds.values().next().value;
        this.elementManager.setSelected(firstId);
        this.canvasManager.setElements(this.elementManager.elements, firstId);
        
        this.render();
        document.dispatchEvent(new CustomEvent('selection:changed', { 
            detail: { selectedIds: Array.from(this.selectedIds), selectedId: firstId }
        }));
    }

    handleLayerDoubleClick(e, id) {
        e.stopPropagation();
        this.startRename(id);
    }

    selectRange(fromId, toId) {
        const elements = [...this.elementManager.elements].sort((a, b) => a.zIndex - b.zIndex);
        const fromIndex = elements.findIndex(el => el.id === fromId);
        const toIndex = elements.findIndex(el => el.id === toId);
        
        if (fromIndex === -1 || toIndex === -1) return;
        
        const start = Math.min(fromIndex, toIndex);
        const end = Math.max(fromIndex, toIndex);
        
        this.selectedIds.clear();
        for (let i = start; i <= end; i++) {
            this.selectedIds.add(elements[i].id);
        }
    }

    startRename(id) {
        const element = this.elementManager.get(id);
        if (!element) return;
        
        const nameEl = this.container.querySelector(`.layer-name[data-id="${id}"]`);
        if (!nameEl) return;
        
        this.isEditing = true;
        const currentName = element.name || this.getElementTypeName(element.type);
        
        nameEl.innerHTML = `
            <input type="text" class="layer-name-input" value="${currentName}" 
                   style="width: 100%; padding: 2px 4px; border: 1px solid var(--primary-color); border-radius: 2px; font-size: 12px;">
        `;
        
        const input = nameEl.querySelector('input');
        input.focus();
        input.select();
        
        const finishRename = () => {
            const newName = input.value.trim();
            if (newName && newName !== currentName) {
                element.name = newName;
                this.historyManager.add(this.elementManager.elements, this.elementManager.selectedId);
            }
            this.isEditing = false;
            this.render();
        };
        
        input.addEventListener('blur', finishRename);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                input.blur();
            } else if (e.key === 'Escape') {
                this.isEditing = false;
                this.render();
            }
        });
    }

    handleDragStart(e, id) {
        if (this.isEditing) {
            e.preventDefault();
            return;
        }
        
        this.draggedId = id;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', id);
        
        const item = e.target.closest('.layer-item');
        item.classList.add('dragging');
    }

    handleDragEnd(e) {
        const item = this.container.querySelector('.layer-item.dragging');
        if (item) {
            item.classList.remove('dragging');
        }
        this.container.querySelectorAll('.layer-item.drag-over').forEach(el => {
            el.classList.remove('drag-over');
        });
        this.draggedId = null;
        this.dragOverId = null;
    }

    handleDragOver(e, id) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        
        if (this.draggedId === id) return;
        
        const item = e.target.closest('.layer-item');
        if (item && this.dragOverId !== id) {
            this.container.querySelectorAll('.layer-item.drag-over').forEach(el => {
                el.classList.remove('drag-over');
            });
            item.classList.add('drag-over');
            this.dragOverId = id;
        }
    }

    handleDragLeave(e) {
        const item = e.target.closest('.layer-item');
        if (item) {
            item.classList.remove('drag-over');
        }
    }

    handleDrop(e, targetId) {
        e.preventDefault();
        
        if (!this.draggedId || this.draggedId === targetId) return;
        
        const draggedElement = this.elementManager.get(this.draggedId);
        const targetElement = this.elementManager.get(targetId);
        
        if (!draggedElement || !targetElement) return;
        
        const draggedZIndex = draggedElement.zIndex;
        const targetZIndex = targetElement.zIndex;
        
        if (draggedZIndex < targetZIndex) {
            this.elementManager.elements.forEach(el => {
                if (el.zIndex > draggedZIndex && el.zIndex <= targetZIndex) {
                    el.zIndex--;
                }
            });
            draggedElement.zIndex = targetZIndex;
        } else {
            this.elementManager.elements.forEach(el => {
                if (el.zIndex < draggedZIndex && el.zIndex >= targetZIndex) {
                    el.zIndex++;
                }
            });
            draggedElement.zIndex = targetZIndex;
        }
        
        this.historyManager.add(this.elementManager.elements, this.elementManager.selectedId);
        this.canvasManager.render();
        this.render();
        
        Utils.showToast('图层顺序已调整');
    }

    handleAction(action, id) {
        const element = this.elementManager.get(id);
        if (!element) return;
        
        switch (action) {
            case 'visibility':
                element.hidden = !element.hidden;
                this.canvasManager.render();
                this.historyManager.add(this.elementManager.elements, this.elementManager.selectedId);
                Utils.showToast(element.hidden ? '图层已隐藏' : '图层已显示');
                break;
                
            case 'lock':
                element.locked = !element.locked;
                this.historyManager.add(this.elementManager.elements, this.elementManager.selectedId);
                Utils.showToast(element.locked ? '图层已锁定' : '图层已解锁');
                break;
        }
        
        this.render();
    }

    handleSelectionChange(detail) {
        if (detail.selectedIds) {
            this.selectedIds = new Set(detail.selectedIds);
        }
        this.render();
    }

    getSelectedIds() {
        return Array.from(this.selectedIds);
    }

    clearSelection() {
        this.selectedIds.clear();
        this.render();
    }

    selectAll() {
        this.elementManager.elements.forEach(el => {
            this.selectedIds.add(el.id);
        });
        this.render();
    }
}
