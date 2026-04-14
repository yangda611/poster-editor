/**
 * 海报编辑器 - 主程序入口
 * 整合所有模块，初始化应用
 */

class PosterEditor {
    constructor() {
        // 初始化模块
        this.elementManager = new ElementManager();
        this.historyManager = new HistoryManager(50);
        this.canvasManager = null;
        this.propertiesPanel = null;
        this.toolbarManager = null;
        
        // 防抖处理的更新函数
        this.debouncedUpdate = Utils.debounce(this.updateElementFromPanel.bind(this), 100);
        
        this.init();
    }

    async init() {
        try {
            // 等待DOM加载完成
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.setup());
            } else {
                this.setup();
            }
        } catch (error) {
            console.error('Editor initialization error:', error);
            Utils.showToast('编辑器初始化失败，请刷新页面重试');
        }
    }

    setup() {
        // 初始化画布管理器
        this.canvasManager = new CanvasManager('editorCanvas', 'canvasContainer');
        
        // 初始化属性面板
        this.propertiesPanel = new PropertiesPanel(this.elementManager);
        
        // 初始化工具栏
        this.toolbarManager = new ToolbarManager(
            this.elementManager,
            this.canvasManager,
            this.historyManager
        );
        
        // 设置回调函数
        this.setupCallbacks();
        
        // 绑定预设功能事件
        this.setupPresetEvents();
        
        // 添加初始历史记录
        this.historyManager.add([], null);
        
        // 更新UI
        this.updateUI();
        
        console.log('Poster Editor initialized successfully');
    }

    /**
     * 绑定预设功能事件
     */
    setupPresetEvents() {
        // 尺寸预设按钮
        document.querySelectorAll('.size-preset').forEach(btn => {
            btn.addEventListener('click', () => {
                const width = parseInt(btn.dataset.width);
                const height = parseInt(btn.dataset.height);
                
                // 更新输入框
                document.getElementById('canvasWidth').value = width;
                document.getElementById('canvasHeight').value = height;
                
                // 应用尺寸
                this.canvasManager.setSize(width, height);
                
                // 更新按钮状态
                document.querySelectorAll('.size-preset').forEach(b => {
                    b.classList.remove('active');
                });
                btn.classList.add('active');
                
                // 添加到历史记录
                this.historyManager.add(
                    this.elementManager.elements,
                    this.elementManager.selectedId
                );
            });
        });
        
        // 应用自定义尺寸
        document.getElementById('applySize').addEventListener('click', () => {
            const width = parseInt(document.getElementById('canvasWidth').value);
            const height = parseInt(document.getElementById('canvasHeight').value);
            
            if (width >= 100 && width <= 4000 && height >= 100 && height <= 4000) {
                this.canvasManager.setSize(width, height);
                
                // 清除预设按钮状态
                document.querySelectorAll('.size-preset').forEach(b => {
                    b.classList.remove('active');
                });
                
                // 添加到历史记录
                this.historyManager.add(
                    this.elementManager.elements,
                    this.elementManager.selectedId
                );
            } else {
                Utils.showToast('尺寸范围应在 100 - 4000 像素之间');
            }
        });
        
        // 背景样式预设按钮
        document.querySelectorAll('.style-preset').forEach(btn => {
            btn.addEventListener('click', () => {
                const bgStyle = btn.dataset.bg;
                this.canvasManager.setBackgroundStyle(bgStyle);
            });
        });
    }

    /**
     * 设置模块间的回调函数
     */
    setupCallbacks() {
        // 画布选中变化回调
        this.canvasManager.onSelectionChange = (elementId) => {
            this.elementManager.setSelected(elementId);
            const element = this.elementManager.getSelected();
            this.propertiesPanel.setElement(element);
            this.updateUI();
        };

        // 画布元素变化回调（拖拽、缩放、旋转结束）
        this.canvasManager.onElementsChange = (elements, selectedId) => {
            this.elementManager.elements = elements;
            this.elementManager.setSelected(selectedId);
            this.historyManager.add(elements, selectedId);
            this.propertiesPanel.setElement(this.elementManager.getSelected());
            this.updateUI();
        };

        // 属性面板变化回调
        this.propertiesPanel.onPropertyChange = (property, value) => {
            this.debouncedUpdate(property, value);
        };

        // 属性面板操作回调
        this.propertiesPanel.onAction = (action) => {
            this.handlePropertyAction(action);
        };
    }

    /**
     * 从属性面板更新元素
     */
    updateElementFromPanel(property, value) {
        const element = this.elementManager.getSelected();
        if (!element) return;

        // 更新元素属性
        this.elementManager.update(element.id, { [property]: value });
        
        // 重新渲染画布
        this.canvasManager.render();
        this.canvasManager.updateSelectionBox();
        
        // 添加到历史记录
        this.historyManager.add(
            this.elementManager.elements,
            this.elementManager.selectedId
        );
        
        // 更新元素计数
        this.toolbarManager.updateElementCount();
    }

    /**
     * 处理属性面板操作
     */
    handlePropertyAction(action) {
        const element = this.elementManager.getSelected();
        if (!element) return;

        switch (action) {
            case 'bringToFront':
                this.elementManager.bringToFront(element.id);
                Utils.showToast('已置于顶层');
                break;
                
            case 'sendToBack':
                this.elementManager.sendToBack(element.id);
                Utils.showToast('已置于底层');
                break;
                
            case 'delete':
                if (confirm('确定要删除这个元素吗？')) {
                    this.elementManager.remove(element.id);
                    this.canvasManager.setElements(
                        this.elementManager.elements,
                        null
                    );
                    this.propertiesPanel.setElement(null);
                    this.historyManager.add(this.elementManager.elements, null);
                    Utils.showToast('元素已删除');
                }
                break;
        }
        
        this.canvasManager.render();
        this.canvasManager.updateSelectionBox();
        this.updateUI();
    }

    /**
     * 更新UI状态
     */
    updateUI() {
        // 更新元素计数
        const count = this.elementManager.elements.length;
        document.getElementById('elementCount').textContent = `${count} 个元素`;
        
        // 更新历史记录按钮状态
        this.historyManager.updateToolbarState();
    }
}

// 全局编辑器实例
let editor = null;

// 初始化编辑器
document.addEventListener('DOMContentLoaded', () => {
    editor = new PosterEditor();
});

// 暴露全局函数供HTML调用
window.PosterEditor = PosterEditor;
