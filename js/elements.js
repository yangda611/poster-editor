/**
 * 元素管理模块
 * 定义和创建各种类型的画布元素
 */

const ElementType = {
    TEXT: 'text',
    RECT: 'rect',
    CIRCLE: 'circle',
    LINE: 'line',
    IMAGE: 'image',
    GROUP: 'group'
};

class ElementFactory {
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
            name: options.name ?? null,
            locked: false,
            hidden: false,
            text: options.text ?? '双击编辑文本',
            fontSize: options.fontSize ?? 24,
            fontFamily: options.fontFamily ?? "'Microsoft YaHei', sans-serif",
            fontWeight: options.fontWeight ?? 'normal',
            fontStyle: options.fontStyle ?? 'normal',
            fillColor: options.fillColor ?? '#333333',
            strokeColor: options.strokeColor ?? 'transparent',
            strokeWidth: 0,
            opacity: 1,
            textAlign: 'left',
            lineHeight: 1.4,
            letterSpacing: 0,
            textShadow: null,
            textDecoration: 'none'
        };
    }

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
            name: options.name ?? null,
            locked: false,
            hidden: false,
            fillColor: options.fillColor ?? '#4a90d9',
            strokeColor: options.strokeColor ?? '#357abd',
            strokeWidth: 2,
            opacity: 1,
            borderRadius: 0,
            shadow: null
        };
    }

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
            name: options.name ?? null,
            locked: false,
            hidden: false,
            fillColor: options.fillColor ?? '#e74c3c',
            strokeColor: options.strokeColor ?? '#c0392b',
            strokeWidth: 2,
            opacity: 1,
            shadow: null
        };
    }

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
            name: options.name ?? null,
            locked: false,
            hidden: false,
            fillColor: 'transparent',
            strokeColor: options.strokeColor ?? '#333333',
            strokeWidth: options.strokeWidth ?? 4,
            opacity: 1,
            lineStyle: 'solid'
        };
    }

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
            name: options.name ?? null,
            locked: false,
            hidden: false,
            src: src,
            fillColor: 'transparent',
            strokeColor: options.strokeColor ?? 'transparent',
            strokeWidth: 0,
            opacity: 1,
            objectFit: 'cover',
            borderRadius: 0,
            flipX: false,
            flipY: false,
            filter: 'none',
            crop: null
        };
    }

    static createGroup(children, options = {}) {
        const bounds = GroupManager.calculateBounds(children);
        
        return {
            id: Utils.generateId(),
            type: ElementType.GROUP,
            x: bounds.x,
            y: bounds.y,
            width: bounds.width,
            height: bounds.height,
            rotation: 0,
            zIndex: options.zIndex ?? 0,
            name: options.name ?? '组合',
            locked: false,
            hidden: false,
            children: children.map(child => ({
                ...child,
                relativeX: child.x - bounds.x,
                relativeY: child.y - bounds.y,
                relativeWidth: child.width / bounds.width,
                relativeHeight: child.height / bounds.height
            })),
            opacity: 1
        };
    }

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

class GroupManager {
    static calculateBounds(elements) {
        if (!elements || elements.length === 0) {
            return { x: 0, y: 0, width: 0, height: 0 };
        }
        
        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;
        
        elements.forEach(el => {
            minX = Math.min(minX, el.x);
            minY = Math.min(minY, el.y);
            maxX = Math.max(maxX, el.x + el.width);
            maxY = Math.max(maxY, el.y + el.height);
        });
        
        return {
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY
        };
    }

    static groupElements(elementManager, ids) {
        if (!ids || ids.length < 2) {
            Utils.showToast('请至少选择两个元素进行组合');
            return null;
        }
        
        const elements = ids.map(id => elementManager.get(id)).filter(el => el);
        
        if (elements.length < 2) {
            Utils.showToast('请至少选择两个元素进行组合');
            return null;
        }
        
        const maxZIndex = Math.max(...elements.map(el => el.zIndex));
        const group = ElementFactory.createGroup(elements, { zIndex: maxZIndex + 1 });
        
        ids.forEach(id => elementManager.remove(id));
        elementManager.add(group);
        
        return group;
    }

