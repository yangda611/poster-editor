/**
 * 工具栏模块
 * 处理顶部工具栏和左侧素材面板的交互
 */

class ToolbarManager {
    constructor(elementManager, canvasManager, historyManager) {
        this.elementManager = elementManager;
        this.canvasManager = canvasManager;
        this.historyManager = historyManager;
        
        this.init();
    }

    init() {
        this.bindToolbarEvents();
        this.bindMaterialEvents();
        this.bindUploadEvents();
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
        
        // 导出PNG
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportPNG();
        });
        
        // 组合/取消组合
        document.getElementById('groupBtn').addEventListener('click', () => {
            this.groupElements();
        });
        
        document.getElementById('ungroupBtn').addEventListener('click', () => {
            this.ungroupElements();
        });
        
        // 监听撤销/重做事件
        document.addEventListener('editor:undo', () => this.undo());
        document.addEventListener('editor:redo', () => this.redo());
        document.addEventListener('editor:group', () => this.groupElements());
        document.addEventListener('editor:ungroup', () => this.ungroupElements());

        // 绑定画布控制按钮
        this.bindCanvasControls();
    }

    /**
     * 绑定画布控制按钮事件
     */
    bindCanvasControls() {
        // 缩放控制
        document.getElementById('zoomIn')?.addEventListener('click', () => {
            this.canvasManager.zoomIn();
        });

        document.getElementById('zoomOut')?.addEventListener('click', () => {
            this.canvasManager.zoomOut();
        });

        document.getElementById('resetZoom')?.addEventListener('click', () => {
            this.canvasManager.resetZoom();
        });

        document.getElementById('fitCanvas')?.addEventListener('click', () => {
            this.canvasManager.fitCanvas();
        });

        // 标尺、网格、吸附
        document.getElementById('toggleRuler')?.addEventListener('click', () => {
            const show = this.canvasManager.toggleRuler();
            document.getElementById('toggleRuler')?.classList.toggle('active', show);
        });

        document.getElementById('toggleGrid')?.addEventListener('click', () => {
            const show = this.canvasManager.toggleGrid();
            document.getElementById('toggleGrid')?.classList.toggle('active', show);
        });

        document.getElementById('toggleSnap')?.addEventListener('click', () => {
            const show = this.canvasManager.toggleSnap();
            document.getElementById('toggleSnap')?.classList.toggle('active', show);
        });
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
                state.selectedIds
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
                state.selectedIds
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
     * 导出图片
     */
    exportPNG() {
        if (this.elementManager.elements.length === 0) {
            Utils.showToast('画布为空，无法导出');
            return;
        }
        
        try {
            // 显示预览弹窗
            const modal = document.getElementById('exportModal');
            const preview = document.getElementById('exportPreview');
            
            // 默认设置
            let currentFormat = 'png';
            let currentWidth = this.canvasManager.canvas.width;
            let currentHeight = this.canvasManager.canvas.height;
            let currentQuality = 1;
            let currentBgColor = null;
            
            // 更新预览
            const updatePreview = () => {
                const dataURL = this.canvasManager.exportToImage({
                    format: currentFormat,
                    width: currentWidth,
                    height: currentHeight,
                    quality: currentQuality,
                    backgroundColor: currentBgColor
                });
                preview.src = dataURL;
            };
            
            // 初始预览
            updatePreview();
            
            // 格式选择
            const formatBtns = modal.querySelectorAll('.format-btn');
            formatBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    formatBtns.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    currentFormat = btn.dataset.format;
                    
                    // 显示/隐藏JPG选项
                    const jpgOptions = document.getElementById('jpgOptions');
                    jpgOptions.style.display = currentFormat === 'jpeg' ? 'block' : 'none';
                    
                    if (currentFormat === 'jpeg') {
                        currentBgColor = document.getElementById('jpgBackground').value;
                    } else {
                        currentBgColor = null;
                    }
                    
                    updatePreview();
                });
            });
            
            // 尺寸设置
            const widthInput = document.getElementById('exportWidth');
            const heightInput = document.getElementById('exportHeight');
            
            widthInput.value = currentWidth;
            heightInput.value = currentHeight;
            
            widthInput.addEventListener('input', () => {
                currentWidth = parseInt(widthInput.value) || currentWidth;
                updatePreview();
            });
            
            heightInput.addEventListener('input', () => {
                currentHeight = parseInt(heightInput.value) || currentHeight;
                updatePreview();
            });
            
            // 清晰度设置
            const qualityInput = document.getElementById('exportQuality');
            const qualityValue = document.getElementById('qualityValue');
            
            qualityInput.addEventListener('input', () => {
                currentQuality = parseInt(qualityInput.value) / 100;
                qualityValue.textContent = qualityInput.value + '%';
                updatePreview();
            });
            
            // 背景色设置（JPG）
            const bgColorInput = document.getElementById('jpgBackground');
            const bgColorText = document.getElementById('jpgBackgroundText');
            
            bgColorInput.addEventListener('input', () => {
                currentBgColor = bgColorInput.value;
                bgColorText.value = currentBgColor;
                updatePreview();
            });
            
            bgColorText.addEventListener('input', () => {
                if (/^#[0-9A-Fa-f]{6}$/.test(bgColorText.value)) {
                    currentBgColor = bgColorText.value;
                    bgColorInput.value = currentBgColor;
                    updatePreview();
                }
            });
            
            modal.style.display = 'flex';
            
            // 绑定关闭事件
            document.getElementById('closeModal').onclick = () => {
                modal.style.display = 'none';
            };
            
            document.getElementById('cancelExport').onclick = () => {
                modal.style.display = 'none';
            };
            
            // 确认导出
            document.getElementById('confirmExport').onclick = () => {
                const dataURL = this.canvasManager.exportToImage({
                    format: currentFormat,
                    width: currentWidth,
                    height: currentHeight,
                    quality: currentQuality,
                    backgroundColor: currentBgColor
                });
                
                const link = document.createElement('a');
                link.href = dataURL;
                link.download = `海报_${new Date().getTime()}.${currentFormat === 'jpeg' ? 'jpg' : 'png'}`;
                link.click();
                
                modal.style.display = 'none';
                Utils.showToast('导出成功');
            };
            
            // 点击背景关闭
            modal.onclick = (e) => {
                if (e.target === modal) {
                    modal.style.display = 'none';
                }
            };
            
        } catch (error) {
            console.error('Export error:', error);
            Utils.showToast('导出失败，请重试');
        }
    }

    /**
     * 组合选中的元素
     */
    groupElements() {
        const selectedIds = Array.from(this.canvasManager.selectedIds);
        
        if (selectedIds.length < 2) {
            Utils.showToast('请至少选择两个元素进行组合');
            return;
        }
        
        // 获取选中的元素
        const selectedElements = this.elementManager.elements.filter(el => 
            selectedIds.includes(el.id)
        );
        
        // 创建组合
        const group = ElementFactory.createGroup(selectedElements);
        
        // 从元素列表中移除原元素
        this.elementManager.elements = this.elementManager.elements.filter(el => 
            !selectedIds.includes(el.id)
        );
        
        // 添加组合
        this.elementManager.add(group);
        
        // 更新画布
        this.canvasManager.setElements(
            this.elementManager.elements,
            group.id
        );
        
        // 添加到历史记录
        this.historyManager.add(this.elementManager.elements, group.id);
        
        Utils.showToast('已组合 ' + selectedElements.length + ' 个元素');
    }
    
    /**
     * 取消组合
     */
    ungroupElements() {
        const selectedIds = Array.from(this.canvasManager.selectedIds);
        
        if (selectedIds.length === 0) {
            Utils.showToast('请先选择要取消组合的元素');
            return;
        }
        
        let ungroupedCount = 0;
        const newSelectedIds = new Set();
        
        selectedIds.forEach(id => {
            const element = this.elementManager.getById(id);
            if (element && element.type === ElementType.GROUP) {
                // 从元素列表中移除组合
                this.elementManager.elements = this.elementManager.elements.filter(el => el.id !== id);
                
                // 添加子元素
                if (element.children) {
                    element.children.forEach(child => {
                        // 调整子元素位置为绝对位置
                        const childCopy = { ...child };
                        childCopy.id = Utils.generateId();
                        childCopy.zIndex = this.elementManager.getMaxZIndex() + 1;
                        this.elementManager.elements.push(childCopy);
                        newSelectedIds.add(childCopy.id);
                        ungroupedCount++;
                    });
                }
            }
        });
        
        if (ungroupedCount === 0) {
            Utils.showToast('选中的元素不是组合');
            return;
        }
        
        // 更新画布
        this.canvasManager.setElements(
            this.elementManager.elements,
            newSelectedIds
        );
        
        // 添加到历史记录
        this.historyManager.add(this.elementManager.elements, newSelectedIds);
        
        Utils.showToast('已取消组合，分离出 ' + ungroupedCount + ' 个元素');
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
}
