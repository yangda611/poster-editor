/**
 * 元素管理模块
 * 定义和创建各种类型的画布元素
 */

// 元素类型枚举
const ElementType = {
    TEXT: 'text',
    RECT: 'rect',
    CIRCLE: 'circle',
    LINE: 'line',
    IMAGE: 'image',
    GROUP: 'group'
};

// 元素工厂类
class ElementFactory {
    /**
     * 创建文本元素
     * @param {Object} options - 配置选项
     * @returns {Object} 文本元素对象
     */
    static createText(options = {}) {
        return {
            id: Utils.generateId(),
            type: ElementType.TEXT,
            x: options.x ?? 50,
            y: options.y ?? 50,
            width: options.width ?? 200,
            height: options.height ?? 40,
            rotation: 0,
            zIndex: options.zIndex ?? 0,
            text: options.text ?? '双击编辑文本',
            fontSize: options.fontSize ?? 24,
            fontFamily: options.fontFamily ?? "'Microsoft YaHei', sans-serif",
            fontWeight: options.fontWeight ?? 'normal',
            fillColor: options.fillColor ?? '#333333',
            strokeColor: options.strokeColor ?? 'transparent',
            strokeWidth: 0,
            opacity: 1,
            textAlign: options.textAlign ?? 'left',
            lineHeight: options.lineHeight ?? 1.5,
            letterSpacing: options.letterSpacing ?? 0,
            textStrokeColor: options.textStrokeColor ?? 'transparent',
            textStrokeWidth: options.textStrokeWidth ?? 0,
            shadow: options.shadow ?? {
                offsetX: 0,
                offsetY: 0,
                blur: 0,
                color: '#000000'
            },
            visible: true,
            locked: false,
            name: options.name ?? null
        };
    }

    /**
     * 创建矩形元素
     * @param {Object} options - 配置选项
     * @returns {Object} 矩形元素对象
     */
    static createRect(options = {}) {
        return {
            id: Utils.generateId(),
            type: ElementType.RECT,
            x: options.x ?? 50,
            y: options.y ?? 50,
            width: options.width ?? 150,
            height: options.height ?? 100,
            rotation: 0,
            zIndex: options.zIndex ?? 0,
            fillColor: options.fillColor ?? '#4a90d9',
            strokeColor: options.strokeColor ?? '#357abd',
            strokeWidth: 2,
            opacity: 1,
            borderRadius: options.borderRadius ?? 0,
            shadow: options.shadow ?? {
                offsetX: 0,
                offsetY: 0,
                blur: 0,
                color: '#000000'
            },
            visible: true,
            locked: false,
            name: options.name ?? null
        };
    }

    /**
     * 创建圆形元素
     * @param {Object} options - 配置选项
     * @returns {Object} 圆形元素对象
     */
    static createCircle(options = {}) {
        return {
            id: Utils.generateId(),
            type: ElementType.CIRCLE,
            x: options.x ?? 50,
            y: options.y ?? 50,
            width: options.width ?? 120,
            height: options.height ?? 120,
            rotation: 0,
            zIndex: options.zIndex ?? 0,
            fillColor: options.fillColor ?? '#e74c3c',
            strokeColor: options.strokeColor ?? '#c0392b',
            strokeWidth: 2,
            opacity: 1,
            shadow: options.shadow ?? {
                offsetX: 0,
                offsetY: 0,
                blur: 0,
                color: '#000000'
            },
            visible: true,
            locked: false,
            name: options.name ?? null
        };
    }

    /**
     * 创建线条元素
     * @param {Object} options - 配置选项
     * @returns {Object} 线条元素对象
     */
    static createLine(options = {}) {
        return {
            id: Utils.generateId(),
            type: ElementType.LINE,
            x: options.x ?? 50,
            y: options.y ?? 50,
            width: options.width ?? 200,
            height: options.height ?? 2,
            rotation: 0,
            zIndex: options.zIndex ?? 0,
            fillColor: 'transparent',
            strokeColor: options.strokeColor ?? '#333333',
            strokeWidth: options.strokeWidth ?? 4,
            opacity: 1,
            lineStyle: options.lineStyle ?? 'solid', // solid, dashed, dotted
            visible: true,
            locked: false,
            name: options.name ?? null
        };
    }