    static ungroupElement(elementManager, groupId) {
        const group = elementManager.get(groupId);
        if (!group || group.type !== ElementType.GROUP) {
            Utils.showToast('请选择一个组合元素');
            return [];
        }
        
        const children = [];
        const baseZIndex = group.zIndex;
        
        group.children.forEach((childData, index) => {
            const child = { ...childData };
            delete child.relativeX;
            delete child.relativeY;
            delete child.relativeWidth;
            delete child.relativeHeight;
            
            const scaleX = group.width / (childData.width / childData.relativeWidth);
            const scaleY = group.height / (childData.height / childData.relativeHeight);
            
            child.x = group.x + childData.relativeX * (group.width / (childData.width / childData.relativeWidth));
            child.y = group.y + childData.relativeY * (group.height / (childData.height / childData.relativeHeight));
            child.width = childData.relativeWidth * group.width;
            child.height = childData.relativeHeight * group.height;
            child.zIndex = baseZIndex + index;
            child.rotation = (group.rotation || 0) + (child.rotation || 0);
            
            children.push(child);
            elementManager.add(child);
        });
        
        elementManager.remove(groupId);
        
        return children;
    }

    static updateGroupChildren(group) {
        if (!group || group.type !== ElementType.GROUP) return;
        
        group.children.forEach(childData => {
            childData.x = group.x + childData.relativeX * group.width;
            childData.y = group.y + childData.relativeY * group.height;
            childData.width = childData.relativeWidth * group.width;
            childData.height = childData.relativeHeight * group.height;
        });
    }
}

class ElementRenderer {
    constructor(ctx) {
        this.ctx = ctx;
    }

    render(element) {
        if (!element || element.hidden) return;

        this.ctx.save();

        this.ctx.globalAlpha = element.opacity ?? 1;

        const centerX = element.x + element.width / 2;
        const centerY = element.y + element.height / 2;
        
        this.ctx.translate(centerX, centerY);
        this.ctx.rotate(Utils.toRadians(element.rotation ?? 0));
        this.ctx.translate(-centerX, -centerY);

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

    renderText(element) {
        this.ctx.font = `${element.fontStyle || 'normal'} ${element.fontWeight} ${element.fontSize}px ${element.fontFamily}`;
        this.ctx.fillStyle = element.fillColor;
        this.ctx.textAlign = element.textAlign || 'left';
        this.ctx.textBaseline = 'top';

        if (element.textShadow) {
            this.ctx.shadowColor = element.textShadow.color || 'rgba(0,0,0,0.5)';
            this.ctx.shadowBlur = element.textShadow.blur || 4;
            this.ctx.shadowOffsetX = element.textShadow.offsetX || 2;
            this.ctx.shadowOffsetY = element.textShadow.offsetY || 2;
        }

        const lines = element.text.split('\n');
        const lineHeight = element.fontSize * (element.lineHeight ?? 1.4);
        const letterSpacing = element.letterSpacing || 0;
        
        lines.forEach((line, index) => {
            let x = element.x;
            if (element.textAlign === 'center') {
                x = element.x + element.width / 2;
            } else if (element.textAlign === 'right') {
                x = element.x + element.width;
            }
            
            if (letterSpacing > 0) {
                this.renderTextWithSpacing(line, x, element.y + index * lineHeight, letterSpacing);
            } else {
                this.ctx.fillText(line, x, element.y + index * lineHeight);
            }
        });

        this.ctx.shadowColor = 'transparent';
        this.ctx.shadowBlur = 0;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 0;

        if (element.strokeWidth > 0 && element.strokeColor !== 'transparent') {
            this.ctx.strokeStyle = element.strokeColor;
            this.ctx.lineWidth = element.strokeWidth;
            this.ctx.strokeText(element.text, element.x, element.y);
        }

        if (element.textDecoration === 'underline') {
            const textWidth = this.ctx.measureText(element.text).width;
            this.ctx.beginPath();
            this.ctx.moveTo(element.x, element.y + element.fontSize + 2);
            this.ctx.lineTo(element.x + textWidth, element.y + element.fontSize + 2);
            this.ctx.strokeStyle = element.fillColor;
            this.ctx.lineWidth = 1;
            this.ctx.stroke();
        }
    }

    renderTextWithSpacing(text, x, y, spacing) {
        let currentX = x;
        for (let i = 0; i < text.length; i++) {
            this.ctx.fillText(text[i], currentX, y);
            currentX += this.ctx.measureText(text[i]).width + spacing;
        }
    }

    renderRect(element) {
        if (element.shadow) {
            this.ctx.shadowColor = element.shadow.color || 'rgba(0,0,0,0.3)';
            this.ctx.shadowBlur = element.shadow.blur || 10;
            this.ctx.shadowOffsetX = element.shadow.offsetX || 5;
            this.ctx.shadowOffsetY = element.shadow.offsetY || 5;
        }

        if (element.fillColor && element.fillColor !== 'transparent') {
            this.ctx.fillStyle = element.fillColor;
            if (element.borderRadius > 0) {
                this.roundRect(element.x, element.y, element.width, element.height, element.borderRadius);
                this.ctx.fill();
            } else {
                this.ctx.fillRect(element.x, element.y, element.width, element.height);
            }
        }

        this.ctx.shadowColor = 'transparent';
        this.ctx.shadowBlur = 0;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 0;

        if (element.strokeWidth > 0 && element.strokeColor !== 'transparent') {
            this.ctx.strokeStyle = element.strokeColor;
            this.ctx.lineWidth = element.strokeWidth;
            if (element.borderRadius > 0) {
                this.roundRect(element.x, element.y, element.width, element.height, element.borderRadius);
                this.ctx.stroke();
            } else {
                this.ctx.strokeRect(element.x, element.y, element.width, element.height);
            }
        }
    }

    renderCircle(element) {
        const centerX = element.x + element.width / 2;
        const centerY = element.y + element.height / 2;
        const radiusX = element.width / 2;
        const radiusY = element.height / 2;

        if (element.shadow) {
            this.ctx.shadowColor = element.shadow.color || 'rgba(0,0,0,0.3)';
            this.ctx.shadowBlur = element.shadow.blur || 10;
            this.ctx.shadowOffsetX = element.shadow.offsetX || 5;
            this.ctx.shadowOffsetY = element.shadow.offsetY || 5;
        }

        this.ctx.beginPath();
        this.ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);

        if (element.fillColor && element.fillColor !== 'transparent') {
            this.ctx.fillStyle = element.fillColor;
            this.ctx.fill();
        }

        this.ctx.shadowColor = 'transparent';

        if (element.strokeWidth > 0 && element.strokeColor !== 'transparent') {
            this.ctx.strokeStyle = element.strokeColor;
            this.ctx.lineWidth = element.strokeWidth;
            this.ctx.stroke();
        }
    }

