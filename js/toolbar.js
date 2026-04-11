/**
 * 工具栏模块
 * 处理顶部工具栏和左侧素材面板的交互，快捷键系统，组合功能，导出增强
 */

class ToolbarManager {
    constructor(elementManager, canvasManager, historyManager) {
        this.elementManager = elementManager;
        this.canvasManager = canvasManager;
        this.historyManager = historyManager;
        
        this.exportSettings = {
            format: 'png',
            quality: 1,
            scale: 1
        };
        
        this.init();
    }

    init() {
        this.bindToolbarEvents();
        this.bindMaterialEvents();
        this.bindUploadEvents();
        this.bindEditorEvents();
        this.bindExportEvents();
    }

    bindToolbarEvents() {
        document.getElementById('undoBtn')?.addEventListener('click', () => this.undo());
        document.getElementById('redoBtn')?.addEventListener('click', () => this.redo());
        document.getElementById('clearBtn')?.addEventListener('click', () => this.clearCanvas());
        document.getElementById('exportBtn')?.addEventListener('click', () => this.showExportModal());
        
        document.getElementById('zoomInBtn')?.addEventListener('click', () => this.canvasManager.zoomIn());
        document.getElementById('zoomOutBtn')?.addEventListener('click', () => this.canvasManager.zoomOut());
        document.getElementById('zoomResetBtn')?.addEventListener('click', () => this.canvasManager.resetZoom());
        document.getElementById('zoomFitBtn')?.addEventListener('click', () => this.canvasManager.fitToScreen());
        
        document.getElementById('toggleRulersBtn')?.addEventListener('click', () => this.toggleRulers());
        document.getElementById('toggleGridBtn')?.addEventListener('click', () => this.toggleGrid());
        document.getElementById('toggleGuidesBtn')?.addEventListener('click', () => this.toggleGuides());
        document.getElementById('toggleSnapGridBtn')?.addEventListener('click', () => this.toggleSnapToGrid());
        
        document.getElementById('groupBtn')?.addEventListener('click', () => this.groupElements());
        document.getElementById('ungroupBtn')?.addEventListener('click', () => this.ungroupElements());
        
        document.addEventListener('editor:undo', () => this.undo());
        document.addEventListener('editor:redo', () => this.redo());
        document.addEventListener('editor:delete', () => this.deleteSelected());
        document.addEventListener('editor:copy', () => this.copySelected());
        document.addEventListener('editor:paste', () => this.pasteElements());
        document.addEventListener('editor:duplicate', () => this.duplicateSelected());
        document.addEventListener('editor:selectall', () => this.selectAll());
        document.addEventListener('editor:group', () => this.groupElements());
        document.addEventListener('editor:ungroup', () => this.ungroupElements());
    }