    /**
     * 创建图片元素
     * @param {string} src - 图片数据源
     * @param {Object} options - 配置选项
     * @returns {Object} 图片元素对象
     */
    static createImage(src, options = {}) {
        return {
            id: Utils.generateId(),
            type: ElementType.IMAGE,
            x: options.x ?? 50,
            y: options.y ?? 50,
            width: options.width ?? 200,
            height: options.height ?? 200,
            rotation: 0,
            zIndex: options.zIndex ?? 0,
            src: src,
            fillColor: 'transparent',
            strokeColor: options.strokeColor ?? 'transparent',
            strokeWidth: 0,
            opacity: 1,
            borderRadius: options.borderRadius ?? 0,
            objectFit: options.objectFit ?? 'cover', // cover, contain, fill
            filters: options.filters ?? {
                brightness: 100,
                contrast: 100,
                saturate: 100,
                blur: 0
            },
            flipH: options.flipH ?? false,
            flipV: options.flipV ?? false,
            shadow: options.shadow ?? {
                offsetX: 0,
                offsetY: 0,
                blur: 0,
                color: '#000000'
            },
            visible: true,
            locked: false,
            name: options.name ?? null
        };
    }

    /**
     * 创建组合元素
     * @param {Array} children - 子元素数组
     * @param {Object} options - 配置选项
     * @returns {Object} 组合元素对象
     */
    static createGroup(children, options = {}) {
        // 计算组合的边界框
        const bounds = this.calculateGroupBounds(children);
        
        // 将子元素的位置转换为相对于组合边界框的左上角
        const relativeChildren = children.map(child => ({
            ...child,
            x: child.x - bounds.x,
            y: child.y - bounds.y
        }));
        
        return {
            id: Utils.generateId(),
            type: ElementType.GROUP,
            x: bounds.x,
            y: bounds.y,
            width: bounds.width,
            height: bounds.height,
            rotation: 0,
            zIndex: options.zIndex ?? 0,
            children: relativeChildren, // 使用相对位置的子元素
            opacity: 1,
            visible: true,
            locked: false,
            name: options.name ?? '组合'
        };
    }

    /**
     * 计算组合的边界框
     * @param {Array} children - 子元素数组
     * @returns {Object} 边界框 {x, y, width, height}
     */
    static calculateGroupBounds(children) {
        if (!children || children.length === 0) {
            return { x: 0, y: 0, width: 0, height: 0 };
        }

        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;

        children.forEach(child => {
            minX = Math.min(minX, child.x);
            minY = Math.min(minY, child.y);
            maxX = Math.max(maxX, child.x + child.width);
            maxY = Math.max(maxY, child.y + child.height);
        });

        return {
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY
        };
    }

    /**
     * 根据类型创建元素
     * @param {string} type - 元素类型
     * @param {Object} options - 配置选项
     * @returns {Object|null} 元素对象
     */
    static create(type, options = {}) {
        switch (type) {
            case ElementType.TEXT:
                return this.createText(options);
            case ElementType.RECT:
                return this.createRect(options);
            case ElementType.CIRCLE:
                return this.createCircle(options);
            case ElementType.LINE:
                return this.createLine(options);
            default:
                console.error('Unknown element type:', type);
                return null;
        }
    }
}

// 元素渲染器类
class ElementRenderer {
    constructor(ctx) {
        this.ctx = ctx;
    }

