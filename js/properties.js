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
            letterSpacing: document.getElementById('letterSpacing'),
            lineHeight: document.getElementById('lineHeight'),
            fillColor: document.getElementById('fillColor'),
            fillColorText: document.getElementById('fillColorText'),
            strokeColor: document.getElementById('strokeColor'),
            strokeColorText: document.getElementById('strokeColorText'),
            strokeWidth: document.getElementById('strokeWidth'),
            textStrokeColor: document.getElementById('textStrokeColor'),
            textStrokeColorText: document.getElementById('textStrokeColorText'),
            textStrokeWidth: document.getElementById('textStrokeWidth'),
            shadowOffsetX: document.getElementById('shadowOffsetX'),
            shadowOffsetY: document.getElementById('shadowOffsetY'),
            shadowBlur: document.getElementById('shadowBlur'),
            shadowColor: document.getElementById('shadowColor'),
            shadowColorText: document.getElementById('shadowColorText'),
            opacity: document.getElementById('opacity'),
            borderRadius: document.getElementById('borderRadius'),
            brightness: document.getElementById('brightness'),
            contrast: document.getElementById('contrast'),
            saturate: document.getElementById('saturate'),
            blur: document.getElementById('blur')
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
        this.bindInput(this.inputs.letterSpacing, 'letterSpacing', true);
        this.bindInput(this.inputs.lineHeight, 'lineHeight', true);

        // 对齐方式按钮
        this.bindAlignButtons();

        // 颜色
        this.bindColorInput(this.inputs.fillColor, this.inputs.fillColorText, 'fillColor');
        this.bindColorInput(this.inputs.strokeColor, this.inputs.strokeColorText, 'strokeColor');
        this.bindColorInput(this.inputs.textStrokeColor, this.inputs.textStrokeColorText, 'textStrokeColor');
        this.bindColorInput(this.inputs.shadowColor, this.inputs.shadowColorText, 'shadowColor');

        // 描边宽度
        this.bindInput(this.inputs.strokeWidth, 'strokeWidth', true);
        this.bindInput(this.inputs.textStrokeWidth, 'textStrokeWidth', true);

        // 阴影
        this.bindShadowInputs();

        // 透明度
        this.bindOpacityInput();

        // 圆角
        this.bindBorderRadiusInput();

        // 图片滤镜
        this.bindImageFilters();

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

        document.getElementById('duplicateElement').addEventListener('click', () => {
            this.onAction('duplicate');
        });
    }

    /**
     * 绑定对齐按钮
     */
    bindAlignButtons() {
        const alignBtns = document.querySelectorAll('.align-btn');
        alignBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                if (!this.currentElement) return;
                const align = btn.dataset.align;
                this.currentElement.textAlign = align;
                this.onPropertyChange('textAlign', align);

                // 更新按钮状态
                alignBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    }

    /**
     * 绑定阴影输入
     */
    bindShadowInputs() {
        const updateShadow = () => {
            if (!this.currentElement) return;
            const shadow = {
                offsetX: parseInt(this.inputs.shadowOffsetX?.value || 0),
                offsetY: parseInt(this.inputs.shadowOffsetY?.value || 0),
                blur: parseInt(this.inputs.shadowBlur?.value || 0),
                color: this.inputs.shadowColor?.value || '#000000'
            };
            this.currentElement.shadow = shadow;
            this.onPropertyChange('shadow', shadow);
        };

        if (this.inputs.shadowOffsetX) {
            this.inputs.shadowOffsetX.addEventListener('input', updateShadow);
        }
        if (this.inputs.shadowOffsetY) {
            this.inputs.shadowOffsetY.addEventListener('input', updateShadow);
        }
        if (this.inputs.shadowBlur) {
            this.inputs.shadowBlur.addEventListener('input', updateShadow);
        }
        if (this.inputs.shadowColor) {
            this.inputs.shadowColor.addEventListener('input', updateShadow);
        }
    }

    /**
     * 绑定圆角输入
     */
    bindBorderRadiusInput() {
        if (!this.inputs.borderRadius) return;
        this.inputs.borderRadius.addEventListener('input', (e) => {
            if (!this.currentElement) return;
            const value = parseInt(e.target.value) || 0;
            this.currentElement.borderRadius = value;
            this.onPropertyChange('borderRadius', value);
        });
    }

    /**
     * 绑定图片滤镜
     */
    bindImageFilters() {
        const updateFilters = () => {
            if (!this.currentElement) return;
            const filters = {
                brightness: parseInt(this.inputs.brightness?.value || 100),
                contrast: parseInt(this.inputs.contrast?.value || 100),
                saturate: parseInt(this.inputs.saturate?.value || 100),
                blur: parseInt(this.inputs.blur?.value || 0)
            };
            this.currentElement.filters = filters;
            this.onPropertyChange('filters', filters);
        };

        if (this.inputs.brightness) {
            this.inputs.brightness.addEventListener('input', (e) => {
                document.getElementById('brightnessValue').textContent = e.target.value + '%';
                updateFilters();
            });
        }
        if (this.inputs.contrast) {
            this.inputs.contrast.addEventListener('input', (e) => {
                document.getElementById('contrastValue').textContent = e.target.value + '%';
                updateFilters();
            });
        }
        if (this.inputs.saturate) {
            this.inputs.saturate.addEventListener('input', (e) => {
                document.getElementById('saturateValue').textContent = e.target.value + '%';
                updateFilters();
            });
        }
        if (this.inputs.blur) {
            this.inputs.blur.addEventListener('input', (e) => {
                document.getElementById('blurValue').textContent = e.target.value + 'px';
                updateFilters();
            });
        }

        // 翻转按钮
        const flipHBtn = document.getElementById('flipH');
        const flipVBtn = document.getElementById('flipV');

        if (flipHBtn) {
            flipHBtn.addEventListener('click', () => {
                if (!this.currentElement) return;
                this.currentElement.flipH = !this.currentElement.flipH;
                this.onPropertyChange('flipH', this.currentElement.flipH);
            });
        }

        if (flipVBtn) {
            flipVBtn.addEventListener('click', () => {
                if (!this.currentElement) return;
                this.currentElement.flipV = !this.currentElement.flipV;
                this.onPropertyChange('flipV', this.currentElement.flipV);
            });
        }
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
        const isText = el.type === ElementType.TEXT;
        const isImage = el.type === ElementType.IMAGE;
        const isRect = el.type === ElementType.RECT;

        this.toggleField('textContentGroup', isText);
        this.toggleField('fontFamilyGroup', isText);
        this.toggleField('fontStyleRow', isText);
        this.toggleField('textAdvancedRow', isText);
        this.toggleField('textAlignGroup', isText);
        this.toggleField('textStrokeRow', isText);
        this.toggleField('strokeColorRow', !isText);
        this.toggleField('borderRadiusGroup', isRect || isImage);
        this.toggleField('imageFiltersSection', isImage);
        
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

        // 文本高级属性
        this.setInputValue(this.inputs.letterSpacing, el.letterSpacing || 0);
        this.setInputValue(this.inputs.lineHeight, el.lineHeight || 1.5);

        // 文本描边
        const textStrokeColor = el.textStrokeColor || '#000000';
        this.setInputValue(this.inputs.textStrokeColor, textStrokeColor);
        this.setInputValue(this.inputs.textStrokeColorText, textStrokeColor);
        this.setInputValue(this.inputs.textStrokeWidth, el.textStrokeWidth || 0);

        // 对齐方式按钮状态
        const alignBtns = document.querySelectorAll('.align-btn');
        alignBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.align === el.textAlign);
        });

        // 阴影
        const shadow = el.shadow || { offsetX: 0, offsetY: 0, blur: 0, color: '#000000' };
        this.setInputValue(this.inputs.shadowOffsetX, shadow.offsetX);
        this.setInputValue(this.inputs.shadowOffsetY, shadow.offsetY);
        this.setInputValue(this.inputs.shadowBlur, shadow.blur);
        this.setInputValue(this.inputs.shadowColor, shadow.color);
        this.setInputValue(this.inputs.shadowColorText, shadow.color);

        // 透明度
        const opacity = Math.round((el.opacity || 1) * 100);
        this.setInputValue(this.inputs.opacity, opacity);
        document.getElementById('opacityValue').textContent = opacity + '%';

        // 圆角
        this.setInputValue(this.inputs.borderRadius, el.borderRadius || 0);

        // 图片滤镜
        const filters = el.filters || { brightness: 100, contrast: 100, saturate: 100, blur: 0 };
        this.setInputValue(this.inputs.brightness, filters.brightness);
        this.setInputValue(this.inputs.contrast, filters.contrast);
        this.setInputValue(this.inputs.saturate, filters.saturate);
        this.setInputValue(this.inputs.blur, filters.blur);

        const brightnessValue = document.getElementById('brightnessValue');
        const contrastValue = document.getElementById('contrastValue');
        const saturateValue = document.getElementById('saturateValue');
        const blurValue = document.getElementById('blurValue');

        if (brightnessValue) brightnessValue.textContent = filters.brightness + '%';
        if (contrastValue) contrastValue.textContent = filters.contrast + '%';
        if (saturateValue) saturateValue.textContent = filters.saturate + '%';
        if (blurValue) blurValue.textContent = filters.blur + 'px';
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
