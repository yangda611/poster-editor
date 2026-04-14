/**
 * 海报编辑器 - 主程序入口
 * 整合所有模块，初始化应用
 */

class PosterEditor {
    constructor() {
        this.elementManager = new ElementManager();
        this.historyManager = new HistoryManager(50);
        this.canvasManager = null;
        this.propertiesPanel = null;
        this.presetsManager = null;
        
        this.debouncedUpdate = Utils.debounce(this.updateElementFromPanel.bind(this), 100);
        
        this.init();
    }

    async init() {
        try {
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
        this.canvasManager = new CanvasManager('editorCanvas', 'canvasContainer');
        this.propertiesPanel = new PropertiesPanel(this.elementManager);
        
        this.toolbarManager = new ToolbarManager(
            this.elementManager,
            this.canvasManager,
            this.historyManager
        );
        
        this.presetsManager = new PresetsManager(
            this.canvasManager,
            this.elementManager,
            this.historyManager
        );
        
        this.setupCallbacks();
        this.historyManager.add([], null);
        this.updateUI();
        
        console.log('Poster Editor initialized successfully');
    }

    setupCallbacks() {
        this.canvasManager.onSelectionChange = (elementId) => {
            this.elementManager.setSelected(elementId);
            const element = this.elementManager.getSelected();
            this.propertiesPanel.setElement(element);
            this.updateUI();
        };

        this.canvasManager.onElementsChange = (elements, selectedId) => {
            this.elementManager.elements = elements;
            this.elementManager.setSelected(selectedId);
            this.historyManager.add(elements, selectedId);
            this.propertiesPanel.setElement(this.elementManager.getSelected());
            this.updateUI();
        };

        this.propertiesPanel.onPropertyChange = (property, value) => {
            this.debouncedUpdate(property, value);
        };

        this.propertiesPanel.onAction = (action) => {
            this.handlePropertyAction(action);
        };
    }

    updateElementFromPanel(property, value) {
        const element = this.elementManager.getSelected();
        if (!element) return;

        this.elementManager.update(element.id, { [property]: value });
        this.canvasManager.render();
        this.canvasManager.updateSelectionBox();
        this.historyManager.add(
            this.elementManager.elements,
            this.elementManager.selectedId
        );
        this.toolbarManager.updateElementCount();
    }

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

    updateUI() {
        const count = this.elementManager.elements.length;
        document.getElementById('elementCount').textContent = `${count} 个元素`;
        this.historyManager.updateToolbarState();
    }
}

let editor = null;

document.addEventListener('DOMContentLoaded', () => {
    editor = new PosterEditor();
});

window.PosterEditor = PosterEditor;
