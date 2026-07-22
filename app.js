// ====== STACK STORE - APP.JS ======
// Fixed version - separated files, no duplicate declarations

// ====== CONFIG ======
const ADMIN_CODE = 'STACK9';
const ADMIN_KEY = 'stackstore_admin_device';

// ====== SUPABASE CONFIG ======
const SUPABASE_URL = 'https://vakfdtxobojpvkiiscdx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZha2ZkdHhvYm9qcHZraWlzY2R4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ2NjUyNDUsImV4cCI6MjEwMDI0MTI0NX0.NCbE_nETiFChKsFk4IYFPG3_dMslNRlVK0kN1ITrXXQ';

// Global variables (declared ONCE)
let supabaseClient = null;
let deliveries = [];
let reviewImages = [];
let isAdmin = false;
let isLoading = true;

// ====== INIT ======
document.addEventListener('DOMContentLoaded', async function() {
    console.log('🚀 Stack Store initializing...');

    // Check admin status from localStorage
    isAdmin = localStorage.getItem(ADMIN_KEY) === 'true';

    // Initialize Supabase
    initSupabase();

    // Setup all event listeners
    setupEventListeners();

    // Check admin UI
    checkAdminStatus();

    // Load data
    await loadData();

    console.log('✅ Stack Store ready!');
});

// ====== SUPABASE INIT ======
function initSupabase() {
    try {
        if (typeof window.supabase !== 'undefined' && window.supabase.createClient) {
            supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
            console.log('✅ Supabase client initialized');
        } else {
            console.warn('⚠️ Supabase library not loaded yet, will retry...');
            // Retry after a short delay
            setTimeout(initSupabase, 500);
        }
    } catch (e) {
        console.error('❌ Supabase init failed:', e);
        supabaseClient = null;
    }
}