    /**
     * 渲染单个元素
     * @param {Object} element - 元素对象
     */
    render(element) {
        if (!element || element.visible === false) return;

        this.ctx.save();

        // 应用透明度
        this.ctx.globalAlpha = element.opacity ?? 1;

        // 移动到元素中心并旋转
        const centerX = element.x + element.width / 2;
        const centerY = element.y + element.height / 2;
        
        this.ctx.translate(centerX, centerY);
        this.ctx.rotate(Utils.toRadians(element.rotation ?? 0));
        this.ctx.translate(-centerX, -centerY);

        // 根据类型渲染
        switch (element.type) {
            case ElementType.TEXT:
                this.renderText(element);
                break;
            case ElementType.RECT:
                this.renderRect(element);
                break;
            case ElementType.CIRCLE:
                this.renderCircle(element);
                break;
            case ElementType.LINE:
                this.renderLine(element);
                break;
            case ElementType.IMAGE:
                this.renderImage(element);
                break;
            case ElementType.GROUP:
                this.renderGroup(element);
                break;
        }

        this.ctx.restore();
    }

    /**
     * 渲染文本元素
     * @param {Object} element - 文本元素
     */
    renderText(element) {
        // 应用阴影
        if (element.shadow && element.shadow.blur > 0) {
            this.ctx.shadowColor = element.shadow.color;
            this.ctx.shadowBlur = element.shadow.blur;
            this.ctx.shadowOffsetX = element.shadow.offsetX;
            this.ctx.shadowOffsetY = element.shadow.offsetY;
        }

        this.ctx.font = `${element.fontWeight} ${element.fontSize}px ${element.fontFamily}`;
        this.ctx.fillStyle = element.fillColor;
        this.ctx.textAlign = element.textAlign;
        this.ctx.textBaseline = 'top';

        // 应用字间距
        if (element.letterSpacing) {
            this.ctx.letterSpacing = `${element.letterSpacing}px`;
        }

        const lines = element.text.split('\n');
        const lineHeight = element.fontSize * (element.lineHeight ?? 1.5);
        
        lines.forEach((line, index) => {
            let x = element.x;
            if (element.textAlign === 'center') {
                x = element.x + element.width / 2;
            } else if (element.textAlign === 'right') {
                x = element.x + element.width;
            }
            
            const y = element.y + index * lineHeight;
            
            // 绘制文字描边
            if (element.textStrokeWidth > 0 && element.textStrokeColor !== 'transparent') {
                this.ctx.strokeStyle = element.textStrokeColor;
                this.ctx.lineWidth = element.textStrokeWidth;
                this.ctx.strokeText(line, x, y);
            }
            
            this.ctx.fillText(line, x, y);
        });

        // 重置字间距
        this.ctx.letterSpacing = '0px';
    }

    /**
     * 渲染矩形元素
     * @param {Object} element - 矩形元素
     */
    renderRect(element) {
        // 应用阴影
        if (element.shadow && element.shadow.blur > 0) {
            this.ctx.shadowColor = element.shadow.color;
            this.ctx.shadowBlur = element.shadow.blur;
            this.ctx.shadowOffsetX = element.shadow.offsetX;
            this.ctx.shadowOffsetY = element.shadow.offsetY;
        }

        // 填充
        if (element.fillColor && element.fillColor !== 'transparent') {
            this.ctx.fillStyle = element.fillColor;
            if (element.borderRadius > 0) {
                this.roundRect(
                    element.x,
                    element.y,
                    element.width,
                    element.height,
                    element.borderRadius
                );
                this.ctx.fill();
            } else {
                this.ctx.fillRect(element.x, element.y, element.width, element.height);
            }
        }

        // 描边
        if (element.strokeWidth > 0 && element.strokeColor !== 'transparent') {
            this.ctx.strokeStyle = element.strokeColor;
            this.ctx.lineWidth = element.strokeWidth;
            if (element.borderRadius > 0) {
                this.roundRect(
                    element.x,
                    element.y,
                    element.width,
                    element.height,
                    element.borderRadius
                );
                this.ctx.stroke();
            } else {
                this.ctx.strokeRect(element.x, element.y, element.width, element.height);
            }
        }
    }

