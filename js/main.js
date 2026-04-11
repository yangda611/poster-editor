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
        this.toolbarManager = null;
        this.layersPanel = null;
        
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
        
        this.layersPanel = new LayersPanel(
            this.elementManager,
            this.canvasManager,
            this.historyManager
        );
        
        this.setupCallbacks();
        
        this.historyManager.add([], null);
        
        this.updateUI();
        
        this.layersPanel.render();
        
        console.log('Poster Editor initialized successfully');
    }

    setupCallbacks() {
        this.canvasManager.onSelectionChange = (elementId, selectedIds) => {
            this.elementManager.setSelected(elementId);
            this.elementManager.selectedIds = new Set(selectedIds || []);
            
            const element = this.elementManager.getSelected();
            this.propertiesPanel.setElement(element);
            
            this.layersPanel.selectedIds = new Set(selectedIds || []);
            this.layersPanel.render();
            
            this.updateUI();
            
            document.dispatchEvent(new CustomEvent('selection:changed', {
                detail: { selectedId: elementId, selectedIds: selectedIds || [] }
            }));
        };

        this.canvasManager.onElementsChange = (elements, selectedId) => {
            this.elementManager.elements = elements;
            this.elementManager.setSelected(selectedId);
            this.historyManager.add(elements, selectedId);
            this.propertiesPanel.setElement(this.elementManager.getSelected());
            this.layersPanel.render();
            this.updateUI();
        };

        this.canvasManager.onZoomChange = (zoom) => {
            this.updateZoomUI(zoom);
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
        this.layersPanel.render();
    }

    handlePropertyAction(action) {
        const element = this.elementManager.getSelected();
        
        switch (action) {
            case 'bringToFront':
                if (element) {
                    this.elementManager.bringToFront(element.id);
                    this.canvasManager.render();
                    this.historyManager.add(this.elementManager.elements, element.id);
                    Utils.showToast('已置于顶层');
                }
                break;
                
            case 'sendToBack':
                if (element) {
                    this.elementManager.sendToBack(element.id);
                    this.canvasManager.render();
                    this.historyManager.add(this.elementManager.elements, element.id);
                    Utils.showToast('已置于底层');
                }
                break;
                
            case 'delete':
                if (element && confirm('确定要删除这个元素吗？')) {
                    this.elementManager.remove(element.id);
                    this.canvasManager.setElements(this.elementManager.elements, null);
                    this.propertiesPanel.setElement(null);
                    this.historyManager.add(this.elementManager.elements, null);
                    this.layersPanel.render();
                    Utils.showToast('元素已删除');
                }
                break;
                
            case 'group':
                this.toolbarManager.groupElements();
                this.layersPanel.render();
                break;
                
            case 'ungroup':
                this.toolbarManager.ungroupElements();
                this.layersPanel.render();
                break;
        }
        
        this.canvasManager.render();
        this.canvasManager.updateSelectionBox();
        this.updateUI();
    }

    updateUI() {
        const count = this.elementManager.elements.length;
        const elementCount = document.getElementById('elementCount');
        if (elementCount) {
            elementCount.textContent = `${count} 个元素`;
        }
        
        this.historyManager.updateToolbarState();
        
        this.updateGroupButtonState();
    }

    updateZoomUI(zoom) {
        const zoomDisplay = document.getElementById('zoomDisplay');
        if (zoomDisplay) {
            zoomDisplay.textContent = Math.round(zoom * 100) + '%';
        }
    }

    updateGroupButtonState() {
        const groupBtn = document.getElementById('groupBtn');
        const ungroupBtn = document.getElementById('ungroupBtn');
        
        const selectedCount = this.canvasManager.selectedIds.size || (this.elementManager.selectedId ? 1 : 0);
        const selected = this.elementManager.getSelected();
        
        if (groupBtn) {
            groupBtn.disabled = selectedCount < 2;
        }
        
        if (ungroupBtn) {
            ungroupBtn.disabled = !selected || selected.type !== ElementType.GROUP;
        }
    }
}

let editor = null;

document.addEventListener('DOMContentLoaded', () => {
    editor = new PosterEditor();
});

window.PosterEditor = PosterEditor;