// ====== EVENT LISTENERS ======
function setupEventListeners() {
    // Upload areas - click to open file input
    document.getElementById('paymentUpload').addEventListener('click', function(e) {
        if (e.target !== document.getElementById('paymentRemove')) {
            document.getElementById('paymentFile').click();
        }
    });

    document.getElementById('deliveryUpload').addEventListener('click', function(e) {
        if (e.target !== document.getElementById('deliveryRemove')) {
            document.getElementById('deliveryFile').click();
        }
    });

    document.getElementById('reviewUpload').addEventListener('click', function(e) {
        if (e.target !== document.getElementById('reviewRemove')) {
            document.getElementById('reviewFile').click();
        }
    });

    // File inputs
    document.getElementById('paymentFile').addEventListener('change', function() {
        handleImageUpload(this, 'paymentPreview', 'paymentUpload', 'paymentRemove');
    });

    document.getElementById('deliveryFile').addEventListener('change', function() {
        handleImageUpload(this, 'deliveryPreview', 'deliveryUpload', 'deliveryRemove');
    });

    document.getElementById('reviewFile').addEventListener('change', function() {
        handleImageUpload(this, 'reviewPreview', 'reviewUpload', 'reviewRemove');
    });

    // Remove buttons
    document.getElementById('paymentRemove').addEventListener('click', function(e) {
        e.stopPropagation();
        removeImage('paymentFile', 'paymentPreview', 'paymentUpload', 'paymentRemove');
    });

        // ====== CUSTOM DATE PICKER ======
    var datePickerOverlay = document.getElementById('datePickerOverlay');
    var datePickerGrid = document.getElementById('datePickerGrid');
    var datePickerTitle = document.getElementById('datePickerTitle');
    var deliveryDateInput = document.getElementById('deliveryDate');
    var currentPickerDate = new Date();
    var selectedPickerDate = null;

    function renderDatePicker(year, month) {
        var firstDay = new Date(year, month, 1);
        var lastDay = new Date(year, month + 1, 0);
        var startDay = firstDay.getDay();
        var daysInMonth = lastDay.getDate();
        var prevMonthLastDay = new Date(year, month, 0).getDate();
        
        var monthNames = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
        datePickerTitle.textContent = monthNames[month] + ' ' + year;
        
        var html = '';
        var today = new Date();
        today.setHours(0,0,0,0);
        
        for (var i = startDay - 1; i >= 0; i--) {
            html += '<button class="date-picker-day other-month" disabled>' + (prevMonthLastDay - i) + '</button>';
        }
        
        for (var d = 1; d <= daysInMonth; d++) {
            var btnClass = 'date-picker-day';
            var thisDate = new Date(year, month, d);
            
            if (thisDate.getTime() === today.getTime()) btnClass += ' today';
            if (selectedPickerDate && thisDate.getTime() === selectedPickerDate.getTime()) btnClass += ' selected';
            
            html += '<button class="' + btnClass + '" data-day="' + d + '">' + d + '</button>';
        }
        
        var remaining = (7 - ((startDay + daysInMonth) % 7)) % 7;
        for (var j = 1; j <= remaining; j++) {
            html += '<button class="date-picker-day other-month" disabled>' + j + '</button>';
        }
        
        datePickerGrid.innerHTML = html;
        
        datePickerGrid.querySelectorAll('.date-picker-day:not(.other-month):not(.disabled)').forEach(function(btn) {
            btn.addEventListener('click', function() {
                var day = parseInt(this.getAttribute('data-day'));
                selectedPickerDate = new Date(year, month, day);
                
                var y = selectedPickerDate.getFullYear();
                var m = String(selectedPickerDate.getMonth() + 1).padStart(2, '0');
                var d = String(day).padStart(2, '0');
                deliveryDateInput.value = y + '-' + m + '-' + d;
                
                var displayDate = selectedPickerDate.toLocaleDateString('ar-EG', {
                    year: 'numeric', month: 'long', day: 'numeric'
                });
                deliveryDateInput.setAttribute('data-display', displayDate);
                deliveryDateInput.classList.add('has-value');
                
                datePickerOverlay.classList.remove('active');
            });
        });
    }

    document.getElementById('btnOpenDatePicker').addEventListener('click', function() {
        datePickerOverlay.classList.add('active');
        renderDatePicker(currentPickerDate.getFullYear(), currentPickerDate.getMonth());
    });

    document.getElementById('datePrevMonth').addEventListener('click', function() {
        currentPickerDate.setMonth(currentPickerDate.getMonth() - 1);
        renderDatePicker(currentPickerDate.getFullYear(), currentPickerDate.getMonth());
    });

    document.getElementById('dateNextMonth').addEventListener('click', function() {
        currentPickerDate.setMonth(currentPickerDate.getMonth() + 1);
        renderDatePicker(currentPickerDate.getFullYear(), currentPickerDate.getMonth());
    });

    document.getElementById('datePickerClear').addEventListener('click', function() {
        selectedPickerDate = null;
        deliveryDateInput.value = '';
        deliveryDateInput.removeAttribute('data-display');
        deliveryDateInput.classList.remove('has-value');
        datePickerOverlay.classList.remove('active');
    });

    document.getElementById('datePickerToday').addEventListener('click', function() {
        var today = new Date();
        selectedPickerDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        
        var y = selectedPickerDate.getFullYear();
        var m = String(selectedPickerDate.getMonth() + 1).padStart(2, '0');
        var d = String(selectedPickerDate.getDate()).padStart(2, '0');
        deliveryDateInput.value = y + '-' + m + '-' + d;
        
        var displayDate = selectedPickerDate.toLocaleDateString('ar-EG', {
            year: 'numeric', month: 'long', day: 'numeric'
        });
        deliveryDateInput.setAttribute('data-display', displayDate);
        deliveryDateInput.classList.add('has-value');
        
        datePickerOverlay.classList.remove('active');
    });

    datePickerOverlay.addEventListener('click', function(e) {
        if (e.target === datePickerOverlay) {
            datePickerOverlay.classList.remove('active');
        }
    });
    // ====== END CUSTOM DATE PICKER ======
    
    document.getElementById('deliveryRemove').addEventListener('click', function(e) {
        e.stopPropagation();
        removeImage('deliveryFile', 'deliveryPreview', 'deliveryUpload', 'deliveryRemove');
    });

    document.getElementById('reviewRemove').addEventListener('click', function(e) {
        e.stopPropagation();
        removeImage('reviewFile', 'reviewPreview', 'reviewUpload', 'reviewRemove');
    });

    // Navigation tabs
    document.querySelectorAll('.nav-tab').forEach(function(tab) {
        tab.addEventListener('click', function() {
            var section = this.getAttribute('data-section');
            if (section === 'admin') {
                openAdminLogin();
            } else {
                showSection(section);
            }
        });
    });

     // Custom Date Picker
    var datePickerOverlay = document.getElementById('datePickerOverlay');
    var datePickerGrid = document.getElementById('datePickerGrid');
    var datePickerTitle = document.getElementById('datePickerTitle');
    var deliveryDateInput = document.getElementById('deliveryDate');
    var currentPickerDate = new Date();
    var selectedPickerDate = null;

    function renderDatePicker(year, month) {
        var firstDay = new Date(year, month, 1);
        var lastDay = new Date(year, month + 1, 0);
        var startDay = firstDay.getDay(); // 0 = Sunday
        var daysInMonth = lastDay.getDate();
        var prevMonthLastDay = new Date(year, month, 0).getDate();
        
        var monthNames = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
        datePickerTitle.textContent = monthNames[month] + ' ' + year;
        
        var html = '';
        var today = new Date();
        today.setHours(0,0,0,0);
        
        // Previous month days
        for (var i = startDay - 1; i >= 0; i--) {
            html += '<button class="date-picker-day other-month" disabled>' + (prevMonthLastDay - i) + '</button>';
        }
        
        // Current month days
        for (var d = 1; d <= daysInMonth; d++) {
            var btnClass = 'date-picker-day';
            var thisDate = new Date(year, month, d);
            
            if (thisDate.getTime() === today.getTime()) btnClass += ' today';
            if (selectedPickerDate && thisDate.getTime() === selectedPickerDate.getTime()) btnClass += ' selected';
            
            html += '<button class="' + btnClass + '" data-day="' + d + '">' + d + '</button>';
        }
        
        // Next month days
        var remaining = (7 - ((startDay + daysInMonth) % 7)) % 7;
        for (var j = 1; j <= remaining; j++) {
            html += '<button class="date-picker-day other-month" disabled>' + j + '</button>';
        }
        
        datePickerGrid.innerHTML = html;
        
        // Bind click events
        datePickerGrid.querySelectorAll('.date-picker-day:not(.other-month):not(.disabled)').forEach(function(btn) {
            btn.addEventListener('click', function() {
                var day = parseInt(this.getAttribute('data-day'));
                selectedPickerDate = new Date(year, month, day);
                
                var y = selectedPickerDate.getFullYear();
                var m = String(selectedPickerDate.getMonth() + 1).padStart(2, '0');
                var d = String(day).padStart(2, '0');
                deliveryDateInput.value = y + '-' + m + '-' + d;
                
                // Format for display
                var displayDate = selectedPickerDate.toLocaleDateString('ar-EG', {
                    year: 'numeric', month: 'long', day: 'numeric'
                });
                deliveryDateInput.setAttribute('data-display', displayDate);
                deliveryDateInput.classList.add('has-value');
                
                datePickerOverlay.classList.remove('active');
            });
        });
    }

    document.getElementById('btnOpenDatePicker').addEventListener('click', function() {
        datePickerOverlay.classList.add('active');
        renderDatePicker(currentPickerDate.getFullYear(), currentPickerDate.getMonth());
    });

    document.getElementById('datePrevMonth').addEventListener('click', function() {
        currentPickerDate.setMonth(currentPickerDate.getMonth() - 1);
        renderDatePicker(currentPickerDate.getFullYear(), currentPickerDate.getMonth());
    });

    document.getElementById('dateNextMonth').addEventListener('click', function() {
        currentPickerDate.setMonth(currentPickerDate.getMonth() + 1);
        renderDatePicker(currentPickerDate.getFullYear(), currentPickerDate.getMonth());
    });

    document.getElementById('datePickerClear').addEventListener('click', function() {
        selectedPickerDate = null;
        deliveryDateInput.value = '';
        deliveryDateInput.removeAttribute('data-display');
        deliveryDateInput.classList.remove('has-value');
        datePickerOverlay.classList.remove('active');
    });

    document.getElementById('datePickerToday').addEventListener('click', function() {
        var today = new Date();
        selectedPickerDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        
        var y = selectedPickerDate.getFullYear();
        var m = String(selectedPickerDate.getMonth() + 1).padStart(2, '0');
        var d = String(selectedPickerDate.getDate()).padStart(2, '0');
        deliveryDateInput.value = y + '-' + m + '-' + d;
        
        var displayDate = selectedPickerDate.toLocaleDateString('ar-EG', {
            year: 'numeric', month: 'long', day: 'numeric'
        });
        deliveryDateInput.setAttribute('data-display', displayDate);
        deliveryDateInput.classList.add('has-value');
        
        datePickerOverlay.classList.remove('active');
    });

    // Close on backdrop click
    datePickerOverlay.addEventListener('click', function(e) {
        if (e.target === datePickerOverlay) {
            datePickerOverlay.classList.remove('active');
        }
    });

    // Save buttons
    document.getElementById('btnSaveDelivery').addEventListener('click', addDelivery);
    document.getElementById('btnSaveReview').addEventListener('click', addReviewImage);

    // Admin login
    document.getElementById('btnAdminLogin').addEventListener('click', checkAdminCode);
    document.getElementById('adminCodeInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') checkAdminCode();
    });

        document.getElementById('btnBackFromLogin').addEventListener('click', function() {
        document.getElementById('adminLoginOverlay').classList.remove('active');
    });

    // Modal close
    document.getElementById('btnModalClose').addEventListener('click', closeModal);
    document.getElementById('imageModal').addEventListener('click', function(e) {
        if (e.target === this) closeModal();
    });

    // Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            document.getElementById('adminLoginOverlay').classList.remove('active');
            document.getElementById('imageModal').classList.remove('active');
        }
    });
}

