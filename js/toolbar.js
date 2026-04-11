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
     * 导出PNG
     */
    exportPNG() {
        if (this.elementManager.elements.length === 0) {
            Utils.showToast('画布为空，无法导出');
            return;
        }
        
        try {
            const dataURL = this.canvasManager.exportToImage();
            
            // 显示预览弹窗
            const modal = document.getElementById('exportModal');
            const preview = document.getElementById('exportPreview');
            const downloadLink = document.getElementById('downloadLink');
            
            preview.src = dataURL;
            downloadLink.href = dataURL;
            downloadLink.download = `海报_${new Date().getTime()}.png`;
            
            modal.style.display = 'flex';
            
            // 绑定关闭事件
            document.getElementById('closeModal').onclick = () => {
                modal.style.display = 'none';
            };
            
            document.getElementById('cancelExport').onclick = () => {
                modal.style.display = 'none';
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
