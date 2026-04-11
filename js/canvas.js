/**
 * 画布管理模块
 * 处理画布的渲染、交互、选中、变换、缩放、拖动、标尺、辅助线和网格功能
 */

class CanvasManager {
    constructor(canvasId, containerId) {
        this.canvas = document.getElementById(canvasId);
        this.container = document.getElementById(containerId);
        this.ctx = this.canvas.getContext('2d');
        this.renderer = new ElementRenderer(this.ctx);
        
        this.elements = [];
        this.selectedId = null;
        this.selectedIds = new Set();
        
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
        
        this.zoom = 1;
        this.minZoom = 0.1;
        this.maxZoom = 5;
        this.panOffset = { x: 0, y: 0 };
        
        this.showRulers = true;
        this.showGrid = true;
        this.showGuides = true;
        this.snapToGrid = false;
        this.snapToGuides = true;
        this.gridSize = 20;
        this.snapThreshold = 10;
        
        this.guides = {
            horizontal: [],
            vertical: []
        };
        
        this.tempGuides = {
            h: null,
            v: null
        };
        
        this.multiSelectRect = null;
        
        this.onSelectionChange = null;
        this.onElementsChange = null;
        this.onZoomChange = null;
        
        this.hoveredElement = null;
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.createRulers();
        this.render();
        this.updateSelectionBox();
        this.updateZoomDisplay();
    }