// ====== SUPABASE FUNCTIONS ======
async function loadData() {
    isLoading = true;
    renderSkeletons();

    // Wait for supabase to be ready
    if (!supabaseClient) {
        console.log('⏳ Waiting for Supabase...');
        let retries = 0;
        while (!supabaseClient && retries < 10) {
            await new Promise(r => setTimeout(r, 300));
            retries++;
        }
    }

    if (!supabaseClient) {
        console.warn('⚠️ Supabase not available, using localStorage fallback');
        deliveries = JSON.parse(localStorage.getItem('stackstore_deliveries')) || [];
        reviewImages = JSON.parse(localStorage.getItem('stackstore_review_images')) || [];
        isLoading = false;
        renderDeliveries();
        renderReviewImages();
        return;
    }

    try {
        console.log('📡 Fetching deliveries...');
        const { data: delData, error: delError } = await supabaseClient
            .from('deliveries')
            .select('*')
            .order('created_at', { ascending: false });

        if (delError) {
            console.error('Delivery fetch error:', delError);
            throw delError;
        }
        deliveries = delData || [];
        console.log(`✅ Loaded ${deliveries.length} deliveries`);

        console.log('📡 Fetching reviews...');
        const { data: revData, error: revError } = await supabaseClient
            .from('reviews')
            .select('*')
            .order('created_at', { ascending: false });

        if (revError) {
            console.error('Review fetch error:', revError);
            throw revError;
        }
        reviewImages = revData || [];
        console.log(`✅ Loaded ${reviewImages.length} reviews`);

    } catch (err) {
        console.error('❌ Error loading data:', err);
        showToast('⚠️ خطأ في الاتصال بقاعدة البيانات، استخدام البيانات المحلية', 'error');
        deliveries = JSON.parse(localStorage.getItem('stackstore_deliveries')) || [];
        reviewImages = JSON.parse(localStorage.getItem('stackstore_review_images')) || [];
    }

    isLoading = false;
    renderDeliveries();
    renderReviewImages();
}

