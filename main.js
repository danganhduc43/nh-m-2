// ==========================================
// 1. KHAI BÁO BIẾN GLOBAL & CẤU HÌNH API
// ==========================================
const API_URL = "https://6a1481de6c7db8aac054a844.mockapi.io/foodsmenu"; 
const CAT_API_URL = "https://6a1702221b90031f81b1e17c.mockapi.io/categories";
let foods = []; 
let cart = [];  

// ==========================================
// 2. CÁC HÀM TẢI DỮ LIỆU TỪ MÁY CHỦ (GET)
// ==========================================
function fetchFoodsFromServer() {
    if (typeof $ !== 'undefined' && $("#loadingSpinner").length) $("#loadingSpinner").show();
    
    fetch(API_URL)
        .then(response => response.json())
        .then(data => {
            foods = data;
            
            // Nếu đang ở trang Khách hàng 
            if (document.getElementById("foodList")) {
                renderFoods(foods);
            }
            
            // Nếu đang ở trang Admin 
            if (typeof $ !== 'undefined' && $("#adminFoodList").length > 0) {
                renderAdminFoods(foods);
            }
            
            if (typeof $ !== 'undefined' && $("#loadingSpinner").length) $("#loadingSpinner").hide();
        })
        .catch(error => {
            if (typeof $ !== 'undefined' && $("#loadingSpinner").length) $("#loadingSpinner").hide();
            console.error("Lỗi tải thực đơn:", error);
        });
}
// --- HÀM TẢI DANH MỤC MÓN ĂN ---
function loadCategories() {
    fetch(CAT_API_URL)
        .then(res => res.json())
        .then(data => {
            if (Array.isArray(data)) {
                const adminSelect = document.getElementById("adminFoodCategory");
                const filterSelect = document.getElementById("categoryFilter");
                
                if (adminSelect) adminSelect.innerHTML = '<option value="">Chọn danh mục...</option>';
                if (filterSelect) filterSelect.innerHTML = '<option value="all">Tất cả danh mục</option>';
                
                data.forEach(cat => {
                    if (cat.name) {
                        if (adminSelect) adminSelect.innerHTML += `<option value="${cat.name}">${cat.name}</option>`;
                        if (filterSelect) filterSelect.innerHTML += `<option value="${cat.name}">${cat.name}</option>`;
                    }
                });
            }
        })
        .catch(err => console.error("Lỗi khi load danh mục:", err));
}

