/**
 * 画布管理模块
 * 处理画布的渲染、交互、选中、变换等核心功能
 */

class CanvasManager {
    constructor(canvasId, containerId) {
        this.canvas = document.getElementById(canvasId);
        this.container = document.getElementById(containerId);
        this.viewport = document.getElementById('canvasViewport');
        this.scrollContainer = document.getElementById('canvasScrollContainer');
        this.ctx = this.canvas.getContext('2d');
        this.renderer = new ElementRenderer(this.ctx);
        
        // 状态
        this.elements = [];
        this.selectedIds = new Set();
        this.isDragging = false;
        this.isResizing = false;
        this.isRotating = false;
        this.isMultiSelecting = false;
        this.isPanning = false;
        this.dragStartPos = { x: 0, y: 0 };
        this.dragStartElementPos = { x: 0, y: 0 };
        this.dragStartSize = { width: 0, height: 0 };
        this.dragStartRotation = 0;
        this.activeHandle = null;
        this.multiSelectStart = null;
        
        // 画布控制
        this.zoom = 1;
        this.minZoom = 0.1;
        this.maxZoom = 3;
        this.showRuler = false;
        this.showGrid = false;
        this.showSnap = true;
        this.snapThreshold = 10;
        
        // 参考线
        this.guides = {
            h: null,
            v: null,
            show: false
        };
        
        // 回调函数
        this.onSelectionChange = null;
        this.onElementsChange = null;
        this.onZoomChange = null;
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.updateSelectionBox();
        this.updateZoom();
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
        
        // 触摸事件
        this.canvas.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false });
        this.canvas.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false });
        this.canvas.addEventListener('touchend', this.handleMouseUp.bind(this));
        
        // 滚轮缩放
        this.scrollContainer.addEventListener('wheel', this.handleWheel.bind(this), { passive: false });
        
        // 选中框控制点事件
        this.bindSelectionBoxEvents();
        
        // 键盘事件
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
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
     * @param {Set|null} selectedIds - 选中元素ID集合
     */
    setElements(elements, selectedIds = null) {
        this.elements = elements;
        if (selectedIds !== null) {
            this.selectedIds = selectedIds instanceof Set ? selectedIds : new Set(selectedIds ? [selectedIds] : []);
        }
        this.render();
        this.updateSelectionBox();
    }

    /**
     * 渲染画布
     */
    render() {
        // 清空画布
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 按zIndex排序并渲染
        const sorted = [...this.elements].sort((a, b) => a.zIndex - b.zIndex);
        sorted.forEach(element => {
            this.renderer.render(element);
        });
    }

    /**
     * 处理鼠标按下
     */
    handleMouseDown(e) {
        const pos = this.getCanvasPos(e);
        
        // 检查是否按住空格键进行画布平移
        if (e.code === 'Space' || (e.button === 1)) {
            this.isPanning = true;
            this.dragStartPos = { x: e.clientX, y: e.clientY };
            this.scrollContainer.style.cursor = 'grabbing';
            return;
        }
        
        // 检查是否多选（按住Ctrl或Cmd）
        const isMultiSelect = e.ctrlKey || e.metaKey;
        
        const element = this.getElementAt(pos.x, pos.y);
        
        if (element) {
            if (isMultiSelect) {
                // 切换选中状态
                if (this.selectedIds.has(element.id)) {
                    this.selectedIds.delete(element.id);
                } else {
                    this.selectedIds.add(element.id);
                }
            } else {
                // 单选模式，如果点击的元素不在选中列表中，则重新选择
                if (!this.selectedIds.has(element.id)) {
                    this.selectedIds.clear();
                    this.selectedIds.add(element.id);
                }
            }
            
            this.isDragging = true;
            this.dragStartPos = pos;
            
            // 记录所有选中元素的起始位置
            this.dragStartElementPositions = {};
            this.selectedIds.forEach(id => {
                const el = this.elements.find(e => e.id === id);
                if (el) {
                    this.dragStartElementPositions[id] = { x: el.x, y: el.y };
                }
            });
            
            this.updateSelectionBox();
            
            if (this.onSelectionChange) {
                this.onSelectionChange(this.selectedIds);
            }
        } else {
            // 点击空白处，开始框选
            if (!isMultiSelect) {
                this.selectedIds.clear();
                if (this.onSelectionChange) {
                    this.onSelectionChange(this.selectedIds);
                }
            }
            
            this.isMultiSelecting = true;
            this.multiSelectStart = pos;
            this.showMultiSelectBox(pos);
        }
        
        this.render();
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
        const selected = this.getSelectedElements();
        if (selected.length === 0) return;
        
        // 暂时只支持单元素的变换
        const element = selected[0];
        
        this.activeHandle = handleType;
        this.dragStartPos = this.getCanvasPos(e);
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
        const pos = this.getCanvasPos(e);
        
        // 更新鼠标位置显示
        this.updateMousePos(pos);
        
        if (this.isDragging) {
            this.handleDrag(pos);
        } else if (this.isResizing) {
            this.handleResize(pos);
        } else if (this.isRotating) {
            this.handleRotate(pos);
        } else if (this.isMultiSelecting) {
            this.updateMultiSelectBox(pos);
        } else if (this.isPanning) {
            this.handlePan(e);
        } else {
            // 更新鼠标样式
            this.updateCursor(pos);
        }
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
        
        this.selectedIds.forEach(id => {
            const element = this.elements.find(e => e.id === id);
            const startPos = this.dragStartElementPositions[id];
            
            if (element && startPos) {
                let newX = startPos.x + dx;
                let newY = startPos.y + dy;
                
                // 吸附对齐（仅对单个元素）
                if (this.showSnap && this.selectedIds.size === 1) {
                    const snap = this.calculateSnap(newX, newY, element.width, element.height);
                    newX = snap.x;
                    newY = snap.y;
                    this.updateGuides(snap.guides);
                }
                
                // 限制在画布内
                newX = Utils.clamp(newX, 0, this.canvas.width - element.width);
                newY = Utils.clamp(newY, 0, this.canvas.height - element.height);
                
                element.x = newX;
                element.y = newY;
            }
        });
        
        this.render();
        this.updateSelectionBox();
    }

    /**
     * 处理缩放
     */
    handleResize(pos) {
        const selected = this.getSelectedElements();
        if (selected.length !== 1) return;
        
        const element = selected[0];
        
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
        const selected = this.getSelectedElements();
        if (selected.length !== 1) return;
        
        const element = selected[0];
        
        const centerX = element.x + element.width / 2;
        const centerY = element.y + element.height / 2;
        
        const angle = Math.atan2(pos.y - centerY, pos.x - centerX);
        const degrees = Utils.toDegrees(angle) + 90;
        
        element.rotation = Math.round(degrees);
        
        this.render();
        this.updateSelectionBox();
    }

    /**
     * 处理画布平移
     */
    handlePan(e) {
        const dx = e.clientX - this.dragStartPos.x;
        const dy = e.clientY - this.dragStartPos.y;
        
        this.scrollContainer.scrollLeft -= dx;
        this.scrollContainer.scrollTop -= dy;
        
        this.dragStartPos = { x: e.clientX, y: e.clientY };
    }

    /**
     * 处理鼠标释放
     */
    handleMouseUp() {
        if (this.isDragging || this.isResizing || this.isRotating) {
            if (this.onElementsChange) {
                this.onElementsChange(this.elements, this.selectedIds);
            }
        }
        
        if (this.isMultiSelecting) {
            this.finishMultiSelect();
        }
        
        this.isDragging = false;
        this.isResizing = false;
        this.isRotating = false;
        this.isMultiSelecting = false;
        this.isPanning = false;
        this.activeHandle = null;
        this.hideGuides();
        this.scrollContainer.style.cursor = '';
    }

    /**
     * 处理键盘事件
     */
    handleKeyDown(e) {
        // Delete 键删除选中元素
        if (e.key === 'Delete' && this.selectedIds.size > 0) {
            this.deleteSelected();
        }
        
        // 空格键按下时切换光标
        if (e.code === 'Space' && !this.isDragging && !this.isResizing && !this.isRotating) {
            this.scrollContainer.style.cursor = 'grab';
        }
    }

    /**
     * 处理滚轮缩放
     */
    handleWheel(e) {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            this.setZoom(this.zoom + delta);
        }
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
        
        // 与其他元素对齐
        this.elements.forEach(el => {
            if (this.selectedIds.has(el.id)) return;
            
            const elCenterX = el.x + el.width / 2;
            const elCenterY = el.y + el.height / 2;
            const elRight = el.x + el.width;
            const elBottom = el.y + el.height;
            
            // 水平对齐
            if (Math.abs(centerX - elCenterX) < this.snapThreshold) {
                snapX = elCenterX - width / 2;
                guides.v = elCenterX;
            } else if (Math.abs(x - el.x) < this.snapThreshold) {
                snapX = el.x;
                guides.v = el.x;
            } else if (Math.abs(right - elRight) < this.snapThreshold) {
                snapX = elRight - width;
                guides.v = elRight;
            }
            
            // 垂直对齐
            if (Math.abs(centerY - elCenterY) < this.snapThreshold) {
                snapY = elCenterY - height / 2;
                guides.h = elCenterY;
            } else if (Math.abs(y - el.y) < this.snapThreshold) {
                snapY = el.y;
                guides.h = el.y;
            } else if (Math.abs(bottom - elBottom) < this.snapThreshold) {
                snapY = elBottom - height;
                guides.h = elBottom;
            }
        });
        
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
     * 显示多选框
     */
    showMultiSelectBox(pos) {
        const box = document.getElementById('multiSelectBox');
        box.style.display = 'block';
        box.style.left = pos.x + 'px';
        box.style.top = pos.y + 'px';
        box.style.width = '0px';
        box.style.height = '0px';
    }

    /**
     * 更新多选框
     */
    updateMultiSelectBox(pos) {
        if (!this.multiSelectStart) return;
        
        const box = document.getElementById('multiSelectBox');
        
        const left = Math.min(this.multiSelectStart.x, pos.x);
        const top = Math.min(this.multiSelectStart.y, pos.y);
        const width = Math.abs(pos.x - this.multiSelectStart.x);
        const height = Math.abs(pos.y - this.multiSelectStart.y);
        
        box.style.left = left + 'px';
        box.style.top = top + 'px';
        box.style.width = width + 'px';
        box.style.height = height + 'px';
    }

    /**
     * 完成多选
     */
    finishMultiSelect() {
        const box = document.getElementById('multiSelectBox');
        box.style.display = 'none';
        
        if (!this.multiSelectStart) return;
        
        const rect = {
            x: parseFloat(box.style.left),
            y: parseFloat(box.style.top),
            width: parseFloat(box.style.width),
            height: parseFloat(box.style.height)
        };
        
        // 选择区域内的元素
        const elementsInRect = this.getElementsInRect(rect);
        elementsInRect.forEach(el => {
            this.selectedIds.add(el.id);
        });
        
        this.multiSelectStart = null;
        this.updateSelectionBox();
        
        if (this.onSelectionChange) {
            this.onSelectionChange(this.selectedIds);
        }
    }

    /**
     * 更新选中框位置和大小
     */
    updateSelectionBox() {
        const selectionBox = document.getElementById('selectionBox');
        const selected = this.getSelectedElements();
        
        if (selected.length === 0) {
            selectionBox.style.display = 'none';
            return;
        }
        
        // 计算选中元素的边界框
        if (selected.length === 1) {
            const element = selected[0];
            selectionBox.style.display = 'block';
            selectionBox.style.left = element.x + 'px';
            selectionBox.style.top = element.y + 'px';
            selectionBox.style.width = element.width + 'px';
            selectionBox.style.height = element.height + 'px';
            selectionBox.style.transform = `rotate(${element.rotation || 0}deg)`;
        } else {
            // 多选时显示整体边界框
            let minX = Infinity, minY = Infinity;
            let maxX = -Infinity, maxY = -Infinity;
            
            selected.forEach(el => {
                minX = Math.min(minX, el.x);
                minY = Math.min(minY, el.y);
                maxX = Math.max(maxX, el.x + el.width);
                maxY = Math.max(maxY, el.y + el.height);
            });
            
            selectionBox.style.display = 'block';
            selectionBox.style.left = minX + 'px';
            selectionBox.style.top = minY + 'px';
            selectionBox.style.width = (maxX - minX) + 'px';
            selectionBox.style.height = (maxY - minY) + 'px';
            selectionBox.style.transform = 'rotate(0deg)';
        }
    }

    /**
     * 更新鼠标样式
     */
    updateCursor(pos) {
        const element = this.getElementAt(pos.x, pos.y);
        this.canvas.style.cursor = element ? 'move' : 'crosshair';
    }

    /**
     * 更新鼠标位置显示
     */
    updateMousePos(pos) {
        const mousePosEl = document.getElementById('mousePos');
        if (mousePosEl) {
            mousePosEl.textContent = `${Math.round(pos.x)}, ${Math.round(pos.y)}`;
        }
    }

    /**
     * 获取指定位置的元素
     */
    getElementAt(x, y) {
        const sorted = [...this.elements].sort((a, b) => b.zIndex - a.zIndex);
        for (const element of sorted) {
            if (element.visible === false || element.locked === true) continue;
            if (Utils.isPointInRotatedRect(x, y, element)) {
                return element;
            }
        }
        return null;
    }

    /**
     * 获取区域内的所有元素
     */
    getElementsInRect(rect) {
        return this.elements.filter(element => {
            if (element.visible === false || element.locked === true) return false;
            
            const centerX = element.x + element.width / 2;
            const centerY = element.y + element.height / 2;
            
            return centerX >= rect.x && 
                   centerX <= rect.x + rect.width &&
                   centerY >= rect.y && 
                   centerY <= rect.y + rect.height;
        });
    }

    /**
     * 获取选中的元素
     */
    getSelectedElements() {
        return this.elements.filter(e => this.selectedIds.has(e.id));
    }

    /**
     * 删除选中的元素
     */
    deleteSelected() {
        if (this.selectedIds.size === 0) return false;
        
        this.elements = this.elements.filter(e => !this.selectedIds.has(e.id));
        this.selectedIds.clear();
        this.updateSelectionBox();
        this.render();
        
        if (this.onSelectionChange) {
            this.onSelectionChange(this.selectedIds);
        }
        if (this.onElementsChange) {
            this.onElementsChange(this.elements, this.selectedIds);
        }
        return true;
    }

    /**
     * 获取画布坐标（考虑缩放）
     */
    getCanvasPos(e) {
        const rect = this.canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
            x: (clientX - rect.left) / this.zoom,
            y: (clientY - rect.top) / this.zoom
        };
    }

    /**
     * 设置缩放
     */
    setZoom(zoom) {
        this.zoom = Utils.clamp(zoom, this.minZoom, this.maxZoom);
        this.updateZoom();
    }

    /**
     * 更新缩放显示
     */
    updateZoom() {
        this.viewport.style.transform = `scale(${this.zoom})`;
        
        const zoomValue = document.getElementById('zoomValue');
        if (zoomValue) {
            zoomValue.textContent = Math.round(this.zoom * 100) + '%';
        }
        
        if (this.onZoomChange) {
            this.onZoomChange(this.zoom);
        }
    }

    /**
     * 放大
     */
    zoomIn() {
        this.setZoom(this.zoom + 0.1);
    }

    /**
     * 缩小
     */
    zoomOut() {
        this.setZoom(this.zoom - 0.1);
    }

    /**
     * 重置缩放
     */
    resetZoom() {
        this.setZoom(1);
    }

    /**
     * 适应画布
     */
    fitCanvas() {
        const containerRect = this.scrollContainer.getBoundingClientRect();
        const canvasWidth = this.canvas.width;
        const canvasHeight = this.canvas.height;
        
        const scaleX = (containerRect.width - 80) / canvasWidth;
        const scaleY = (containerRect.height - 80) / canvasHeight;
        
        this.setZoom(Math.min(scaleX, scaleY, 1));
    }

    /**
     * 切换标尺显示
     */
    toggleRuler() {
        this.showRuler = !this.showRuler;
        document.getElementById('rulerH').classList.toggle('visible', this.showRuler);
        document.getElementById('rulerV').classList.toggle('visible', this.showRuler);
        return this.showRuler;
    }

    /**
     * 切换网格显示
     */
    toggleGrid() {
        this.showGrid = !this.showGrid;
        document.getElementById('gridOverlay').style.display = this.showGrid ? 'block' : 'none';
        return this.showGrid;
    }

    /**
     * 切换吸附
     */
    toggleSnap() {
        this.showSnap = !this.showSnap;
        return this.showSnap;
    }

    /**
     * 导出画布为图片
     * @param {Object} options - 导出选项
     */
    exportToImage(options = {}) {
        const {
            format = 'png',
            width = this.canvas.width,
            height = this.canvas.height,
            quality = 1,
            backgroundColor = null
        } = options;
        
        // 创建临时画布
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = width;
        tempCanvas.height = height;
        const tempCtx = tempCanvas.getContext('2d');
        
        // 填充背景色（JPG格式需要）
        if (backgroundColor) {
            tempCtx.fillStyle = backgroundColor;
            tempCtx.fillRect(0, 0, width, height);
        }
        
        // 缩放绘制
        const scaleX = width / this.canvas.width;
        const scaleY = height / this.canvas.height;
        tempCtx.scale(scaleX, scaleY);
        
        // 绘制所有元素
        const sorted = [...this.elements].sort((a, b) => a.zIndex - b.zIndex);
        sorted.forEach(element => {
            if (element.visible !== false) {
                const renderer = new ElementRenderer(tempCtx);
                renderer.render(element);
            }
        });
        
        // 导出
        const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
        return tempCanvas.toDataURL(mimeType, quality);
    }
}
