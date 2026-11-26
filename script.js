
/* 물범샵 프런트엔드 기능
 * 현재 index.html / style.css에 맞춘 체험용 스크립트입니다.
 * 회원 인증과 주문은 실제 서버가 아닌 브라우저에서만 동작합니다.
 */

"use strict";

/* 상품 데이터 */
const PRODUCTS = [
  { id: 1, name: "포근 물범 데일리 다이어리", category: "다이어리", price: 14500, stock: 30, emoji: "📔", description: "물범 일러스트와 넉넉한 기록 공간이 담긴 데일리 다이어리입니다." },
  { id: 2, name: "물범 위클리 플래너", category: "다이어리", price: 11000, stock: 24, emoji: "🗓️", description: "한 주의 일정을 귀여운 물범과 함께 정리해 보세요." },
  { id: 3, name: "물범 젤펜 3종 세트", category: "필기구", price: 6500, stock: 40, emoji: "🖊️", description: "부드럽게 써지는 데일리 젤펜 세트입니다." },
  { id: 4, name: "말랑 물범 샤프", category: "필기구", price: 4500, stock: 35, emoji: "✏️", description: "손에 편안하게 잡히는 물범 포인트 샤프입니다." },
  { id: 5, name: "물범의 하루 스티커팩", category: "스티커", price: 3800, stock: 50, emoji: "🐚", description: "다이어리와 노트를 꾸미기 좋은 물범 스티커 모음입니다." },
  { id: 6, name: "포근 물범 데스크 매트", category: "데스크용품", price: 15900, stock: 18, emoji: "🖥️", description: "책상 위를 포근하게 꾸며 주는 물범 데스크 매트입니다." },
  { id: 7, name: "물범 미니 메모 홀더", category: "데스크용품", price: 7900, stock: 22, emoji: "📎", description: "메모와 사진을 세워 둘 수 있는 작은 데스크 소품입니다." },
  { id: 8, name: "통통 물범 봉제 인형", category: "인형", price: 22000, stock: 12, emoji: "🦭", description: "책상이나 침대 곁에 두기 좋은 폭신한 물범 인형입니다." }
];

/* 회원 등급 및 적립률 */
const MEMBER_GRADES = [
  { grade: "WELCOME", label: "WELCOME", rate: 0.01 },
  { grade: "SILVER", label: "SILVER", rate: 0.03 },
  { grade: "GOLD", label: "GOLD", rate: 0.05 },
  { grade: "VIP", label: "VIP", rate: 0.07 }
];

const STORAGE_KEYS = {
  cart: "sealShop_cart",
  orders: "sealShop_orders",
  points: "sealShop_points"
};

let currentUser = null;
let selectedProductId = null;
let detailQuantity = 1;
let memberMode = "signup";
let activeSlide = 0;
let slideTimer = null;

const $ = (id) => document.getElementById(id);

const won = (amount) =>
  `${Number(amount || 0).toLocaleString("ko-KR")}원`;

const readStorage = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value == null ? fallback : value;
  } catch {
    return fallback;
  }
};

const writeStorage = (key, value) =>
  localStorage.setItem(key, JSON.stringify(value));

function getCart() {
  return readStorage(STORAGE_KEYS.cart, []);
}

function saveCart(cart) {
  writeStorage(STORAGE_KEYS.cart, cart);
  renderCartCount();
}

function getOrders() {
  return readStorage(STORAGE_KEYS.orders, []);
}

function getPoints() {
  return currentUser
    ? Number(readStorage(STORAGE_KEYS.points, {})[currentUser.email] ?? 3000)
    : 0;
}

function setPoints(points) {
  if (!currentUser) return;

  const allPoints = readStorage(STORAGE_KEYS.points, {});
  allPoints[currentUser.email] = Math.max(0, Number(points) || 0);

  writeStorage(STORAGE_KEYS.points, allPoints);
}

