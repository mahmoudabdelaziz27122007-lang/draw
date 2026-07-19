// ============================================================
// MAHMOOD TECH v5.0 - ULTIMATE PRO EDITION
// ملف الجافاسكريبت - script.js
// ============================================================

// ==========================================
// 1. العناصر
// ==========================================
const mtVideo = document.getElementById('mtVideo');
const mtCanvas = document.getElementById('mtDrawingCanvas');
const mtCtx = mtCanvas.getContext('2d');
const mtCursor = document.getElementById('mtCursor');
const mtHudDot = document.getElementById('mtHudDot');
const mtHudStatus = document.getElementById('mtHudStatus');
const mtHudGesture = document.getElementById('mtHudGesture');
const mtHudColor = document.getElementById('mtHudColor');
const mtHudColorName = document.getElementById('mtHudColorName');
const mtStrokeCount = document.getElementById('mtStrokeCount');
const mtBrushSize = document.getElementById('mtBrushSize');
const mtBrushDisplay = document.getElementById('mtBrushDisplay');
const mtFpsDisplay = document.getElementById('mtFpsDisplay');
const mtGestureDisplay = document.getElementById('mtGestureDisplay');
const mtHistoryCount = document.getElementById('mtHistoryCount');
const mtModeDisplay = document.getElementById('mtModeDisplay');
const mtTooltip = document.getElementById('mtTooltip');

// ==========================================
// 2. الحالة العامة
// ==========================================
let mtIsDrawing = false;
let mtLastX = 0, mtLastY = 0;
let mtColor = '#ffd200';
let mtSize = 6;
let mtCameraRunning = true;
let mtStrokes = 0;
let mtHistory = [];
const MT_MAX_HISTORY = 60;
let mtFrameCount = 0;
let mtLastFps = Date.now();
let mtTooltipTimeout = null;
let mtMode = 'draw'; // 'draw' | 'erase'
let mtDrawPath = [];

// ==========================================
// 3. لوحة الألوان
// ==========================================
const MT_COLORS = {
    '#ffd200': 'أصفر',
    '#ff3b5c': 'أحمر',
    '#4a6cf7': 'أزرق',
    '#00d48c': 'أخضر',
    '#ff6b81': 'وردي',
    '#1dd1a1': 'نعناعي',
    '#b388ff': 'بنفسجي',
    '#ffffff': 'أبيض',
    '#ff9f43': 'برتقالي',
    '#00d2d3': 'فيروزي',
    '#fd79a8': 'زهري',
    '#00b894': 'زمردي',
    '#fdcb6e': 'ذهبي',
    '#e17055': 'مرجاني',
    '#6c5ce7': 'نيلي',
};
const MT_COLOR_LIST = Object.keys(MT_COLORS);
let mtColorIndex = 0;

// ==========================================
// 4. إعداد اللوحة
// ==========================================
function mtResize() {
    const wrapper = mtCanvas.parentElement;
    const rect = wrapper.getBoundingClientRect();
    mtCanvas.width = rect.width;
    mtCanvas.height = rect.height;
    if (mtHistory.length > 0) {
        const img = new Image();
        img.onload = () => { mtCtx.drawImage(img, 0, 0); };
        img.src = mtHistory[mtHistory.length - 1];
    }
}
window.addEventListener('resize', mtResize);

// ==========================================
// 5. منتقي الألوان
// ==========================================
function mtInitColors() {
    const container = document.getElementById('mtColorPicker');
    MT_COLOR_LIST.forEach((color, i) => {
        const dot = document.createElement('div');
        dot.className = 'mt-color-dot' + (i === 0 ? ' active' : '');
        dot.style.background = color;
        dot.title = MT_COLORS[color];
        dot.addEventListener('click', () => {
            document.querySelectorAll('.mt-color-dot').forEach(d => d.classList.remove('active'));
            dot.classList.add('active');
            mtColor = color;
            mtHudColor.style.background = color;
            mtHudColorName.textContent = MT_COLORS[color] || 'لون';
            mtColorIndex = i;
            mtShowTooltip(`🎨 ${MT_COLORS[color]}`);
            mtMode = 'draw';
            mtModeDisplay.textContent = 'وضع: رسم';
        });
        container.appendChild(dot);
    });
}
mtInitColors();

