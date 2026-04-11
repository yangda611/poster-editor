/**
 * 画布管理模块
 * 处理画布的渲染、交互、选中、变换等核心功能
 */

class CanvasManager {
    constructor(canvasId, containerId) {
        this.canvas = document.getElementById(canvasId);
        this.container = document.getElementById(containerId);
        this.wrapper = document.getElementById('canvasWrapper') || this.container;
        this.ctx = this.canvas.getContext('2d');
        this.renderer = new ElementRenderer(this.ctx);
        
        // 状态
        this.elements = [];
        this.selectedId = null;
        this.selectedIds = [];
        this.isDragging = false;
        this.isResizing = false;
        this.isRotating = false;
        this.isPanning = false;
        this.isMultiSelecting = false;
        this.dragStartPos = { x: 0, y: 0 };
        this.dragStartElementPos = { x: 0, y: 0 };
        this.dragStartSize = { width: 0, height: 0 };
        this.dragStartRotation = 0;
        this.activeHandle = null;
        
        // 画布变换
        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
        
        // 多选框
        this.selectionBoxStart = { x: 0, y: 0 };
        
        // 参考线
        this.guides = {
            h: null,
            v: null,
            show: false
        };
        
        // 功能开关
        this.snapThreshold = 10;
        this.showGuides = true;
        this.showGrid = false;
        this.showRulers = true;
        this.snapEnabled = true;
        
        // 剪贴板
        this.clipboard = [];
        
        // 回调函数
        this.onSelectionChange = null;
        this.onElementsChange = null;
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.updateSelectionBox();
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        // 鼠标/触摸事件
        this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
        this.canvas.addEventListener('mousemove', this.handleMouseMove.bind(this));
        this.canvas.addEventListener('mouseup', this.handleMouseUp.bind(this));
        this.canvas.addEventListener('mouseleave', this.handleMouseUp.bind(this));
        
        // 滚轮缩放
        this.wrapper.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            const rect = this.wrapper.getBoundingClientRect();
            this.setZoom(
                this.zoom + delta,
                e.clientX - rect.left,
                e.clientY - rect.top
            );
        }, { passive: false });
        
        // 触摸事件
        this.canvas.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false });
        this.canvas.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false });
        this.canvas.addEventListener('touchend', this.handleMouseUp.bind(this));
        
        // 键盘事件
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
        document.addEventListener('keyup', this.handleKeyUp.bind(this));
        
        // 选中框控制点事件
        this.bindSelectionBoxEvents();
    }

    /**
     * 绑定选中框控制点事件
     */
    bindSelectionBoxEvents() {
        const selectionBox = document.getElementById('selectionBox');
        const handles = selectionBox.querySelectorAll('[data-handle]');
        
        handles.forEach(handle => {
            handle.addEventListener('mousedown', (e) => {
                e.stopPropagation();
                const handleType = handle.dataset.handle;
                this.startTransform(handleType, e);
            });
            
            handle.addEventListener('touchstart', (e) => {
                e.stopPropagation();
                e.preventDefault();
                const handleType = handle.dataset.handle;
                this.startTransform(handleType, e);
            }, { passive: false });
        });
    }

    /**
     * 设置元素数据
     * @param {Array} elements - 元素数组
     * @param {string|null} selectedId - 选中元素ID
     */
    setElements(elements, selectedId = null) {
        this.elements = elements;
        this.selectedId = selectedId;
        this.render();
        this.updateSelectionBox();
    }

    /**
     * 渲染画布
     */
    render() {
        // 清空画布
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 渲染网格
        if (this.showGrid) {
            this.renderGrid();
        }
        
        // 按zIndex排序并渲染
        const sorted = [...this.elements].sort((a, b) => a.zIndex - b.zIndex);
        sorted.forEach(element => {
            if (element.visible) {
                this.renderer.render(element);
            }
        });
    }

    /**
     * 渲染网格
     */
    renderGrid() {
        const gridSize = 20;
        this.ctx.save();
        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
        this.ctx.lineWidth = 1;
        
        for (let x = 0; x <= this.canvas.width; x += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        
        for (let y = 0; y <= this.canvas.height; y += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
        
        this.ctx.restore();
    }

    /**
     * 切换网格显示
     */
    toggleGrid() {
        this.showGrid = !this.showGrid;
        this.render();
        return this.showGrid;
    }

    /**
     * 处理鼠标按下
     */
    handleMouseDown(e) {
        const pos = Utils.getEventPos(e, this.canvas);
        
        // 按住中键，或按住空格键时点击左键 - 拖动画布模式
        if (e.button === 1 || this._spacePressed) {
            e.preventDefault();
            this.isPanning = true;
            this.dragStartPos = { x: e.clientX - this.panX, y: e.clientY - this.panY };
            this.canvas.style.cursor = 'grabbing';
            return;
        }
        
        const element = this.getElementAt(pos.x, pos.y);
        
        // Ctrl+点击 或 Shift+点击 多选
        const multiSelect = e.ctrlKey || e.metaKey || e.shiftKey;
        
        // 点击空白处开始多选框
        if (!element && !multiSelect) {
            this.isMultiSelecting = true;
            this.selectionBoxStart = pos;
            this.showMultiSelectionBox(pos.x, pos.y, 0, 0);
            return;
        }
        
        if (element) {
            // 锁定的元素不能选中
            if (element.locked) {
                return;
            }
            
            // 多选模式
            if (multiSelect) {
                const index = this.selectedIds.indexOf(element.id);
                if (index === -1) {
                    this.selectedIds.push(element.id);
                } else {
                    this.selectedIds.splice(index, 1);
                }
                this.selectedId = this.selectedIds.length > 0 ? 
                    this.selectedIds[this.selectedIds.length - 1] : null;
            } else {
                // 单选
                this.selectedId = element.id;
                this.selectedIds = [element.id];
            }
            
            this.isDragging = true;
            this.dragStartPos = pos;
            
            // 记录所有选中元素的起始位置
            this.selectedIds.forEach(id => {
                const el = this.elements.find(e => e.id === id);
                if (el) {
                    el._startX = el.x;
                    el._startY = el.y;
                }
            });
            
            this.updateSelectionBox();
            
            if (this.onSelectionChange) {
                this.onSelectionChange(this.selectedId);
            }
        } else {
            // 点击空白处（带Ctrl/Shift），取消选中
            this.selectedId = null;
            this.selectedIds = [];
            this.updateSelectionBox();
            
            if (this.onSelectionChange) {
                this.onSelectionChange(null);
            }
        }
        
        this.render();
    }

    /**
     * 显示多选框
     */
    showMultiSelectionBox(x, y, width, height) {
        const box = document.getElementById('multiSelectionBox');
        box.style.display = 'block';
        box.style.left = Math.min(x, x + width) + 'px';
        box.style.top = Math.min(y, y + height) + 'px';
        box.style.width = Math.abs(width) + 'px';
        box.style.height = Math.abs(height) + 'px';
    }

    /**
     * 隐藏多选框
     */
    hideMultiSelectionBox() {
        document.getElementById('multiSelectionBox').style.display = 'none';
    }

    /**
     * 多选框范围内选择元素
     */
    selectElementsInBox(startX, startY, endX, endY) {
        const minX = Math.min(startX, endX);
        const maxX = Math.max(startX, endX);
        const minY = Math.min(startY, endY);
        const maxY = Math.max(startY, endY);
        
        this.selectedIds = [];
        
        this.elements.forEach(element => {
            if (element.locked || !element.visible) return;
            
            const elCenterX = element.x + element.width / 2;
            const elCenterY = element.y + element.height / 2;
            
            if (elCenterX >= minX && elCenterX <= maxX && 
                elCenterY >= minY && elCenterY <= maxY) {
                this.selectedIds.push(element.id);
            }
        });
        
        this.selectedId = this.selectedIds.length > 0 ? 
            this.selectedIds[this.selectedIds.length - 1] : null;
        
        this.updateSelectionBox();
        
        if (this.onSelectionChange) {
            this.onSelectionChange(this.selectedId);
        }
    }

    /**
     * 处理触摸开始
     */
    handleTouchStart(e) {
        if (e.touches.length === 1) {
            this.handleMouseDown(e);
        }
    }

    /**
     * 开始变换操作
     */
    startTransform(handleType, e) {
        const element = this.getSelectedElement();
        if (!element) return;
        
        this.activeHandle = handleType;
        this.dragStartPos = Utils.getEventPos(e, this.canvas);
        this.dragStartElementPos = { x: element.x, y: element.y };
        this.dragStartSize = { width: element.width, height: element.height };
        this.dragStartRotation = element.rotation || 0;
        
        if (handleType === 'rotate') {
            this.isRotating = true;
        } else {
            this.isResizing = true;
        }
    }

    /**
     * 处理鼠标移动
     */
    handleMouseMove(e) {
        const pos = Utils.getEventPos(e, this.canvas);
        
        if (this.isPanning) {
            this.panX = e.clientX - this.dragStartPos.x;
            this.panY = e.clientY - this.dragStartPos.y;
            this.updateCanvasTransform();
            return;
        }
        
        if (this.isMultiSelecting) {
            const width = pos.x - this.selectionBoxStart.x;
            const height = pos.y - this.selectionBoxStart.y;
            this.showMultiSelectionBox(
                this.selectionBoxStart.x, 
                this.selectionBoxStart.y, 
                width, 
                height
            );
            return;
        }
        
        if (this.isDragging) {
            this.handleDrag(pos);
        } else if (this.isResizing) {
            this.handleResize(pos);
        } else if (this.isRotating) {
            this.handleRotate(pos);
        } else {
            // 更新鼠标样式
            this.updateCursor(pos);
        }
    }

    /**
     * 更新画布变换
     */
    updateCanvasTransform() {
        this.container.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
        document.getElementById('zoomLevel').textContent = Math.round(this.zoom * 100) + '%';
        document.getElementById('zoomInfo').textContent = `缩放: ${Math.round(this.zoom * 100)}%`;
    }

    /**
     * 设置缩放
     */
    setZoom(newZoom, centerX = null, centerY = null) {
        const oldZoom = this.zoom;
        this.zoom = Utils.clamp(newZoom, 0.1, 5);
        
        if (centerX !== null && centerY !== null) {
            const zoomRatio = this.zoom / oldZoom;
            this.panX = centerX - (centerX - this.panX) * zoomRatio;
            this.panY = centerY - (centerY - this.panY) * zoomRatio;
        }
        
        this.updateCanvasTransform();
    }

    /**
     * 重置视图
     */
    resetView() {
        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
        this.updateCanvasTransform();
    }

    /**
     * 处理触摸移动
     */
    handleTouchMove(e) {
        e.preventDefault();
        if (e.touches.length === 1) {
            this.handleMouseMove(e);
        }
    }

    /**
     * 处理拖拽
     */
    handleDrag(pos) {
        const dx = pos.x - this.dragStartPos.x;
        const dy = pos.y - this.dragStartPos.y;
        
        // 拖拽所有选中的元素
        this.selectedIds.forEach(id => {
            const el = this.elements.find(e => e.id === id);
            if (el && !el.locked) {
                let newX = el._startX + dx;
                let newY = el._startY + dy;
                
                // 限制在画布内
                newX = Utils.clamp(newX, 0, this.canvas.width - el.width);
                newY = Utils.clamp(newY, 0, this.canvas.height - el.height);
                
                el.x = newX;
                el.y = newY;
            }
        });
        
        // 对主选中元素做吸附对齐
        const element = this.getSelectedElement();
        if (element && this.snapEnabled) {
            const snap = this.calculateSnap(
                element.x, 
                element.y, 
                element.width, 
                element.height
            );
            element.x = snap.x;
            element.y = snap.y;
            this.updateGuides(snap.guides);
        }
        
        this.render();
        this.updateSelectionBox();
    }

    /**
     * 处理缩放
     */
    handleResize(pos) {
        const element = this.getSelectedElement();
        if (!element) return;
        
        const dx = pos.x - this.dragStartPos.x;
        const dy = pos.y - this.dragStartPos.y;
        
        let newX = this.dragStartElementPos.x;
        let newY = this.dragStartElementPos.y;
        let newWidth = this.dragStartSize.width;
        let newHeight = this.dragStartSize.height;
        
        const handle = this.activeHandle;
        
        // 根据控制点计算新的位置和尺寸
        if (handle.includes('e')) {
            newWidth = Math.max(10, this.dragStartSize.width + dx);
        }
        if (handle.includes('w')) {
            const maxDx = this.dragStartSize.width - 10;
            const clampedDx = Math.min(dx, maxDx);
            newX = this.dragStartElementPos.x + clampedDx;
            newWidth = this.dragStartSize.width - clampedDx;
        }
        if (handle.includes('s')) {
            newHeight = Math.max(10, this.dragStartSize.height + dy);
        }
        if (handle.includes('n')) {
            const maxDy = this.dragStartSize.height - 10;
            const clampedDy = Math.min(dy, maxDy);
            newY = this.dragStartElementPos.y + clampedDy;
            newHeight = this.dragStartSize.height - clampedDy;
        }
        
        element.x = newX;
        element.y = newY;
        element.width = newWidth;
        element.height = newHeight;
        
        this.render();
        this.updateSelectionBox();
    }

    /**
     * 处理旋转
     */
    handleRotate(pos) {
        const element = this.getSelectedElement();
        if (!element) return;
        
        const centerX = element.x + element.width / 2;
        const centerY = element.y + element.height / 2;
        
        const angle = Math.atan2(pos.y - centerY, pos.x - centerX);
        const degrees = Utils.toDegrees(angle) + 90;
        
        element.rotation = Math.round(degrees);
        
        this.render();
        this.updateSelectionBox();
    }

    /**
     * 处理鼠标释放
     */
    handleMouseUp(e) {
        if (this.isPanning) {
            this.isPanning = false;
            this.canvas.style.cursor = '';
            return;
        }
        
        if (this.isMultiSelecting) {
            const pos = Utils.getEventPos(e, this.canvas);
            this.selectElementsInBox(
                this.selectionBoxStart.x, 
                this.selectionBoxStart.y, 
                pos.x, 
                pos.y
            );
            this.isMultiSelecting = false;
            this.hideMultiSelectionBox();
            this.render();
            return;
        }
        
        if (this.isDragging || this.isResizing || this.isRotating) {
            if (this.onElementsChange) {
                this.onElementsChange(this.elements, this.selectedId);
            }
        }
        
        this.isDragging = false;
        this.isResizing = false;
        this.isRotating = false;
        this.activeHandle = null;
        this.hideGuides();
    }

    /**
     * 处理键盘事件
     */
    handleKeyDown(e) {
        // 空格键按下时标记
        if (e.key === ' ' && !e.repeat) {
            e.preventDefault();
            this._spacePressed = true;
            this.canvas.style.cursor = 'grab';
            return;
        }
        
        // 方向键移动选中元素
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
            const step = e.shiftKey ? 10 : 1;
            this.selectedIds.forEach(id => {
                const el = this.elements.find(e => e.id === id);
                if (el && !el.locked) {
                    switch (e.key) {
                        case 'ArrowUp': el.y -= step; break;
                        case 'ArrowDown': el.y += step; break;
                        case 'ArrowLeft': el.x -= step; break;
                        case 'ArrowRight': el.x += step; break;
                    }
                }
            });
            this.render();
            this.updateSelectionBox();
            if (this.onElementsChange) {
                this.onElementsChange(this.elements, this.selectedId);
            }
            return;
        }
        
        // Delete/Backspace 删除选中元素
        if ((e.key === 'Delete' || e.key === 'Backspace') && this.selectedIds.length > 0) {
            e.preventDefault();
            this.deleteSelected();
            return;
        }
        
        // Ctrl+C 复制
        if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
            e.preventDefault();
            this.copySelected();
            return;
        }
        
        // Ctrl+V 粘贴
        if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
            e.preventDefault();
            this.pasteElements();
            return;
        }
        
        // Ctrl+A 全选
        if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
            e.preventDefault();
            this.selectAll();
            return;
        }
        
        // Ctrl+G 组合
        if ((e.ctrlKey || e.metaKey) && e.key === 'g' && !e.shiftKey) {
            e.preventDefault();
            document.dispatchEvent(new CustomEvent('editor:group'));
            return;
        }
        
        // Ctrl+Shift+G 取消组合
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'G') {
            e.preventDefault();
            document.dispatchEvent(new CustomEvent('editor:ungroup'));
            return;
        }
        
        // 撤销/重做
        if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
            e.preventDefault();
            if (e.shiftKey) {
                document.dispatchEvent(new CustomEvent('editor:redo'));
            } else {
                document.dispatchEvent(new CustomEvent('editor:undo'));
            }
            return;
        }
        
        if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
            e.preventDefault();
            document.dispatchEvent(new CustomEvent('editor:redo'));
        }

        // Ctrl++ / Ctrl+- 缩放
        if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '-')) {
            e.preventDefault();
            const delta = e.key === '=' ? 0.1 : -0.1;
            this.setZoom(this.zoom + delta);
        }
    }

    /**
     * 处理键盘抬起
     */
    handleKeyUp(e) {
        if (e.key === ' ') {
            this._spacePressed = false;
            this.canvas.style.cursor = '';
        }
    }

    /**
     * 复制选中的元素
     */
    copySelected() {
        this.clipboard = this.selectedIds.map(id => {
            const el = this.elements.find(e => e.id === id);
            return el ? Utils.deepClone(el) : null;
        }).filter(Boolean);
        
        Utils.showToast(`已复制 ${this.clipboard.length} 个元素`);
    }

    /**
     * 粘贴元素
     */
    pasteElements() {
        if (this.clipboard.length === 0) {
            Utils.showToast('剪贴板为空');
            return;
        }
        
        const newIds = [];
        this.clipboard.forEach(original => {
            const copy = Utils.deepClone(original);
            copy.id = Utils.generateId();
            copy.x += 20;
            copy.y += 20;
            copy.zIndex = Math.max(...this.elements.map(e => e.zIndex), 0) + 1;
            copy.name = original.name + ' 副本';
            
            this.elements.push(copy);
            newIds.push(copy.id);
        });
        
        this.selectedIds = newIds;
        this.selectedId = newIds[newIds.length - 1];
        
        this.render();
        this.updateSelectionBox();
        
        if (this.onElementsChange) {
            this.onElementsChange(this.elements, this.selectedId);
        }
        
        if (this.onSelectionChange) {
            this.onSelectionChange(this.selectedId);
        }
        
        Utils.showToast(`已粘贴 ${newIds.length} 个元素`);
    }

    /**
     * 全选
     */
    selectAll() {
        this.selectedIds = this.elements
            .filter(e => e.visible && !e.locked)
            .map(e => e.id);
        this.selectedId = this.selectedIds.length > 0 ? 
            this.selectedIds[this.selectedIds.length - 1] : null;
        
        this.updateSelectionBox();
        
        if (this.onSelectionChange) {
            this.onSelectionChange(this.selectedId);
        }
    }

    /**
     * 删除选中的元素
     */
    deleteSelected() {
        if (this.selectedIds.length === 0) return false;
        
        this.selectedIds.forEach(id => {
            const index = this.elements.findIndex(e => e.id === id);
            if (index !== -1) {
                this.elements.splice(index, 1);
            }
        });
        
        this.selectedId = null;
        this.selectedIds = [];
        this.updateSelectionBox();
        this.render();
        
        if (this.onSelectionChange) {
            this.onSelectionChange(null);
        }
        if (this.onElementsChange) {
            this.onElementsChange(this.elements, null);
        }
        
        return true;
    }

    /**
     * 计算吸附位置
     */
    calculateSnap(x, y, width, height) {
        const guides = { h: null, v: null };
        let snapX = x;
        let snapY = y;
        
        const centerX = x + width / 2;
        const centerY = y + height / 2;
        const right = x + width;
        const bottom = y + height;
        
        const canvasCenterX = this.canvas.width / 2;
        const canvasCenterY = this.canvas.height / 2;
        
        // 水平吸附
        if (Math.abs(centerX - canvasCenterX) < this.snapThreshold) {
            snapX = canvasCenterX - width / 2;
            guides.v = canvasCenterX;
        } else if (Math.abs(x) < this.snapThreshold) {
            snapX = 0;
            guides.v = 0;
        } else if (Math.abs(right - this.canvas.width) < this.snapThreshold) {
            snapX = this.canvas.width - width;
            guides.v = this.canvas.width;
        }
        
        // 垂直吸附
        if (Math.abs(centerY - canvasCenterY) < this.snapThreshold) {
            snapY = canvasCenterY - height / 2;
            guides.h = canvasCenterY;
        } else if (Math.abs(y) < this.snapThreshold) {
            snapY = 0;
            guides.h = 0;
        } else if (Math.abs(bottom - this.canvas.height) < this.snapThreshold) {
            snapY = this.canvas.height - height;
            guides.h = this.canvas.height;
        }
        
        return { x: snapX, y: snapY, guides };
    }

    /**
     * 更新参考线显示
     */
    updateGuides(guides) {
        const hGuide = document.getElementById('hGuide');
        const vGuide = document.getElementById('vGuide');
        
        if (guides.h !== null) {
            hGuide.style.top = guides.h + 'px';
            hGuide.classList.add('visible');
        } else {
            hGuide.classList.remove('visible');
        }
        
        if (guides.v !== null) {
            vGuide.style.left = guides.v + 'px';
            vGuide.classList.add('visible');
        } else {
            vGuide.classList.remove('visible');
        }
    }

    /**
     * 隐藏参考线
     */
    hideGuides() {
        document.getElementById('hGuide').classList.remove('visible');
        document.getElementById('vGuide').classList.remove('visible');
    }

    /**
     * 更新选中框位置和大小
     */
    updateSelectionBox() {
        const selectionBox = document.getElementById('selectionBox');
        const element = this.getSelectedElement();
        
        if (!element) {
            selectionBox.style.display = 'none';
            return;
        }
        
        selectionBox.style.display = 'block';
        selectionBox.style.left = element.x + 'px';
        selectionBox.style.top = element.y + 'px';
        selectionBox.style.width = element.width + 'px';
        selectionBox.style.height = element.height + 'px';
        selectionBox.style.transform = `rotate(${element.rotation || 0}deg)`;
    }

    /**
     * 更新鼠标样式
     */
    updateCursor(pos) {
        const element = this.getElementAt(pos.x, pos.y);
        this.canvas.style.cursor = element ? 'move' : 'crosshair';
    }

    /**
     * 获取指定位置的元素
     */
    getElementAt(x, y) {
        const sorted = [...this.elements].sort((a, b) => b.zIndex - a.zIndex);
        for (const element of sorted) {
            if (Utils.isPointInRotatedRect(x, y, element)) {
                return element;
            }
        }
        return null;
    }

    /**
     * 获取选中的元素
     */
    getSelectedElement() {
        return this.elements.find(e => e.id === this.selectedId) || null;
    }

    /**
     * 获取所有选中的元素
     */
    getAllSelectedElements() {
        return this.selectedIds.map(id => this.elements.find(e => e.id === id)).filter(Boolean);
    }

    /**
     * 导出画布为图片
     * @param {string} format - 'png' 或 'jpeg'
     * @param {number} scale - 缩放比例 (0.5, 1, 2, 3)
     * @param {number} quality - 质量 (0.1 - 1.0)，仅JPEG有效
     */
    exportToImage(format = 'png', scale = 1, quality = 0.92) {
        // 临时清除选中框
        const selectionBox = document.getElementById('selectionBox');
        const wasVisible = selectionBox.style.display !== 'none';
        selectionBox.style.display = 'none';
        
        // 重新渲染
        this.render();
        
        let dataURL;
        const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
        
        if (scale === 1) {
            dataURL = this.canvas.toDataURL(mimeType, quality);
        } else {
            // 创建缩放后的临时画布
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = this.canvas.width * scale;
            tempCanvas.height = this.canvas.height * scale;
            const tempCtx = tempCanvas.getContext('2d');
            
            // 高质量缩放
            tempCtx.imageSmoothingEnabled = true;
            tempCtx.imageSmoothingQuality = 'high';
            tempCtx.scale(scale, scale);
            tempCtx.drawImage(this.canvas, 0, 0);
            
            dataURL = tempCanvas.toDataURL(mimeType, quality);
        }
        
        // 恢复选中框
        if (wasVisible) {
            selectionBox.style.display = 'block';
        }
        
        return dataURL;
    }
}
