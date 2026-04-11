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
            // 基础属性
            textContent: document.getElementById('textContent'),
            x: document.getElementById('propX'),
            y: document.getElementById('propY'),
            width: document.getElementById('propWidth'),
            height: document.getElementById('propHeight'),
            rotation: document.getElementById('propRotation'),
            opacity: document.getElementById('opacity'),
            
            // 文本属性
            fontFamily: document.getElementById('fontFamily'),
            fontSize: document.getElementById('fontSize'),
            fontWeight: document.getElementById('fontWeight'),
            letterSpacing: document.getElementById('letterSpacing'),
            lineHeight: document.getElementById('lineHeight'),
            fillColor: document.getElementById('fillColor'),
            fillColorText: document.getElementById('fillColorText'),
            strokeColor: document.getElementById('strokeColor'),
            strokeColorText: document.getElementById('strokeColorText'),
            strokeWidth: document.getElementById('strokeWidth'),
            
            // 文本阴影
            shadowX: document.getElementById('shadowX'),
            shadowY: document.getElementById('shadowY'),
            shadowBlur: document.getElementById('shadowBlur'),
            shadowColor: document.getElementById('shadowColor'),
            
            // 形状属性
            shapeFillColor: document.getElementById('shapeFillColor'),
            shapeFillColorText: document.getElementById('shapeFillColorText'),
            shapeStrokeColor: document.getElementById('shapeStrokeColor'),
            shapeStrokeColorText: document.getElementById('shapeStrokeColorText'),
            shapeStrokeWidth: document.getElementById('shapeStrokeWidth'),
            shapeBorderRadius: document.getElementById('shapeBorderRadius'),
            
            // 图片属性
            borderRadius: document.getElementById('borderRadius'),
            brightness: document.getElementById('brightness'),
            contrast: document.getElementById('contrast'),
            saturate: document.getElementById('saturate'),
            blur: document.getElementById('blur'),
            grayscale: document.getElementById('grayscale')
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
        
        // 透明度
        this.bindOpacityInput();
        
        // ===== 文本属性 =====
        this.bindInput(this.inputs.fontFamily, 'fontFamily');
        this.bindInput(this.inputs.fontSize, 'fontSize', true);
        this.bindInput(this.inputs.fontWeight, 'fontWeight');
        this.bindInput(this.inputs.letterSpacing, 'letterSpacing', true);
        this.bindInput(this.inputs.lineHeight, 'lineHeight', true);
        
        // 文本颜色
        this.bindColorInput(this.inputs.fillColor, this.inputs.fillColorText, 'fillColor');
        this.bindColorInput(this.inputs.strokeColor, this.inputs.strokeColorText, 'strokeColor');
        this.bindInput(this.inputs.strokeWidth, 'strokeWidth', true);
        
        // 文本对齐
        document.querySelectorAll('.align-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.align-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.updateProperty('textAlign', btn.dataset.align);
            });
        });
        
        // 文本阴影
        this.bindInput(this.inputs.shadowX, 'shadowX', true);
        this.bindInput(this.inputs.shadowY, 'shadowY', true);
        this.bindInput(this.inputs.shadowBlur, 'shadowBlur', true);
        this.bindShadowColorInput();
        
        // ===== 形状属性 =====
        this.bindColorInput(this.inputs.shapeFillColor, this.inputs.shapeFillColorText, 'fillColor');
        this.bindColorInput(this.inputs.shapeStrokeColor, this.inputs.shapeStrokeColorText, 'strokeColor');
        this.bindInput(this.inputs.shapeStrokeWidth, 'strokeWidth', true);
        this.bindInput(this.inputs.shapeBorderRadius, 'borderRadius', true);
        
        // ===== 图片属性 =====
        this.bindInput(this.inputs.borderRadius, 'borderRadius', true);
        this.bindFilterInputs();
        
        // 图片翻转
        document.querySelectorAll('.flip-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const flipType = btn.dataset.flip;
                const prop = flipType === 'h' ? 'flipH' : 'flipV';
                this.currentElement[prop] = !this.currentElement[prop];
                btn.classList.toggle('active', this.currentElement[prop]);
                this.onPropertyChange(prop, this.currentElement[prop]);
            });
        });
        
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
     * 绑定滤镜滑块
     */
    bindFilterInputs() {
        const filters = ['brightness', 'contrast', 'saturate', 'blur', 'grayscale'];
        filters.forEach(filter => {
            const input = this.inputs[filter];
            if (!input) return;
            
            input.addEventListener('input', (e) => {
                if (!this.currentElement) return;
                const value = parseInt(e.target.value);
                
                if (!this.currentElement.filters) {
                    this.currentElement.filters = {};
                }
                this.currentElement.filters[filter] = value;
                
                // 更新显示值
                const valueEl = document.getElementById(filter + 'Value');
                if (valueEl) {
                    valueEl.textContent = filter === 'blur' ? `${value}px` : `${value}%`;
                }
                
                this.onPropertyChange('filters', this.currentElement.filters);
            });
        });
    }

    /**
     * 绑定阴影颜色
     */
    bindShadowColorInput() {
        const input = this.inputs.shadowColor;
        if (!input) return;
        
        input.addEventListener('input', (e) => {
            if (!this.currentElement) return;
            if (!this.currentElement.shadow) {
                this.currentElement.shadow = { x: 0, y: 0, blur: 0, color: 'rgba(0,0,0,0.5)' };
            }
            this.currentElement.shadow.color = e.target.value;
            this.onPropertyChange('shadow', this.currentElement.shadow);
        });
    }

    /**
     * 更新属性
     */
    updateProperty(property, value) {
        if (!this.currentElement) return;
        this.currentElement[property] = value;
        this.onPropertyChange(property, value);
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
            
            // 处理嵌套属性（如 shadow.x, filters.brightness）
            const propParts = property.split(/(?=[A-Z])/);
            if (propParts.length === 2 && ['X', 'Y', 'Blur'].includes(propParts[1])) {
                const parentProp = propParts[0].toLowerCase();
                const childProp = propParts[1].toLowerCase();
                
                if (!this.currentElement[parentProp]) {
                    this.currentElement[parentProp] = { x: 0, y: 0, blur: 0, color: 'rgba(0,0,0,0.5)' };
                }
                this.currentElement[parentProp][childProp] = value;
                this.onPropertyChange(parentProp, this.currentElement[parentProp]);
            } else {
                this.currentElement[property] = value;
                this.onPropertyChange(property, value);
            }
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
        
        // 根据元素类型显示/隐藏特定面板
        document.getElementById('textProperties').style.display = 
            el.type === ElementType.TEXT ? 'block' : 'none';
        document.getElementById('imageProperties').style.display = 
            el.type === ElementType.IMAGE ? 'block' : 'none';
        document.getElementById('shapeProperties').style.display = 
            (el.type === ElementType.RECT || el.type === ElementType.CIRCLE) ? 'block' : 'none';
        
        // 显示/隐藏圆角
        this.toggleField('borderRadiusGroup', el.type === ElementType.RECT);
        
        // 填充基础属性表单值
        this.setInputValue(this.inputs.textContent, el.text);
        this.setInputValue(this.inputs.x, Math.round(el.x));
        this.setInputValue(this.inputs.y, Math.round(el.y));
        this.setInputValue(this.inputs.width, Math.round(el.width));
        this.setInputValue(this.inputs.height, Math.round(el.height));
        this.setInputValue(this.inputs.rotation, el.rotation || 0);
        
        // 透明度
        const opacity = Math.round((el.opacity || 1) * 100);
        this.setInputValue(this.inputs.opacity, opacity);
        document.getElementById('opacityValue').textContent = opacity + '%';
        
        // ===== 文本属性 =====
        if (el.type === ElementType.TEXT) {
            this.setInputValue(this.inputs.fontFamily, el.fontFamily);
            this.setInputValue(this.inputs.fontSize, el.fontSize);
            this.setInputValue(this.inputs.fontWeight, el.fontWeight);
            this.setInputValue(this.inputs.letterSpacing, el.letterSpacing || 0);
            this.setInputValue(this.inputs.lineHeight, el.lineHeight || 1.2);
            
            // 文本颜色
            const fillColor = el.fillColor || '#000000';
            this.setInputValue(this.inputs.fillColor, fillColor);
            this.setInputValue(this.inputs.fillColorText, fillColor);
            
            const strokeColor = el.strokeColor || '#000000';
            this.setInputValue(this.inputs.strokeColor, strokeColor);
            this.setInputValue(this.inputs.strokeColorText, strokeColor);
            this.setInputValue(this.inputs.strokeWidth, el.strokeWidth || 0);
            
            // 对齐按钮
            document.querySelectorAll('.align-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.align === el.textAlign);
            });
            
            // 文本阴影
            if (el.shadow) {
                this.setInputValue(this.inputs.shadowX, el.shadow.x || 0);
                this.setInputValue(this.inputs.shadowY, el.shadow.y || 0);
                this.setInputValue(this.inputs.shadowBlur, el.shadow.blur || 0);
                this.setInputValue(this.inputs.shadowColor, el.shadow.color || '#000000');
            }
        }
        
        // ===== 形状属性 =====
        if (el.type === ElementType.RECT || el.type === ElementType.CIRCLE) {
            const shapeFillColor = el.fillColor || '#4a90d9';
            this.setInputValue(this.inputs.shapeFillColor, shapeFillColor);
            this.setInputValue(this.inputs.shapeFillColorText, shapeFillColor);
            
            const shapeStrokeColor = el.strokeColor || '#357abd';
            this.setInputValue(this.inputs.shapeStrokeColor, shapeStrokeColor);
            this.setInputValue(this.inputs.shapeStrokeColorText, shapeStrokeColor);
            this.setInputValue(this.inputs.shapeStrokeWidth, el.strokeWidth || 0);
            this.setInputValue(this.inputs.shapeBorderRadius, el.borderRadius || 0);
        }
        
        // ===== 图片属性 =====
        if (el.type === ElementType.IMAGE) {
            this.setInputValue(this.inputs.borderRadius, el.borderRadius || 0);
            
            // 滤镜
            const filters = el.filters || { brightness: 100, contrast: 100, saturate: 100, blur: 0, grayscale: 0 };
            this.setInputValue(this.inputs.brightness, filters.brightness);
            this.setInputValue(this.inputs.contrast, filters.contrast);
            this.setInputValue(this.inputs.saturate, filters.saturate);
            this.setInputValue(this.inputs.blur, filters.blur);
            this.setInputValue(this.inputs.grayscale, filters.grayscale);
            
            document.getElementById('brightnessValue').textContent = filters.brightness + '%';
            document.getElementById('contrastValue').textContent = filters.contrast + '%';
            document.getElementById('saturateValue').textContent = filters.saturate + '%';
            document.getElementById('blurValue').textContent = filters.blur + 'px';
            document.getElementById('grayscaleValue').textContent = filters.grayscale + '%';
            
            // 翻转按钮
            document.querySelectorAll('.flip-btn').forEach(btn => {
                const prop = btn.dataset.flip === 'h' ? 'flipH' : 'flipV';
                btn.classList.toggle('active', el[prop]);
            });
        }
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