// ==========================================
// 6. حجم الفرشاة
// ==========================================
mtBrushSize.addEventListener('input', () => {
    mtSize = parseInt(mtBrushSize.value);
    mtBrushDisplay.textContent = mtSize;
    mtUpdateCursor();
});

function mtUpdateCursor() {
    const s = mtSize * 2 + 16;
    mtCursor.style.width = s + 'px';
    mtCursor.style.height = s + 'px';
}

// ==========================================
// 7. التلميحات
// ==========================================
function mtShowTooltip(text) {
    mtTooltip.textContent = text;
    mtTooltip.classList.add('show');
    clearTimeout(mtTooltipTimeout);
    mtTooltipTimeout = setTimeout(() => {
        mtTooltip.classList.remove('show');
    }, 1200);
}

// ==========================================
// 8. محرك الرسم
// ==========================================
function mtStartDraw(x, y) {
    mtIsDrawing = true;
    mtLastX = x;
    mtLastY = y;
    mtCursor.style.display = 'block';
    mtCursor.style.background = mtMode === 'erase' ? 'rgba(255,0,0,0.2)' : mtColor + '33';
    mtCursor.style.border = `2px solid ${mtMode === 'erase' ? '#ff3b5c' : mtColor}`;
    mtHudDot.className = 'mt-dot yellow';
    mtHudStatus.textContent = mtMode === 'erase' ? '🧹 مسح...' : '✍️ رسم...';
    mtDrawPath = [];
}

function mtDraw(x, y) {
    if (!mtIsDrawing) return;
    
    if (mtMode === 'erase') {
        mtCtx.save();
        mtCtx.globalCompositeOperation = 'destination-out';
        mtCtx.beginPath();
        mtCtx.arc(x, y, mtSize * 2.5, 0, Math.PI * 2);
        mtCtx.fill();
        mtCtx.restore();
    } else {
        mtCtx.beginPath();
        mtCtx.moveTo(mtLastX, mtLastY);
        mtCtx.lineTo(x, y);
        mtCtx.strokeStyle = mtColor;
        mtCtx.lineWidth = mtSize;
        mtCtx.lineCap = 'round';
        mtCtx.lineJoin = 'round';
        mtCtx.shadowColor = mtColor + '44';
        mtCtx.shadowBlur = 15;
        mtCtx.stroke();
        mtCtx.shadowBlur = 0;
        mtDrawPath.push({ x, y });
    }
    mtLastX = x;
    mtLastY = y;
}

function mtStopDraw() {
    if (mtIsDrawing) {
        mtSaveHistory();
        if (mtDrawPath.length > 0 && mtMode === 'draw') {
            mtStrokes++;
            mtStrokeCount.textContent = `الخطوط: ${mtStrokes}`;
        }
        mtHistoryCount.textContent = `تاريخ: ${mtHistory.length}`;
    }
    mtIsDrawing = false;
    mtCursor.style.display = 'none';
    mtHudDot.className = 'mt-dot green';
    mtHudStatus.textContent = '✅ جاهز';
}

function mtSaveHistory() {
    const data = mtCanvas.toDataURL('image/png');
    mtHistory.push(data);
    if (mtHistory.length > MT_MAX_HISTORY) mtHistory.shift();
    mtHistoryCount.textContent = `تاريخ: ${mtHistory.length}`;
}