    renderLine(element) {
        if (element.strokeWidth <= 0) return;

        this.ctx.beginPath();
        this.ctx.moveTo(element.x, element.y + element.height / 2);
        this.ctx.lineTo(element.x + element.width, element.y + element.height / 2);
        
        this.ctx.strokeStyle = element.strokeColor;
        this.ctx.lineWidth = element.strokeWidth;
        
        if (element.lineStyle === 'dashed') {
            this.ctx.setLineDash([10, 5]);
        } else if (element.lineStyle === 'dotted') {
            this.ctx.setLineDash([2, 4]);
        }
        
        this.ctx.stroke();
        this.ctx.setLineDash([]);
    }

    renderImage(element) {
        if (!element.imageObj) return;

        this.ctx.save();

        const centerX = element.x + element.width / 2;
        const centerY = element.y + element.height / 2;

        if (element.flipX || element.flipY) {
            this.ctx.translate(centerX, centerY);
            this.ctx.scale(element.flipX ? -1 : 1, element.flipY ? -1 : 1);
            this.ctx.translate(-centerX, -centerY);
        }

        if (element.filter && element.filter !== 'none') {
            this.ctx.filter = element.filter;
        }

        if (element.borderRadius > 0) {
            this.roundRect(element.x, element.y, element.width, element.height, element.borderRadius);
            this.ctx.clip();
        }

        this.ctx.drawImage(
            element.imageObj,
            element.x,
            element.y,
            element.width,
            element.height
        );

        this.ctx.filter = 'none';
        this.ctx.restore();

        if (element.strokeWidth > 0 && element.strokeColor !== 'transparent') {
            this.ctx.strokeStyle = element.strokeColor;
            this.ctx.lineWidth = element.strokeWidth;
            if (element.borderRadius > 0) {
                this.roundRect(element.x, element.y, element.width, element.height, element.borderRadius);
                this.ctx.stroke();
            } else {
                this.ctx.strokeRect(element.x, element.y, element.width, element.height);
            }
        }
    }

    renderGroup(element) {
        if (!element.children || element.children.length === 0) return;

        element.children.forEach(childData => {
            const child = { ...childData };
            child.x = element.x + childData.relativeX * element.width;
            child.y = element.y + childData.relativeY * element.height;
            child.width = childData.relativeWidth * element.width;
            child.height = childData.relativeHeight * element.height;
            child.rotation = (element.rotation || 0) + (child.rotation || 0);
            child.opacity = (element.opacity ?? 1) * (child.opacity ?? 1);
            
            this.render(child);
        });
    }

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

class ElementManager {
    constructor() {
        this.elements = [];
        this.selectedId = null;
        this.selectedIds = new Set();
        this.imagesCache = new Map();
        this.clipboard = null;
    }