// ====== IMAGE COMPRESSION ======
async function compressImage(file, maxWidth, quality) {
    maxWidth = maxWidth || 1200;
    quality = quality || 0.85;

    return new Promise(function(resolve, reject) {
        var reader = new FileReader();
        reader.onload = function(e) {
            var img = new Image();
            img.onload = function() {
                var width = img.width;
                var height = img.height;

                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }

                var canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                var ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob(function(blob) {
                    if (!blob) {
                        reject(new Error('فشل ضغط الصورة'));
                        return;
                    }

                    var compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, '') + '.jpg', {
                        type: 'image/jpeg',
                        lastModified: Date.now()
                    });

                    resolve({
                        file: compressedFile,
                        originalSize: file.size,
                        compressedSize: blob.size,
                        reduction: Math.round((1 - blob.size / file.size) * 100)
                    });
                }, 'image/jpeg', quality);
            };
            img.onerror = function() {
                reject(new Error('فشل تحميل الصورة'));
            };
            img.src = e.target.result;
        };
        reader.onerror = function() {
            reject(new Error('فشل قراءة الملف'));
        };
        reader.readAsDataURL(file);
    });
}

async function uploadToSupabaseStorage(file, folder) {
    if (!supabaseClient) return null;

    var fileName = folder + '/' + Date.now() + '_' + Math.random().toString(36).substring(2, 10) + '.jpg';

    var result = await supabaseClient.storage
        .from('stackstore')
        .upload(fileName, file, {
            cacheControl: '3600',
            upsert: false
        });

    if (result.error) throw result.error;

    var urlResult = supabaseClient.storage
        .from('stackstore')
        .getPublicUrl(fileName);

    return urlResult.data.publicUrl;
}

// ====== ADMIN SYSTEM ======
function checkAdminStatus() {
    if (isAdmin) {
        document.getElementById('adminBadge').classList.add('active');
        document.getElementById('addDeliveryForm').classList.add('active');
        document.getElementById('addReviewForm').classList.add('active');

        var adminTab = document.getElementById('tabAdmin');
        adminTab.innerHTML = '<span class="icon">⚙️</span><span>لوحة التحكم</span>';
        adminTab.onclick = function() { showSection('admin'); };
    }
}

function openAdminLogin() {
    if (isAdmin) {
        showSection('admin');
        return;
    }
    document.getElementById('adminLoginOverlay').classList.add('active');
    document.getElementById('adminCodeInput').value = '';
    document.getElementById('adminCodeInput').focus();
}

function checkAdminCode() {
    var input = document.getElementById('adminCodeInput').value.trim();
    if (input === ADMIN_CODE) {
        isAdmin = true;
        localStorage.setItem(ADMIN_KEY, 'true');
        document.getElementById('adminLoginOverlay').classList.remove('active');
        checkAdminStatus();
        showToast('✅ تم تسجيل الدخول كأدمن! الجهاز دايماً هيفضل أدمن.', 'success');
        showSection('deliveries');
    } else {
        showToast('❌ كود الأدمن غلط! جرب تاني.', 'error');
        document.getElementById('adminCodeInput').value = '';
        document.getElementById('adminCodeInput').focus();
    }
}

// ====== NAVIGATION ======
function showSection(sectionId) {
    if (sectionId === 'admin' && !isAdmin) {
        openAdminLogin();
        return;
    }

    document.querySelectorAll('.section').forEach(function(s) { s.classList.remove('active'); });
    document.querySelectorAll('.nav-tab').forEach(function(t) { t.classList.remove('active'); });

    if (sectionId === 'admin') {
        renderAdminSection();
        return;
    }

    var section = document.getElementById(sectionId);
    if (section) section.classList.add('active');

    if (sectionId === 'deliveries') document.getElementById('tabDeliveries').classList.add('active');
    else if (sectionId === 'reviews') document.getElementById('tabReviews').classList.add('active');
    else if (sectionId === 'admin') document.getElementById('tabAdmin').classList.add('active');
}

