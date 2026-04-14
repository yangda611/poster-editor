/**
 * 预设管理模块
 * 处理尺寸预设和样式预设
 */

class PresetsManager {
    constructor(canvasManager, elementManager, historyManager) {
        this.canvasManager = canvasManager;
        this.elementManager = elementManager;
        this.historyManager = historyManager;
        
        this.currentSizePreset = '1:1';
        this.currentStylePreset = 'light';
        
        this.init();
    }

    init() {
        this.bindSizePresetEvents();
        this.bindStylePresetEvents();
        this.bindCustomSizeEvents();
    }

    bindSizePresetEvents() {
        const sizeButtons = document.querySelectorAll('.size-preset-btn');
        
        sizeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const width = parseInt(btn.dataset.width);
                const height = parseInt(btn.dataset.height);
                const ratio = btn.dataset.ratio;
                
                this.applySizePreset(width, height, ratio, btn);
            });
        });
    }

    bindStylePresetEvents() {
        const styleButtons = document.querySelectorAll('.style-preset-btn');
        
        styleButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const style = btn.dataset.style;
                this.applyStylePreset(style, btn);
            });
        });
    }

    bindCustomSizeEvents() {
        const applyBtn = document.getElementById('applySize');
        const widthInput = document.getElementById('canvasWidth');
        const heightInput = document.getElementById('canvasHeight');
        
        applyBtn.addEventListener('click', () => {
            const width = parseInt(widthInput.value) || 600;
            const height = parseInt(heightInput.value) || 600;
            
            const clampedWidth = Math.max(100, Math.min(2000, width));
            const clampedHeight = Math.max(100, Math.min(2000, height));
            
            this.applyCustomSize(clampedWidth, clampedHeight);
        });
        
        widthInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                applyBtn.click();
            }
        });
        
        heightInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                applyBtn.click();
            }
        });
    }

    applySizePreset(width, height, ratio, btn) {
        document.querySelectorAll('.size-preset-btn').forEach(b => {
            b.classList.remove('active');
        });
        btn.classList.add('active');
        
        this.canvasManager.setCanvasSize(width, height);
        this.currentSizePreset = ratio;
        
        this.historyManager.add(
            this.elementManager.elements,
            this.elementManager.selectedId
        );
        
        Utils.showToast(`已切换为 ${ratio} 比例 (${width}×${height})`);
    }

    applyCustomSize(width, height) {
        document.querySelectorAll('.size-preset-btn').forEach(b => {
            b.classList.remove('active');
        });
        
        this.canvasManager.setCanvasSize(width, height);
        this.currentSizePreset = 'custom';
        
        this.historyManager.add(
            this.elementManager.elements,
            this.elementManager.selectedId
        );
        
        Utils.showToast(`已应用自定义尺寸 (${width}×${height})`);
    }

    applyStylePreset(style, btn) {
        document.querySelectorAll('.style-preset-btn').forEach(b => {
            b.classList.remove('active');
        });
        btn.classList.add('active');
        
        this.canvasManager.setBackgroundStyle(style);
        this.currentStylePreset = style;
        
        Utils.showToast(`已应用${this.getStyleName(style)}样式`);
    }

    getStyleName(style) {
        const names = {
            light: '浅色',
            dark: '深色',
            gradient1: '渐变1',
            gradient2: '渐变2',
            gradient3: '渐变3',
            warm: '暖色'
        };
        return names[style] || style;
    }

    getCurrentPreset() {
        return {
            size: this.currentSizePreset,
            style: this.currentStylePreset
        };
    }
}