// ==========================================
// 9. وظائف التحكم
// ==========================================
function mtClear() {
    mtCtx.clearRect(0, 0, mtCanvas.width, mtCanvas.height);
    mtSaveHistory();
    mtStrokes = 0;
    mtStrokeCount.textContent = `الخطوط: 0`;
    mtHudStatus.textContent = '🗑️ تم المسح';
    mtShowTooltip('🗑️ تم مسح اللوحة');
    setTimeout(() => { mtHudStatus.textContent = '✅ جاهز'; }, 900);
}

function mtUndo() {
    if (mtHistory.length > 1) {
        mtHistory.pop();
        const img = new Image();
        img.onload = () => {
            mtCtx.clearRect(0, 0, mtCanvas.width, mtCanvas.height);
            mtCtx.drawImage(img, 0, 0);
            mtHudStatus.textContent = '↩️ تراجع';
            mtShowTooltip('↩️ تراجع عن آخر خطوة');
            mtHistoryCount.textContent = `تاريخ: ${mtHistory.length}`;
            setTimeout(() => { mtHudStatus.textContent = '✅ جاهز'; }, 800);
        };
        img.src = mtHistory[mtHistory.length - 1];
    } else if (mtHistory.length === 1) {
        mtCtx.clearRect(0, 0, mtCanvas.width, mtCanvas.height);
        mtHistory = [];
        mtStrokes = 0;
        mtStrokeCount.textContent = `الخطوط: 0`;
        mtHistoryCount.textContent = `تاريخ: 0`;
        mtHudStatus.textContent = '↩️ تم التراجع';
        mtShowTooltip('↩️ تم التراجع بالكامل');
        setTimeout(() => { mtHudStatus.textContent = '✅ جاهز'; }, 800);
    }
}

function mtSave() {
    const link = document.createElement('a');
    link.download = `MAHMOOD-TECH-${new Date().toISOString().slice(0,19).replace(/:/g, '-')}.png`;
    link.href = mtCanvas.toDataURL('image/png');
    link.click();
    mtHudStatus.textContent = '💾 تم الحفظ!';
    mtShowTooltip('💾 تم حفظ الرسمة');
    setTimeout(() => { mtHudStatus.textContent = '✅ جاهز'; }, 1500);
}

function mtExportSVG() {
    const dataUrl = mtCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `MAHMOOD-TECH-${Date.now()}.svg`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${mtCanvas.width}" height="${mtCanvas.height}">
        <image href="${dataUrl}" width="${mtCanvas.width}" height="${mtCanvas.height}"/>
    </svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    link.href = URL.createObjectURL(blob);
    link.click();
    URL.revokeObjectURL(link.href);
    mtShowTooltip('📐 تم تصدير SVG');
}

// ==========================================
// 10. كشف الإشارات
// ==========================================
function mtDetectGesture(landmarks) {
    const thumbTip = landmarks[4];
    const thumbIp = landmarks[3];
    const indexTip = landmarks[8];
    const indexMcp = landmarks[5];
    const middleTip = landmarks[12];
    const middleMcp = landmarks[9];
    const ringTip = landmarks[16];
    const ringMcp = landmarks[13];
    const pinkyTip = landmarks[20];
    const pinkyMcp = landmarks[17];

    const indexUp = indexTip.y < indexMcp.y;
    const middleUp = middleTip.y < middleMcp.y;
    const ringUp = ringTip.y < ringMcp.y;
    const pinkyUp = pinkyTip.y < pinkyMcp.y;
    const thumbUp = thumbTip.x < thumbIp.x;

    const count = [indexUp, middleUp, ringUp, pinkyUp].filter(f => f).length;

    // 🤞 تبديل وضع المسح
    if (thumbUp && indexUp && middleUp && !ringUp && !pinkyUp) {
        return { name: 'eraseMode', icon: '🤞' };
    }
    // 🤙 تصغير
    if (thumbUp && !indexUp && !middleUp && !ringUp && pinkyUp) {
        return { name: 'brushDown', icon: '🤙' };
    }
    // 🤘 تكبير
    if (!thumbUp && indexUp && !middleUp && !ringUp && pinkyUp) {
        return { name: 'brushUp', icon: '🤘' };
    }
    // 👌 تراجع
    const dist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
    if (dist < 0.045 && !middleUp && !ringUp && !pinkyUp) {
        return { name: 'undo', icon: '👌' };
    }
    // 🖐️ مسح الكل
    if (count === 4 && thumbUp) {
        return { name: 'clear', icon: '🖐️' };
    }
    // ✌️ تغيير اللون
    if (indexUp && middleUp && !ringUp && !pinkyUp) {
        return { name: 'color', icon: '✌️' };
    }
    // ☝️ رسم
    if (indexUp && !middleUp && !ringUp && !pinkyUp) {
        return { name: 'draw', icon: '☝️' };
    }
    // ✊ مسح
    if (!indexUp && !middleUp && !ringUp && !pinkyUp) {
        return { name: 'erase', icon: '✊' };
    }
    // 🖖 معلومات
    if (indexUp && middleUp && ringUp && !pinkyUp && thumbUp) {
        return { name: 'info', icon: '🖖' };
    }
    return { name: 'none', icon: '👋' };
}

