/**
 * 键盘快捷键管理模块
 * 处理所有键盘快捷键操作
 */

class KeyboardManager {
    constructor(elementManager, canvasManager, historyManager, toolbarManager) {
        this.elementManager = elementManager;
        this.canvasManager = canvasManager;
        this.historyManager = historyManager;
        this.toolbarManager = toolbarManager;
        
        // 剪贴板
        this.clipboard = [];
        
        // 初始化
        this.init();
    }

    init() {
        this.bindKeyboardEvents();
    }

    /**
     * 绑定键盘事件
     */
    bindKeyboardEvents() {
        document.addEventListener('keydown', (e) => {
            this.handleKeyDown(e);
        });

        document.addEventListener('keyup', (e) => {
            this.handleKeyUp(e);
        });

        // 阻止浏览器默认快捷键
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && 
                ['a', 'c', 'v', 'x', 'z', 'y', 'g', 's'].includes(e.key.toLowerCase())) {
                // 检查是否正在输入
                if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                    return;
                }
                e.preventDefault();
            }
        });
    }

    /**
     * 处理键盘按下
     */
    handleKeyDown(e) {
        // 如果正在输入，不处理快捷键
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
            // 但 ESC 键总是处理
            if (e.key === 'Escape') {
                e.target.blur();
            }
            return;
        }

        const isCtrl = e.ctrlKey || e.metaKey;
        const isShift = e.shiftKey;
        const key = e.key.toLowerCase();

        // 空格键 - 画布平移
        if (e.code === 'Space') {
            this.canvasManager.scrollContainer.style.cursor = 'grab';
            return;
        }

        // Delete / Backspace - 删除选中元素
        if (e.key === 'Delete' || e.key === 'Backspace') {
            this.deleteSelected();
            return;
        }

        // 方向键 - 微调位置
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            this.nudgeElement(e.key, isShift);
            return;
        }

        // Ctrl/Cmd + 快捷键
        if (isCtrl) {
            switch (key) {
                case 'a':
                    e.preventDefault();
                    this.selectAll();
                    break;
                case 'c':
                    e.preventDefault();
                    this.copy();
                    break;
                case 'v':
                    e.preventDefault();
                    this.paste();
                    break;
                case 'x':
                    e.preventDefault();
                    this.cut();
                    break;
                case 'z':
                    e.preventDefault();
                    if (isShift) {
                        this.redo();
                    } else {
                        this.undo();
                    }
                    break;
                case 'y':
                    e.preventDefault();
                    this.redo();
                    break;
                case 'g':
                    e.preventDefault();
                    if (isShift) {
                        this.ungroup();
                    } else {
                        this.group();
                    }
                    break;
                case 'd':
                    e.preventDefault();
                    this.duplicate();
                    break;
                case 's':
                    e.preventDefault();
                    // 保存功能（可以导出为JSON）
                    this.save();
                    break;
            }
        }
    }

    /**
     * 处理键盘释放
     */
    handleKeyUp(e) {
        if (e.code === 'Space') {
            this.canvasManager.scrollContainer.style.cursor = '';
        }
    }

    /**
     * 全选
     */
    selectAll() {
        this.elementManager.selectAll();
        this.canvasManager.selectedIds = new Set(this.elementManager.selectedIds);
        this.canvasManager.updateSelectionBox();
        
        if (this.canvasManager.onSelectionChange) {
            this.canvasManager.onSelectionChange(this.canvasManager.selectedIds);
        }
        
        Utils.showToast('已全选 ' + this.elementManager.selectedIds.size + ' 个元素');
    }

    /**
     * 复制
     */
    copy() {
        const selected = this.elementManager.getSelected();
        if (selected.length === 0) {
            Utils.showToast('没有选中的元素');
            return;
        }

        this.clipboard = Utils.deepClone(selected);
        Utils.showToast('已复制 ' + selected.length + ' 个元素');
    }

    /**
     * 粘贴
     */
    paste() {
        if (this.clipboard.length === 0) {
            Utils.showToast('剪贴板为空');
            return;
        }

        const newIds = new Set();
        
        this.clipboard.forEach(element => {
            const copy = Utils.deepClone(element);
            copy.id = Utils.generateId();
            copy.x += 20;
            copy.y += 20;
            copy.zIndex = this.elementManager.getMaxZIndex() + 1;
            
            // 复制图片对象引用
            if (copy.type === ElementType.IMAGE && copy.src) {
                const original = this.elementManager.get(element.id);
                if (original && original.imageObj) {
                    copy.imageObj = original.imageObj;
                }
            }
            
            this.elementManager.elements.push(copy);
            newIds.add(copy.id);
        });

        // 更新画布
        this.canvasManager.setElements(
            this.elementManager.elements,
            newIds
        );

        // 添加到历史记录
        this.historyManager.add(this.elementManager.elements, newIds);

        Utils.showToast('已粘贴 ' + this.clipboard.length + ' 个元素');
    }

    /**
     * 剪切
     */
    cut() {
        const selected = this.elementManager.getSelected();
        if (selected.length === 0) {
            Utils.showToast('没有选中的元素');
            return;
        }

        this.clipboard = Utils.deepClone(selected);
        
        // 删除选中的元素
        const ids = selected.map(el => el.id);
        this.elementManager.removeMany(ids);
        this.canvasManager.selectedIds.clear();
        this.canvasManager.setElements(
            this.elementManager.elements,
            null
        );

        // 添加到历史记录
        this.historyManager.add(this.elementManager.elements, null);

        Utils.showToast('已剪切 ' + selected.length + ' 个元素');
    }

    /**
     * 删除选中元素
     */
    deleteSelected() {
        const selected = this.elementManager.getSelected();
        if (selected.length === 0) return;

        const ids = selected.map(el => el.id);
        this.elementManager.removeMany(ids);
        this.canvasManager.selectedIds.clear();
        this.canvasManager.setElements(
            this.elementManager.elements,
            null
        );

        // 添加到历史记录
        this.historyManager.add(this.elementManager.elements, null);

        Utils.showToast('已删除 ' + selected.length + ' 个元素');
    }

    /**
     * 撤销
     */
    undo() {
        const state = this.historyManager.undo();
        if (state) {
            this.elementManager.restore(state.elements);
            this.canvasManager.setElements(
                this.elementManager.elements,
                state.selectedIds
            );
            Utils.showToast('已撤销');
        } else {
            Utils.showToast('没有可撤销的操作');
        }
    }

    /**
     * 重做
     */
    redo() {
        const state = this.historyManager.redo();
        if (state) {
            this.elementManager.restore(state.elements);
            this.canvasManager.setElements(
                this.elementManager.elements,
                state.selectedIds
            );
            Utils.showToast('已重做');
        } else {
            Utils.showToast('没有可重做的操作');
        }
    }

    /**
     * 组合
     */
    group() {
        if (this.toolbarManager) {
            this.toolbarManager.groupElements();
        }
    }

    /**
     * 取消组合
     */
    ungroup() {
        if (this.toolbarManager) {
            this.toolbarManager.ungroupElements();
        }
    }

    /**
     * 复制选中元素（在当前位置创建副本）
     */
    duplicate() {
        const selected = this.elementManager.getSelected();
        if (selected.length === 0) {
            Utils.showToast('没有选中的元素');
            return;
        }

        const newIds = new Set();
        
        selected.forEach(element => {
            const copy = Utils.deepClone(element);
            copy.id = Utils.generateId();
            copy.x += 20;
            copy.y += 20;
            copy.zIndex = this.elementManager.getMaxZIndex() + 1;
            
            // 复制图片对象引用
            if (copy.type === ElementType.IMAGE && copy.src) {
                if (element.imageObj) {
                    copy.imageObj = element.imageObj;
                }
            }
            
            this.elementManager.elements.push(copy);
            newIds.add(copy.id);
        });

        // 更新画布
        this.canvasManager.setElements(
            this.elementManager.elements,
            newIds
        );

        // 添加到历史记录
        this.historyManager.add(this.elementManager.elements, newIds);

        Utils.showToast('已复制 ' + selected.length + ' 个元素');
    }

    /**
     * 微调元素位置
     */
    nudgeElement(key, isShift) {
        const selected = this.elementManager.getSelected();
        if (selected.length === 0) return;

        const step = isShift ? 10 : 1;
        let dx = 0, dy = 0;

        switch (key) {
            case 'ArrowUp':
                dy = -step;
                break;
            case 'ArrowDown':
                dy = step;
                break;
            case 'ArrowLeft':
                dx = -step;
                break;
            case 'ArrowRight':
                dx = step;
                break;
        }

        selected.forEach(element => {
            element.x = Utils.clamp(element.x + dx, 0, this.canvasManager.canvas.width - element.width);
            element.y = Utils.clamp(element.y + dy, 0, this.canvasManager.canvas.height - element.height);
        });

        this.canvasManager.render();
        this.canvasManager.updateSelectionBox();

        // 延迟添加到历史记录（避免每次按键都记录）
        clearTimeout(this.nudgeTimeout);
        this.nudgeTimeout = setTimeout(() => {
            this.historyManager.add(this.elementManager.elements, this.canvasManager.selectedIds);
        }, 300);
    }

    /**
     * 保存（导出JSON）
     */
    save() {
        const data = {
            version: '1.0',
            timestamp: new Date().toISOString(),
            elements: this.elementManager.elements
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `海报设计_${new Date().getTime()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        Utils.showToast('设计已保存');
    }
}