function getGrade(grade) {
  return MEMBER_GRADES.find((item) => item.grade === grade) || MEMBER_GRADES[0];
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

/* 메인 배너: 6초마다 자동 전환 */
function initSlider() {
  const slides = [...document.querySelectorAll(".slide")];
  const indicatorBox = $("slideIndicators");

  if (!slides.length || !indicatorBox) return;

  indicatorBox.innerHTML = slides.map((_, index) =>
    `<button type="button"
      class="slide-dot${index === 0 ? " active" : ""}"
      aria-label="${index + 1}번 배너 보기"
      data-slide="${index}"></button>`
  ).join("");

  const showSlide = (index) => {
    activeSlide = (index + slides.length) % slides.length;

    slides.forEach((slide, i) => {
      slide.classList.toggle("active", i === activeSlide);
    });

    indicatorBox.querySelectorAll(".slide-dot").forEach((dot, i) => {
      dot.classList.toggle("active", i === activeSlide);
    });
  };

  const restartSlider = () => {
    clearInterval(slideTimer);

    slideTimer = setInterval(() => {
      showSlide(activeSlide + 1);
    }, 6000);
  };

  indicatorBox.addEventListener("click", (event) => {
    const button = event.target.closest("[data-slide]");

    if (!button) return;

    showSlide(Number(button.dataset.slide));
    restartSlider();
  });

  showSlide(0);
  restartSlider();
}

/* 상품 목록 / 검색 / 분류 */
function renderProducts() {
  const grid = $("productGrid");

  if (!grid) return;

  const keyword = ($("searchInput")?.value || "")
    .trim()
    .toLocaleLowerCase();

  const category = $("categoryFilter")?.value || "전체";

  const filtered = PRODUCTS.filter((product) => {
    const matchesCategory =
      category === "전체" || product.category === category;

    const matchesKeyword =
      `${product.name} ${product.category} ${product.description}`
        .toLocaleLowerCase()
        .includes(keyword);

    return matchesCategory && matchesKeyword;
  });

  if (!filtered.length) {
    grid.innerHTML = '<p class="empty-message">상품이 없습니다.</p>';
    return;
  }

  grid.innerHTML = filtered.map((product) => `
    <article class="product-card">
      <button type="button"
        class="product-image"
        data-detail="${product.id}"
        aria-label="${escapeHTML(product.name)} 상세 보기">
        <span aria-hidden="true">${product.emoji}</span>
      </button>

      <div class="product-info">
        <span class="product-category">
          ${escapeHTML(product.category)}
        </span>

        <h3>${escapeHTML(product.name)}</h3>

        <div class="product-price">
          ${won(product.price)}
        </div>

        <div class="product-stock">
          ${product.stock > 0 ? `재고 ${product.stock}개` : "품절"}
        </div>

        <div class="product-actions">
          <button type="button" data-detail="${product.id}">
            상세보기
          </button>

          <button type="button"
            data-add="${product.id}"
            ${product.stock < 1 ? "disabled" : ""}>
            담기
          </button>
        </div>
      </div>
    </article>
  `).join("");
}

function setCategory(category) {
  if ($("categoryFilter")) {
    $("categoryFilter").value = category;
  }

  document.querySelectorAll(".category").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.category === category
    );
  });

  renderProducts();
}