    /**
     * 渲染圆形元素
     * @param {Object} element - 圆形元素
     */
    renderCircle(element) {
        // 应用阴影
        if (element.shadow && element.shadow.blur > 0) {
            this.ctx.shadowColor = element.shadow.color;
            this.ctx.shadowBlur = element.shadow.blur;
            this.ctx.shadowOffsetX = element.shadow.offsetX;
            this.ctx.shadowOffsetY = element.shadow.offsetY;
        }

        const centerX = element.x + element.width / 2;
        const centerY = element.y + element.height / 2;
        const radiusX = element.width / 2;
        const radiusY = element.height / 2;

        this.ctx.beginPath();
        this.ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);

        // 填充
        if (element.fillColor && element.fillColor !== 'transparent') {
            this.ctx.fillStyle = element.fillColor;
            this.ctx.fill();
        }

        // 描边
        if (element.strokeWidth > 0 && element.strokeColor !== 'transparent') {
            this.ctx.strokeStyle = element.strokeColor;
            this.ctx.lineWidth = element.strokeWidth;
            this.ctx.stroke();
        }
    }

    /**
     * 渲染线条元素
     * @param {Object} element - 线条元素
     */
    renderLine(element) {
        if (element.strokeWidth <= 0) return;

        this.ctx.beginPath();
        this.ctx.moveTo(element.x, element.y + element.height / 2);
        this.ctx.lineTo(element.x + element.width, element.y + element.height / 2);
        
        this.ctx.strokeStyle = element.strokeColor;
        this.ctx.lineWidth = element.strokeWidth;
        
        // 线条样式
        if (element.lineStyle === 'dashed') {
            this.ctx.setLineDash([10, 5]);
        } else if (element.lineStyle === 'dotted') {
            this.ctx.setLineDash([2, 4]);
        }
        
        this.ctx.stroke();
        this.ctx.setLineDash([]);
    }

    /**
     * 渲染图片元素
     * @param {Object} element - 图片元素
     */
    renderImage(element) {
        if (!element.imageObj) return;

        this.ctx.save();

        // 应用圆角裁剪
        if (element.borderRadius > 0) {
            this.roundRect(
                element.x,
                element.y,
                element.width,
                element.height,
                element.borderRadius
            );
            this.ctx.clip();
        }

        // 应用滤镜
        const filters = [];
        if (element.filters) {
            if (element.filters.brightness !== 100) {
                filters.push(`brightness(${element.filters.brightness}%)`);
            }
            if (element.filters.contrast !== 100) {
                filters.push(`contrast(${element.filters.contrast}%)`);
            }
            if (element.filters.saturate !== 100) {
                filters.push(`saturate(${element.filters.saturate}%)`);
            }
            if (element.filters.blur > 0) {
                filters.push(`blur(${element.filters.blur}px)`);
            }
        }
        if (filters.length > 0) {
            this.ctx.filter = filters.join(' ');
        }

        // 应用翻转
        let scaleX = element.flipH ? -1 : 1;
        let scaleY = element.flipV ? -1 : 1;
        
        if (element.flipH || element.flipV) {
            const centerX = element.x + element.width / 2;
            const centerY = element.y + element.height / 2;
            this.ctx.translate(centerX, centerY);
            this.ctx.scale(scaleX, scaleY);
            this.ctx.translate(-centerX, -centerY);
        }

        // 应用阴影
        if (element.shadow && element.shadow.blur > 0) {
            this.ctx.shadowColor = element.shadow.color;
            this.ctx.shadowBlur = element.shadow.blur;
            this.ctx.shadowOffsetX = element.shadow.offsetX;
            this.ctx.shadowOffsetY = element.shadow.offsetY;
        }

        // 绘制图片
        this.ctx.drawImage(
            element.imageObj,
            element.x,
            element.y,
            element.width,
            element.height
        );

        // 描边
        if (element.strokeWidth > 0 && element.strokeColor !== 'transparent') {
            this.ctx.strokeStyle = element.strokeColor;
            this.ctx.lineWidth = element.strokeWidth;
            this.ctx.strokeRect(element.x, element.y, element.width, element.height);
        }

        this.ctx.restore();
    }

    /**
     * 渲染组合元素
     * @param {Object} element - 组合元素
     */
    renderGroup(element) {
        if (!element.children || element.children.length === 0) return;

        // 计算组合的变换
        const groupCenterX = element.x + element.width / 2;
        const groupCenterY = element.y + element.height / 2;

        element.children.forEach(child => {
            this.ctx.save();

            // 子元素的位置是相对于组合左上角的
            // 计算子元素在画布上的绝对中心位置
            const childAbsCenterX = element.x + child.x + child.width / 2;
            const childAbsCenterY = element.y + child.y + child.height / 2;

            // 计算子元素相对于组合中心的位置
            const relativeX = childAbsCenterX - groupCenterX;
            const relativeY = childAbsCenterY - groupCenterY;

            // 应用组合的旋转
            this.ctx.translate(groupCenterX, groupCenterY);
            this.ctx.rotate(Utils.toRadians(element.rotation ?? 0));
            this.ctx.translate(relativeX, relativeY);
            this.ctx.rotate(Utils.toRadians(child.rotation ?? 0));
            this.ctx.translate(-child.width / 2, -child.height / 2);

            // 应用组合的不透明度
            this.ctx.globalAlpha = (element.opacity ?? 1) * (child.opacity ?? 1);

            // 渲染子元素
            this.renderChild(child);

            this.ctx.restore();
        });
    }

    /**
     * 渲染组合内的子元素
     * @param {Object} child - 子元素
     */
    renderChild(child) {
        switch (child.type) {
            case ElementType.TEXT:
                this.renderText({ ...child, x: 0, y: 0 });
                break;
            case ElementType.RECT:
                this.renderRect({ ...child, x: 0, y: 0 });
                break;
            case ElementType.CIRCLE:
                this.renderCircle({ ...child, x: 0, y: 0 });
                break;
            case ElementType.LINE:
                this.renderLine({ ...child, x: 0, y: 0 });
                break;
            case ElementType.IMAGE:
                this.renderImage({ ...child, x: 0, y: 0 });
                break;
        }
    }

    /**
     * 绘制圆角矩形路径
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} width - 宽度
     * @param {number} height - 高度
     * @param {number} radius - 圆角半径
     */
    roundRect(x, y, width, height, radius) {
        const r = Math.min(radius, width / 2, height / 2);
        this.ctx.beginPath();
        this.ctx.moveTo(x + r, y);
        this.ctx.lineTo(x + width - r, y);
        this.ctx.quadraticCurveTo(x + width, y, x + width, y + r);
        this.ctx.lineTo(x + width, y + height - r);
        this.ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
        this.ctx.lineTo(x + r, y + height);
        this.ctx.quadraticCurveTo(x, y + height, x, y + height - r);
        this.ctx.lineTo(x, y + r);
        this.ctx.quadraticCurveTo(x, y, x + r, y);
        this.ctx.closePath();
    }
}

