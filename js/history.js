/**
 * 历史记录管理模块
 * 实现撤销/重做功能
 */

class HistoryManager {
    constructor(maxHistory = 50) {
        this.history = [];
        this.currentIndex = -1;
        this.maxHistory = maxHistory;
        this.isUndoing = false;
    }

    /**
     * 添加历史记录
     * @param {Array} elements - 当前元素数组
     * @param {Set|Array|string} selectedIds - 当前选中元素的ID集合或单个ID
     */
    add(elements, selectedIds = null) {
        // 如果在撤销过程中，不添加新记录
        if (this.isUndoing) return;

        // 深拷贝元素数组
        const snapshot = Utils.deepClone(elements);

        // 标准化 selectedIds 为数组
        let normalizedSelectedIds = null;
        if (selectedIds) {
            if (selectedIds instanceof Set) {
                normalizedSelectedIds = Array.from(selectedIds);
            } else if (Array.isArray(selectedIds)) {
                normalizedSelectedIds = selectedIds;
            } else {
                normalizedSelectedIds = [selectedIds];
            }
        }

        // 如果当前不是历史记录的最后一条，删除当前位置之后的所有记录
        if (this.currentIndex < this.history.length - 1) {
            this.history = this.history.slice(0, this.currentIndex + 1);
        }

        // 添加新记录
        this.history.push({
            elements: snapshot,
            selectedIds: normalizedSelectedIds,
            timestamp: Date.now()
        });

        // 限制历史记录数量
        if (this.history.length > this.maxHistory) {
            this.history.shift();
        } else {
            this.currentIndex++;
        }

        this.updateToolbarState();
    }

    /**
     * 撤销操作
     * @returns {Object|null} 撤销后的状态 {elements, selectedId}
     */
    undo() {
        if (!this.canUndo()) return null;

        this.isUndoing = true;
        this.currentIndex--;
        
        const state = this.history[this.currentIndex];
        this.updateToolbarState();
        
        // 延迟重置标志，避免连续撤销时的问题
        setTimeout(() => {
            this.isUndoing = false;
        }, 0);

        return {
            elements: Utils.deepClone(state.elements),
            selectedIds: state.selectedIds ? new Set(state.selectedIds) : new Set()
        };
    }

    /**
     * 重做操作
     * @returns {Object|null} 重做后的状态 {elements, selectedId}
     */
    redo() {
        if (!this.canRedo()) return null;

        this.isUndoing = true;
        this.currentIndex++;
        
        const state = this.history[this.currentIndex];
        this.updateToolbarState();
        
        setTimeout(() => {
            this.isUndoing = false;
        }, 0);

        return {
            elements: Utils.deepClone(state.elements),
            selectedId: state.selectedId
        };
    }

    /**
     * 是否可以撤销
     * @returns {boolean}
     */
    canUndo() {
        return this.currentIndex > 0;
    }

    /**
     * 是否可以重做
     * @returns {boolean}
     */
    canRedo() {
        return this.currentIndex < this.history.length - 1;
    }

    /**
     * 更新工具栏按钮状态
     */
    updateToolbarState() {
        const undoBtn = document.getElementById('undoBtn');
        const redoBtn = document.getElementById('redoBtn');
        
        if (undoBtn) {
            undoBtn.disabled = !this.canUndo();
        }
        if (redoBtn) {
            redoBtn.disabled = !this.canRedo();
        }
    }

    /**
     * 清空历史记录
     */
    clear() {
        this.history = [];
        this.currentIndex = -1;
        this.updateToolbarState();
    }

    /**
     * 获取当前历史记录数量
     * @returns {number}
     */
    getHistoryCount() {
        return this.history.length;
    }

    /**
     * 获取当前索引
     * @returns {number}
     */
    getCurrentIndex() {
        return this.currentIndex;
    }
}