/* 상품 상세 */
function showDetail(productId) {
  const product = PRODUCTS.find(
    (item) => item.id === Number(productId)
  );

  if (!product) return;

  selectedProductId = product.id;
  detailQuantity = 1;

  const section = $("detailSection");
  const content = $("detailContent");

  section.hidden = false;

  content.innerHTML = `
    <div class="detail-box">
      <div class="detail-image" aria-label="${escapeHTML(product.name)}">
        ${product.emoji}
      </div>

      <div class="detail-info">
        <span class="product-category">
          ${escapeHTML(product.category)}
        </span>

        <h2>${escapeHTML(product.name)}</h2>

        <p>${escapeHTML(product.description)}</p>

        <p class="product-price">
          ${won(product.price)}
        </p>

        <p class="product-stock">
          ${product.stock > 0 ? `재고 ${product.stock}개` : "품절"}
        </p>

        <div class="quantity-control">
          <button type="button" id="detailMinus">−</button>
          <strong id="detailQuantity">1</strong>
          <button type="button" id="detailPlus">+</button>
        </div>

        <button type="button"
          class="main-btn"
          id="detailAdd"
          ${product.stock < 1 ? "disabled" : ""}>
          장바구니 담기
        </button>
      </div>
    </div>
  `;

  section.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function updateDetailQuantity(change) {
  const product = PRODUCTS.find(
    (item) => item.id === selectedProductId
  );

  if (!product) return;

  detailQuantity = Math.max(
    1,
    Math.min(product.stock, detailQuantity + change)
  );

  $("detailQuantity").textContent = String(detailQuantity);
}

/* 장바구니 */
function addToCart(productId, quantity = 1) {
  const product = PRODUCTS.find(
    (item) => item.id === Number(productId)
  );

  if (!product || product.stock < 1) return;

  const cart = getCart();

  const existing = cart.find(
    (item) => item.productId === product.id
  );

  const nextQuantity = (existing?.quantity || 0) + quantity;

  if (nextQuantity > product.stock) {
    alert(`재고는 최대 ${product.stock}개까지 담을 수 있어요.`);
    return;
  }

  if (existing) {
    existing.quantity = nextQuantity;
  } else {
    cart.push({
      productId: product.id,
      quantity
    });
  }

  saveCart(cart);
  renderCart();

  alert("장바구니에 담았습니다.");
}

function renderCartCount() {
  const count = getCart().reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  if ($("cartCount")) {
    $("cartCount").textContent = String(count);
  }
}

function renderCart() {
  const container = $("cartItems");

  if (!container) return;

  const cart = getCart();
  let total = 0;

  if (!cart.length) {
    container.innerHTML =
      '<p class="empty-message">장바구니가 비어 있습니다.</p>';
  } else {
    container.innerHTML = cart.map((item) => {
      const product = PRODUCTS.find(
        (p) => p.id === item.productId
      );

      if (!product) return "";

      const lineTotal = product.price * item.quantity;
      total += lineTotal;

      return `
        <div class="cart-item">
          <div class="cart-emoji">${product.emoji}</div>

          <div>
            <strong>${escapeHTML(product.name)}</strong>

            <p>${won(product.price)}</p>

            <div class="cart-row">
              <button type="button"
                data-cart-minus="${product.id}">−</button>

              <span>${item.quantity}개</span>

              <button type="button"
                data-cart-plus="${product.id}">+</button>

              <button type="button"
                data-cart-remove="${product.id}">
                삭제
              </button>
            </div>
          </div>

          <strong>${won(lineTotal)}</strong>
        </div>
      `;
    }).join("");
  }

  if ($("cartTotal")) {
    $("cartTotal").textContent = won(total);
  }

  renderCartCount();
}

function changeCartQuantity(productId, delta) {
  const cart = getCart();

  const item = cart.find(
    (entry) => entry.productId === Number(productId)
  );

  const product = PRODUCTS.find(
    (entry) => entry.id === Number(productId)
  );

  if (!item || !product) return;

  const next = item.quantity + delta;

  if (next <= 0) {
    saveCart(
      cart.filter(
        (entry) => entry.productId !== Number(productId)
      )
    );
  } else if (next > product.stock) {
    alert(`재고는 최대 ${product.stock}개까지 담을 수 있어요.`);
    return;
  } else {
    item.quantity = next;
    saveCart(cart);
  }

  renderCart();
}

/* 회원 기능: Supabase 연결 전 체험용 */
function openMember(mode) {
  memberMode = mode;

  $("memberSection").hidden = false;

  $("memberTitle").textContent =
    mode === "signup" ? "회원가입" : "로그인";

  $("memberSubmit").textContent =
    mode === "signup" ? "회원가입" : "로그인";

  $("memberName").previousElementSibling.hidden =
    mode !== "signup";

  $("memberName").hidden = mode !== "signup";
  $("memberName").required = mode === "signup";

  $("memberPassword").placeholder = "비밀번호 6자 이상";
  $("memberPassword").minLength = 6;

  $("memberMessage").textContent = "";

  $("memberSection").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function updateHeader() {
  $("loginBtn").hidden = Boolean(currentUser);
  $("signupBtn").hidden = Boolean(currentUser);
  $("myPageBtn").hidden = !currentUser;
  $("logoutBtn").hidden = !currentUser;

  if (currentUser) {
    $("myPageBtn").textContent =
      `${currentUser.name} 님 · 마이페이지`;
  }
}

function handleMemberSubmit(event) {
  event.preventDefault();

  const name = $("memberName").value.trim();
  const email = $("memberEmail").value.trim().toLowerCase();
  const password = $("memberPassword").value;

  if (!email || !password || (memberMode === "signup" && !name)) {
    return;
  }

  if (password.length < 6) {
    $("memberMessage").textContent =
      "비밀번호는 6자 이상 입력해 주세요.";
    return;
  }

  /* 체험용 회원 정보입니다. 비밀번호는 저장하지 않습니다. */
  currentUser = {
    name: memberMode === "signup"
      ? name
      : (email.split("@")[0] || "물범"),
    email,
    grade: "WELCOME"
  };

  if (memberMode === "signup") {
    const points = readStorage(STORAGE_KEYS.points, {});

    if (points[email] === undefined) {
      points[email] = 3000;
    }

    writeStorage(STORAGE_KEYS.points, points);

    $("memberMessage").textContent =
      "체험 회원가입이 완료되었습니다. 3,000P를 지급했어요.";
  } else {
    const points = readStorage(STORAGE_KEYS.points, {});

    if (points[email] === undefined) {
      points[email] = 3000;
    }

    writeStorage(STORAGE_KEYS.points, points);

    $("memberMessage").textContent =
      "체험 로그인되었습니다.";
  }

  updateHeader();
  renderMyPage();

  $("memberForm").reset();
}

function logout() {
  currentUser = null;

  updateHeader();
  renderMyPage();

  alert("로그아웃되었습니다.");
}

/* 마이페이지 */
function renderMyPage() {
  if (!$("myInfo")) return;

  if (!currentUser) {
    $("myInfo").innerHTML =
      "<p>로그인 후 나의 정보를 확인할 수 있어요.</p>";

    $("myPoints").textContent = "0 P";
    $("myGrade").textContent = "회원 등급: 비회원";

    $("orderHistory").innerHTML =
      "<p>로그인하면 주문 내역을 확인할 수 있어요.</p>";

    return;
  }

  const grade = getGrade(currentUser.grade);

  $("myInfo").innerHTML = `
    <p>
      <strong>${escapeHTML(currentUser.name)}</strong> 님, 반가워요!
    </p>
    <p>이메일: ${escapeHTML(currentUser.email)}</p>
    <p>가입 방식: 브라우저 체험 회원</p>
  `;

  $("myPoints").textContent =
    `${getPoints().toLocaleString("ko-KR")} P`;

  $("myGrade").textContent =
    `회원 등급: ${grade.label} · 구매 적립률 ${grade.rate * 100}%`;

  const myOrders = getOrders().filter(
    (order) => order.email === currentUser.email
  );

  $("orderHistory").innerHTML = myOrders.length
    ? myOrders.slice().reverse().map((order) => `
        <div class="order-item">
          <strong>주문 번호 ${order.id}</strong>

          <p>
            ${new Date(order.createdAt).toLocaleString("ko-KR")}
            · ${won(order.total)}
            · ${escapeHTML(order.status)}
          </p>

          <p>
            ${order.items.map((item) =>
              `${escapeHTML(item.name)} ${item.quantity}개`
            ).join(", ")}
          </p>
        </div>
      `).join("")
    : "<p>아직 주문 내역이 없습니다.</p>";
}

/* 체험 주문: 실제 결제 없음 */
function openCheckout() {
  const cart = getCart();

  if (!cart.length) {
    alert("장바구니에 상품을 먼저 담아 주세요.");
    return;
  }

  const total = cart.reduce((sum, item) => {
    const product = PRODUCTS.find(
      (p) => p.id === item.productId
    );

    return sum + (
      product ? product.price * item.quantity : 0
    );
  }, 0);

  const grade = currentUser
    ? getGrade(currentUser.grade)
    : MEMBER_GRADES[0];

  const expectedPoints = Math.floor(total * grade.rate);

  $("checkoutSummary").innerHTML = `
    ${cart.map((item) => {
      const product = PRODUCTS.find(
        (p) => p.id === item.productId
      );

      return product
        ? `<p>${escapeHTML(product.name)} × ${item.quantity}
           — ${won(product.price * item.quantity)}</p>`
        : "";
    }).join("")}

    <hr>

    <p>
      <strong>총 결제 예정 금액: ${won(total)}</strong>
    </p>

    <p>
      적립 예정 ${expectedPoints.toLocaleString("ko-KR")}P
    </p>

    <p>
      ${currentUser
        ? `주문자: ${escapeHTML(currentUser.name)}`
        : "비회원 체험 주문입니다. 로그인하면 회원 주문 내역으로 저장할 수 있어요."}
    </p>
  `;

  $("checkoutSection").hidden = false;

  $("checkoutSection").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function confirmDemoOrder() {
  const cart = getCart();

  if (!cart.length) return;

  const total = cart.reduce((sum, item) => {
    const product = PRODUCTS.find(
      (p) => p.id === item.productId
    );

    return sum + (
      product ? product.price * item.quantity : 0
    );
  }, 0);

  const grade = currentUser
    ? getGrade(currentUser.grade)
    : MEMBER_GRADES[0];

  const earned = Math.floor(total * grade.rate);

  const order = {
    id: `SEAL-${Date.now()}`,
    email: currentUser?.email || null,
    total,
    status: "체험 주문완료",
    createdAt: new Date().toISOString(),

    items: cart.map((item) => {
      const product = PRODUCTS.find(
        (p) => p.id === item.productId
      );

      return {
        productId: item.productId,
        name: product?.name || "상품",
        quantity: item.quantity,
        unitPrice: product?.price || 0
      };
    })
  };

  const orders = getOrders();

  orders.push(order);

  writeStorage(STORAGE_KEYS.orders, orders);

  if (currentUser) {
    setPoints(getPoints() + earned);
  }

  saveCart([]);
  renderCart();
  renderMyPage();

  $("checkoutSummary").innerHTML = `
    <h3>주문이 완료되었습니다!</h3>

    <p>
      주문 번호: <strong>${order.id}</strong>
    </p>

    <p>
      주문 합계: <strong>${won(total)}</strong>
    </p>

    <p>
      적립 예정 ${earned.toLocaleString("ko-KR")}P
    </p>

    <p>실제 결제는 진행되지 않았습니다.</p>
  `;

  $("confirmOrderBtn").hidden = true;
}

/* 페이지가 열리면 기능 실행 */
document.addEventListener("DOMContentLoaded", () => {

  initSlider();
  renderProducts();
  renderCart();
  renderMyPage();
  updateHeader();

  /* 상품 검색 */
  $("searchInput")?.addEventListener(
    "input",
    renderProducts
  );

  /* 분류 선택 */
  $("categoryFilter")?.addEventListener(
    "change",
    (event) => setCategory(event.target.value)
  );

  $("categoryList")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");

    if (button) {
      setCategory(button.dataset.category);
    }
  });

  /* 상품 목록 버튼 */
  $("productGrid")?.addEventListener("click", (event) => {
    const detailButton = event.target.closest("[data-detail]");
    const addButton = event.target.closest("[data-add]");

    if (detailButton) {
      showDetail(detailButton.dataset.detail);
    }

    if (addButton) {
      addToCart(addButton.dataset.add);
    }
  });

  /* 상품 상세 버튼 */
  $("detailContent")?.addEventListener("click", (event) => {

    if (event.target.closest("#detailMinus")) {
      updateDetailQuantity(-1);
    }

    if (event.target.closest("#detailPlus")) {
      updateDetailQuantity(1);
    }

    if (event.target.closest("#detailAdd")) {
      addToCart(selectedProductId, detailQuantity);
    }
  });

  /* 장바구니 버튼 */
  $("cartItems")?.addEventListener("click", (event) => {
    const minus = event.target.closest("[data-cart-minus]");
    const plus = event.target.closest("[data-cart-plus]");
    const remove = event.target.closest("[data-cart-remove]");

    if (minus) {
      changeCartQuantity(minus.dataset.cartMinus, -1);
    }

    if (plus) {
      changeCartQuantity(plus.dataset.cartPlus, 1);
    }

    if (remove) {
      saveCart(
        getCart().filter(
          (item) => item.productId !== Number(remove.dataset.cartRemove)
        )
      );

      renderCart();
    }
  });

  /* 회원 메뉴 */
  $("loginBtn")?.addEventListener(
    "click",
    () => openMember("login")
  );

  $("signupBtn")?.addEventListener(
    "click",
    () => openMember("signup")
  );

  $("myPageBtn")?.addEventListener("click", () => {
    $("mypage").scrollIntoView({
      behavior: "smooth"
    });

    renderMyPage();
  });

  $("logoutBtn")?.addEventListener(
    "click",
    logout
  );

  $("memberForm")?.addEventListener(
    "submit",
    handleMemberSubmit
  );

  /* 장바구니 이동 */
  $("cartBtn")?.addEventListener("click", () => {
    $("cartSection").scrollIntoView({
      behavior: "smooth"
    });
  });

  /* 주문 */
  $("checkoutBtn")?.addEventListener(
    "click",
    openCheckout
  );

  $("confirmOrderBtn")?.addEventListener(
    "click",
    confirmDemoOrder
  );

});