// ====== IMAGE HANDLING ======
function handleImageUpload(input, previewId, uploadId, removeId) {
    var file = input.files[0];
    if (!file) return;

    var reader = new FileReader();
    reader.onload = function(e) {
        var preview = document.getElementById(previewId);
        var uploadArea = document.getElementById(uploadId);
        var removeBtn = document.getElementById(removeId);

        preview.src = e.target.result;
        preview.classList.add('show');
        uploadArea.classList.add('has-image');
        uploadArea.querySelector('.upload-content').style.display = 'none';
        removeBtn.classList.add('show');
    };
    reader.readAsDataURL(file);
}

function removeImage(fileId, previewId, uploadId, removeId) {
    document.getElementById(fileId).value = '';
    document.getElementById(previewId).src = '';
    document.getElementById(previewId).classList.remove('show');
    document.getElementById(uploadId).classList.remove('has-image');
    document.getElementById(uploadId).querySelector('.upload-content').style.display = 'block';
    document.getElementById(removeId).classList.remove('show');
}

function openImageModal(src) {
    document.getElementById('modalImage').src = src;
    document.getElementById('imageModal').classList.add('active');
}

function closeModal() {
    document.getElementById('imageModal').classList.remove('active');
}

// ====== SKELETON LOADING ======
function renderSkeletons() {
    var delContainer = document.getElementById('deliveriesList');
    var revContainer = document.getElementById('reviewsList');

    var skeletonHTML = '<div class="deliveries-grid">';
    for (var i = 0; i < 3; i++) {
        skeletonHTML += '<div class="delivery-card"><div class="card-header"><div class="skeleton" style="width:80px;height:20px;"></div><div class="skeleton" style="width:60px;height:15px;"></div></div><div class="card-body"><div class="images-row"><div class="skeleton" style="aspect-ratio:1;"></div><div class="skeleton" style="aspect-ratio:1;"></div></div></div></div>';
    }
    skeletonHTML += '</div>';
    delContainer.innerHTML = skeletonHTML;

    var revSkeletonHTML = '<div class="reviews-grid">';
    for (var j = 0; j < 3; j++) {
        revSkeletonHTML += '<div class="review-image-card"><div class="skeleton" style="aspect-ratio:4/3;"></div><div style="padding:15px;"><div class="skeleton" style="width:100px;height:15px;"></div></div></div>';
    }
    revSkeletonHTML += '</div>';
    revContainer.innerHTML = revSkeletonHTML;
}

// ====== DELIVERIES ======
async function addDelivery() {
    var paymentFile = document.getElementById('paymentFile').files[0];
    var deliveryFile = document.getElementById('deliveryFile').files[0];
    var notes = document.getElementById('deliveryNotes').value.trim();
    var dateInput = document.getElementById('deliveryDate').value;
    
    if (!paymentFile) { showToast('❌ ضيف صورة الدفع!', 'error'); return; }
    if (!deliveryFile) { showToast('❌ ضيف صورة التسليم!', 'error'); return; }
    
    var overlay = document.getElementById('compressionOverlay');
    var progressBar = document.getElementById('compressionProgress');
    var progressText = document.getElementById('compressionText');
    overlay.classList.add('active');
    progressBar.style.width = '10%';
    progressText.textContent = 'جاري ضغط صورة الدفع...';
    
    try {
        var paymentCompressed = await compressImage(paymentFile, 1200, 0.85);
        progressBar.style.width = '40%';
        progressText.textContent = 'صورة الدفع: -' + paymentCompressed.reduction + '% | جاري ضغط صورة التسليم...';
        
        var deliveryCompressed = await compressImage(deliveryFile, 1200, 0.85);
        progressBar.style.width = '70%';
        progressText.textContent = 'صورة التسليم: -' + deliveryCompressed.reduction + '% | جاري الرفع...';
        
        var paymentUrl = null;
        var deliveryUrl = null;
        
        if (supabaseClient) {
            paymentUrl = await uploadToSupabaseStorage(paymentCompressed.file, 'payments');
            progressBar.style.width = '85%';
            deliveryUrl = await uploadToSupabaseStorage(deliveryCompressed.file, 'deliveries');
            progressBar.style.width = '95%';
            
            var result = await supabaseClient
                .from('deliveries')
                .insert([{
                    payment_image: paymentUrl,
                    delivery_image: deliveryUrl,
                    notes: notes,
                    delivery_date: dateInput || null,
                    created_at: new Date().toISOString()
                }])
                .select();
            
            if (result.error) throw result.error;
            deliveries.unshift(result.data[0]);
        } else {
            var paymentPreview = document.getElementById('paymentPreview');
            var deliveryPreview = document.getElementById('deliveryPreview');
            
            var delivery = {
                id: Date.now(),
                payment_image: paymentPreview.src,
                delivery_image: deliveryPreview.src,
                notes: notes,
                delivery_date: dateInput || null,
                created_at: new Date().toISOString(),
                date: new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })
            };
            
            deliveries.unshift(delivery);
            localStorage.setItem('stackstore_deliveries', JSON.stringify(deliveries));
        }
        
        document.getElementById('deliveryNotes').value = '';
        document.getElementById('deliveryDate').value = '';
        removeImage('paymentFile', 'paymentPreview', 'paymentUpload', 'paymentRemove');
        removeImage('deliveryFile', 'deliveryPreview', 'deliveryUpload', 'deliveryRemove');
        
        progressBar.style.width = '100%';
        overlay.classList.remove('active');
        
        renderDeliveries();
        showToast('✅ تم حفظ التسليم بنجاح! (الضغط: -' + paymentCompressed.reduction + '% و -' + deliveryCompressed.reduction + '%)', 'success');
        
    } catch (err) {
        overlay.classList.remove('active');
        console.error(err);
        showToast('❌ حصل خطأ: ' + (err.message || err), 'error');
    }
}

