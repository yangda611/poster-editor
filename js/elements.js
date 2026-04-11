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
            name: options.name ?? '文本',
            x: options.x ?? 50,
            y: options.y ?? 50,
            width: options.width ?? 200,
            height: options.height ?? 40,
            rotation: 0,
            zIndex: options.zIndex ?? 0,
            visible: true,
            locked: false,
            text: options.text ?? '双击编辑文本',
            fontSize: options.fontSize ?? 24,
            fontFamily: options.fontFamily ?? "'Microsoft YaHei', sans-serif",
            fontWeight: options.fontWeight ?? 'normal',
            fillColor: options.fillColor ?? '#333333',
            strokeColor: options.strokeColor ?? 'transparent',
            strokeWidth: 0,
            opacity: 1,
            textAlign: 'left',
            letterSpacing: 0,
            lineHeight: 1.2,
            shadow: { x: 0, y: 0, blur: 0, color: 'rgba(0,0,0,0)' }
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
            name: options.name ?? '矩形',
            x: options.x ?? 50,
            y: options.y ?? 50,
            width: options.width ?? 150,
            height: options.height ?? 100,
            rotation: 0,
            zIndex: options.zIndex ?? 0,
            visible: true,
            locked: false,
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
            name: options.name ?? '圆形',
            x: options.x ?? 50,
            y: options.y ?? 50,
            width: options.width ?? 120,
            height: options.height ?? 120,
            rotation: 0,
            zIndex: options.zIndex ?? 0,
            visible: true,
            locked: false,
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
            name: options.name ?? '线条',
            x: options.x ?? 50,
            y: options.y ?? 50,
            width: options.width ?? 200,
            height: options.height ?? 2,
            rotation: 0,
            zIndex: options.zIndex ?? 0,
            visible: true,
            locked: false,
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
            name: options.name ?? '图片',
            x: options.x ?? 50,
            y: options.y ?? 50,
            width: options.width ?? 200,
            height: options.height ?? 200,
            rotation: 0,
            zIndex: options.zIndex ?? 0,
            visible: true,
            locked: false,
            src: src,
            fillColor: 'transparent',
            strokeColor: options.strokeColor ?? 'transparent',
            strokeWidth: 0,
            opacity: 1,
            borderRadius: 0,
            objectFit: 'cover', // cover, contain, fill
            flipH: false,
            flipV: false,
            filters: {
                brightness: 100,
                contrast: 100,
                saturate: 100,
                blur: 0,
                grayscale: 0
            }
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
        if (!element || !element.visible) return;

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
            case 'group':
                this.renderGroup(element);
                break;
        }
    }

    /**
     * 渲染组合元素
     * @param {Object} group - 组合元素
     */
    renderGroup(group) {
        // 渲染组合内的所有子元素
        if (group._childElements) {
            group._childElements.forEach(child => {
                // 计算子元素在组合中的实际位置
                const originalX = child.x;
                const originalY = child.y;
                
                child.x = group.x + (child._offsetX || 0);
                child.y = group.y + (child._offsetY || 0);
                
                // 递归渲染子元素
                this.render(child);
                
                child.x = originalX;
                child.y = originalY;
            });
        }
        
        // 渲染组合边框（仅调试）
        // this.ctx.save();
        // this.ctx.setLineDash([5, 5]);
        // this.ctx.strokeStyle = 'rgba(74, 144, 217, 0.3)';
        // this.ctx.lineWidth = 1;
        // this.ctx.strokeRect(group.x, group.y, group.width, group.height);
        // this.ctx.restore();
    }

    /**
     * 渲染文本元素
     * @param {Object} element - 文本元素
     */
    renderText(element) {
        this.ctx.font = `${element.fontWeight} ${element.fontSize}px ${element.fontFamily}`;
        this.ctx.fillStyle = element.fillColor;
        this.ctx.textAlign = element.textAlign || 'left';
        this.ctx.textBaseline = 'top';
        this.ctx.letterSpacing = `${element.letterSpacing || 0}px`;

        // 应用阴影
        if (element.shadow && element.shadow.blur > 0) {
            this.ctx.shadowColor = element.shadow.color || 'rgba(0,0,0,0.5)';
            this.ctx.shadowBlur = element.shadow.blur;
            this.ctx.shadowOffsetX = element.shadow.x || 0;
            this.ctx.shadowOffsetY = element.shadow.y || 0;
        }

        // 描边
        if (element.strokeWidth > 0 && element.strokeColor !== 'transparent') {
            this.ctx.strokeStyle = element.strokeColor;
            this.ctx.lineWidth = element.strokeWidth;
            this.ctx.lineJoin = 'round';
        }

        const lines = element.text.split('\n');
        const lineHeight = element.fontSize * (element.lineHeight ?? 1.2);
        
        lines.forEach((line, index) => {
            let x = element.x;
            if (element.textAlign === 'center') {
                x = element.x + element.width / 2;
            } else if (element.textAlign === 'right') {
                x = element.x + element.width;
            }

            const y = element.y + index * lineHeight;
            
            if (element.strokeWidth > 0) {
                this.ctx.strokeText(line, x, y);
            }
            this.ctx.fillText(line, x, y);
        });

        this.ctx.shadowColor = 'transparent';
        this.ctx.shadowBlur = 0;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 0;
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

        this.ctx.save();

        // 应用滤镜
        if (element.filters) {
            const filters = [];
            if (element.filters.brightness !== 100) filters.push(`brightness(${element.filters.brightness}%)`);
            if (element.filters.contrast !== 100) filters.push(`contrast(${element.filters.contrast}%)`);
            if (element.filters.saturate !== 100) filters.push(`saturate(${element.filters.saturate}%)`);
            if (element.filters.blur > 0) filters.push(`blur(${element.filters.blur}px)`);
            if (element.filters.grayscale > 0) filters.push(`grayscale(${element.filters.grayscale}%)`);
            
            if (filters.length > 0) {
                this.ctx.filter = filters.join(' ');
            }
        }

        // 应用翻转
        let transformX = 1;
        let transformY = 1;
        let offsetX = 0;
        let offsetY = 0;

        if (element.flipH) {
            transformX = -1;
            offsetX = element.width;
        }
        if (element.flipV) {
            transformY = -1;
            offsetY = element.height;
        }

        // 绘制图片（支持圆角）
        if (element.borderRadius > 0) {
            this.ctx.beginPath();
            this.roundRect(
                element.x,
                element.y,
                element.width,
                element.height,
                element.borderRadius
            );
            this.ctx.clip();
        }

        this.ctx.translate(element.x + offsetX, element.y + offsetY);
        this.ctx.scale(transformX, transformY);

        this.ctx.drawImage(
            element.imageObj,
            0,
            0,
            element.width,
            element.height
        );

        this.ctx.restore();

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
        this.selectedIds = []; // 多选ID数组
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
     * 获取所有选中元素
     * @returns {Array} 选中的元素数组
     */
    getAllSelected() {
        return this.selectedIds.map(id => this.get(id)).filter(Boolean);
    }

    /**
     * 设置选中元素
     * @param {string|null} id - 元素ID
     * @param {boolean} multiSelect - 是否多选模式
     */
    setSelected(id, multiSelect = false) {
        if (multiSelect && id) {
            const index = this.selectedIds.indexOf(id);
            if (index === -1) {
                this.selectedIds.push(id);
            } else {
                this.selectedIds.splice(index, 1);
            }
            this.selectedId = this.selectedIds.length > 0 ? this.selectedIds[this.selectedIds.length - 1] : null;
        } else {
            this.selectedId = id;
            this.selectedIds = id ? [id] : [];
        }
    }

    /**
     * 设置多个选中元素
     * @param {Array} ids - 元素ID数组
     */
    setSelectedIds(ids) {
        this.selectedIds = ids;
        this.selectedId = ids.length > 0 ? ids[ids.length - 1] : null;
    }

    /**
     * 组合选中的元素
     */
    groupSelected() {
        if (this.selectedIds.length < 2) {
            return false;
        }

        const groupId = Utils.generateId();
        const elements = this.getAllSelected();
        
        // 计算组合边界
        const minX = Math.min(...elements.map(e => e.x));
        const minY = Math.min(...elements.map(e => e.y));
        const maxX = Math.max(...elements.map(e => e.x + e.width));
        const maxY = Math.max(...elements.map(e => e.y + e.height));
        
        // 创建组合元素
        const group = {
            id: groupId,
            type: 'group',
            name: `组合 ${this.elements.filter(e => e.type === 'group').length + 1}`,
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY,
            rotation: 0,
            opacity: 1,
            zIndex: Math.max(...elements.map(e => e.zIndex)),
            visible: true,
            locked: false,
            children: this.selectedIds.slice()
        };
        
        // 记录每个元素相对于组合的偏移并标记为组合成员（隐藏）
        elements.forEach(e => {
            e._offsetX = e.x - minX;
            e._offsetY = e.y - minY;
            e.parentId = groupId;
            e._inGroup = true;
        });
        
        // 保存子元素引用到组合对象
        group._childElements = elements.map(e => Utils.deepClone(e));
        
        // 移除原始元素
        this.selectedIds.forEach(id => {
            const index = this.elements.findIndex(e => e.id === id);
            if (index !== -1) {
                this.elements.splice(index, 1);
            }
        });
        
        // 添加组合元素
        this.elements.push(group);
        this.selectedId = groupId;
        this.selectedIds = [groupId];
        
        return true;
    }

    /**
     * 取消组合选中的元素
     */
    ungroupSelected() {
        const groups = this.getAllSelected().filter(e => e.type === 'group');
        if (groups.length === 0) {
            return false;
        }

        const newSelectedIds = [];
        
        groups.forEach(group => {
            // 从组合中恢复子元素
            if (group._childElements) {
                group._childElements.forEach(child => {
                    // 恢复子元素的绝对位置
                    child.x = group.x + (child._offsetX || 0);
                    child.y = group.y + (child._offsetY || 0);
                    delete child._offsetX;
                    delete child._offsetY;
                    delete child.parentId;
                    delete child._inGroup;
                    
                    // 重新生成ID避免冲突
                    child.id = Utils.generateId();
                    
                    this.elements.push(child);
                    newSelectedIds.push(child.id);
                });
            }
            
            // 删除组合元素
            const index = this.elements.findIndex(e => e.id === group.id);
            if (index !== -1) {
                this.elements.splice(index, 1);
            }
        });
        
        this.selectedIds = newSelectedIds;
        this.selectedId = newSelectedIds.length > 0 ? newSelectedIds[0] : null;
        
        return true;
    }

    /**
     * 全选
     */
    selectAll() {
        this.selectedIds = this.elements.map(e => e.id);
        this.selectedId = this.selectedIds.length > 0 ? this.selectedIds[this.selectedIds.length - 1] : null;
    }

    /**
     * 取消选中
     */
    deselectAll() {
        this.selectedId = null;
        this.selectedIds = [];
    }

    /**
     * 切换图层显示状态
     * @param {string} id - 元素ID
     */
    toggleVisibility(id) {
        const element = this.get(id);
        if (element) {
            element.visible = !element.visible;
        }
    }

    /**
     * 切换图层锁定状态
     * @param {string} id - 元素ID
     */
    toggleLocked(id) {
        const element = this.get(id);
        if (element) {
            element.locked = !element.locked;
        }
    }

    /**
     * 重命名图层
     * @param {string} id - 元素ID
     * @param {string} name - 新名称
     */
    rename(id, name) {
        const element = this.get(id);
        if (element) {
            element.name = name;
        }
    }

    /**
     * 上移一层
     * @param {string} id - 元素ID
     */
    moveUp(id) {
        const element = this.get(id);
        if (!element) return;
        
        const sorted = this.getAll();
        const currentIndex = sorted.findIndex(e => e.id === id);
        if (currentIndex < sorted.length - 1) {
            const nextElement = sorted[currentIndex + 1];
            const tempZ = element.zIndex;
            element.zIndex = nextElement.zIndex;
            nextElement.zIndex = tempZ;
        }
    }

    /**
     * 下移一层
     * @param {string} id - 元素ID
     */
    moveDown(id) {
        const element = this.get(id);
        if (!element) return;
        
        const sorted = this.getAll();
        const currentIndex = sorted.findIndex(e => e.id === id);
        if (currentIndex > 0) {
            const prevElement = sorted[currentIndex - 1];
            const tempZ = element.zIndex;
            element.zIndex = prevElement.zIndex;
            prevElement.zIndex = tempZ;
        }
    }

    /**
     * 移动图层到指定位置
     * @param {string} draggedId - 被拖拽的元素ID
     * @param {string} targetId - 目标位置元素ID
     * @param {string} position - 'before'或'after'
     */
    moveLayer(draggedId, targetId, position = 'before') {
        const dragged = this.get(draggedId);
        const target = this.get(targetId);
        if (!dragged || !target || draggedId === targetId) return;

        const sorted = this.getAll();
        const targetIndex = sorted.findIndex(e => e.id === targetId);
        
        // 重新计算所有zIndex
        sorted.forEach((e, i) => {
            e.zIndex = i;
        });

        // 从原位置移除
        const draggedIndex = sorted.findIndex(e => e.id === draggedId);
        sorted.splice(draggedIndex, 1);

        // 插入到新位置
        const newIndex = position === 'before' ? targetIndex : targetIndex + 1;
        const adjustedIndex = draggedIndex < targetIndex ? newIndex - 1 : newIndex;
        sorted.splice(adjustedIndex, 0, dragged);

        // 重新分配zIndex
        sorted.forEach((e, i) => {
            e.zIndex = i;
        });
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
