/**
 * 工具栏模块
 * 处理顶部工具栏和左侧素材面板的交互
 */

class ToolbarManager {
    constructor(elementManager, canvasManager, historyManager) {
        this.elementManager = elementManager;
        this.canvasManager = canvasManager;
        this.historyManager = historyManager;
        
        // 图层拖拽状态
        this.draggedLayerId = null;
        
        this.init();
    }

    init() {
        this.bindToolbarEvents();
        this.bindMaterialEvents();
        this.bindUploadEvents();
        this.bindLayerPanelEvents();
        this.renderLayers();
    }

    /**
     * 绑定工具栏按钮事件
     */
    bindToolbarEvents() {
        // 撤销
        document.getElementById('undoBtn').addEventListener('click', () => {
            this.undo();
        });
        
        // 重做
        document.getElementById('redoBtn').addEventListener('click', () => {
            this.redo();
        });
        
        // 清空画布
        document.getElementById('clearBtn').addEventListener('click', () => {
            this.clearCanvas();
        });
        
        // 打开导出设置弹窗
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.openExportModal();
        });
        
        // 复制按钮
        const copyBtn = document.getElementById('copyBtn');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                this.canvasManager.copySelected();
            });
        }
        
        // 粘贴按钮
        const pasteBtn = document.getElementById('pasteBtn');
        if (pasteBtn) {
            pasteBtn.addEventListener('click', () => {
                this.canvasManager.pasteElements();
            });
        }
        
        // 适应画布按钮
        const fitCanvasBtn = document.getElementById('fitCanvasBtn');
        if (fitCanvasBtn) {
            fitCanvasBtn.addEventListener('click', () => {
                this.canvasManager.resetView();
            });
        }
        
        // 标尺按钮
        const rulerToggleBtn = document.getElementById('rulerToggleBtn');
        if (rulerToggleBtn) {
            rulerToggleBtn.addEventListener('click', () => {
                this.canvasManager.showRulers = !this.canvasManager.showRulers;
                rulerToggleBtn.classList.toggle('active', this.canvasManager.showRulers);
                Utils.showToast(this.canvasManager.showRulers ? '标尺已显示' : '标尺已隐藏');
            });
        }
        
        // 监听撤销/重做事件
        document.addEventListener('editor:undo', () => this.undo());
        document.addEventListener('editor:redo', () => this.redo());
    }

    /**
     * 绑定素材按钮事件
     */
    bindMaterialEvents() {
        const materialBtns = document.querySelectorAll('.material-btn');
        
        materialBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const type = btn.dataset.type;
                this.addElement(type);
            });
        });
    }

    /**
     * 绑定图片上传事件
     */
    bindUploadEvents() {
        const uploadArea = document.getElementById('uploadArea');
        const imageUpload = document.getElementById('imageUpload');
        
        // 点击上传区域触发文件选择
        uploadArea.addEventListener('click', () => {
            imageUpload.click();
        });
        
        // 文件选择变化
        imageUpload.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                this.handleImageUpload(file);
            }
            // 重置input，允许重复选择同一文件
            e.target.value = '';
        });
        
        // 拖拽上传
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

    /**
     * 添加元素
     */
    addElement(type) {
        // 计算添加位置（画布中心偏左上）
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
            this.canvasManager.setElements(
                this.elementManager.elements,
                element.id
            );
            
            // 添加到历史记录
            this.historyManager.add(this.elementManager.elements, element.id);
            
            Utils.showToast('已添加' + this.getElementTypeName(type));
        }
    }

    /**
     * 处理图片上传
     */
    async handleImageUpload(file) {
        // 验证文件
        const validation = Utils.validateImageFile(file);
        if (!validation.valid) {
            Utils.showToast(validation.error);
            return;
        }
        
        try {
            // 读取图片
            const dataURL = await Utils.readImageAsDataURL(file);
            
            // 创建图片元素
            const img = await Utils.loadImage(dataURL);
            
            // 计算合适的尺寸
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
            
            // 预加载图片
            element.imageObj = img;
            
            this.elementManager.add(element);
            this.canvasManager.setElements(
                this.elementManager.elements,
                element.id
            );
            
            // 添加到历史记录
            this.historyManager.add(this.elementManager.elements, element.id);
            
            Utils.showToast('图片上传成功');
        } catch (error) {
            console.error('Image upload error:', error);
            Utils.showToast('图片上传失败，请重试');
        }
    }

    /**
     * 撤销操作
     */
    undo() {
        const state = this.historyManager.undo();
        if (state) {
            this.elementManager.restore(state.elements);
            this.canvasManager.setElements(
                this.elementManager.elements,
                state.selectedId
            );
            Utils.showToast('已撤销');
        }
    }

    /**
     * 重做操作
     */
    redo() {
        const state = this.historyManager.redo();
        if (state) {
            this.elementManager.restore(state.elements);
            this.canvasManager.setElements(
                this.elementManager.elements,
                state.selectedId
            );
            Utils.showToast('已重做');
        }
    }

    /**
     * 清空画布
     */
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

    /**
     * 打开导出设置弹窗
     */
    openExportModal() {
        if (this.elementManager.elements.length === 0) {
            Utils.showToast('画布为空，无法导出');
            return;
        }
        
        const modal = document.getElementById('exportModal');
        if (!modal) {
            this.simpleExport();
            return;
        }
        
        const formatSelect = document.getElementById('exportFormat');
        const scaleSelect = document.getElementById('exportScale');
        const qualityInput = document.getElementById('jpegQuality');
        const qualityValue = document.getElementById('qualityValue');
        const qualityGroup = document.getElementById('jpegQualityGroup');
        const previewImg = document.getElementById('exportPreview');
        const sizeInfo = document.getElementById('estimatedSize');
        
        // 如果没有高级设置UI，直接导出
        if (!formatSelect || !scaleSelect) {
            this.simpleExport();
            return;
        }
        
        // 重置为默认值
        formatSelect.value = 'png';
        scaleSelect.value = '1';
        if (qualityInput) qualityInput.value = '90';
        if (qualityValue) qualityValue.textContent = '90%';
        if (qualityGroup) qualityGroup.style.display = 'none';
        
        // 生成预览
        const updatePreview = () => {
            try {
                const format = formatSelect.value;
                const scale = Math.min(parseFloat(scaleSelect.value), 1);
                const quality = qualityInput ? parseInt(qualityInput.value) / 100 : 0.90;
                const dataURL = this.canvasManager.exportToImage(format, scale, quality);
                if (previewImg) previewImg.src = dataURL;
                
                // 更新预计尺寸
                const actualScale = parseFloat(scaleSelect.value);
                const width = Math.round(this.canvasManager.canvas.width * actualScale);
                const height = Math.round(this.canvasManager.canvas.height * actualScale);
                if (sizeInfo) sizeInfo.textContent = `${width} × ${height} px`;
            } catch (error) {
                console.error('Preview error:', error);
            }
        };
        
        // 初始生成预览
        setTimeout(updatePreview, 100);
        
        // 格式变化时显示/隐藏质量选项
        formatSelect.onchange = () => {
            if (qualityGroup) {
                qualityGroup.style.display = formatSelect.value === 'jpeg' ? 'block' : 'none';
            }
            updatePreview();
        };
        
        // 尺寸变化时更新预览
        scaleSelect.onchange = updatePreview;
        
        // 质量变化时更新
        if (qualityInput) {
            qualityInput.oninput = () => {
                if (qualityValue) qualityValue.textContent = qualityInput.value + '%';
                updatePreview();
            };
        }
        
        // 绑定下载按钮
        const confirmBtn = document.getElementById('confirmExport');
        if (confirmBtn) {
            confirmBtn.onclick = () => {
                const format = formatSelect.value;
                const scale = parseFloat(scaleSelect.value);
                const quality = qualityInput ? parseInt(qualityInput.value) / 100 : 0.90;
                this.simpleExport(format, scale, quality);
                modal.style.display = 'none';
            };
        }
        
        // 绑定关闭事件
        const closeBtn = document.getElementById('closeModal');
        if (closeBtn) closeBtn.onclick = () => modal.style.display = 'none';
        const cancelBtn = document.getElementById('cancelExport');
        if (cancelBtn) cancelBtn.onclick = () => modal.style.display = 'none';
        modal.onclick = (e) => e.target === modal && (modal.style.display = 'none');
        
        modal.style.display = 'flex';
    }

    /**
     * 简单导出（直接下载PNG
     */
    simpleExport(format = 'png', scale = 1, quality = 0.92) {
        const ext = format === 'jpeg' ? '.jpg' : '.png';
        try {
            const dataURL = this.canvasManager.exportToImage(format, scale, quality);
            const link = document.createElement('a');
            link.href = dataURL;
            link.download = `海报_${new Date().getTime()}${ext}`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            Utils.showToast('导出成功');
        } catch (error) {
            console.error('Export error:', error);
            Utils.showToast('导出失败，请重试');
        }
    }

    /**
     * 获取元素类型名称
     */
    getElementTypeName(type) {
        const names = {
            [ElementType.TEXT]: '文本',
            [ElementType.RECT]: '矩形',
            [ElementType.CIRCLE]: '圆形',
            [ElementType.LINE]: '线条',
            [ElementType.IMAGE]: '图片'
        };
        return names[type] || '元素';
    }

    /**
     * 更新元素计数显示
     */
    updateElementCount() {
        const count = this.elementManager.elements.length;
        document.getElementById('elementCount').textContent = `${count} 个元素`;
    }

    /**
     * 绑定图层面板事件
     */
    bindLayerPanelEvents() {
        // 面板标签切换
        document.querySelectorAll('.panel-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.panel-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.panel-tab-content').forEach(c => c.classList.remove('active'));
                
                tab.classList.add('active');
                document.getElementById(tab.dataset.tab + 'Tab').classList.add('active');
            });
        });

        // 图层操作按钮
        document.getElementById('layerUpBtn').addEventListener('click', () => this.moveLayerUp());
        document.getElementById('layerDownBtn').addEventListener('click', () => this.moveLayerDown());
        document.getElementById('layerDuplicateBtn').addEventListener('click', () => this.duplicateLayer());
        document.getElementById('layerDeleteBtn').addEventListener('click', () => this.deleteSelectedLayers());
    }

    /**
     * 渲染图层列表
     */
    renderLayers() {
        const layersList = document.getElementById('layersList');
        const elements = this.elementManager.getAll().reverse(); // 反转顺序，顶层在上

        if (elements.length === 0) {
            layersList.innerHTML = `
                <div class="empty-layers">
                    <svg viewBox="0 0 24 24" width="32" height="32">
                        <path fill="currentColor" d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z"/>
                    </svg>
                    <p>暂无图层</p>
                </div>
            `;
            return;
        }

        layersList.innerHTML = elements.map(element => {
            const isSelected = this.elementManager.selectedIds.includes(element.id);
            const visibilityIcon = element.visible ? 
                '<path fill="currentColor" d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>' :
                '<path fill="currentColor" d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/>';
            
            const lockIcon = element.locked ?
                '<path fill="currentColor" d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>' :
                '<path fill="currentColor" d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6zm9 14H6V10h12v10zm-6-3c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/>';

            return `
                <div class="layer-item ${isSelected ? 'selected' : ''} ${element.locked ? 'locked' : ''}" 
                     data-id="${element.id}"
                     draggable="true">
                    <button class="layer-visibility-btn" data-id="${element.id}" title="${element.visible ? '隐藏图层' : '显示图层'}">
                        <svg viewBox="0 0 24 24" width="16" height="16">${visibilityIcon}</svg>
                    </button>
                    <button class="layer-lock-btn" data-id="${element.id}" title="${element.locked ? '解锁图层' : '锁定图层'}">
                        <svg viewBox="0 0 24 24" width="16" height="16">${lockIcon}</svg>
                    </button>
                    <span class="layer-icon">${this.getLayerIcon(element.type)}</span>
                    <span class="layer-name" data-id="${element.id}">${element.name}</span>
                </div>
            `;
        }).join('');

        // 绑定图层项事件
        this.bindLayerItemEvents();
    }

    /**
     * 获取图层类型图标
     */
    getLayerIcon(type) {
        const icons = {
            [ElementType.TEXT]: 'T',
            [ElementType.RECT]: '□',
            [ElementType.CIRCLE]: '○',
            [ElementType.LINE]: '/',
            [ElementType.IMAGE]: '🖼'
        };
        return icons[type] || '?';
    }

    /**
     * 绑定图层项事件
     */
    bindLayerItemEvents() {
        const layerItems = document.querySelectorAll('.layer-item');
        
        layerItems.forEach(item => {
            const id = item.dataset.id;

            // 点击选中
            item.addEventListener('click', (e) => {
                if (e.target.closest('.layer-visibility-btn') || 
                    e.target.closest('.layer-lock-btn') ||
                    e.target.closest('.layer-name')) {
                    return;
                }
                
                const multiSelect = e.ctrlKey || e.metaKey;
                this.selectLayer(id, multiSelect);
            });

            // 显示/隐藏切换
            item.querySelector('.layer-visibility-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleVisibility(id);
            });

            // 锁定/解锁切换
            item.querySelector('.layer-lock-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleLocked(id);
            });

            // 双击重命名
            item.querySelector('.layer-name').addEventListener('dblclick', (e) => {
                e.stopPropagation();
                this.startRename(id, e.target);
            });

            // 拖拽开始
            item.addEventListener('dragstart', (e) => {
                this.draggedLayerId = id;
                item.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
            });

            // 拖拽结束
            item.addEventListener('dragend', () => {
                this.draggedLayerId = null;
                item.classList.remove('dragging');
                document.querySelectorAll('.layer-item').forEach(i => {
                    i.classList.remove('drop-before', 'drop-after');
                });
            });

            // 拖拽经过
            item.addEventListener('dragover', (e) => {
                e.preventDefault();
                if (this.draggedLayerId && this.draggedLayerId !== id) {
                    const rect = item.getBoundingClientRect();
                    const midY = rect.top + rect.height / 2;
                    
                    item.classList.remove('drop-before', 'drop-after');
                    if (e.clientY < midY) {
                        item.classList.add('drop-before');
                    } else {
                        item.classList.add('drop-after');
                    }
                }
            });

            // 放置
            item.addEventListener('drop', (e) => {
                e.preventDefault();
                if (this.draggedLayerId && this.draggedLayerId !== id) {
                    const rect = item.getBoundingClientRect();
                    const midY = rect.top + rect.height / 2;
                    // 注意：图层列表是反向显示的（顶层在上），所以视觉位置需要反转
                    // 视觉上拖到目标上方(before) = 实际zIndex比目标更大（放在更上层）
                    const visualPosition = e.clientY < midY ? 'before' : 'after';
                    const actualPosition = visualPosition === 'before' ? 'after' : 'before';
                    
                    this.elementManager.moveLayer(this.draggedLayerId, id, actualPosition);
                    this.historyManager.add(this.elementManager.elements, this.elementManager.selectedId);
                    this.canvasManager.setElements(this.elementManager.elements, this.elementManager.selectedId);
                    this.renderLayers();
                    Utils.showToast('图层已移动');
                }
            });
        });
    }

    /**
     * 选中图层
     */
    selectLayer(id, multiSelect = false) {
        const element = this.elementManager.get(id);
        if (element && element.locked) {
            Utils.showToast('图层已锁定');
            return;
        }

        this.elementManager.setSelected(id, multiSelect);
        this.canvasManager.setElements(
            this.elementManager.elements,
            this.elementManager.selectedId
        );
        
        // 触发选中变化事件
        const event = new CustomEvent('layer:selected', { 
            detail: { elementId: this.elementManager.selectedId } 
        });
        document.dispatchEvent(event);
        
        this.renderLayers();
        this.updateSelectionInfo();
    }

    /**
     * 切换图层可见性
     */
    toggleVisibility(id) {
        this.elementManager.toggleVisibility(id);
        this.historyManager.add(this.elementManager.elements, this.elementManager.selectedId);
        this.canvasManager.render();
        this.renderLayers();
    }

    /**
     * 切换图层锁定状态
     */
    toggleLocked(id) {
        this.elementManager.toggleLocked(id);
        this.renderLayers();
        Utils.showToast(this.elementManager.get(id).locked ? '图层已锁定' : '图层已解锁');
    }

    /**
     * 开始重命名
     */
    startRename(id, element) {
        const currentName = this.elementManager.get(id).name;
        const input = document.createElement('input');
        input.type = 'text';
        input.value = currentName;
        input.className = 'layer-rename-input';
        
        input.addEventListener('blur', () => {
            this.finishRename(id, input.value);
        });
        
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                input.blur();
            } else if (e.key === 'Escape') {
                input.value = currentName;
                input.blur();
            }
        });

        element.textContent = '';
        element.appendChild(input);
        input.focus();
        input.select();
    }

    /**
     * 完成重命名
     */
    finishRename(id, newName) {
        if (newName && newName.trim()) {
            this.elementManager.rename(id, newName.trim());
            this.historyManager.add(this.elementManager.elements, this.elementManager.selectedId);
        }
        this.renderLayers();
    }

    /**
     * 上移一层
     */
    moveLayerUp() {
        const selected = this.elementManager.getSelected();
        if (!selected) {
            Utils.showToast('请先选择图层');
            return;
        }
        
        this.elementManager.moveUp(selected.id);
        this.historyManager.add(this.elementManager.elements, this.elementManager.selectedId);
        this.canvasManager.setElements(this.elementManager.elements, this.elementManager.selectedId);
        this.renderLayers();
    }

    /**
     * 下移一层
     */
    moveLayerDown() {
        const selected = this.elementManager.getSelected();
        if (!selected) {
            Utils.showToast('请先选择图层');
            return;
        }
        
        this.elementManager.moveDown(selected.id);
        this.historyManager.add(this.elementManager.elements, this.elementManager.selectedId);
        this.canvasManager.setElements(this.elementManager.elements, this.elementManager.selectedId);
        this.renderLayers();
    }

    /**
     * 复制图层
     */
    duplicateLayer() {
        const selected = this.elementManager.getSelected();
        if (!selected) {
            Utils.showToast('请先选择图层');
            return;
        }

        const copy = Utils.deepClone(selected);
        copy.id = Utils.generateId();
        copy.x += 20;
        copy.y += 20;
        copy.zIndex = this.elementManager.getMaxZIndex() + 1;
        copy.name = selected.name + ' 副本';

        this.elementManager.elements.push(copy);
        this.elementManager.setSelected(copy.id);
        this.canvasManager.setElements(this.elementManager.elements, copy.id);
        this.historyManager.add(this.elementManager.elements, copy.id);
        this.renderLayers();
        Utils.showToast('图层已复制');
    }

    /**
     * 删除选中图层
     */
    deleteSelectedLayers() {
        const selectedIds = [...this.elementManager.selectedIds];
        if (selectedIds.length === 0) {
            Utils.showToast('请先选择图层');
            return;
        }

        if (!confirm(`确定要删除 ${selectedIds.length} 个图层吗？`)) {
            return;
        }

        selectedIds.forEach(id => {
            this.elementManager.remove(id);
        });

        this.elementManager.deselectAll();
        this.canvasManager.setElements(this.elementManager.elements, null);
        this.historyManager.add(this.elementManager.elements, null);
        
        // 触发选中变化事件
        const event = new CustomEvent('layer:selected', { detail: { elementId: null } });
        document.dispatchEvent(event);
        
        this.renderLayers();
        this.updateSelectionInfo();
        Utils.showToast('图层已删除');
    }

    /**
     * 更新选中信息显示
     */
    updateSelectionInfo() {
        const count = this.elementManager.selectedIds.length;
        const info = document.getElementById('selectionInfo');
        if (count === 0) {
            info.textContent = '';
        } else if (count === 1) {
            const element = this.elementManager.getSelected();
            info.textContent = `选中: ${element.name}`;
        } else {
            info.textContent = `选中: ${count} 个元素`;
        }
    }
}