// 元素管理器类
class ElementManager {
    constructor() {
        this.elements = [];
        this.selectedIds = new Set();
        this.imagesCache = new Map();
    }

    /**
     * 添加元素
     * @param {Object} element - 元素对象
     * @returns {Object} 添加的元素
     */
    add(element) {
        if (!element) return null;
        
        // 设置zIndex为当前最大+1
        element.zIndex = this.getMaxZIndex() + 1;
        this.elements.push(element);
        return element;
    }

    /**
     * 删除元素
     * @param {string} id - 元素ID
     * @returns {boolean} 是否成功删除
     */
    remove(id) {
        const index = this.elements.findIndex(e => e.id === id);
        if (index === -1) return false;
        
        this.elements.splice(index, 1);
        this.selectedIds.delete(id);
        return true;
    }

    /**
     * 批量删除元素
     * @param {Array} ids - 元素ID数组
     * @returns {number} 删除的元素数量
     */
    removeMany(ids) {
        let count = 0;
        ids.forEach(id => {
            if (this.remove(id)) count++;
        });
        return count;
    }

    /**
     * 获取元素
     * @param {string} id - 元素ID
     * @returns {Object|null} 元素对象
     */
    get(id) {
        return this.elements.find(e => e.id === id) || null;
    }

    /**
     * 通过ID获取元素（别名）
     * @param {string} id - 元素ID
     * @returns {Object|null} 元素对象
     */
    getById(id) {
        return this.get(id);
    }