    bindEvents() {
        this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
        this.canvas.addEventListener('mousemove', this.handleMouseMove.bind(this));
        this.canvas.addEventListener('mouseup', this.handleMouseUp.bind(this));
        this.canvas.addEventListener('mouseleave', this.handleMouseLeave.bind(this));
        
        this.canvas.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false });
        this.canvas.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false });
        this.canvas.addEventListener('touchend', this.handleMouseUp.bind(this));
        
        this.canvas.addEventListener('wheel', this.handleWheel.bind(this), { passive: false });
        
        this.container.addEventListener('mousedown', this.handleContainerMouseDown.bind(this));
        
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
        
        this.bindSelectionBoxEvents();
    }

    bindSelectionBoxEvents() {
        const selectionBox = document.getElementById('selectionBox');
        if (!selectionBox) return;
        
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

    createRulers() {
        const hRuler = document.getElementById('rulerH');
        const vRuler = document.getElementById('rulerV');
        
        if (!hRuler || !vRuler) return;
        
        this.drawRulers();
    }

    drawRulers() {
        const hRuler = document.getElementById('rulerH');
        const vRuler = document.getElementById('rulerV');
        
        if (!hRuler || !vRuler) return;
        
        const canvasWidth = this.canvas.width;
        const canvasHeight = this.canvas.height;
        
        let hHtml = '';
        for (let i = 0; i <= canvasWidth; i += 50) {
            const x = i * this.zoom + this.panOffset.x;
            hHtml += `<div class="ruler-mark" style="left: ${x}px;"><span>${i}</span></div>`;
            for (let j = 10; j < 50; j += 10) {
                const subX = (i + j) * this.zoom + this.panOffset.x;
                hHtml += `<div class="ruler-mark small" style="left: ${subX}px;"></div>`;
            }
        }
        hRuler.innerHTML = hHtml;
        
        let vHtml = '';
        for (let i = 0; i <= canvasHeight; i += 50) {
            const y = i * this.zoom + this.panOffset.y;
            vHtml += `<div class="ruler-mark" style="top: ${y}px;"><span>${i}</span></div>`;
            for (let j = 10; j < 50; j += 10) {
                const subY = (i + j) * this.zoom + this.panOffset.y;
                vHtml += `<div class="ruler-mark small" style="top: ${subY}px;"></div>`;
            }
        }
        vRuler.innerHTML = vHtml;
    }

    setElements(elements, selectedId = null) {
        this.elements = elements;
        this.selectedId = selectedId;
        this.render();
        this.updateSelectionBox();
    }

    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        if (this.showGrid) {
            this.drawGrid();
        }
        
        const sorted = [...this.elements].sort((a, b) => a.zIndex - b.zIndex);
        sorted.forEach(element => {
            if (!element.hidden) {
                this.renderer.render(element);
            }
        });
        
        if (this.multiSelectRect) {
            this.drawMultiSelectRect();
        }
    }

    drawGrid() {
        const gridSize = this.gridSize;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        this.ctx.save();
        this.ctx.strokeStyle = 'rgba(200, 200, 200, 0.3)';
        this.ctx.lineWidth = 0.5;
        
        for (let x = 0; x <= width; x += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, height);
            this.ctx.stroke();
        }
        
        for (let y = 0; y <= height; y += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(width, y);
            this.ctx.stroke();
        }
        
        this.ctx.restore();
    }

    drawMultiSelectRect() {
        if (!this.multiSelectRect) return;
        
        const { x, y, width, height } = this.multiSelectRect;
        
        this.ctx.save();
        this.ctx.strokeStyle = 'var(--primary-color)';
        this.ctx.fillStyle = 'rgba(74, 144, 217, 0.1)';
        this.ctx.lineWidth = 1;
        this.ctx.setLineDash([5, 5]);
        
        this.ctx.fillRect(x, y, width, height);
        this.ctx.strokeRect(x, y, width, height);
        
        this.ctx.restore();
    }

    handleMouseDown(e) {
        const pos = this.getCanvasPos(e);
        const element = this.getElementAt(pos.x, pos.y);
        
        if (e.button === 1 || (e.button === 0 && e.altKey)) {
            this.isPanning = true;
            this.dragStartPos = { x: e.clientX, y: e.clientY };
            this.canvas.style.cursor = 'grabbing';
            return;
        }
        
        if (e.button === 0 && e.shiftKey && !element) {
            this.isMultiSelecting = true;
            this.multiSelectRect = { x: pos.x, y: pos.y, width: 0, height: 0 };
            this.dragStartPos = pos;
            return;
        }
        
        if (element) {
            if (element.locked) {
                Utils.showToast('该元素已锁定');
                return;
            }
            
            if (e.shiftKey || e.ctrlKey || e.metaKey) {
                if (this.selectedIds.has(element.id)) {
                    this.selectedIds.delete(element.id);
                } else {
                    this.selectedIds.add(element.id);
                }
                this.selectedId = element.id;
            } else {
                this.selectedIds.clear();
                this.selectedIds.add(element.id);
                this.selectedId = element.id;
            }
            
            this.isDragging = true;
            this.dragStartPos = pos;
            this.dragStartElementPos = { x: element.x, y: element.y };
            this.updateSelectionBox();
            
            if (this.onSelectionChange) {
                this.onSelectionChange(element.id, Array.from(this.selectedIds));
            }
        } else {
            this.selectedIds.clear();
            this.selectedId = null;
            this.updateSelectionBox();
            
            if (this.onSelectionChange) {
                this.onSelectionChange(null, []);
            }
        }
        
        this.render();
    }

    handleTouchStart(e) {
        if (e.touches.length === 1) {
            this.handleMouseDown(e);
        } else if (e.touches.length === 2) {
            this.isPanning = true;
        }
    }

    handleContainerMouseDown(e) {
        if (e.target === this.container) {
            this.isPanning = true;
            this.dragStartPos = { x: e.clientX, y: e.clientY };
            this.container.style.cursor = 'grabbing';
        }
    }

    startTransform(handleType, e) {
        const element = this.getSelectedElement();
        if (!element || element.locked) return;
        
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

    handleMouseMove(e) {
        const pos = this.getCanvasPos(e);
        
        if (this.isPanning) {
            const dx = e.clientX - this.dragStartPos.x;
            const dy = e.clientY - this.dragStartPos.y;
            this.panOffset.x += dx;
            this.panOffset.y += dy;
            this.dragStartPos = { x: e.clientX, y: e.clientY };
            this.updateCanvasTransform();
            this.drawRulers();
            return;
        }
        
        if (this.isMultiSelecting) {
            const width = pos.x - this.dragStartPos.x;
            const height = pos.y - this.dragStartPos.y;
            this.multiSelectRect = {
                x: width > 0 ? this.dragStartPos.x : pos.x,
                y: height > 0 ? this.dragStartPos.y : pos.y,
                width: Math.abs(width),
                height: Math.abs(height)
            };
            this.render();
            return;
        }
        
        if (this.isDragging) {
            this.handleDrag(pos, e);
        } else if (this.isResizing) {
            this.handleResize(pos, e);
        } else if (this.isRotating) {
            this.handleRotate(pos);
        } else {
            this.updateCursor(pos);
            this.updateHoverState(pos);
        }
    }

    handleTouchMove(e) {
        e.preventDefault();
        if (e.touches.length === 1) {
            this.handleMouseMove(e);
        }
    }

    handleDrag(pos, e) {
        if (this.selectedIds.size > 1) {
            this.handleMultiDrag(pos);
            return;
        }
        
        const element = this.getSelectedElement();
        if (!element || element.locked) return;
        
        let newX = this.dragStartElementPos.x + (pos.x - this.dragStartPos.x);
        let newY = this.dragStartElementPos.y + (pos.y - this.dragStartPos.y);
        
        if (this.snapToGrid) {
            newX = Math.round(newX / this.gridSize) * this.gridSize;
            newY = Math.round(newY / this.gridSize) * this.gridSize;
        }
        
        if (this.showGuides && this.snapToGuides) {
            const snap = this.calculateSnap(newX, newY, element.width, element.height);
            newX = snap.x;
            newY = snap.y;
            this.updateTempGuides(snap.guides);
        }
        
        newX = Utils.clamp(newX, 0, this.canvas.width - element.width);
        newY = Utils.clamp(newY, 0, this.canvas.height - element.height);
        
        element.x = newX;
        element.y = newY;
        
        this.render();
        this.updateSelectionBox();
    }

    handleMultiDrag(pos) {
        const dx = pos.x - this.dragStartPos.x;
        const dy = pos.y - this.dragStartPos.y;
        
        this.selectedIds.forEach(id => {
            const element = this.elements.find(e => e.id === id);
            if (element && !element.locked) {
                const startX = this.dragStartPos.x - dx;
                const startY = this.dragStartPos.y - dy;
                element.x = Utils.clamp(element.x + dx, 0, this.canvas.width - element.width);
                element.y = Utils.clamp(element.y + dy, 0, this.canvas.height - element.height);
            }
        });
        
        this.render();
        this.updateSelectionBox();
    }

    handleResize(pos, e) {
        const element = this.getSelectedElement();
        if (!element || element.locked) return;
        
        const dx = pos.x - this.dragStartPos.x;
        const dy = pos.y - this.dragStartPos.y;
        
        let newX = this.dragStartElementPos.x;
        let newY = this.dragStartElementPos.y;
        let newWidth = this.dragStartSize.width;
        let newHeight = this.dragStartSize.height;
        
        const handle = this.activeHandle;
        const maintainRatio = e.shiftKey;
        const ratio = this.dragStartSize.width / this.dragStartSize.height;
        
        if (handle.includes('e')) {
            newWidth = Math.max(10, this.dragStartSize.width + dx);
            if (maintainRatio) {
                newHeight = newWidth / ratio;
            }
        }
        if (handle.includes('w')) {
            const maxDx = this.dragStartSize.width - 10;
            const clampedDx = Math.min(dx, maxDx);
            newX = this.dragStartElementPos.x + clampedDx;
            newWidth = this.dragStartSize.width - clampedDx;
            if (maintainRatio) {
                newHeight = newWidth / ratio;
                newY = this.dragStartElementPos.y - (newHeight - this.dragStartSize.height) / 2;
            }
        }
        if (handle.includes('s')) {
            newHeight = Math.max(10, this.dragStartSize.height + dy);
            if (maintainRatio && !handle.includes('e') && !handle.includes('w')) {
                newWidth = newHeight * ratio;
            }
        }
        if (handle.includes('n')) {
            const maxDy = this.dragStartSize.height - 10;
            const clampedDy = Math.min(dy, maxDy);
            newY = this.dragStartElementPos.y + clampedDy;
            newHeight = this.dragStartSize.height - clampedDy;
            if (maintainRatio && !handle.includes('e') && !handle.includes('w')) {
                newWidth = newHeight * ratio;
                newX = this.dragStartElementPos.x - (newWidth - this.dragStartSize.width) / 2;
            }
        }
        
        element.x = newX;
        element.y = newY;
        element.width = newWidth;
        element.height = newHeight;
        
        this.render();
        this.updateSelectionBox();
    }

    handleRotate(pos) {
        const element = this.getSelectedElement();
        if (!element || element.locked) return;
        
        const centerX = element.x + element.width / 2;
        const centerY = element.y + element.height / 2;
        
        const angle = Math.atan2(pos.y - centerY, pos.x - centerX);
        let degrees = Utils.toDegrees(angle) + 90;
        
        if (Math.abs(degrees - 0) < 5 || Math.abs(degrees - 360) < 5) degrees = 0;
        else if (Math.abs(degrees - 90) < 5) degrees = 90;
        else if (Math.abs(degrees - 180) < 5) degrees = 180;
        else if (Math.abs(degrees - 270) < 5) degrees = 270;
        
        element.rotation = Math.round(degrees);
        
        this.render();
        this.updateSelectionBox();
    }

    handleMouseUp() {
        if (this.isMultiSelecting && this.multiSelectRect) {
            this.selectElementsInRect(this.multiSelectRect);
            this.multiSelectRect = null;
        }
        
        if (this.isDragging || this.isResizing || this.isRotating) {
            if (this.onElementsChange) {
                this.onElementsChange(this.elements, this.selectedId);
            }
        }
        
        this.isDragging = false;
        this.isResizing = false;
        this.isRotating = false;
        this.isPanning = false;
        this.isMultiSelecting = false;
        this.activeHandle = null;
        
        this.hideTempGuides();
        this.canvas.style.cursor = 'crosshair';
        this.container.style.cursor = 'default';
        
        this.render();
    }

    handleMouseLeave() {
        this.hoveredElement = null;
        this.canvas.style.cursor = 'crosshair';
    }

    handleWheel(e) {
        e.preventDefault();
        
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        const newZoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom + delta));
        
        if (newZoom !== this.zoom) {
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            
            const zoomRatio = newZoom / this.zoom;
            this.panOffset.x = mouseX - (mouseX - this.panOffset.x) * zoomRatio;
            this.panOffset.y = mouseY - (mouseY - this.panOffset.y) * zoomRatio;
            
            this.zoom = newZoom;
            this.updateCanvasTransform();
            this.drawRulers();
            this.updateZoomDisplay();
            
            if (this.onZoomChange) {
                this.onZoomChange(this.zoom);
            }
        }
    }

    handleKeyDown(e) {
        if (e.key === 'Delete' || e.key === 'Backspace') {
            if (this.selectedIds.size > 0 || this.selectedId) {
                e.preventDefault();
                document.dispatchEvent(new CustomEvent('editor:delete'));
            }
        }
        
        if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
            e.preventDefault();
            document.dispatchEvent(new CustomEvent('editor:undo'));
        }
        
        if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
            e.preventDefault();
            document.dispatchEvent(new CustomEvent('editor:redo'));
        }
        
        if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
            e.preventDefault();
            document.dispatchEvent(new CustomEvent('editor:selectall'));
        }
        
        if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
            e.preventDefault();
            document.dispatchEvent(new CustomEvent('editor:copy'));
        }
        
        if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
            e.preventDefault();
            document.dispatchEvent(new CustomEvent('editor:paste'));
        }
        
        if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
            e.preventDefault();
            document.dispatchEvent(new CustomEvent('editor:duplicate'));
        }
        
        if ((e.ctrlKey || e.metaKey) && e.key === 'g') {
            e.preventDefault();
            if (e.shiftKey) {
                document.dispatchEvent(new CustomEvent('editor:ungroup'));
            } else {
                document.dispatchEvent(new CustomEvent('editor:group'));
            }
        }
        
        const element = this.getSelectedElement();
        if (element && !element.locked) {
            const step = e.shiftKey ? 10 : 1;
            let moved = false;
            
            switch (e.key) {
                case 'ArrowUp':
                    e.preventDefault();
                    element.y = Math.max(0, element.y - step);
                    moved = true;
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    element.y = Math.min(this.canvas.height - element.height, element.y + step);
                    moved = true;
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    element.x = Math.max(0, element.x - step);
                    moved = true;
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    element.x = Math.min(this.canvas.width - element.width, element.x + step);
                    moved = true;
                    break;
            }
            
            if (moved) {
                this.render();
                this.updateSelectionBox();
                if (this.onElementsChange) {
                    this.onElementsChange(this.elements, this.selectedId);
                }
            }
        }
    }

    selectElementsInRect(rect) {
        this.selectedIds.clear();
        
        this.elements.forEach(element => {
            if (element.hidden || element.locked) return;
            
            const elRight = element.x + element.width;
            const elBottom = element.y + element.height;
            const rectRight = rect.x + rect.width;
            const rectBottom = rect.y + rect.height;
            
            if (element.x < rectRight && elRight > rect.x &&
                element.y < rectBottom && elBottom > rect.y) {
                this.selectedIds.add(element.id);
            }
        });
        
        if (this.selectedIds.size > 0) {
            this.selectedId = this.selectedIds.values().next().value;
        }
        
        if (this.onSelectionChange) {
            this.onSelectionChange(this.selectedId, Array.from(this.selectedIds));
        }
        
        this.updateSelectionBox();
    }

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
        
        this.guides.horizontal.forEach(guideY => {
            if (Math.abs(y - guideY) < this.snapThreshold) {
                snapY = guideY;
                guides.h = guideY;
            } else if (Math.abs(centerY - guideY) < this.snapThreshold) {
                snapY = guideY - height / 2;
                guides.h = guideY;
            } else if (Math.abs(bottom - guideY) < this.snapThreshold) {
                snapY = guideY - height;
                guides.h = guideY;
            }
        });
        
        this.guides.vertical.forEach(guideX => {
            if (Math.abs(x - guideX) < this.snapThreshold) {
                snapX = guideX;
                guides.v = guideX;
            } else if (Math.abs(centerX - guideX) < this.snapThreshold) {
                snapX = guideX - width / 2;
                guides.v = guideX;
            } else if (Math.abs(right - guideX) < this.snapThreshold) {
                snapX = guideX - width;
                guides.v = guideX;
            }
        });
        
        return { x: snapX, y: snapY, guides };
    }

    updateTempGuides(guides) {
        const hGuide = document.getElementById('hGuide');
        const vGuide = document.getElementById('vGuide');
        
        if (hGuide) {
            if (guides.h !== null) {
                hGuide.style.top = guides.h + 'px';
                hGuide.classList.add('visible');
            } else {
                hGuide.classList.remove('visible');
            }
        }
        
        if (vGuide) {
            if (guides.v !== null) {
                vGuide.style.left = guides.v + 'px';
                vGuide.classList.add('visible');
            } else {
                vGuide.classList.remove('visible');
            }
        }
    }

    hideTempGuides() {
        const hGuide = document.getElementById('hGuide');
        const vGuide = document.getElementById('vGuide');
        
        if (hGuide) hGuide.classList.remove('visible');
        if (vGuide) vGuide.classList.remove('visible');
    }

    updateCanvasTransform() {
        this.canvas.style.transform = `scale(${this.zoom}) translate(${this.panOffset.x / this.zoom}px, ${this.panOffset.y / this.zoom}px)`;
        this.canvas.style.transformOrigin = '0 0';
        
        const selectionBox = document.getElementById('selectionBox');
        if (selectionBox) {
            selectionBox.style.transform = `scale(${this.zoom})`;
            selectionBox.style.transformOrigin = '0 0';
        }
    }

    updateZoomDisplay() {
        const zoomDisplay = document.getElementById('zoomDisplay');
        if (zoomDisplay) {
            zoomDisplay.textContent = Math.round(this.zoom * 100) + '%';
        }
    }

    setZoom(zoom) {
        this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, zoom));
        this.updateCanvasTransform();
        this.drawRulers();
        this.updateZoomDisplay();
        
        if (this.onZoomChange) {
            this.onZoomChange(this.zoom);
        }
    }

    zoomIn() {
        this.setZoom(this.zoom + 0.1);
    }

    zoomOut() {
        this.setZoom(this.zoom - 0.1);
    }

    resetZoom() {
        this.zoom = 1;
        this.panOffset = { x: 0, y: 0 };
        this.updateCanvasTransform();
        this.drawRulers();
        this.updateZoomDisplay();
    }

    fitToScreen() {
        const containerRect = this.container.getBoundingClientRect();
        const scaleX = (containerRect.width - 40) / this.canvas.width;
        const scaleY = (containerRect.height - 40) / this.canvas.height;
        this.zoom = Math.min(scaleX, scaleY, 1);
        this.panOffset = { x: 0, y: 0 };
        this.updateCanvasTransform();
        this.drawRulers();
        this.updateZoomDisplay();
    }

    toggleRulers() {
        this.showRulers = !this.showRulers;
        const hRuler = document.getElementById('rulerH');
        const vRuler = document.getElementById('rulerV');
        
        if (hRuler) hRuler.style.display = this.showRulers ? 'block' : 'none';
        if (vRuler) vRuler.style.display = this.showRulers ? 'block' : 'none';
        
        return this.showRulers;
    }

    toggleGrid() {
        this.showGrid = !this.showGrid;
        this.render();
        return this.showGrid;
    }

    toggleGuides() {
        this.showGuides = !this.showGuides;
        return this.showGuides;
    }

    toggleSnapToGrid() {
        this.snapToGrid = !this.snapToGrid;
        return this.snapToGrid;
    }

    addGuide(type, position) {
        if (type === 'horizontal') {
            this.guides.horizontal.push(position);
        } else {
            this.guides.vertical.push(position);
        }
        this.renderGuides();
    }

    removeGuide(type, index) {
        if (type === 'horizontal') {
            this.guides.horizontal.splice(index, 1);
        } else {
            this.guides.vertical.splice(index, 1);
        }
        this.renderGuides();
    }

    clearGuides() {
        this.guides.horizontal = [];
        this.guides.vertical = [];
        this.renderGuides();
    }

    renderGuides() {
        const guidesContainer = document.getElementById('guideLines');
        if (!guidesContainer) return;
        
        let html = '';
        
        this.guides.horizontal.forEach((y, index) => {
            html += `<div class="guide-line horizontal" style="top: ${y}px;" data-type="horizontal" data-index="${index}"></div>`;
        });
        
        this.guides.vertical.forEach((x, index) => {
            html += `<div class="guide-line vertical" style="left: ${x}px;" data-type="vertical" data-index="${index}"></div>`;
        });
        
        guidesContainer.innerHTML = html;
    }

    updateSelectionBox() {
        const selectionBox = document.getElementById('selectionBox');
        if (!selectionBox) return;
        
        if (this.selectedIds.size > 1) {
            const bounds = this.calculateSelectionBounds();
            if (bounds) {
                selectionBox.style.display = 'block';
                selectionBox.style.left = bounds.x + 'px';
                selectionBox.style.top = bounds.y + 'px';
                selectionBox.style.width = bounds.width + 'px';
                selectionBox.style.height = bounds.height + 'px';
                selectionBox.style.transform = 'rotate(0deg)';
                selectionBox.classList.add('multi-select');
            }
            return;
        }
        
        const element = this.getSelectedElement();
        
        if (!element) {
            selectionBox.style.display = 'none';
            selectionBox.classList.remove('multi-select');
            return;
        }
        
        selectionBox.style.display = 'block';
        selectionBox.style.left = element.x + 'px';
        selectionBox.style.top = element.y + 'px';
        selectionBox.style.width = element.width + 'px';
        selectionBox.style.height = element.height + 'px';
        selectionBox.style.transform = `rotate(${element.rotation || 0}deg)`;
        selectionBox.classList.remove('multi-select');
    }

    calculateSelectionBounds() {
        if (this.selectedIds.size === 0) return null;
        
        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;
        
        this.selectedIds.forEach(id => {
            const element = this.elements.find(e => e.id === id);
            if (element) {
                minX = Math.min(minX, element.x);
                minY = Math.min(minY, element.y);
                maxX = Math.max(maxX, element.x + element.width);
                maxY = Math.max(maxY, element.y + element.height);
            }
        });
        
        if (!isFinite(minX)) return null;
        
        return {
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY
        };
    }

    updateCursor(pos) {
        const element = this.getElementAt(pos.x, pos.y);
        
        if (element) {
            if (element.locked) {
                this.canvas.style.cursor = 'not-allowed';
            } else {
                this.canvas.style.cursor = 'move';
            }
        } else {
            this.canvas.style.cursor = 'crosshair';
        }
    }

    updateHoverState(pos) {
        const element = this.getElementAt(pos.x, pos.y);
        
        if (element !== this.hoveredElement) {
            this.hoveredElement = element;
            this.render();
            
            if (element && !element.locked) {
                this.drawHoverOutline(element);
            }
        }
    }

    drawHoverOutline(element) {
        this.ctx.save();
        this.ctx.strokeStyle = 'rgba(74, 144, 217, 0.5)';
        this.ctx.lineWidth = 1;
        this.ctx.setLineDash([5, 5]);
        this.ctx.strokeRect(element.x - 2, element.y - 2, element.width + 4, element.height + 4);
        this.ctx.restore();
    }

    getCanvasPos(e) {
        const rect = this.canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        
        return {
            x: (clientX - rect.left) / this.zoom - this.panOffset.x / this.zoom,
            y: (clientY - rect.top) / this.zoom - this.panOffset.y / this.zoom
        };
    }

    getElementAt(x, y) {
        const sorted = [...this.elements].sort((a, b) => b.zIndex - a.zIndex);
        for (const element of sorted) {
            if (element.hidden) continue;
            if (Utils.isPointInRotatedRect(x, y, element)) {
                return element;
            }
        }
        return null;
    }

    getSelectedElement() {
        return this.elements.find(e => e.id === this.selectedId) || null;
    }

    deleteSelected() {
        if (this.selectedIds.size > 0) {
            this.selectedIds.forEach(id => {
                const index = this.elements.findIndex(e => e.id === id);
                if (index !== -1) {
                    this.elements.splice(index, 1);
                }
            });
            this.selectedIds.clear();
            this.selectedId = null;
        } else if (this.selectedId) {
            const index = this.elements.findIndex(e => e.id === this.selectedId);
            if (index !== -1) {
                this.elements.splice(index, 1);
                this.selectedId = null;
            }
        }
        
        this.updateSelectionBox();
        this.render();
        
        if (this.onSelectionChange) {
            this.onSelectionChange(null, []);
        }
        if (this.onElementsChange) {
            this.onElementsChange(this.elements, null);
        }
        
        return true;
    }

    exportToImage(format = 'png', quality = 1, scale = 1) {
        const selectionBox = document.getElementById('selectionBox');
        const wasVisible = selectionBox && selectionBox.style.display !== 'none';
        if (selectionBox) selectionBox.style.display = 'none';
        
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = this.canvas.width * scale;
        tempCanvas.height = this.canvas.height * scale;
        const tempCtx = tempCanvas.getContext('2d');
        
        tempCtx.scale(scale, scale);
        
        if (format === 'jpg') {
            tempCtx.fillStyle = '#ffffff';
            tempCtx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
        
        const tempRenderer = new ElementRenderer(tempCtx);
        const sorted = [...this.elements].sort((a, b) => a.zIndex - b.zIndex);
        sorted.forEach(element => {
            if (!element.hidden) {
                tempRenderer.render(element);
            }
        });
        
        const mimeType = format === 'jpg' ? 'image/jpeg' : 'image/png';
        const dataURL = tempCanvas.toDataURL(mimeType, quality);
        
        if (selectionBox && wasVisible) {
            selectionBox.style.display = 'block';
        }
        
        return dataURL;
    }
}