async function deleteDelivery(id) {
    if (!confirm('متأكد إنك عاوز تمسح التسليم دا؟')) return;

    if (supabaseClient) {
        try {
            var delivery = deliveries.find(function(d) { return d.id === id; });
            if (delivery) {
                if (delivery.payment_image) {
                    var paymentPath = delivery.payment_image.split('/').pop();
                    await supabaseClient.storage.from('stackstore').remove(['payments/' + paymentPath]);
                }
                if (delivery.delivery_image) {
                    var deliveryPath = delivery.delivery_image.split('/').pop();
                    await supabaseClient.storage.from('stackstore').remove(['deliveries/' + deliveryPath]);
                }
            }

            var result = await supabaseClient.from('deliveries').delete().eq('id', id);
            if (result.error) throw result.error;
        } catch (err) {
            console.error(err);
            showToast('❌ خطأ في المسح', 'error');
            return;
        }
    }

    deliveries = deliveries.filter(function(d) { return d.id !== id; });
    if (!supabaseClient) {
        localStorage.setItem('stackstore_deliveries', JSON.stringify(deliveries));
    }
    renderDeliveries();
    showToast('🗑️ تم المسح!', 'success');
}

function formatArabicDate(dateStr, includeTime) {
    if (!dateStr) return '';
    var date = new Date(dateStr);
    var options = { year: 'numeric', month: 'long', day: 'numeric' };
    if (includeTime) {
        options.hour = '2-digit';
        options.minute = '2-digit';
    }
    return date.toLocaleDateString('ar-EG', options);
}

function renderDeliveries() {
    var container = document.getElementById('deliveriesList');
    
    if (isLoading) return;
    
    if (deliveries.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="icon">📦</div><h3>لا توجد تسليمات بعد</h3><p>سيتم عرض التسليمات هنا بمجرد إضافتها</p></div>';
        return;
    }
    
    // Sort by delivery_date first, then created_at
    var sorted = deliveries.slice().sort(function(a, b) {
        var dateA = a.delivery_date ? new Date(a.delivery_date) : new Date(a.created_at);
        var dateB = b.delivery_date ? new Date(b.delivery_date) : new Date(b.created_at);
        return dateB - dateA;
    });
    
    var html = '<div class="deliveries-grid">';
    for (var i = 0; i < sorted.length; i++) {
        var d = sorted[i];
        
        // Format the display date
        var displayDate;
        var dateBadge = '';
        if (d.delivery_date) {
            displayDate = new Date(d.delivery_date).toLocaleDateString('ar-EG', { 
                year: 'numeric', month: 'long', day: 'numeric'
            });
            dateBadge = '<span class="date-badge-custom">📌 تاريخ محدد</span>';
        } else {
            displayDate = d.date || new Date(d.created_at).toLocaleDateString('ar-EG', { 
                year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' 
            });
        }
        
        var notesHtml = d.notes ? '<p style="color:var(--text-muted);font-size:0.9rem;margin-top:10px;">📝 ' + escapeHtml(d.notes) + '</p>' : '';
        var adminHtml = isAdmin ? '<div class="card-footer"><button class="btn btn-danger btn-sm" onclick="deleteDelivery(' + d.id + ')"><span>🗑️</span> مسح</button></div>' : '';
        
        html += '<div class="delivery-card"><div class="card-header"><span class="delivery-number">#' + (sorted.length - i) + '</span><span class="date">' + dateBadge + '📅 ' + displayDate + '</span></div><div class="card-body"><div class="images-row"><div class="img-box" onclick="openImageModal(\'' + d.payment_image + '\')"><img src="' + d.payment_image + '" alt="صورة الدفع" loading="lazy"><div class="img-label">💳 الدفع</div></div><div class="img-box" onclick="openImageModal(\'' + d.delivery_image + '\')"><img src="' + d.delivery_image + '" alt="صورة التسليم" loading="lazy"><div class="img-label">📤 التسليم</div></div></div>' + notesHtml + '</div>' + adminHtml + '</div>';
    }
    html += '</div>';
    container.innerHTML = html;
}

