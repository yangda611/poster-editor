/**
 * 图层面板模块
 * 管理左侧图层面板的显示、交互和操作
 */

class LayersPanel {
    constructor(elementManager, canvasManager, historyManager) {
        this.elementManager = elementManager;
        this.canvasManager = canvasManager;
        this.historyManager = historyManager;
        
        // DOM 元素引用
        this.layersList = document.getElementById('layersList');
        this.toggleAllBtn = document.getElementById('toggleAllLayers');
        this.lockAllBtn = document.getElementById('lockAllLayers');
        
        // 拖拽状态
        this.draggedItem = null;
        this.dragOverItem = null;
        
        // 多选状态
        this.lastSelectedIndex = -1;
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.render();
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        // 全部显示/隐藏
        this.toggleAllBtn?.addEventListener('click', () => {
            this.toggleAllVisibility();
        });

        // 全部锁定/解锁
        this.lockAllBtn?.addEventListener('click', () => {
            this.toggleAllLock();
        });

        // 绑定列表容器的拖拽事件（用于拖放到最顶部或最底部）
        this.bindListContainerDragEvents();
    }

    /**
     * 绑定列表容器的拖拽事件
     */
    bindListContainerDragEvents() {
        // 允许拖放到容器顶部
        this.layersList.addEventListener('dragover', (e) => {
            if (!this.draggedItem) return;
            
            const rect = this.layersList.getBoundingClientRect();
            const items = this.layersList.querySelectorAll('.layer-item');
            
            // 如果鼠标在列表顶部区域（第一个元素上方）
            if (items.length > 0) {
                const firstItem = items[0];
                const firstRect = firstItem.getBoundingClientRect();
                
                if (e.clientY < firstRect.top + firstRect.height / 2) {
                    e.preventDefault();
                    firstItem.classList.add('drag-over');
                    this.dragOverItem = firstItem;
                    this.dropPosition = 'before-first';
                }
            }
        });

        // 处理放置到列表
        this.layersList.addEventListener('drop', (e) => {
            if (!this.draggedItem) return;
            
            const rect = this.layersList.getBoundingClientRect();
            const items = this.layersList.querySelectorAll('.layer-item');
            
            // 如果拖放到列表底部区域（最后一个元素下方）
            if (items.length > 0) {
                const lastItem = items[items.length - 1];
                const lastRect = lastItem.getBoundingClientRect();
                
                if (e.clientY > lastRect.bottom - lastRect.height / 2) {
                    e.preventDefault();
                    // 将元素移动到最底层（zIndex 最小）
                    this.moveToBottom(this.draggedItem.dataset.id);
                }
            }
        });
    }

    /**
     * 将元素移动到最底层
     */
    moveToBottom(elementId) {
        const elements = this.elementManager.elements;
        const element = elements.find(el => el.id === elementId);
        if (!element) return;

        // 获取当前最小的 zIndex
        const minZIndex = Math.min(...elements.map(el => el.zIndex));
        
        // 将该元素的 zIndex 设为最小减 1
        element.zIndex = minZIndex - 1;
        
        // 重新归一化所有 zIndex
        const sortedElements = [...elements].sort((a, b) => a.zIndex - b.zIndex);
        sortedElements.forEach((el, index) => {
            el.zIndex = index;
        });

        // 重新渲染
        this.canvasManager.render();
        this.render();

        if (this.canvasManager.onElementsChange) {
            this.canvasManager.onElementsChange(
                this.elementManager.elements,
                this.canvasManager.selectedIds
            );
        }

        Utils.showToast('图层已移到底层');
    }

    /**
     * 刷新图层面板显示
     */
    refresh() {
        this.render();
    }

