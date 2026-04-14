/**
 * 预设管理模块
 * 处理尺寸预设和样式预设
 */

const StylePresets = {
    light: {
        name: '浅色',
        background: { type: 'solid', color: '#ffffff' },
        defaultTextColor: '#333333',
        defaultFillColor: '#4a90d9'
    },
    dark: {
        name: '深色',
        background: { type: 'solid', color: '#1a1a2e' },
        defaultTextColor: '#ffffff',
        defaultFillColor: '#667eea'
    },
    gradient1: {
        name: '渐变1',
        background: { 
            type: 'gradient', 
            angle: 135,
            stops: [
                { offset: 0, color: '#667eea' },
                { offset: 1, color: '#764ba2' }
            ]
        },
        defaultTextColor: '#ffffff',
        defaultFillColor: '#ffffff'
    },
    gradient2: {
        name: '渐变2',
        background: { 
            type: 'gradient', 
            angle: 135,
            stops: [
                { offset: 0, color: '#f093fb' },
                { offset: 1, color: '#f5576c' }
            ]
        },
        defaultTextColor: '#ffffff',
        defaultFillColor: '#ffffff'
    },
    gradient3: {
        name: '渐变3',
        background: { 
            type: 'gradient', 
            angle: 135,
            stops: [
                { offset: 0, color: '#4facfe' },
                { offset: 1, color: '#00f2fe' }
            ]
        },
        defaultTextColor: '#ffffff',
        defaultFillColor: '#ffffff'
    },
    warm: {
        name: '暖色',
        background: { 
            type: 'gradient', 
            angle: 135,
            stops: [
                { offset: 0, color: '#fa709a' },
                { offset: 1, color: '#fee140' }
            ]
        },
        defaultTextColor: '#ffffff',
        defaultFillColor: '#ffffff'
    }
};

const SizePresets = {
    '4:3': { width: 800, height: 600, name: '横屏' },
    '1:1': { width: 600, height: 600, name: '方形' },
    '16:9': { width: 800, height: 450, name: '宽屏' },
    '9:16': { width: 450, height: 800, name: '竖屏' },
    '4:5': { width: 480, height: 600, name: 'Instagram' },
    '3:4': { width: 450, height: 600, name: '竖版' }
};

class PresetManager {
    constructor(canvasManager, elementManager, historyManager) {
        this.canvasManager = canvasManager;
        this.elementManager = elementManager;
        this.historyManager = historyManager;
        
        this.currentStyle = 'light';
        this.currentSize = '4:3';
        this.backgroundElement = null;
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.applyStyle('light');
    }

    bindEvents() {
        const sizePresets = document.getElementById('sizePresets');
        const stylePresets = document.getElementById('stylePresets');
        
        if (sizePresets) {
            sizePresets.addEventListener('click', (e) => {
                const btn = e.target.closest('.preset-btn');
                if (btn) {
                    const ratio = btn.dataset.ratio;
                    const width = parseInt(btn.dataset.width);
                    const height = parseInt(btn.dataset.height);
                    this.applySizePreset(ratio, width, height);
                    
                    sizePresets.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                }
            });
        }
        
        if (stylePresets) {
            stylePresets.addEventListener('click', (e) => {
                const btn = e.target.closest('.style-preset-btn');
                if (btn) {
                    const style = btn.dataset.style;
                    this.applyStyle(style);
                    
                    stylePresets.querySelectorAll('.style-preset-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                }
            });
        }
    }

    applySizePreset(ratio, width, height) {
        const canvas = this.canvasManager.canvas;
        const oldWidth = canvas.width;
        const oldHeight = canvas.height;
        
        canvas.width = width;
        canvas.height = height;
        
        const scaleX = width / oldWidth;
        const scaleY = height / oldHeight;
        
        this.elementManager.elements.forEach(element => {
            if (element.type === 'background') return;
            
            element.x = Math.round(element.x * scaleX);
            element.y = Math.round(element.y * scaleY);
            
            if (element.type !== ElementType.LINE) {
                element.width = Math.round(element.width * scaleX);
                element.height = Math.round(element.height * scaleY);
            }
            
            element.fontSize = Math.round((element.fontSize || 24) * Math.min(scaleX, scaleY));
        });
        
        this.currentSize = ratio;
        
        this.canvasManager.render();
        this.canvasManager.updateSelectionBox();
        
        this.updateCanvasInfo(width, height);
        
        this.historyManager.add(this.elementManager.elements, this.elementManager.selectedId);
        
        Utils.showToast(`已切换到 ${ratio} ${SizePresets[ratio]?.name || ''} 尺寸`);
    }

    applyStyle(styleName) {
        const style = StylePresets[styleName];
        if (!style) return;
        
        this.currentStyle = styleName;
        
        this.canvasManager.backgroundStyle = style.background;
        
        this.canvasManager.render();
        
        Utils.showToast(`已应用"${style.name}"样式`);
    }

    updateCanvasInfo(width, height) {
        const canvasSizeEl = document.getElementById('canvasSize');
        if (canvasSizeEl) {
            canvasSizeEl.textContent = `${width} × ${height} px`;
        }
    }

    getCurrentStyle() {
        return StylePresets[this.currentStyle];
    }

    getCurrentSize() {
        return SizePresets[this.currentSize];
    }
}
