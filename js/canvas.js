/**
 * 画布管理模块
 * 处理画布的渲染、交互、选中、变换等核心功能
 */

class CanvasManager {
    constructor(canvasId, containerId) {
        this.canvas = document.getElementById(canvasId);
        this.container = document.getElementById(containerId);
        this.ctx = this.canvas.getContext('2d');
        this.renderer = new ElementRenderer(this.ctx);
        
        // 状态
        this.elements = [];
        this.selectedId = null;
        this.isDragging = false;
        this.isResizing = false;
        this.isRotating = false;
        this.dragStartPos = { x: 0, y: 0 };
        this.dragStartElementPos = { x: 0, y: 0 };
        this.dragStartSize = { width: 0, height: 0 };
        this.dragStartRotation = 0;
        this.activeHandle = null;
        
        // 参考线
        this.guides = {
            h: null,
            v: null,
            show: false
        };
        
        // 吸附设置
        this.snapThreshold = 10;
        this.showGuides = true;
        
        // 背景样式
        this.backgroundStyle = 'white';
        this.backgroundPresets = {
            white: '#ffffff',
            dark: '#1a1a2e',
            gradient1: ['#667eea', '#764ba2'],
            gradient2: ['#f093fb', '#f5576c'],
            gradient3: ['#4facfe', '#00f2fe'],
            gradient4: ['#43e97b', '#38f9d7']
        };
        
        // 回调函数
        this.onSelectionChange = null;
        this.onElementsChange = null;
        this.onCanvasResize = null;
        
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
        
        // 触摸事件
        this.canvas.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false });
        this.canvas.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false });
        this.canvas.addEventListener('touchend', this.handleMouseUp.bind(this));
        
        // 键盘事件
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
        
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
        // 渲染背景
        this.renderBackground();
        
        // 按zIndex排序并渲染元素
        const sorted = [...this.elements].sort((a, b) => a.zIndex - b.zIndex);
        sorted.forEach(element => {
            this.renderer.render(element);
        });
    }

    /**
     * 渲染背景
     */
    renderBackground() {
        const preset = this.backgroundPresets[this.backgroundStyle];
        
        if (Array.isArray(preset)) {
            // 渐变背景
            const gradient = this.ctx.createLinearGradient(0, 0, this.canvas.width, this.canvas.height);
            gradient.addColorStop(0, preset[0]);
            gradient.addColorStop(1, preset[1]);
            this.ctx.fillStyle = gradient;
        } else {
            // 纯色背景
            this.ctx.fillStyle = preset;
        }
        
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    /**
     * 设置画布尺寸
     * @param {number} width - 新宽度
     * @param {number} height - 新高度
     */
    setSize(width, height) {
        // 保存当前画布内容
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = this.canvas.width;
        tempCanvas.height = this.canvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.drawImage(this.canvas, 0, 0);
        
        // 设置新尺寸
        this.canvas.width = width;
        this.canvas.height = height;
        
        // 更新canvas容器样式
        this.container.style.width = width + 'px';
        this.container.style.height = height + 'px';
        
        // 重新渲染
        this.render();
        this.updateSelectionBox();
        
        // 更新尺寸显示
        document.getElementById('canvasSize').textContent = `${width} × ${height} px`;
        
        // 回调
        if (this.onCanvasResize) {
            this.onCanvasResize(width, height);
        }
        
        Utils.showToast(`画布尺寸已设置为 ${width} × ${height}`);
    }

    /**
     * 设置背景样式
     * @param {string} styleName - 样式名称
     */
    setBackgroundStyle(styleName) {
        if (this.backgroundPresets.hasOwnProperty(styleName)) {
            this.backgroundStyle = styleName;
            this.render();
            
            // 更新按钮状态
            document.querySelectorAll('.style-preset').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.bg === styleName);
            });
            
            const styleNames = {
                white: '浅色',
                dark: '深色',
                gradient1: '渐变紫',
                gradient2: '渐变粉',
                gradient3: '渐变蓝',
                gradient4: '渐变绿'
            };
            Utils.showToast(`已切换为${styleNames[styleName]}背景`);
        }
    }

    /**
     * 处理鼠标按下
     */
    handleMouseDown(e) {
        const pos = Utils.getEventPos(e, this.canvas);
        const element = this.getElementAt(pos.x, pos.y);
        
        if (element) {
            // 选中元素
            this.selectedId = element.id;
            this.isDragging = true;
            this.dragStartPos = pos;
            this.dragStartElementPos = { x: element.x, y: element.y };
            this.updateSelectionBox();
            
            if (this.onSelectionChange) {
                this.onSelectionChange(element.id);
            }
        } else {
            // 点击空白处，取消选中
            this.selectedId = null;
            this.updateSelectionBox();
            
            if (this.onSelectionChange) {
                this.onSelectionChange(null);
            }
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
        const element = this.getSelectedElement();
        if (!element) return;
        
        let newX = this.dragStartElementPos.x + (pos.x - this.dragStartPos.x);
        let newY = this.dragStartElementPos.y + (pos.y - this.dragStartPos.y);
        
        // 吸附对齐
        if (this.showGuides) {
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
    handleMouseUp() {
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
        // Delete 键删除选中元素
        if (e.key === 'Delete' && this.selectedId) {
            this.deleteSelected();
        }
        
        // 撤销/重做
        if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
            e.preventDefault();
            // 通过事件触发，由主程序处理
            document.dispatchEvent(new CustomEvent('editor:undo'));
        }
        
        if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
            e.preventDefault();
            document.dispatchEvent(new CustomEvent('editor:redo'));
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
     * 删除选中的元素
     */
    deleteSelected() {
        if (!this.selectedId) return false;
        
        const index = this.elements.findIndex(e => e.id === this.selectedId);
        if (index !== -1) {
            this.elements.splice(index, 1);
            this.selectedId = null;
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
        return false;
    }

    /**
     * 导出画布为图片
     */
    exportToImage() {
        // 临时清除选中框
        const selectionBox = document.getElementById('selectionBox');
        const wasVisible = selectionBox.style.display !== 'none';
        selectionBox.style.display = 'none';
        
        // 重新渲染
        this.render();
        
        // 导出
        const dataURL = this.canvas.toDataURL('image/png');
        
        // 恢复选中框
        if (wasVisible) {
            selectionBox.style.display = 'block';
        }
        
        return dataURL;
    }
}