    /**
     * 渲染图层面板
     */
    render() {
        const elements = this.elementManager.elements;
        const selectedIds = this.canvasManager.selectedIds;

        if (elements.length === 0) {
            this.layersList.innerHTML = '<div class="empty-layers">暂无图层</div>';
            return;
        }

        // 按 zIndex 倒序排列（顶层在上）
        const sortedElements = [...elements].sort((a, b) => b.zIndex - a.zIndex);

        this.layersList.innerHTML = sortedElements.map((element, index) => {
            const isSelected = selectedIds.has(element.id);
            const isVisible = element.visible !== false;
            const isLocked = element.locked === true;
            const typeName = Utils.getElementTypeName(element.type);
            const displayName = element.name || Utils.getElementDefaultName(element.type, elements);

            return `
                <div class="layer-item ${isSelected ? 'selected' : ''} ${isLocked ? 'locked' : ''} ${!isVisible ? 'not-visible' : ''}"
                     data-id="${element.id}"
                     data-index="${index}"
                     draggable="true">
                    <div class="layer-drag-handle">
                        <svg viewBox="0 0 24 24" width="14" height="14">
                            <path fill="currentColor" d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/>
                        </svg>
                    </div>
                    <div class="layer-visibility" data-action="toggle-visibility" title="${isVisible ? '隐藏' : '显示'}">
                        <svg viewBox="0 0 24 24" width="16" height="16">
                            ${isVisible 
                                ? '<path fill="currentColor" d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>'
                                : '<path fill="currentColor" d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/>'
                            }
                        </svg>
                    </div>
                    <div class="layer-lock" data-action="toggle-lock" title="${isLocked ? '解锁' : '锁定'}">
                        <svg viewBox="0 0 24 24" width="16" height="16">
                            ${isLocked
                                ? '<path fill="currentColor" d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>'
                                : '<path fill="currentColor" d="M12 17c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-9h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM8.9 6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2H8.9V6z"/>'
                            }
                        </svg>
                    </div>
                    <div class="layer-thumbnail">
                        ${this.getLayerThumbnail(element)}
                    </div>
                    <div class="layer-name" data-action="rename">
                        ${displayName}
                    </div>
                    <div class="layer-type">${typeName}</div>
                </div>
            `;
        }).join('');

        // 绑定图层项事件
        this.bindLayerItemEvents();
    }

    /**
     * 获取图层缩略图
     */
    getLayerThumbnail(element) {
        // 根据类型返回不同的图标
        const icons = {
            text: '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M5 4v3h5.5v12h3V7H19V4z"/></svg>',
            rect: '<svg viewBox="0 0 24 24" width="20" height="20"><rect x="3" y="5" width="18" height="14" rx="2" fill="currentColor"/></svg>',
            circle: '<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="12" r="9" fill="currentColor"/></svg>',
            line: '<svg viewBox="0 0 24 24" width="20" height="20"><line x1="3" y1="21" x2="21" y2="3" stroke="currentColor" stroke-width="2"/></svg>',
            image: '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>',
            group: '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z"/></svg>'
        };
        return icons[element.type] || icons.rect;
    }