function mtChangeColor() {
    mtColorIndex = (mtColorIndex + 1) % MT_COLOR_LIST.length;
    mtColor = MT_COLOR_LIST[mtColorIndex];
    mtHudColor.style.background = mtColor;
    mtHudColorName.textContent = MT_COLORS[mtColor] || 'لون';
    document.querySelectorAll('.mt-color-dot').forEach((d, i) => {
        d.classList.toggle('active', i === mtColorIndex);
    });
    mtHudStatus.textContent = `🎨 ${MT_COLORS[mtColor]}`;
    mtShowTooltip(`🎨 ${MT_COLORS[mtColor]}`);
    mtMode = 'draw';
    mtModeDisplay.textContent = 'وضع: رسم';
    setTimeout(() => { mtHudStatus.textContent = '✅ جاهز'; }, 700);
}

// ==========================================
// 11. معالج MediaPipe
// ==========================================
function mtOnResults(results) {
    mtFrameCount++;
    const now = Date.now();
    if (now - mtLastFps > 1000) {
        mtFpsDisplay.textContent = `FPS: ${mtFrameCount}`;
        mtFrameCount = 0;
        mtLastFps = now;
    }

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const lm = results.multiHandLandmarks[0];
        const tip = lm[8];
        const x = (1 - tip.x) * mtCanvas.width;
        const y = tip.y * mtCanvas.height;

        mtCursor.style.left = x + 'px';
        mtCursor.style.top = y + 'px';

        const gesture = mtDetectGesture(lm);
        mtHudGesture.textContent = gesture.icon;
        mtGestureDisplay.textContent = `الإشارة: ${gesture.icon} ${gesture.name === 'none' ? '—' : gesture.name}`;

        switch(gesture.name) {
            case 'draw':
                mtMode = 'draw';
                mtModeDisplay.textContent = 'وضع: رسم';
                if (!mtIsDrawing) mtStartDraw(x, y);
                else mtDraw(x, y);
                break;
            case 'erase':
                mtMode = 'erase';
                mtModeDisplay.textContent = 'وضع: مسح';
                if (!mtIsDrawing) mtStartDraw(x, y);
                else mtDraw(x, y);
                break;
            case 'eraseMode':
                mtMode = mtMode === 'erase' ? 'draw' : 'erase';
                mtModeDisplay.textContent = mtMode === 'erase' ? 'وضع: مسح' : 'وضع: رسم';
                mtShowTooltip(mtMode === 'erase' ? '🧹 وضع المسح' : '✏️ وضع الرسم');
                mtStopDraw();
                break;
            case 'color':
                mtChangeColor();
                mtStopDraw();
                break;
            case 'clear':
                mtClear();
                mtStopDraw();
                break;
            case 'brushDown':
                if (mtSize > 2) {
                    mtSize = Math.max(1, mtSize - 2);
                    mtBrushSize.value = mtSize;
                    mtBrushDisplay.textContent = mtSize;
                    mtUpdateCursor();
                    mtShowTooltip(`📏 تصغير: ${mtSize}`);
                }
                mtStopDraw();
                break;
            case 'brushUp':
                if (mtSize < 50) {
                    mtSize = Math.min(50, mtSize + 2);
                    mtBrushSize.value = mtSize;
                    mtBrushDisplay.textContent = mtSize;
                    mtUpdateCursor();
                    mtShowTooltip(`📏 تكبير: ${mtSize}`);
                }
                mtStopDraw();
                break;
            case 'undo':
                mtUndo();
                mtStopDraw();
                break;
            case 'info':
                mtShowTooltip('🌟 MAHMOOD TECH v5.0 PRO');
                mtStopDraw();
                break;
            default:
                mtStopDraw();
        }
    } else {
        mtStopDraw();
        mtHudGesture.textContent = '—';
        mtGestureDisplay.textContent = 'الإشارة: —';
    }
}

