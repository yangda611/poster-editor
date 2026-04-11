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
        this.canvasManager.onSelectionChange = (elementId) => {
            this.elementManager.selectedId = elementId;
            this.elementManager.selectedIds = this.canvasManager.selectedIds.slice();
            const element = this.elementManager.getSelected();
            this.propertiesPanel.setElement(element);
            this.toolbarManager.renderLayers();
            this.toolbarManager.updateSelectionInfo();
            this.updateUI();
        };

        // 监听图层选中事件
        document.addEventListener('layer:selected', (e) => {
            this.elementManager.setSelected(e.detail.elementId, e.detail.multiSelect);
            this.canvasManager.selectedId = this.elementManager.selectedId;
            this.canvasManager.selectedIds = this.elementManager.selectedIds.slice();
            
            const element = this.elementManager.getSelected();
            this.propertiesPanel.setElement(element);
            this.canvasManager.updateSelectionBox();
            this.canvasManager.render();
        });

        // 画布元素变化回调（拖拽、缩放、旋转结束）
        this.canvasManager.onElementsChange = (elements, selectedId) => {
            this.elementManager.elements = elements;
            this.elementManager.setSelected(selectedId);
            this.historyManager.add(elements, selectedId);
            this.propertiesPanel.setElement(this.elementManager.getSelected());
            this.toolbarManager.renderLayers();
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

        // 组合快捷键事件
        document.addEventListener('editor:group', () => this.groupElements());
        document.addEventListener('editor:ungroup', () => this.ungroupElements());
        document.addEventListener('editor:undo', () => this.undo());
        document.addEventListener('editor:redo', () => this.redo());

        // 绑定画布控制按钮
        this.bindCanvasControls();
    }

    /**
     * 绑定画布控制按钮
     */
    bindCanvasControls() {
        // 缩放按钮
        const zoomInBtn = document.getElementById('zoomInBtn');
        const zoomOutBtn = document.getElementById('zoomOutBtn');
        const zoomResetBtn = document.getElementById('zoomResetBtn');
        const gridToggleBtn = document.getElementById('gridToggleBtn');
        const snapToggleBtn = document.getElementById('snapToggleBtn');
        const groupBtn = document.getElementById('groupBtn');
        const ungroupBtn = document.getElementById('ungroupBtn');

        if (zoomInBtn) zoomInBtn.addEventListener('click', () => {
            this.canvasManager.setZoom(this.canvasManager.zoom + 0.1);
        });

        if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => {
            this.canvasManager.setZoom(this.canvasManager.zoom - 0.1);
        });

        if (zoomResetBtn) zoomResetBtn.addEventListener('click', () => {
            this.canvasManager.resetView();
        });

        // 网格开关
        if (gridToggleBtn) gridToggleBtn.addEventListener('click', () => {
            const enabled = this.canvasManager.toggleGrid();
            gridToggleBtn.classList.toggle('active', enabled);
            Utils.showToast(enabled ? '网格已开启' : '网格已关闭');
        });

        // 吸附开关
        if (snapToggleBtn) snapToggleBtn.addEventListener('click', () => {
            this.canvasManager.snapEnabled = !this.canvasManager.snapEnabled;
            snapToggleBtn.classList.toggle('active', this.canvasManager.snapEnabled);
            Utils.showToast(this.canvasManager.snapEnabled ? '吸附已开启' : '吸附已关闭');
        });

        // 组合/取消组合按钮
        if (groupBtn) groupBtn.addEventListener('click', () => this.groupElements());
        if (ungroupBtn) ungroupBtn.addEventListener('click', () => this.ungroupElements());
    }

    /**
     * 组合选中的元素
     */
    groupElements() {
        if (this.elementManager.groupSelected()) {
            this.canvasManager.elements = this.elementManager.elements;
            this.canvasManager.selectedId = this.elementManager.selectedId;
            this.canvasManager.selectedIds = this.elementManager.selectedIds.slice();
            this.canvasManager.render();
            this.canvasManager.updateSelectionBox();
            this.historyManager.add(this.elementManager.elements, this.elementManager.selectedId);
            this.toolbarManager.renderLayers();
            this.propertiesPanel.setElement(this.elementManager.getSelected());
            Utils.showToast('组合成功');
        } else {
            Utils.showToast('请至少选择2个元素进行组合');
        }
    }

    /**
     * 取消组合选中的元素
     */
    ungroupElements() {
        if (this.elementManager.ungroupSelected()) {
            this.canvasManager.elements = this.elementManager.elements;
            this.canvasManager.selectedId = this.elementManager.selectedId;
            this.canvasManager.selectedIds = this.elementManager.selectedIds.slice();
            this.canvasManager.render();
            this.canvasManager.updateSelectionBox();
            this.historyManager.add(this.elementManager.elements, this.elementManager.selectedId);
            this.toolbarManager.renderLayers();
            this.propertiesPanel.setElement(null);
            Utils.showToast('取消组合成功');
        } else {
            Utils.showToast('请选择一个组合进行取消');
        }
    }

    /**
     * 撤销
     */
    undo() {
        const state = this.historyManager.undo();
        if (state) {
            this.applyHistoryState(state);
        }
    }

    /**
     * 重做
     */
    redo() {
        const state = this.historyManager.redo();
        if (state) {
            this.applyHistoryState(state);
        }
    }

    /**
     * 应用历史状态
     */
    applyHistoryState(state) {
        this.elementManager.elements = state.elements;
        this.elementManager.setSelected(state.selectedId);
        this.canvasManager.setElements(state.elements, state.selectedId);
        this.canvasManager.selectedIds = this.elementManager.selectedIds.slice();
        this.propertiesPanel.setElement(this.elementManager.getSelected());
        this.toolbarManager.renderLayers();
        this.updateUI();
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