    bindMaterialEvents() {
        const materialBtns = document.querySelectorAll('.material-btn');
        
        materialBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const type = btn.dataset.type;
                this.addElement(type);
            });
        });
    }

    bindUploadEvents() {
        const uploadArea = document.getElementById('uploadArea');
        const imageUpload = document.getElementById('imageUpload');
        
        if (uploadArea && imageUpload) {
            uploadArea.addEventListener('click', () => imageUpload.click());
            
            imageUpload.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) this.handleImageUpload(file);
                e.target.value = '';
            });
            
            uploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadArea.style.borderColor = 'var(--primary-color)';
                uploadArea.style.background = 'rgba(74, 144, 217, 0.1)';
            });
            
            uploadArea.addEventListener('dragleave', () => {
                uploadArea.style.borderColor = '';
                uploadArea.style.background = '';
            });
            
            uploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadArea.style.borderColor = '';
                uploadArea.style.background = '';
                
                const file = e.dataTransfer.files[0];
                if (file && file.type.startsWith('image/')) {
                    this.handleImageUpload(file);
                } else {
                    Utils.showToast('请上传图片文件');
                }
            });
        }
    }

    bindEditorEvents() {
        document.addEventListener('selection:changed', (e) => {
            this.updateGroupButtonState(e.detail?.selectedIds?.length || 0);
        });
    }

    bindExportEvents() {
        const exportFormat = document.getElementById('exportFormat');
        const exportQuality = document.getElementById('exportQuality');
        const exportScale = document.getElementById('exportScale');
        const qualityValue = document.getElementById('qualityValue');
        
        if (exportFormat) {
            exportFormat.addEventListener('change', (e) => {
                this.exportSettings.format = e.target.value;
                const qualityGroup = document.getElementById('qualityGroup');
                if (qualityGroup) {
                    qualityGroup.style.display = e.target.value === 'jpg' ? 'block' : 'none';
                }
            });
        }
        
        if (exportQuality && qualityValue) {
            exportQuality.addEventListener('input', (e) => {
                this.exportSettings.quality = parseInt(e.target.value) / 100;
                qualityValue.textContent = e.target.value + '%';
            });
        }
        
        if (exportScale) {
            exportScale.addEventListener('change', (e) => {
                this.exportSettings.scale = parseFloat(e.target.value);
            });
        }
        
        document.getElementById('confirmExport')?.addEventListener('click', () => this.executeExport());
        document.getElementById('cancelExport')?.addEventListener('click', () => this.hideExportModal());
    }

    addElement(type) {
        const canvasWidth = this.canvasManager.canvas.width;
        const canvasHeight = this.canvasManager.canvas.height;
        const offset = this.elementManager.elements.length * 20;
        
        const options = {
            x: canvasWidth / 2 - 75 + offset,
            y: canvasHeight / 2 - 50 + offset
        };
        
        const element = ElementFactory.create(type, options);
        if (element) {
            this.elementManager.add(element);
            this.canvasManager.setElements(this.elementManager.elements, element.id);
            this.historyManager.add(this.elementManager.elements, element.id);
            
            Utils.showToast('已添加' + this.getElementTypeName(type));
        }
    }

    async handleImageUpload(file) {
        const validation = Utils.validateImageFile(file);
        if (!validation.valid) {
            Utils.showToast(validation.error);
            return;
        }
        
        try {
            const dataURL = await Utils.readImageAsDataURL(file);
            const img = await Utils.loadImage(dataURL);
            
            const maxWidth = 300;
            const maxHeight = 300;
            let width = img.width;
            let height = img.height;
            
            if (width > maxWidth || height > maxHeight) {
                const ratio = Math.min(maxWidth / width, maxHeight / height);
                width *= ratio;
                height *= ratio;
            }
            
            const canvasWidth = this.canvasManager.canvas.width;
            const canvasHeight = this.canvasManager.canvas.height;
            
            const element = ElementFactory.createImage(dataURL, {
                x: (canvasWidth - width) / 2,
                y: (canvasHeight - height) / 2,
                width: width,
                height: height
            });
            
            element.imageObj = img;
            
            this.elementManager.add(element);
            this.canvasManager.setElements(this.elementManager.elements, element.id);
            this.historyManager.add(this.elementManager.elements, element.id);
            
            Utils.showToast('图片上传成功');
        } catch (error) {
            console.error('Image upload error:', error);
            Utils.showToast('图片上传失败，请重试');
        }
    }

    undo() {
        const state = this.historyManager.undo();
        if (state) {
            this.elementManager.restore(state.elements);
            this.canvasManager.setElements(this.elementManager.elements, state.selectedId);
            Utils.showToast('已撤销');
        }
    }

    redo() {
        const state = this.historyManager.redo();
        if (state) {
            this.elementManager.restore(state.elements);
            this.canvasManager.setElements(this.elementManager.elements, state.selectedId);
            Utils.showToast('已重做');
        }
    }

    clearCanvas() {
        if (this.elementManager.elements.length === 0) {
            Utils.showToast('画布已经是空的');
            return;
        }
        
        if (confirm('确定要清空画布吗？此操作不可恢复。')) {
            this.elementManager.clear();
            this.canvasManager.setElements([], null);
            this.historyManager.add([], null);
            Utils.showToast('画布已清空');
        }
    }

    deleteSelected() {
        const selectedIds = this.canvasManager.selectedIds.size > 0 
            ? Array.from(this.canvasManager.selectedIds) 
            : (this.elementManager.selectedId ? [this.elementManager.selectedId] : []);
        
        if (selectedIds.length === 0) {
            Utils.showToast('请先选择要删除的元素');
            return;
        }
        
        selectedIds.forEach(id => this.elementManager.remove(id));
        
        this.canvasManager.selectedIds.clear();
        this.canvasManager.selectedId = null;
        this.canvasManager.setElements(this.elementManager.elements, null);
        this.historyManager.add(this.elementManager.elements, null);
        
        Utils.showToast(`已删除 ${selectedIds.length} 个元素`);
    }

    copySelected() {
        const selectedIds = Array.from(this.canvasManager.selectedIds);
        
        if (selectedIds.length > 1) {
            this.elementManager.copyMultiple(selectedIds);
            Utils.showToast(`已复制 ${selectedIds.length} 个元素`);
        } else if (this.elementManager.selectedId) {
            this.elementManager.copySelected();
            Utils.showToast('已复制');
        } else {
            Utils.showToast('请先选择要复制的元素');
        }
    }

    pasteElements() {
        const pasted = this.elementManager.paste();
        
        if (pasted.length > 0) {
            this.canvasManager.setElements(this.elementManager.elements, pasted[0].id);
            this.historyManager.add(this.elementManager.elements, pasted[0].id);
            Utils.showToast(`已粘贴 ${pasted.length} 个元素`);
        } else {
            Utils.showToast('剪贴板为空');
        }
    }

    duplicateSelected() {
        if (this.elementManager.selectedId) {
            const clone = this.elementManager.duplicate(this.elementManager.selectedId);
            if (clone) {
                this.canvasManager.setElements(this.elementManager.elements, clone.id);
                this.historyManager.add(this.elementManager.elements, clone.id);
                Utils.showToast('已复制元素');
            }
        } else {
            Utils.showToast('请先选择要复制的元素');
        }
    }

    selectAll() {
        this.canvasManager.selectedIds.clear();
        this.elementManager.elements.forEach(el => {
            if (!el.hidden && !el.locked) {
                this.canvasManager.selectedIds.add(el.id);
            }
        });
        
        if (this.canvasManager.selectedIds.size > 0) {
            this.canvasManager.selectedId = this.canvasManager.selectedIds.values().next().value;
            this.canvasManager.updateSelectionBox();
            this.canvasManager.render();
            
            Utils.showToast(`已选中 ${this.canvasManager.selectedIds.size} 个元素`);
        }
    }

    groupElements() {
        const selectedIds = this.canvasManager.selectedIds.size > 0 
            ? Array.from(this.canvasManager.selectedIds) 
            : (this.elementManager.selectedId ? [this.elementManager.selectedId] : []);
        
        if (selectedIds.length < 2) {
            Utils.showToast('请至少选择两个元素进行组合');
            return;
        }
        
        const group = GroupManager.groupElements(this.elementManager, selectedIds);
        
        if (group) {
            this.canvasManager.selectedIds.clear();
            this.canvasManager.setElements(this.elementManager.elements, group.id);
            this.historyManager.add(this.elementManager.elements, group.id);
            Utils.showToast('已创建组合');
        }
    }

    ungroupElements() {
        const element = this.elementManager.getSelected();
        
        if (!element || element.type !== ElementType.GROUP) {
            Utils.showToast('请选择一个组合元素');
            return;
        }
        
        const children = GroupManager.ungroupElement(this.elementManager, element.id);
        
        if (children.length > 0) {
            this.canvasManager.selectedIds.clear();
            this.canvasManager.setElements(this.elementManager.elements, children[0]?.id);
            this.historyManager.add(this.elementManager.elements, children[0]?.id);
            Utils.showToast('已取消组合');
        }
    }

    updateGroupButtonState(count) {
        const groupBtn = document.getElementById('groupBtn');
        const ungroupBtn = document.getElementById('ungroupBtn');
        
        if (groupBtn) {
            groupBtn.disabled = count < 2;
        }
        
        const selected = this.elementManager.getSelected();
        if (ungroupBtn) {
            ungroupBtn.disabled = !selected || selected.type !== ElementType.GROUP;
        }
    }

    toggleRulers() {
        const show = this.canvasManager.toggleRulers();
        Utils.showToast(show ? '已显示标尺' : '已隐藏标尺');
    }

    toggleGrid() {
        const show = this.canvasManager.toggleGrid();
        Utils.showToast(show ? '已显示网格' : '已隐藏网格');
    }

    toggleGuides() {
        const show = this.canvasManager.toggleGuides();
        Utils.showToast(show ? '已启用辅助线' : '已禁用辅助线');
    }

    toggleSnapToGrid() {
        const show = this.canvasManager.toggleSnapToGrid();
        Utils.showToast(show ? '已启用网格吸附' : '已禁用网格吸附');
    }

    showExportModal() {
        if (this.elementManager.elements.length === 0) {
            Utils.showToast('画布为空，无法导出');
            return;
        }
        
        const modal = document.getElementById('exportModal');
        const preview = document.getElementById('exportPreview');
        
        if (modal && preview) {
            const previewURL = this.canvasManager.exportToImage('png', 0.8, 0.5);
            preview.src = previewURL;
            modal.style.display = 'flex';
        }
    }

    hideExportModal() {
        const modal = document.getElementById('exportModal');
        if (modal) {
            modal.style.display = 'none';
        }
    }

    executeExport() {
        const { format, quality, scale } = this.exportSettings;
        const dataURL = this.canvasManager.exportToImage(format, quality, scale);
        
        const link = document.createElement('a');
        link.href = dataURL;
        link.download = `海报_${new Date().getTime()}.${format}`;
        link.click();
        
        this.hideExportModal();
        Utils.showToast('导出成功');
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

    updateElementCount() {
        const count = this.elementManager.elements.length;
        const elementCount = document.getElementById('elementCount');
        if (elementCount) {
            elementCount.textContent = `${count} 个元素`;
        }
    }
}