// ====== REVIEW IMAGES ======
async function addReviewImage() {
    var file = document.getElementById('reviewFile').files[0];
    if (!file) { showToast('❌ ضيف صورة الرأي!', 'error'); return; }

    var overlay = document.getElementById('compressionOverlay');
    var progressBar = document.getElementById('compressionProgress');
    var progressText = document.getElementById('compressionText');
    overlay.classList.add('active');
    progressBar.style.width = '20%';
    progressText.textContent = 'جاري ضغط الصورة...';

    try {
        var compressed = await compressImage(file, 1200, 0.85);
        progressBar.style.width = '60%';
        progressText.textContent = 'تم الضغط: -' + compressed.reduction + '% | جاري الرفع...';

        var imageUrl = null;

        if (supabaseClient) {
            imageUrl = await uploadToSupabaseStorage(compressed.file, 'reviews');
            progressBar.style.width = '90%';

            var result = await supabaseClient
                .from('reviews')
                .insert([{
                    image: imageUrl,
                    created_at: new Date().toISOString()
                }])
                .select();

            if (result.error) throw result.error;
            reviewImages.unshift(result.data[0]);
        } else {
            var preview = document.getElementById('reviewPreview');
            var reviewImg = {
                id: Date.now(),
                image: preview.src,
                created_at: new Date().toISOString(),
                date: new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })
            };
            reviewImages.unshift(reviewImg);
            localStorage.setItem('stackstore_review_images', JSON.stringify(reviewImages));
        }

        removeImage('reviewFile', 'reviewPreview', 'reviewUpload', 'reviewRemove');

        progressBar.style.width = '100%';
        overlay.classList.remove('active');

        renderReviewImages();
        showToast('✅ تم حفظ صورة الرأي بنجاح! (الضغط: -' + compressed.reduction + '%)', 'success');

    } catch (err) {
        overlay.classList.remove('active');
        console.error(err);
        showToast('❌ حصل خطأ: ' + (err.message || err), 'error');
    }
}

async function deleteReviewImage(id) {
    if (!confirm('متأكد إنك عاوز تمسح صورة الرأي دي؟')) return;

    if (supabaseClient) {
        try {
            var review = reviewImages.find(function(r) { return r.id === id; });
            if (review && review.image) {
                var imagePath = review.image.split('/').pop();
                await supabaseClient.storage.from('stackstore').remove(['reviews/' + imagePath]);
            }

            var result = await supabaseClient.from('reviews').delete().eq('id', id);
            if (result.error) throw result.error;
        } catch (err) {
            console.error(err);
            showToast('❌ خطأ في المسح', 'error');
            return;
        }
    }

    reviewImages = reviewImages.filter(function(r) { return r.id !== id; });
    if (!supabaseClient) {
        localStorage.setItem('stackstore_review_images', JSON.stringify(reviewImages));
    }
    renderReviewImages();
    showToast('🗑️ تم المسح!', 'success');
}

function renderReviewImages() {
    var container = document.getElementById('reviewsList');

    if (isLoading) return;

    if (reviewImages.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="icon">⭐</div><h3>لا توجد صور آراء بعد</h3><p>سيتم عرض صور آراء العملاء هنا</p></div>';
        return;
    }

    var sorted = reviewImages.slice().sort(function(a, b) {
        return new Date(b.created_at) - new Date(a.created_at);
    });

    var html = '<div class="reviews-grid">';
    for (var i = 0; i < sorted.length; i++) {
        var r = sorted[i];
        var dateStr = r.date || new Date(r.created_at).toLocaleDateString('ar-EG', { 
            year: 'numeric', month: 'long', day: 'numeric' 
        });
        var deleteBtn = isAdmin ? '<button class="delete-btn" onclick="deleteReviewImage(' + r.id + ')">🗑️ مسح</button>' : '';

        html += '<div class="review-image-card">' + deleteBtn + '<img class="review-img" src="' + r.image + '" alt="رأي عميل" onclick="openImageModal(\'' + r.image + '\')" loading="lazy"><div class="review-info"><span class="reviewer-name">⭐ رأي عميل</span><span class="review-date">📅 ' + dateStr + '</span></div></div>';
    }
    html += '</div>';
    container.innerHTML = html;
}

