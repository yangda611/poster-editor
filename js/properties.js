/**
 * 属性面板模块
 * 管理右侧属性面板的显示和交互，支持文本和图片增强属性
 */

class PropertiesPanel {
    constructor(elementManager) {
        this.elementManager = elementManager;
        this.currentElement = null;
        
        this.emptyState = document.getElementById('emptyState');
        this.propertiesContent = document.getElementById('propertiesContent');
        
        this.inputs = {};
        
        this.init();
    }

    init() {
        this.cacheInputs();
        this.bindEvents();
    }

    cacheInputs() {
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
            fontStyle: document.getElementById('fontStyle'),
            fillColor: document.getElementById('fillColor'),
            fillColorText: document.getElementById('fillColorText'),
            strokeColor: document.getElementById('strokeColor'),
            strokeColorText: document.getElementById('strokeColorText'),
            strokeWidth: document.getElementById('strokeWidth'),
            opacity: document.getElementById('opacity'),
            textAlign: document.getElementById('textAlign'),
            lineHeight: document.getElementById('lineHeight'),
            letterSpacing: document.getElementById('letterSpacing'),
            textDecoration: document.getElementById('textDecoration'),
            textShadowColor: document.getElementById('textShadowColor'),
            textShadowBlur: document.getElementById('textShadowBlur'),
            textShadowOffsetX: document.getElementById('textShadowOffsetX'),
            textShadowOffsetY: document.getElementById('textShadowOffsetY'),
            borderRadius: document.getElementById('borderRadius'),
            flipX: document.getElementById('flipX'),
            flipY: document.getElementById('flipY'),
            imageFilter: document.getElementById('imageFilter')
        };
    }

    bindEvents() {
        this.bindInput('textContent', 'text');
        
        this.bindInput('x', 'x', true);
        this.bindInput('y', 'y', true);
        this.bindInput('width', 'width', true);
        this.bindInput('height', 'height', true);
        this.bindInput('rotation', 'rotation', true);
        this.bindInput('zIndex', 'zIndex', true);
        
        this.bindInput('fontFamily', 'fontFamily');
        this.bindInput('fontSize', 'fontSize', true);
        this.bindInput('fontWeight', 'fontWeight');
        this.bindInput('fontStyle', 'fontStyle');
        this.bindInput('textAlign', 'textAlign');
        this.bindInput('lineHeight', 'lineHeight', true);
        this.bindInput('letterSpacing', 'letterSpacing', true);
        this.bindInput('textDecoration', 'textDecoration');
        
        this.bindColorInput(this.inputs.fillColor, this.inputs.fillColorText, 'fillColor');
        this.bindColorInput(this.inputs.strokeColor, this.inputs.strokeColorText, 'strokeColor');
        
        this.bindInput('strokeWidth', 'strokeWidth', true);
        
        this.bindOpacityInput();
        
        this.bindTextShadowInputs();
        
        this.bindInput('borderRadius', 'borderRadius', true);
        
        this.bindFlipInputs();
        
        this.bindInput('imageFilter', 'filter');
        
        this.bindActionButtons();
    }

    bindInput(inputIdOrElement, property, isNumber = false) {
        const input = typeof inputIdOrElement === 'string' 
            ? document.getElementById(inputIdOrElement) 
            : inputIdOrElement;
        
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
        
        input.addEventListener('change', (e) => {
            if (!this.currentElement) return;
            
            let value = e.target.value;
            if (isNumber) {
                value = parseFloat(value) || 0;
            }
            
            this.currentElement[property] = value;
            this.onPropertyChange(property, value);
        });
    }

    bindColorInput(colorInput, textInput, property) {
        if (!colorInput || !textInput) return;
        
        colorInput.addEventListener('input', (e) => {
            if (!this.currentElement) return;
            const value = e.target.value;
            textInput.value = value;
            this.currentElement[property] = value;
            this.onPropertyChange(property, value);
        });
        
        textInput.addEventListener('input', (e) => {
            if (!this.currentElement) return;
            let value = e.target.value;
            
            if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
                colorInput.value = value;
                this.currentElement[property] = value;
                this.onPropertyChange(property, value);
            }
        });
    }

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

    bindTextShadowInputs() {
        const shadowInputs = ['textShadowColor', 'textShadowBlur', 'textShadowOffsetX', 'textShadowOffsetY'];
        
        shadowInputs.forEach(inputId => {
            const input = document.getElementById(inputId);
            if (!input) return;
            
            input.addEventListener('input', () => {
                this.updateTextShadow();
            });
            
            input.addEventListener('change', () => {
                this.updateTextShadow();
            });
        });
        
        const enableShadow = document.getElementById('enableTextShadow');
        if (enableShadow) {
            enableShadow.addEventListener('change', (e) => {
                if (!this.currentElement) return;
                
                if (e.target.checked) {
                    this.updateTextShadow();
                } else {
                    this.currentElement.textShadow = null;
                    this.onPropertyChange('textShadow', null);
                }
            });
        }
    }

    updateTextShadow() {
        if (!this.currentElement) return;
        
        const color = document.getElementById('textShadowColor')?.value || 'rgba(0,0,0,0.5)';
        const blur = parseInt(document.getElementById('textShadowBlur')?.value) || 4;
        const offsetX = parseInt(document.getElementById('textShadowOffsetX')?.value) || 2;
        const offsetY = parseInt(document.getElementById('textShadowOffsetY')?.value) || 2;
        
        this.currentElement.textShadow = { color, blur, offsetX, offsetY };
        this.onPropertyChange('textShadow', this.currentElement.textShadow);
    }

    bindFlipInputs() {
        ['flipX', 'flipY'].forEach(prop => {
            const input = this.inputs[prop];
            if (!input) return;
            
            input.addEventListener('change', (e) => {
                if (!this.currentElement) return;
                this.currentElement[prop] = e.target.checked;
                this.onPropertyChange(prop, e.target.checked);
            });
        });
    }

    bindActionButtons() {
        document.getElementById('bringToFront')?.addEventListener('click', () => {
            this.onAction('bringToFront');
        });
        
        document.getElementById('sendToBack')?.addEventListener('click', () => {
            this.onAction('sendToBack');
        });
        
        document.getElementById('deleteElement')?.addEventListener('click', () => {
            this.onAction('delete');
        });
        
        document.getElementById('groupElements')?.addEventListener('click', () => {
            this.onAction('group');
        });
        
        document.getElementById('ungroupElements')?.addEventListener('click', () => {
            this.onAction('ungroup');
        });
    }

    setElement(element) {
        this.currentElement = element;
        this.updateUI();
    }

    updateUI() {
        if (!this.currentElement) {
            this.emptyState.style.display = 'flex';
            this.propertiesContent.style.display = 'none';
            return;
        }
        
        this.emptyState.style.display = 'none';
        this.propertiesContent.style.display = 'block';
        
        const el = this.currentElement;
        
        this.toggleField('textContentGroup', el.type === ElementType.TEXT);
        this.toggleField('textStyleSection', el.type === ElementType.TEXT);
        this.toggleField('textShadowGroup', el.type === ElementType.TEXT);
        this.toggleField('imageStyleSection', el.type === ElementType.IMAGE);
        this.toggleField('shapeStyleSection', el.type === ElementType.RECT || el.type === ElementType.CIRCLE);
        this.toggleField('groupActions', el.type === ElementType.GROUP);
        
        this.setInputValue(this.inputs.textContent, el.text);
        this.setInputValue(this.inputs.x, Math.round(el.x));
        this.setInputValue(this.inputs.y, Math.round(el.y));
        this.setInputValue(this.inputs.width, Math.round(el.width));
        this.setInputValue(this.inputs.height, Math.round(el.height));
        this.setInputValue(this.inputs.rotation, el.rotation || 0);
        this.setInputValue(this.inputs.zIndex, el.zIndex);
        
        if (el.type === ElementType.TEXT) {
            this.setInputValue(this.inputs.fontFamily, el.fontFamily);
            this.setInputValue(this.inputs.fontSize, el.fontSize);
            this.setInputValue(this.inputs.fontWeight, el.fontWeight);
            this.setInputValue(this.inputs.fontStyle, el.fontStyle || 'normal');
            this.setInputValue(this.inputs.textAlign, el.textAlign || 'left');
            this.setInputValue(this.inputs.lineHeight, el.lineHeight || 1.4);
            this.setInputValue(this.inputs.letterSpacing, el.letterSpacing || 0);
            this.setInputValue(this.inputs.textDecoration, el.textDecoration || 'none');
            
            this.updateTextShadowUI(el);
        }
        
        if (el.type === ElementType.IMAGE) {
            this.setInputValue(this.inputs.borderRadius, el.borderRadius || 0);
            this.setInputValue(this.inputs.flipX, el.flipX || false);
            this.setInputValue(this.inputs.flipY, el.flipY || false);
            this.setInputValue(this.inputs.imageFilter, el.filter || 'none');
        }
        
        if (el.type === ElementType.RECT) {
            this.setInputValue(this.inputs.borderRadius, el.borderRadius || 0);
        }
        
        const fillColor = el.fillColor || '#000000';
        this.setInputValue(this.inputs.fillColor, fillColor);
        this.setInputValue(this.inputs.fillColorText, fillColor);
        
        const strokeColor = el.strokeColor || '#000000';
        this.setInputValue(this.inputs.strokeColor, strokeColor);
        this.setInputValue(this.inputs.strokeColorText, strokeColor);
        
        this.setInputValue(this.inputs.strokeWidth, el.strokeWidth || 0);
        
        const opacity = Math.round((el.opacity || 1) * 100);
        this.setInputValue(this.inputs.opacity, opacity);
        const opacityValue = document.getElementById('opacityValue');
        if (opacityValue) opacityValue.textContent = opacity + '%';
    }

    updateTextShadowUI(el) {
        const enableShadow = document.getElementById('enableTextShadow');
        const shadow = el.textShadow;
        
        if (enableShadow) {
            enableShadow.checked = !!shadow;
        }
        
        if (shadow) {
            this.setInputValue(this.inputs.textShadowColor, shadow.color || 'rgba(0,0,0,0.5)');
            this.setInputValue(this.inputs.textShadowBlur, shadow.blur || 4);
            this.setInputValue(this.inputs.textShadowOffsetX, shadow.offsetX || 2);
            this.setInputValue(this.inputs.textShadowOffsetY, shadow.offsetY || 2);
        } else {
            this.setInputValue(this.inputs.textShadowColor, 'rgba(0,0,0,0.5)');
            this.setInputValue(this.inputs.textShadowBlur, 4);
            this.setInputValue(this.inputs.textShadowOffsetX, 2);
            this.setInputValue(this.inputs.textShadowOffsetY, 2);
        }
    }

    setInputValue(input, value) {
        if (!input) return;
        
        if (input.type === 'checkbox') {
            input.checked = !!value;
        } else {
            input.value = value ?? '';
        }
    }

    toggleField(id, show) {
        const element = document.getElementById(id);
        if (element) {
            element.style.display = show ? 'block' : 'none';
        }
    }

    onPropertyChange(property, value) {
    }

    onAction(action) {
    }
}
