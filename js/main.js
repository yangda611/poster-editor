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
        this.layersPanel = null;
        this.keyboardManager = null;
        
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
        
        // 初始化图层面板
        this.layersPanel = new LayersPanel(
            this.elementManager,
            this.canvasManager,
            this.historyManager
        );
        
        // 初始化键盘管理器
        this.keyboardManager = new KeyboardManager(
            this.elementManager,
            this.canvasManager,
            this.historyManager,
            this.toolbarManager
        );
        
        // 设置回调函数
        this.setupCallbacks();
        
        // 添加初始历史记录
        this.historyManager.add([], null);
        
        // 更新UI
        this.updateUI();
        
        console.log('Poster Editor initialized successfully');
    }

    /**
     * 设置模块间的回调函数
     */
    setupCallbacks() {
        // 画布选中变化回调
        this.canvasManager.onSelectionChange = (selectedIds) => {
            this.elementManager.selectedIds = new Set(selectedIds);
            const selected = this.elementManager.getSelected();
            // 属性面板只显示第一个选中的元素
            this.propertiesPanel.setElement(selected.length > 0 ? selected[0] : null);
            // 更新图层面板
            if (this.layersPanel) {
                this.layersPanel.refresh();
            }
            this.updateUI();
        };

        // 画布元素变化回调（拖拽、缩放、旋转结束）
        this.canvasManager.onElementsChange = (elements, selectedIds) => {
            this.elementManager.elements = elements;
            this.elementManager.selectedIds = new Set(selectedIds);
            this.historyManager.add(elements, selectedIds);
            const selected = this.elementManager.getSelected();
            this.propertiesPanel.setElement(selected.length > 0 ? selected[0] : null);
            // 更新图层面板
            if (this.layersPanel) {
                this.layersPanel.refresh();
            }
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
        const selected = this.elementManager.getSelected();
        if (selected.length === 0) return;

        // 更新所有选中元素的属性
        selected.forEach(element => {
            this.elementManager.update(element.id, { [property]: value });
        });

        // 重新渲染画布
        this.canvasManager.render();
        this.canvasManager.updateSelectionBox();

        // 添加到历史记录
        this.historyManager.add(
            this.elementManager.elements,
            this.elementManager.selectedIds
        );

        // 更新元素计数
        this.toolbarManager.updateElementCount();
    }

    /**
     * 处理属性面板操作
     */
    handlePropertyAction(action) {
        const selected = this.elementManager.getSelected();
        if (selected.length === 0 && action !== 'delete') return;

        switch (action) {
            case 'bringToFront':
                selected.forEach(el => this.elementManager.bringToFront(el.id));
                Utils.showToast('已置于顶层');
                break;

            case 'sendToBack':
                selected.forEach(el => this.elementManager.sendToBack(el.id));
                Utils.showToast('已置于底层');
                break;

            case 'delete':
                if (confirm('确定要删除选中的元素吗？')) {
                    const ids = selected.map(el => el.id);
                    this.elementManager.removeMany(ids);
                    this.canvasManager.selectedIds.clear();
                    this.canvasManager.setElements(
                        this.elementManager.elements,
                        null
                    );
                    this.propertiesPanel.setElement(null);
                    this.historyManager.add(this.elementManager.elements, null);
                    Utils.showToast('元素已删除');
                }
                break;

            case 'duplicate':
                const newIds = new Set();
                selected.forEach(el => {
                    const copy = this.elementManager.duplicate(el.id);
                    if (copy) {
                        newIds.add(copy.id);
                    }
                });
                if (newIds.size > 0) {
                    this.canvasManager.setElements(
                        this.elementManager.elements,
                        newIds
                    );
                    this.historyManager.add(this.elementManager.elements, newIds);
                    Utils.showToast(`已复制 ${newIds.size} 个元素`);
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