// ==========================================
// 3. HÀM HIỂN THỊ MÓN ĂN (TRANG KHÁCH HÀNG & ADMIN)
// ==========================================
// --- HÀM 1: GIAO DIỆN KHÁCH HÀNG  ---
function renderFoods(list) {
    const foodList = document.getElementById("foodList");
    if (!foodList) return;
// Xóa hết nội dung cũ trước khi render
    if (list.length === 0) {
        foodList.innerHTML = `<div class="col-12 text-center text-muted my-4">❌ Không tìm thấy món ăn nào phù hợp.</div>`;
        return;
    }

    foodList.innerHTML = list.map(food => `
        <div class="col-lg-4 col-md-6 mb-4">
            <div class="card food-card shadow h-100">
                <span class="badge ${food.status ? 'bg-success' : 'bg-danger'} badge-custom">
                    ${food.status ? 'Còn món' : 'Hết món'}
                </span>
                <img src="${food.image}" class="card-img-top food-img" onerror="this.src='https://via.placeholder.com/200'">
                <div class="card-body d-flex flex-column">
                    <h5 class="fw-bold text-dark">${food.name}</h5>
                    <p class="text-muted small mb-2 text-truncate-2">${food.description || 'Món ăn thơm ngon chuẩn vị.'}</p>
                    <div class="price mb-3">${Number(food.price).toLocaleString('vi-VN')} VNĐ</div>
                    
                    <div class="mt-auto d-flex gap-2">
                        <button class="btn btn-warning flex-grow-1 fw-bold btn-sm" ${!food.status ? "disabled" : ""} 
                            onclick="addToCart('${food.name}', ${food.price}, '${food.image}')">🛒 Đặt món</button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// --- HÀM 2: GIAO DIỆN BẢNG ADMIN  ---
function renderAdminFoods(list) {
    const container = $("#adminFoodList");
    if (!container.length) return; 

    container.empty();
    list.forEach(food => {
        const row = `
            <tr>
                <td class="fw-bold text-dark">${food.name}</td>
                <td><span class="badge bg-secondary">${food.category}</span></td>
                <td class="text-danger fw-bold">${Number(food.price).toLocaleString('vi-VN')} đ</td>
                <td class="text-center">
                    <button class="btn btn-sm btn-outline-danger fw-bold btn-delete-food" data-id="${food.id}">
                        ✖ Xóa
                    </button>
                </td>
            </tr>
        `;
        container.append(row);
    });
}

// ==========================================
// 4. BỘ LỌC TÌM KIẾM
// ==========================================
const filter = () => {
    const kw = document.getElementById("searchInput")?.value.toLowerCase().trim() || "";
    const cat = document.getElementById("categoryFilter")?.value || "all";
    
    const filteredList = foods.filter(f => {
        const matchCategory = (cat === "all" || f.category === cat);
        const matchKeyword = f.name.toLowerCase().includes(kw);
        return matchCategory && matchKeyword;
    });
    
    renderFoods(filteredList);
};

if (document.getElementById("searchInput")) document.getElementById("searchInput").addEventListener("input", filter);
if (document.getElementById("categoryFilter")) document.getElementById("categoryFilter").addEventListener("change", filter);

// ==========================================
// 5. CÁC HÀM QUẢN LÝ GIỎ HÀNG
// ==========================================
function addToCart(name, price, image) {
    const item = cart.find(i => i.name === name);
    if (item) { 
        item.quantity++; 
    } else { 
        cart.push({ name, price, image, quantity: 1 }); 
    }
    renderCart();
}

// --- HÀM HIỂN THỊ GIỎ HÀNG ---
function renderCart() {
    const cartContainer = document.getElementById("cartItems");
    const totalContainer = document.getElementById("cartTotal");
    const footerContainer = document.getElementById("cartFooter");
    const countDisplay = document.getElementById("cartCount");
    
    if (!cartContainer) return;

    let html = ""; let total = 0; let totalQuantity = 0;

    cart.forEach((item, index) => {
        total += item.price * item.quantity;
        totalQuantity += item.quantity;
        html += `
            <div class="d-flex justify-content-between align-items-center mb-3 pb-3 border-bottom">
                <div class="d-flex align-items-center">
                    <img src="${item.image}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 8px;" class="me-2" onerror="this.src='https://via.placeholder.com/50'">
                    <div>
                        <h6 class="mb-0 fw-bold small">${item.name}</h6>
                        <small class="text-muted">${Number(item.price).toLocaleString('vi-VN')} đ</small>
                    </div>
                </div>
                <div class="d-flex align-items-center">
                    <button class="btn btn-sm btn-outline-secondary py-0 px-2" onclick="updateQty(${index}, -1)">-</button>
                    <span class="mx-2 fw-bold">${item.quantity.toString().padStart(2, '0')}</span>
                    <button class="btn btn-sm btn-outline-secondary py-0 px-2" onclick="updateQty(${index}, 1)">+</button>
                    <button class="btn btn-sm text-danger ms-2" onclick="removeItem(${index})">x</button>
                </div>
            </div>
        `;
    });

    cartContainer.innerHTML = html;
    if (totalContainer) totalContainer.innerText = total.toLocaleString('vi-VN');
    if (countDisplay) countDisplay.innerText = `(${totalQuantity})`;
    
    if (footerContainer) {
        footerContainer.innerHTML = cart.length > 0 
            ? `<button class="btn btn-warning w-100 fw-bold py-2" onclick="checkout()">💳 THANH TOÁN NGAY</button>`
            : "<p class='text-muted text-center my-3'>Giỏ hàng đang trống!</p>";
    }
}
// --- HÀM CẬP NHẬT SỐ LƯỢNG MÓN ĂN TRONG GIỎ HÀNG ---
function updateQty(index, change) {
    cart[index].quantity += change;
    if (cart[index].quantity <= 0) cart.splice(index, 1);
    renderCart();
}

function removeItem(index) { cart.splice(index, 1); renderCart(); }
// --- HÀM THANH TOÁN ---
function checkout() { 
    alert("Thanh toán thành công! Tổng hóa đơn: " + document.getElementById("cartTotal").innerText + " VNĐ");
    cart = []; renderCart();
    const cartOffcanvas = bootstrap.Offcanvas.getInstance(document.getElementById('miniCart'));
    if (cartOffcanvas) cartOffcanvas.hide();
}

// ==========================================
// 6. KHỞI CHẠY HỆ THỐNG THÔNG MINH
// ==========================================
$(document).ready(function() {
    // 1. Luôn tải danh mục (dùng cho cả trang chủ và admin)
    loadCategories(); 

    // 2. Luôn tải danh sách món ăn từ máy chủ bất kể là trang nào
    fetchFoodsFromServer();

    // 3. Nếu đang ở Trang Admin -> Xử lý form thêm món
    if ($("#addFoodForm").length > 0) {
        $("#addFoodForm").on("submit", function(event) {
            event.preventDefault(); // Chặn việc tải lại trang
            
            const name = $("#adminFoodName").val().trim();
            const category = $("#adminFoodCategory").val();
            const price = Number($("#adminFoodPrice").val());
            const image = $("#adminFoodImage").val().trim();
            const description = $("#adminFoodDesc").val().trim();

            // Xóa class lỗi cũ trước khi kiểm tra lại
            $("#addFoodForm .form-control, #addFoodForm .form-select").removeClass("is-invalid");

            if (!name || !category || !price || !image) {
                alert("Vui lòng nhập đầy đủ thông tin bắt buộc!");
                
                // Đánh dấu viền đỏ cho các ô bị trống
                if (!name) $("#adminFoodName").addClass("is-invalid");
                if (!category) $("#adminFoodCategory").addClass("is-invalid");
                if (!price) $("#adminFoodPrice").addClass("is-invalid");
                if (!image) $("#adminFoodImage").addClass("is-invalid");
                
                return;
            }

            const btnSubmit = $(this).find('button[type="submit"]');
            const originalText = btnSubmit.html();
            btnSubmit.prop('disabled', true).html('Đang lưu...');

            const newFood = { name, category, price, image, description, status: true };

            fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newFood)
            })
            .then(res => {
                if (res.ok) {
                    alert("✅ Đã thêm món mới thành công!");
                    $("#addFoodForm")[0].reset();
                    // TỰ ĐỘNG CẬP NHẬT LẠI BẢNG
                    fetchFoodsFromServer(); 
                } else {
                    alert("❌ Có lỗi xảy ra trên máy chủ!");
                }
            })
            .catch(err => console.error("Lỗi:", err))
            .finally(() => btnSubmit.prop('disabled', false).html(originalText));
        });
    }

    // 4. Bắt sự kiện Xóa món ăn tại bảng Admin
    $(document).on("click", ".btn-delete-food", function () {
        const id = $(this).data("id"); 

        if (confirm("Bạn có chắc chắn muốn xóa món ăn này khỏi thực đơn không?")) {
            fetch(`${API_URL}/${id}`, {
                method: "DELETE"
            })
            .then(response => {
                if (response.ok) {
                    alert("✅ Đã xóa món ăn thành công!");
                    fetchFoodsFromServer(); // Làm mới lại bảng thực đơn
                } else {
                    alert("❌ Xóa món thất bại, vui lòng kiểm tra lại!");
                }
            })
            .catch(error => console.error("Lỗi xóa món:", error));
        }
    });

});