    /**
     * 获取所有元素（按zIndex排序）
     * @returns {Array} 元素数组
     */
    getAll() {
        return [...this.elements].sort((a, b) => a.zIndex - b.zIndex);
    }

    /**
     * 获取所有可见元素
     * @returns {Array} 可见元素数组
     */
    getVisible() {
        return this.getAll().filter(e => e.visible !== false);
    }

    /**
     * 获取所有未锁定元素
     * @returns {Array} 未锁定元素数组
     */
    getUnlocked() {
        return this.getAll().filter(e => e.locked !== true);
    }

    /**
     * 获取选中的元素
     * @returns {Array} 选中的元素数组
     */
    getSelected() {
        return this.elements.filter(e => this.selectedIds.has(e.id));
    }

    /**
     * 获取第一个选中的元素
     * @returns {Object|null} 选中的元素
     */
    getFirstSelected() {
        const selected = this.getSelected();
        return selected.length > 0 ? selected[0] : null;
    }

    /**
     * 设置选中元素（单选）
     * @param {string|null} id - 元素ID
     */
    setSelected(id) {
        this.selectedIds.clear();
        if (id) {
            this.selectedIds.add(id);
        }
    }

    /**
     * 添加选中元素（多选）
     * @param {string} id - 元素ID
     */
    addSelected(id) {
        this.selectedIds.add(id);
    }

    /**
     * 移除选中元素
     * @param {string} id - 元素ID
     */
    removeSelected(id) {
        this.selectedIds.delete(id);
    }

    /**
     * 切换选中状态
     * @param {string} id - 元素ID
     */
    toggleSelected(id) {
        if (this.selectedIds.has(id)) {
            this.selectedIds.delete(id);
        } else {
            this.selectedIds.add(id);
        }
    }

    /**
     * 全选
     */
    selectAll() {
        this.elements.forEach(e => {
            if (e.visible !== false) {
                this.selectedIds.add(e.id);
            }
        });
    }

    /**
     * 取消全选
     */
    deselectAll() {
        this.selectedIds.clear();
    }

    /**
     * 更新元素属性
     * @param {string} id - 元素ID
     * @param {Object} props - 要更新的属性
     * @returns {boolean} 是否成功更新
     */
    update(id, props) {
        const element = this.get(id);
        if (!element) return false;
        
        Object.assign(element, props);
        return true;
    }

    /**
     * 批量更新元素属性
     * @param {Array} ids - 元素ID数组
     * @param {Object} props - 要更新的属性
     */
    updateMany(ids, props) {
        ids.forEach(id => this.update(id, props));
    }

    /**
     * 清空所有元素
     */
    clear() {
        this.elements = [];
        this.selectedIds.clear();
    }

    /**
     * 获取最大zIndex
     * @returns {number}
     */
    getMaxZIndex() {
        if (this.elements.length === 0) return 0;
        return Math.max(...this.elements.map(e => e.zIndex));
    }

    /**
     * 将元素移到顶层
     * @param {string} id - 元素ID
     */
    bringToFront(id) {
        const element = this.get(id);
        if (!element) return;
        
        element.zIndex = this.getMaxZIndex() + 1;
    }

    /**
     * 将元素移到底层
     * @param {string} id - 元素ID
     */
    sendToBack(id) {
        const element = this.get(id);
        if (!element) return;
        
        const minZ = Math.min(...this.elements.map(e => e.zIndex));
        element.zIndex = minZ - 1;
    }

