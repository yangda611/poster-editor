/**
 * 属性面板模块
 * 管理右侧属性面板的显示和交互
 */

class PropertiesPanel {
    constructor(elementManager) {
        this.elementManager = elementManager;
        this.currentElement = null;
        
        // DOM 元素引用
        this.emptyState = document.getElementById('emptyState');
        this.propertiesContent = document.getElementById('propertiesContent');
        
        // 表单元素引用
        this.inputs = {
            textContent: document.getElementById('textContent'),
            x: document.getElementById('propX'),
            y: document.getElementById('propY'),
            width: document.getElementById('propWidth'),
            height: document.getElementById('propHeight'),
            rotation: document.getElementById('propRotation'),
            zIndex: document.getElementById('propZIndex'),
            fontFamily: document.getElementById('fontFamily'),
            fontSize: document.getElementById('fontSize'),
            fontWeight: document.getElementById('fontWeight'),
            fillColor: document.getElementById('fillColor'),
            fillColorText: document.getElementById('fillColorText'),
            strokeColor: document.getElementById('strokeColor'),
            strokeColorText: document.getElementById('strokeColorText'),
            strokeWidth: document.getElementById('strokeWidth'),
            opacity: document.getElementById('opacity')
        };
        
        this.init();
    }

    init() {
        this.bindEvents();
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        // 文本内容
        this.bindInput(this.inputs.textContent, 'text');
        
        // 位置和尺寸
        this.bindInput(this.inputs.x, 'x', true);
        this.bindInput(this.inputs.y, 'y', true);
        this.bindInput(this.inputs.width, 'width', true);
        this.bindInput(this.inputs.height, 'height', true);
        this.bindInput(this.inputs.rotation, 'rotation', true);
        this.bindInput(this.inputs.zIndex, 'zIndex', true);
        
        // 字体设置
        this.bindInput(this.inputs.fontFamily, 'fontFamily');
        this.bindInput(this.inputs.fontSize, 'fontSize', true);
        this.bindInput(this.inputs.fontWeight, 'fontWeight');
        
        // 颜色
        this.bindColorInput(this.inputs.fillColor, this.inputs.fillColorText, 'fillColor');
        this.bindColorInput(this.inputs.strokeColor, this.inputs.strokeColorText, 'strokeColor');
        
        // 描边宽度
        this.bindInput(this.inputs.strokeWidth, 'strokeWidth', true);
        
        // 透明度
        this.bindOpacityInput();
        
        // 操作按钮
        document.getElementById('bringToFront').addEventListener('click', () => {
            this.onAction('bringToFront');
        });
        
        document.getElementById('sendToBack').addEventListener('click', () => {
            this.onAction('sendToBack');
        });
        
        document.getElementById('deleteElement').addEventListener('click', () => {
            this.onAction('delete');
        });
    }

    /**
     * 绑定输入框事件
     */
    bindInput(input, property, isNumber = false) {
        if (!input) return;
        
        input.addEventListener('input', (e) => {
            if (!this.currentElement) return;
            
            let value = e.target.value;
            if (isNumber) {
                value = parseFloat(value) || 0;
            }
            
            this.currentElement[property] = value;
            this.onPropertyChange(property, value);
        });
    }

    /**
     * 绑定颜色输入框
     */
    bindColorInput(colorInput, textInput, property) {
        if (!colorInput || !textInput) return;
        
        // 颜色选择器变化
        colorInput.addEventListener('input', (e) => {
            if (!this.currentElement) return;
            const value = e.target.value;
            textInput.value = value;
            this.currentElement[property] = value;
            this.onPropertyChange(property, value);
        });
        
        // 文本输入框变化
        textInput.addEventListener('input', (e) => {
            if (!this.currentElement) return;
            let value = e.target.value;
            
            // 验证颜色格式
            if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
                colorInput.value = value;
                this.currentElement[property] = value;
                this.onPropertyChange(property, value);
            }
        });
    }

    /**
     * 绑定透明度滑块
     */
    bindOpacityInput() {
        const opacityInput = this.inputs.opacity;
        const opacityValue = document.getElementById('opacityValue');
        
        if (!opacityInput) return;
        
        opacityInput.addEventListener('input', (e) => {
            if (!this.currentElement) return;
            const value = parseInt(e.target.value) / 100;
            opacityValue.textContent = e.target.value + '%';
            this.currentElement.opacity = value;
            this.onPropertyChange('opacity', value);
        });
    }

    /**
     * 设置当前选中的元素
     */
    setElement(element) {
        this.currentElement = element;
        this.updateUI();
    }

    /**
     * 更新UI显示
     */
    updateUI() {
        if (!this.currentElement) {
            this.emptyState.style.display = 'flex';
            this.propertiesContent.style.display = 'none';
            return;
        }
        
        this.emptyState.style.display = 'none';
        this.propertiesContent.style.display = 'block';
        
        const el = this.currentElement;
        
        // 根据元素类型显示/隐藏特定字段
        this.toggleField('textContentGroup', el.type === ElementType.TEXT);
        this.toggleField('fontFamilyGroup', el.type === ElementType.TEXT);
        this.toggleField('fontStyleRow', el.type === ElementType.TEXT);
        this.toggleField('strokeColorRow', el.type !== ElementType.TEXT);
        
        // 填充表单值
        this.setInputValue(this.inputs.textContent, el.text);
        this.setInputValue(this.inputs.x, Math.round(el.x));
        this.setInputValue(this.inputs.y, Math.round(el.y));
        this.setInputValue(this.inputs.width, Math.round(el.width));
        this.setInputValue(this.inputs.height, Math.round(el.height));
        this.setInputValue(this.inputs.rotation, el.rotation || 0);
        this.setInputValue(this.inputs.zIndex, el.zIndex);
        
        this.setInputValue(this.inputs.fontFamily, el.fontFamily);
        this.setInputValue(this.inputs.fontSize, el.fontSize);
        this.setInputValue(this.inputs.fontWeight, el.fontWeight);
        
        // 颜色
        const fillColor = el.fillColor || '#000000';
        this.setInputValue(this.inputs.fillColor, fillColor);
        this.setInputValue(this.inputs.fillColorText, fillColor);
        
        const strokeColor = el.strokeColor || '#000000';
        this.setInputValue(this.inputs.strokeColor, strokeColor);
        this.setInputValue(this.inputs.strokeColorText, strokeColor);
        
        this.setInputValue(this.inputs.strokeWidth, el.strokeWidth || 0);
        
        // 透明度
        const opacity = Math.round((el.opacity || 1) * 100);
        this.setInputValue(this.inputs.opacity, opacity);
        document.getElementById('opacityValue').textContent = opacity + '%';
    }

    /**
     * 设置输入框值
     */
    setInputValue(input, value) {
        if (input) {
            input.value = value ?? '';
        }
    }

    /**
     * 显示/隐藏字段
     */
    toggleField(id, show) {
        const element = document.getElementById(id);
        if (element) {
            element.style.display = show ? 'block' : 'none';
        }
    }

    /**
     * 属性变化回调（由主程序设置）
     */
    onPropertyChange(property, value) {
        // 由主程序处理
    }

    /**
     * 操作按钮回调
     */
    onAction(action) {
        // 由主程序处理
    }
}