    add(element) {
        if (!element) return null;
        
        element.zIndex = this.getMaxZIndex() + 1;
        this.elements.push(element);
        
        document.dispatchEvent(new CustomEvent('element:added', { detail: element }));
        
        return element;
    }

    remove(id) {
        const index = this.elements.findIndex(e => e.id === id);
        if (index === -1) return false;
        
        this.elements.splice(index, 1);
        if (this.selectedId === id) {
            this.selectedId = null;
        }
        this.selectedIds.delete(id);
        
        document.dispatchEvent(new CustomEvent('element:removed', { detail: { id } }));
        
        return true;
    }

    get(id) {
        return this.elements.find(e => e.id === id) || null;
    }

    getAll() {
        return [...this.elements].sort((a, b) => a.zIndex - b.zIndex);
    }

    getSelected() {
        return this.selectedId ? this.get(this.selectedId) : null;
    }

    setSelected(id) {
        this.selectedId = id;
    }

    update(id, props) {
        const element = this.get(id);
        if (!element) return false;
        
        Object.assign(element, props);
        
        document.dispatchEvent(new CustomEvent('element:updated', { detail: element }));
        
        return true;
    }

    clear() {
        this.elements = [];
        this.selectedId = null;
        this.selectedIds.clear();
    }

    getMaxZIndex() {
        if (this.elements.length === 0) return 0;
        return Math.max(...this.elements.map(e => e.zIndex));
    }

    bringToFront(id) {
        const element = this.get(id);
        if (!element) return;
        
        element.zIndex = this.getMaxZIndex() + 1;
    }

    sendToBack(id) {
        const element = this.get(id);
        if (!element) return;
        
        const minZ = Math.min(...this.elements.map(e => e.zIndex));
        element.zIndex = minZ - 1;
    }

    getElementAt(x, y) {
        const sorted = this.getAll().reverse();
        for (const element of sorted) {
            if (element.hidden) continue;
            if (Utils.isPointInRotatedRect(x, y, element)) {
                return element;
            }
        }
        return null;
    }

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

    restore(data) {
        this.elements = Utils.deepClone(data);
        this.selectedId = null;
        this.selectedIds.clear();
        
        this.elements.forEach(element => {
            if (element.type === ElementType.IMAGE && element.src) {
                this.loadImage(element);
            }
        });
    }

    copySelected() {
        const selected = this.getSelected();
        if (!selected) return null;
        
        this.clipboard = Utils.deepClone(selected);
        return this.clipboard;
    }

    copyMultiple(ids) {
        if (!ids || ids.length === 0) return null;
        
        const elements = ids.map(id => this.get(id)).filter(el => el);
        if (elements.length === 0) return null;
        
        this.clipboard = Utils.deepClone(elements);
        return this.clipboard;
    }

    paste(offset = 20) {
        if (!this.clipboard) return [];
        
        const pasted = [];
        
        if (Array.isArray(this.clipboard)) {
            this.clipboard.forEach(item => {
                const clone = Utils.deepClone(item);
                clone.id = Utils.generateId();
                clone.x += offset;
                clone.y += offset;
                clone.zIndex = this.getMaxZIndex() + 1;
                clone.name = (clone.name || '元素') + ' (副本)';
                
                this.elements.push(clone);
                pasted.push(clone);
                
                if (clone.type === ElementType.IMAGE && clone.src) {
                    this.loadImage(clone);
                }
            });
        } else {
            const clone = Utils.deepClone(this.clipboard);
            clone.id = Utils.generateId();
            clone.x += offset;
            clone.y += offset;
            clone.zIndex = this.getMaxZIndex() + 1;
            clone.name = (clone.name || '元素') + ' (副本)';
            
            this.elements.push(clone);
            pasted.push(clone);
            
            if (clone.type === ElementType.IMAGE && clone.src) {
                this.loadImage(clone);
            }
        }
        
        return pasted;
    }

    deleteSelected() {
        if (this.selectedIds.size > 0) {
            this.selectedIds.forEach(id => this.remove(id));
            this.selectedIds.clear();
            return true;
        }
        
        if (this.selectedId) {
            return this.remove(this.selectedId);
        }
        
        return false;
    }

    duplicate(id) {
        const element = this.get(id);
        if (!element) return null;
        
        const clone = Utils.deepClone(element);
        clone.id = Utils.generateId();
        clone.x += 20;
        clone.y += 20;
        clone.zIndex = this.getMaxZIndex() + 1;
        clone.name = (element.name || '元素') + ' (副本)';
        
        this.elements.push(clone);
        
        if (clone.type === ElementType.IMAGE && clone.src) {
            this.loadImage(clone);
        }
        
        return clone;
    }
}