    /**
     * 绑定图层项事件
     */
    bindLayerItemEvents() {
        const layerItems = this.layersList.querySelectorAll('.layer-item');

        layerItems.forEach(item => {
            const id = item.dataset.id;

            // 点击选中
            item.addEventListener('click', (e) => {
                // 如果点击的是操作按钮，不触发选中
                if (e.target.closest('[data-action]')) return;

                const isCtrl = e.ctrlKey || e.metaKey;
                const isShift = e.shiftShift;

                if (isCtrl) {
                    // Ctrl+点击：切换选中状态
                    this.toggleSelection(id);
                } else if (isShift && this.lastSelectedIndex !== -1) {
                    // Shift+点击：范围选择
                    this.rangeSelection(parseInt(item.dataset.index));
                } else {
                    // 普通点击：单选
                    this.selectSingle(id);
                }

                this.lastSelectedIndex = parseInt(item.dataset.index);
            });

            // 双击重命名
            const nameEl = item.querySelector('.layer-name');
            nameEl.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                this.startRename(id, nameEl);
            });

            // 可见性切换
            const visibilityBtn = item.querySelector('[data-action="toggle-visibility"]');
            visibilityBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleVisibility(id);
            });

            // 锁定切换
            const lockBtn = item.querySelector('[data-action="toggle-lock"]');
            lockBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleLock(id);
            });

            // 拖拽排序
            item.addEventListener('dragstart', (e) => {
                this.draggedItem = item;
                item.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
            });

            item.addEventListener('dragend', () => {
                item.classList.remove('dragging');
                this.draggedItem = null;
                if (this.dragOverItem) {
                    this.dragOverItem.classList.remove('drag-over');
                    this.dragOverItem = null;
                }
            });

            item.addEventListener('dragover', (e) => {
                e.preventDefault();
                if (this.draggedItem === item) return;

                if (this.dragOverItem) {
                    this.dragOverItem.classList.remove('drag-over');
                }
                this.dragOverItem = item;
                item.classList.add('drag-over');
            });

            item.addEventListener('dragleave', () => {
                item.classList.remove('drag-over');
                if (this.dragOverItem === item) {
                    this.dragOverItem = null;
                }
            });

            item.addEventListener('drop', (e) => {
                e.preventDefault();
                if (this.draggedItem && this.draggedItem !== item) {
                    // 判断是放在目标上方还是下方
                    const rect = item.getBoundingClientRect();
                    const dropY = e.clientY;
                    const isBefore = dropY < rect.top + rect.height / 2;
                    
                    this.reorderLayers(
                        this.draggedItem.dataset.id,
                        item.dataset.id,
                        isBefore
                    );
                }
            });
        });
    }

    /**
     * 单选图层
     */
    selectSingle(id) {
        this.canvasManager.selectedIds.clear();
        this.canvasManager.selectedIds.add(id);
        this.canvasManager.updateSelectionBox();
        this.render();

        if (this.canvasManager.onSelectionChange) {
            this.canvasManager.onSelectionChange(this.canvasManager.selectedIds);
        }
    }

    /**
     * 切换选中状态
     */
    toggleSelection(id) {
        if (this.canvasManager.selectedIds.has(id)) {
            this.canvasManager.selectedIds.delete(id);
        } else {
            this.canvasManager.selectedIds.add(id);
        }
        this.canvasManager.updateSelectionBox();
        this.render();

        if (this.canvasManager.onSelectionChange) {
            this.canvasManager.onSelectionChange(this.canvasManager.selectedIds);
        }
    }

    /**
     * 范围选择
     */
    rangeSelection(endIndex) {
        const layerItems = Array.from(this.layersList.querySelectorAll('.layer-item'));
        const start = Math.min(this.lastSelectedIndex, endIndex);
        const end = Math.max(this.lastSelectedIndex, endIndex);

        for (let i = start; i <= end; i++) {
            const id = layerItems[i]?.dataset.id;
            if (id) {
                this.canvasManager.selectedIds.add(id);
            }
        }

        this.canvasManager.updateSelectionBox();
        this.render();

        if (this.canvasManager.onSelectionChange) {
            this.canvasManager.onSelectionChange(this.canvasManager.selectedIds);
        }
    }

    /**
     * 切换可见性
     */
    toggleVisibility(id) {
        const element = this.elementManager.getById(id);
        if (element) {
            element.visible = element.visible === false ? true : false;
            this.canvasManager.render();
            this.render();

            if (this.canvasManager.onElementsChange) {
                this.canvasManager.onElementsChange(
                    this.elementManager.elements,
                    this.canvasManager.selectedIds
                );
            }
        }
    }

    /**
     * 切换锁定
     */
    toggleLock(id) {
        const element = this.elementManager.getById(id);
        if (element) {
            element.locked = element.locked === true ? false : true;
            this.render();

            if (this.canvasManager.onElementsChange) {
                this.canvasManager.onElementsChange(
                    this.elementManager.elements,
                    this.canvasManager.selectedIds
                );
            }
        }
    }

    /**
     * 全部显示/隐藏
     */
    toggleAllVisibility() {
        const elements = this.elementManager.elements;
        const allVisible = elements.every(el => el.visible !== false);

        elements.forEach(el => {
            el.visible = !allVisible;
        });

        this.canvasManager.render();
        this.render();

        if (this.canvasManager.onElementsChange) {
            this.canvasManager.onElementsChange(
                this.elementManager.elements,
                this.canvasManager.selectedIds
            );
        }

        Utils.showToast(allVisible ? '全部隐藏' : '全部显示');
    }

    /**
     * 全部锁定/解锁
     */
    toggleAllLock() {
        const elements = this.elementManager.elements;
        const allLocked = elements.every(el => el.locked === true);

        elements.forEach(el => {
            el.locked = !allLocked;
        });

        this.render();

        if (this.canvasManager.onElementsChange) {
            this.canvasManager.onElementsChange(
                this.elementManager.elements,
                this.canvasManager.selectedIds
            );
        }

        Utils.showToast(allLocked ? '全部解锁' : '全部锁定');
    }

    /**
     * 开始重命名
     */
    startRename(id, nameEl) {
        const element = this.elementManager.getById(id);
        if (!element) return;

        const currentName = element.name || Utils.getElementDefaultName(element.type, this.elementManager.elements);
        const input = document.createElement('input');
        input.type = 'text';
        input.value = currentName;
        input.className = 'layer-rename-input';

        nameEl.innerHTML = '';
        nameEl.appendChild(input);
        input.focus();
        input.select();

        const finishRename = () => {
            const newName = input.value.trim();
            if (newName && newName !== currentName) {
                element.name = newName;
                this.render();

                if (this.canvasManager.onElementsChange) {
                    this.canvasManager.onElementsChange(
                        this.elementManager.elements,
                        this.canvasManager.selectedIds
                    );
                }
            } else {
                this.render();
            }
        };

        input.addEventListener('blur', finishRename);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                input.blur();
            } else if (e.key === 'Escape') {
                input.value = currentName;
                input.blur();
            }
        });
    }

    /**
     * 重新排序图层
     */
    reorderLayers(draggedId, targetId, isBefore) {
        if (draggedId === targetId) return;

        const elements = this.elementManager.elements;
        const draggedElement = elements.find(el => el.id === draggedId);
        const targetElement = elements.find(el => el.id === targetId);

        if (!draggedElement || !targetElement) return;

        // 获取所有元素按 zIndex 排序
        const sortedElements = [...elements].sort((a, b) => a.zIndex - b.zIndex);
        
        // 找到拖拽元素和目标元素在排序后数组中的索引
        const draggedIndex = sortedElements.findIndex(el => el.id === draggedId);
        const targetIndex = sortedElements.findIndex(el => el.id === targetId);
        
        if (draggedIndex === -1 || targetIndex === -1) return;
        
        // 从数组中移除拖拽元素
        sortedElements.splice(draggedIndex, 1);
        
        // 计算插入位置
        let insertIndex = targetIndex;
        if (draggedIndex < targetIndex) {
            // 如果拖拽元素在目标元素之前，移除后目标索引会减1
            insertIndex = isBefore ? targetIndex - 1 : targetIndex;
        } else {
            // 如果拖拽元素在目标元素之后
            insertIndex = isBefore ? targetIndex : targetIndex + 1;
        }
        
        // 将拖拽元素插入到新位置
        sortedElements.splice(insertIndex, 0, draggedElement);
        
        // 重新分配 zIndex（从0开始递增）
        sortedElements.forEach((el, index) => {
            el.zIndex = index;
        });

        // 重新渲染
        this.canvasManager.render();
        this.render();

        if (this.canvasManager.onElementsChange) {
            this.canvasManager.onElementsChange(
                this.elementManager.elements,
                this.canvasManager.selectedIds
            );
        }

        Utils.showToast('图层顺序已更新');
    }
}