// ==========================================
// 12. إعداد MediaPipe
// ==========================================
const mtHands = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

mtHands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.5
});

mtHands.onResults(mtOnResults);

// ==========================================
// 13. الكاميرا
// ==========================================
const mtCamera = new Camera(mtVideo, {
    onFrame: async () => {
        try { await mtHands.send({ image: mtVideo }); } 
        catch (e) { /* تجاهل */ }
    },
    width: 640,
    height: 480
});

mtCamera.start().then(() => {
    mtHudDot.className = 'mt-dot green';
    mtHudStatus.textContent = '📷 تعمل';
    mtResize();
    mtUpdateCursor();
    mtShowTooltip('🌟 MAHMOOD TECH - جاهز للرسم!');
    setTimeout(() => mtTooltip.classList.remove('show'), 2500);
}).catch(err => {
    mtHudDot.className = 'mt-dot red';
    mtHudStatus.textContent = '❌ خطأ بالكاميرا';
    console.error(err);
});

// ==========================================
// 14. تشغيل/إيقاف الكاميرا
// ==========================================
function mtToggleCamera() {
    const btn = document.getElementById('mtToggleBtn');
    if (mtCameraRunning) {
        mtCamera.stop();
        mtCameraRunning = false;
        btn.innerHTML = '▶️ <span>تشغيل</span>';
        mtHudDot.className = 'mt-dot red';
        mtHudStatus.textContent = '⏸️ متوقف';
        mtShowTooltip('⏸️ تم إيقاف الكاميرا');
    } else {
        mtCamera.start();
        mtCameraRunning = true;
        btn.innerHTML = '⏸️ <span>إيقاف</span>';
        mtHudDot.className = 'mt-dot green';
        mtHudStatus.textContent = '📷 تعمل';
        mtShowTooltip('📷 تم تشغيل الكاميرا');
    }
}

// ==========================================
// 15. دوال عامة
// ==========================================
window.mtClear = mtClear;
window.mtSave = mtSave;
window.mtUndo = mtUndo;
window.mtToggleCamera = mtToggleCamera;
window.mtExportSVG = mtExportSVG;

// منع الرسم بالماوس
mtCanvas.addEventListener('touchstart', (e) => e.preventDefault());
mtCanvas.addEventListener('mousedown', (e) => e.preventDefault());

// ==========================================
// 16. بدء التشغيل
// ==========================================
console.log('🌟 MAHMOOD TECH - Air Drawing Pro v5.0 PRO');
console.log('📖 الإشارات: ☝️ رسم | ✊ مسح موضعي | ✌️ لون | 🖐️ مسح الكل | 🤙 تصغير | 🤘 تكبير | 👌 تراجع | 🖖 معلومات | 🤞 تبديل وضع المسح');
console.log('✨ Developed by MAHMOOD TECH');
console.log('🎯 المميزات الجديدة: تصدير SVG, وضع المسح, لوحة ألوان موسعة');