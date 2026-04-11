/**
 * 工具函数模块
 * 提供通用的辅助函数
 */

const Utils = {
    /**
     * 生成唯一ID
     * @returns {string} 唯一标识符
     */
    generateId() {
        return 'element_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    },

    /**
     * 深拷贝对象
     * @param {Object} obj - 要拷贝的对象
     * @returns {Object} 拷贝后的对象
     */
    deepClone(obj) {
        return JSON.parse(JSON.stringify(obj));
    },

    /**
     * 限制数值在范围内
     * @param {number} value - 要限制的值
     * @param {number} min - 最小值
     * @param {number} max - 最大值
     * @returns {number} 限制后的值
     */
    clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    },

    /**
     * 角度转弧度
     * @param {number} degrees - 角度
     * @returns {number} 弧度
     */
    toRadians(degrees) {
        return degrees * (Math.PI / 180);
    },

    /**
     * 弧度转角度
     * @param {number} radians - 弧度
     * @returns {number} 角度
     */
    toDegrees(radians) {
        return radians * (180 / Math.PI);
    },

    /**
     * 获取旋转后的点坐标
     * @param {number} x - 原始X坐标
     * @param {number} y - 原始Y坐标
     * @param {number} cx - 旋转中心X
     * @param {number} cy - 旋转中心Y
     * @param {number} angle - 旋转角度（度）
     * @returns {Object} 旋转后的坐标 {x, y}
     */
    rotatePoint(x, y, cx, cy, angle) {
        const radians = this.toRadians(angle);
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        const dx = x - cx;
        const dy = y - cy;
        return {
            x: cx + (dx * cos - dy * sin),
            y: cy + (dx * sin + dy * cos)
        };
    },

    /**
     * 检查点是否在旋转矩形内
     * @param {number} px - 点X坐标
     * @param {number} py - 点Y坐标
     * @param {Object} rect - 矩形对象 {x, y, width, height, rotation}
     * @returns {boolean} 是否在矩形内
     */
    isPointInRotatedRect(px, py, rect) {
        const centerX = rect.x + rect.width / 2;
        const centerY = rect.y + rect.height / 2;
        
        // 将点反向旋转
        const rotated = this.rotatePoint(px, py, centerX, centerY, -rect.rotation);
        
        // 检查是否在未旋转的矩形内
        return rotated.x >= rect.x &&
               rotated.x <= rect.x + rect.width &&
               rotated.y >= rect.y &&
               rotated.y <= rect.y + rect.height;
    },

    /**
     * 获取两点之间的距离
     * @param {number} x1 - 点1 X
     * @param {number} y1 - 点1 Y
     * @param {number} x2 - 点2 X
     * @param {number} y2 - 点2 Y
     * @returns {number} 距离
     */
    distance(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy);
    },

    /**
     * 格式化颜色值为十六进制
     * @param {string} color - 颜色值
     * @returns {string} 十六进制颜色
     */
    toHexColor(color) {
        if (!color || color === 'transparent') return '#000000';
        if (color.startsWith('#')) return color.toLowerCase();
        
        // 处理 rgb/rgba
        const rgbMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (rgbMatch) {
            const r = parseInt(rgbMatch[1]).toString(16).padStart(2, '0');
            const g = parseInt(rgbMatch[2]).toString(16).padStart(2, '0');
            const b = parseInt(rgbMatch[3]).toString(16).padStart(2, '0');
            return `#${r}${g}${b}`.toLowerCase();
        }
        
        return '#000000';
    },

    /**
     * 防抖函数
     * @param {Function} func - 要防抖的函数
     * @param {number} wait - 等待时间（毫秒）
     * @returns {Function} 防抖后的函数
     */
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    /**
     * 节流函数
     * @param {Function} func - 要节流的函数
     * @param {number} limit - 限制时间（毫秒）
     * @returns {Function} 节流后的函数
     */
    throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },

    /**
     * 显示Toast提示
     * @param {string} message - 提示消息
     * @param {number} duration - 显示时长（毫秒）
     */
    showToast(message, duration = 3000) {
        const toast = document.getElementById('toast');
        const toastMessage = document.getElementById('toastMessage');
        
        toastMessage.textContent = message;
        toast.style.display = 'block';
        
        setTimeout(() => {
            toast.style.display = 'none';
        }, duration);
    },

    /**
     * 验证图片文件
     * @param {File} file - 文件对象
     * @returns {Object} 验证结果 {valid: boolean, error?: string}
     */
    validateImageFile(file) {
        const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        const maxSize = 10 * 1024 * 1024; // 10MB
        
        if (!validTypes.includes(file.type)) {
            return { valid: false, error: '只支持 JPG、PNG、GIF、WebP 格式的图片' };
        }
        
        if (file.size > maxSize) {
            return { valid: false, error: '图片大小不能超过 10MB' };
        }
        
        return { valid: true };
    },

    /**
     * 读取图片文件为DataURL
     * @param {File} file - 图片文件
     * @returns {Promise<string>} DataURL
     */
    readImageAsDataURL(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = () => reject(new Error('读取图片失败'));
            reader.readAsDataURL(file);
        });
    },

    /**
     * 加载图片
     * @param {string} src - 图片源
     * @returns {Promise<HTMLImageElement>} 图片元素
     */
    loadImage(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('加载图片失败'));
            img.src = src;
        });
    },

    /**
     * 获取鼠标/触摸事件的坐标
     * @param {Event} e - 事件对象
     * @param {HTMLElement} container - 容器元素
     * @returns {Object} 相对于容器的坐标 {x, y}
     */
    getEventPos(e, container) {
        const rect = container.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
            x: clientX - rect.left,
            y: clientY - rect.top
        };
    },

    /**
     * 格式化数字，保留指定小数位
     * @param {number} num - 数字
     * @param {number} decimals - 小数位数
     * @returns {number} 格式化后的数字
     */
    round(num, decimals = 2) {
        const factor = Math.pow(10, decimals);
        return Math.round(num * factor) / factor;
    },

    /**
     * 获取元素类型名称
     * @param {string} type - 元素类型
     * @returns {string} 类型名称
     */
    getElementTypeName(type) {
        const names = {
            [ElementType.TEXT]: '文本',
            [ElementType.RECT]: '矩形',
            [ElementType.CIRCLE]: '圆形',
            [ElementType.LINE]: '线条',
            [ElementType.IMAGE]: '图片',
            [ElementType.GROUP]: '组合'
        };
        return names[type] || '元素';
    },

    /**
     * 获取元素默认名称
     * @param {string} type - 元素类型
     * @param {Array} elements - 所有元素数组（用于计数）
     * @returns {string} 默认名称
     */
    getElementDefaultName(type, elements = []) {
        const typeName = this.getElementTypeName(type);
        const count = elements.filter(el => el.type === type).length + 1;
        return `${typeName} ${count}`;
    }
};