    /**
     * 根据坐标获取元素（从顶层开始）
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @returns {Object|null} 元素对象
     */
    getElementAt(x, y) {
        const sorted = this.getAll().reverse();
        for (const element of sorted) {
            if (element.visible === false || element.locked === true) continue;
            if (Utils.isPointInRotatedRect(x, y, element)) {
                return element;
            }
        }
        return null;
    }

    /**
     * 获取区域内的所有元素
     * @param {Object} rect - 区域 {x, y, width, height}
     * @returns {Array} 元素数组
     */
    getElementsInRect(rect) {
        return this.elements.filter(element => {
            if (element.visible === false || element.locked === true) return false;
            
            const centerX = element.x + element.width / 2;
            const centerY = element.y + element.height / 2;
            
            return centerX >= rect.x && 
                   centerX <= rect.x + rect.width &&
                   centerY >= rect.y && 
                   centerY <= rect.y + rect.height;
        });
    }

    /**
     * 加载图片到缓存
     * @param {Object} element - 图片元素
     * @returns {Promise<boolean>}
     */
    async loadImage(element) {
        if (element.type !== ElementType.IMAGE || !element.src) return false;
        
        try {
            if (this.imagesCache.has(element.src)) {
                element.imageObj = this.imagesCache.get(element.src);
                return true;
            }
            
            const img = await Utils.loadImage(element.src);
            this.imagesCache.set(element.src, img);
            element.imageObj = img;
            return true;
        } catch (error) {
            console.error('Failed to load image:', error);
            return false;
        }
    }

    /**
     * 从数据恢复元素
     * @param {Array} data - 元素数据数组
     */
    restore(data) {
        this.elements = Utils.deepClone(data);
        this.selectedIds.clear();
        
        // 重新加载所有图片
        this.elements.forEach(element => {
            if (element.type === ElementType.IMAGE && element.src) {
                this.loadImage(element);
            }
            // 递归加载组合内的图片
            if (element.type === ElementType.GROUP && element.children) {
                element.children.forEach(child => {
                    if (child.type === ElementType.IMAGE && child.src) {
                        this.loadImage(child);
                    }
                });
            }
        });
    }

    /**
     * 组合选中的元素
     * @returns {Object|null} 组合后的元素
     */
    groupSelected() {
        const selected = this.getSelected();
        if (selected.length < 2) return null;

        // 创建组合
        const group = ElementFactory.createGroup(selected);
        
        // 删除原元素
        selected.forEach(el => this.remove(el.id));
        
        // 添加组合
        this.add(group);
        
        // 选中组合
        this.setSelected(group.id);
        
        return group;
    }

    /**
     * 取消组合
     * @param {string} groupId - 组合元素ID
     * @returns {Array|null} 解组后的元素数组
     */
    ungroup(groupId) {
        const group = this.get(groupId);
        if (!group || group.type !== ElementType.GROUP) return null;

        // 删除组合
        this.remove(groupId);

        // 恢复子元素
        const restored = [];
        if (group.children) {
            group.children.forEach(child => {
                // 将子元素的相对位置转换为绝对位置（加上组合的位置）
                child.x = group.x + child.x;
                child.y = group.y + child.y;
                child.zIndex = this.getMaxZIndex() + 1;
                this.elements.push(child);
                restored.push(child);
            });
        }

        return restored;
    }

    /**
     * 复制元素
     * @param {string} id - 元素ID
     * @returns {Object|null} 复制的元素
     */
    duplicate(id) {
        const element = this.get(id);
        if (!element) return null;

        const copy = Utils.deepClone(element);
        copy.id = Utils.generateId();
        copy.x += 20;
        copy.y += 20;
        copy.zIndex = this.getMaxZIndex() + 1;
        
        // 复制图片对象引用
        if (copy.type === ElementType.IMAGE && copy.src) {
            copy.imageObj = element.imageObj;
        }

        this.elements.push(copy);
        return copy;
    }

    /**
     * 批量复制元素
     * @param {Array} ids - 元素ID数组
     * @returns {Array} 复制的元素数组
     */
    duplicateMany(ids) {
        return ids.map(id => this.duplicate(id)).filter(Boolean);
    }
}