// ====== UTILS ======
function escapeHtml(text) {
    if (!text) return '';
    var div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showToast(message, type) {
    var container = document.getElementById('toastContainer');
    var toast = document.createElement('div');
    toast.className = 'toast ' + (type || 'info');
    toast.innerHTML = '<span>' + message + '</span>';
    container.appendChild(toast);
    setTimeout(function() {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3000);
}

// ====== ADMIN SECTION ======
function renderAdminSection() {
    document.querySelectorAll('.section').forEach(function(s) { s.classList.remove('active'); });
    document.querySelectorAll('.nav-tab').forEach(function(t) { t.classList.remove('active'); });
    document.getElementById('tabAdmin').classList.add('active');

    var totalDeliveries = deliveries.length;
    var totalReviews = reviewImages.length;

    var adminSection = document.getElementById('admin');
    if (!adminSection) {
        adminSection = document.createElement('section');
        adminSection.id = 'admin';
        adminSection.className = 'section';
        document.querySelector('nav').after(adminSection);
    }

    var deliveriesHtml = '';
    if (deliveries.length === 0) {
        deliveriesHtml = '<p style="color:var(--text-muted);text-align:center;">مفيش تسليمات لسه</p>';
    } else {
        deliveriesHtml = '<div class="deliveries-grid">';
        for (var i = 0; i < deliveries.length; i++) {
            var d = deliveries[i];
            var dateStr = d.delivery_date ? new Date(d.delivery_date).toLocaleDateString('ar-EG') : (d.date || new Date(d.created_at).toLocaleDateString('ar-EG'));
            deliveriesHtml += '<div class="delivery-card"><div class="card-header"><span class="delivery-number">#' + (deliveries.length - i) + '</span><span class="date">' + dateStr + '</span></div><div class="card-body"><div class="images-row"><div class="img-box" onclick="openImageModal(\'' + d.payment_image + '\')"><img src="' + d.payment_image + '" alt="صورة الدفع" loading="lazy"><div class="img-label">💳 الدفع</div></div><div class="img-box" onclick="openImageModal(\'' + d.delivery_image + '\')"><img src="' + d.delivery_image + '" alt="صورة التسليم" loading="lazy"><div class="img-label">📤 التسليم</div></div></div></div><div class="card-footer"><button class="btn btn-danger btn-sm" onclick="deleteDelivery(' + d.id + ')"><span>🗑️</span> مسح</button></div></div>';
        }
        deliveriesHtml += '</div>';
    }

    var reviewsHtml = '';
    if (reviewImages.length === 0) {
        reviewsHtml = '<p style="color:var(--text-muted);text-align:center;">مفيش صور آراء لسه</p>';
    } else {
        reviewsHtml = '<div class="reviews-grid">';
        for (var j = 0; j < reviewImages.length; j++) {
            var r = reviewImages[j];
            var rDate = r.date || new Date(r.created_at).toLocaleDateString('ar-EG');
            reviewsHtml += '<div class="review-image-card"><button class="delete-btn" onclick="deleteReviewImage(' + r.id + ')" style="opacity:1;">🗑️ مسح</button><img class="review-img" src="' + r.image + '" alt="رأي عميل" onclick="openImageModal(\'' + r.image + '\')" loading="lazy"><div class="review-info"><span class="reviewer-name">⭐ رأي عميل</span><span class="review-date">📅 ' + rDate + '</span></div></div>';
        }
        reviewsHtml += '</div>';
    }

    adminSection.innerHTML = '<button class="back-btn" onclick="showSection(\'deliveries\')"><span>⬅️</span><span>رجوع للرئيسية</span></button><div class="stats-grid"><div class="stat-card"><div class="stat-icon">📦</div><div class="stat-number">' + totalDeliveries + '</div><div class="stat-label">إجمالي التسليمات</div></div><div class="stat-card"><div class="stat-icon">⭐</div><div class="stat-number">' + totalReviews + '</div><div class="stat-label">إجمالي صور الآراء</div></div></div><div class="card"><div class="card-title"><span class="icon">⚙️</span>إعدادات الأدمن</div><button class="btn btn-danger" onclick="logoutAdmin()" style="width:100%;justify-content:center;"><span>🚪</span><span>تسجيل الخروج من الأدمن</span></button><p style="color:var(--text-muted);font-size:0.85rem;margin-top:15px;text-align:center;">⚠️ لو سجلت خروج، هتحتاج تدخل الكود تاني من الجهاز دا</p></div><div class="card"><div class="card-title"><span class="icon">📋</span>كل التسليمات</div>' + deliveriesHtml + '</div><div class="card"><div class="card-title"><span class="icon">⭐</span>كل صور الآراء</div>' + reviewsHtml + '</div>';

    adminSection.classList.add('active');
}

function logoutAdmin() {
    if (!confirm('متأكد إنك عاوز تسجل خروج؟ هتحتاج تدخل الكود تاني.')) return;
    isAdmin = false;
    localStorage.removeItem(ADMIN_KEY);
    document.getElementById('adminBadge').classList.remove('active');
    document.getElementById('addDeliveryForm').classList.remove('active');
    document.getElementById('addReviewForm').classList.remove('active');

    var adminTab = document.getElementById('tabAdmin');
    adminTab.innerHTML = '<span class="icon">🔐</span><span>لوحة الأدمن</span>';
    adminTab.onclick = function() { openAdminLogin(); };

    showToast('👋 تم تسجيل الخروج!', 'success');
    showSection('deliveries');
    renderDeliveries();
    renderReviewImages();
}