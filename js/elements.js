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
    IMAGE: 'image'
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
            textAlign: 'left',
            lineHeight: 1.2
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
            borderRadius: 0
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
            opacity: 1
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
            lineStyle: 'solid' // solid, dashed, dotted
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
            objectFit: 'cover' // cover, contain, fill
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
        if (!element) return;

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
        }

        this.ctx.restore();
    }

    /**
     * 渲染文本元素
     * @param {Object} element - 文本元素
     */
    renderText(element) {
        this.ctx.font = `${element.fontWeight} ${element.fontSize}px ${element.fontFamily}`;
        this.ctx.fillStyle = element.fillColor;
        this.ctx.textAlign = element.textAlign;
        this.ctx.textBaseline = 'top';

        const lines = element.text.split('\n');
        const lineHeight = element.fontSize * (element.lineHeight ?? 1.2);
        
        lines.forEach((line, index) => {
            let x = element.x;
            if (element.textAlign === 'center') {
                x = element.x + element.width / 2;
            } else if (element.textAlign === 'right') {
                x = element.x + element.width;
            }
            
            this.ctx.fillText(
                line,
                x,
                element.y + index * lineHeight
            );
        });
    }

    /**
     * 渲染矩形元素
     * @param {Object} element - 矩形元素
     */
    renderRect(element) {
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
        this.selectedId = null;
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
        if (this.selectedId === id) {
            this.selectedId = null;
        }
        return true;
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
     * 获取所有元素（按zIndex排序）
     * @returns {Array} 元素数组
     */
    getAll() {
        return [...this.elements].sort((a, b) => a.zIndex - b.zIndex);
    }

    /**
     * 获取选中元素
     * @returns {Object|null} 选中的元素
     */
    getSelected() {
        return this.selectedId ? this.get(this.selectedId) : null;
    }

    /**
     * 设置选中元素
     * @param {string|null} id - 元素ID
     */
    setSelected(id) {
        this.selectedId = id;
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
     * 清空所有元素
     */
    clear() {
        this.elements = [];
        this.selectedId = null;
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
            if (Utils.isPointInRotatedRect(x, y, element)) {
                return element;
            }
        }
        return null;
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
        this.selectedId = null;
        
        // 重新加载所有图片
        this.elements.forEach(element => {
            if (element.type === ElementType.IMAGE && element.src) {
                this.loadImage(element);
            }
        });
    }
}
