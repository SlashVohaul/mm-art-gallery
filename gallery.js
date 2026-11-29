document.addEventListener("DOMContentLoaded", () => {
    let items = [];
    let activeItem = null;
    let currentItems = [];
    let isDragging = false;
    let isAnimating = false;


    const galleryEl = document.getElementById("gallery");
    const filterContainer = document.getElementById("filters");
    const modal = document.getElementById("modal");
    const mediaContainer = document.getElementById("mediaContainer");
    const sliderHandle = document.getElementById("sliderHandle");
    const modalContent = document.querySelector(".modal-content");

    // Derive JSON filename cleanly even if GitHub Pages strips the .html extension
    function getJsonFileName() {
        const params = new URLSearchParams(window.location.search);
        if (params.get("data")) return params.get("data");

        const cleanPath = window.location.pathname.replace(/\/+$/, "");
        const pageName = cleanPath.split("/").pop() || "index";
        const baseName = pageName.replace(/\.html$/i, "");
        return `${baseName}.json`;
    }

    async function init() {
        const dataFile = getJsonFileName();

        try {
            const response = await fetch(`${dataFile}?v=${Date.now()}`, { cache: "no-store" });
            if (!response.ok) throw new Error(`Could not load ${dataFile}`);
            const rawData = await response.json();

            if (rawData.header) {
                document.getElementById("galleryTitle").textContent = rawData.header;
                document.title = `${rawData.header} — Placeholder & Placeholder art inspirations`;
            }

            const itemList = Array.isArray(rawData) ? rawData : (rawData.items || []);
            items = itemList.map((item, idx) => ({
                ...item,
                id: item.id ?? idx
            }));

            // Build tag filter buttons
            const allBtn = document.createElement("button");
            allBtn.textContent = "All";
            allBtn.classList.add("active");
            allBtn.addEventListener("click", () => filterTag("All", allBtn));
            filterContainer.appendChild(allBtn);

            const allTags = new Set(items.flatMap(item => item.tags || []));
            allTags.forEach(tag => {
                const btn = document.createElement("button");
                btn.textContent = tag;
                btn.addEventListener("click", () => filterTag(tag, btn));
                filterContainer.appendChild(btn);
            });

            renderGallery(items);
        } catch (error) {
            galleryEl.innerHTML = "";
            const msg = document.createElement("div");
            msg.className = "status-msg";
            msg.textContent = `Error loading gallery data (${dataFile}). Make sure the JSON file is in the root folder and properly formatted.`;
            galleryEl.appendChild(msg);
        }
    }

    function renderGallery(data) {
        currentItems = data;
        galleryEl.innerHTML = "";

        data.forEach(item => {
            const card = document.createElement("div");
            card.className = "card";
            card.addEventListener("click", () => openModal(item.id));

            const img = document.createElement("img");
            img.src = item.img;
            img.alt = item.title || "Gallery artwork";
            img.loading = "lazy";

            const body = document.createElement("div");
            body.className = "card-body";

            const title = document.createElement("div");
            title.className = "card-title";
            title.textContent = item.title || "";

            const desc = document.createElement("div");
            desc.className = "card-desc";
            desc.textContent = item.desc || "";

            const tagsWrap = document.createElement("div");
            tagsWrap.className = "tags";
            (item.tags || []).forEach(t => {
                const span = document.createElement("span");
                span.className = "tag";
                span.textContent = t;
                tagsWrap.appendChild(span);
            });

            body.append(title, desc, tagsWrap);
            card.append(img, body);
            galleryEl.appendChild(card);
        });
    }

    function filterTag(tag, activeBtn) {
        filterContainer.querySelectorAll("button").forEach(b => b.classList.remove("active"));
        activeBtn.classList.add("active");
        const filtered = tag === "All" ? items : items.filter(i => (i.tags || []).includes(tag));
        renderGallery(filtered);
    }

    function populateModal(item) {
        activeItem = item;
        document.getElementById("baseImg").src = activeItem.img;
        document.getElementById("modalTitle").textContent = activeItem.title || "";
        document.getElementById("modalDesc").textContent = activeItem.desc || "";

        const modalTags = document.getElementById("modalTags");
        modalTags.innerHTML = "";
        (activeItem.tags || []).forEach(t => {
            const span = document.createElement("span");
            span.className = "tag";
            span.textContent = t;
            modalTags.appendChild(span);
        });

        const controls = document.getElementById("compareControls");
        const optionsContainer = document.getElementById("compareOptions");
        const comps = activeItem.comparisons || [];

        optionsContainer.innerHTML = "";
        if (comps.length === 0) {
            controls.style.display = "none";
        } else {
            controls.style.display = "block";

            const createOption = (value, labelText, isChecked) => {
                const label = document.createElement("label");
                label.className = "radio-option";

                const input = document.createElement("input");
                input.type = "radio";
                input.name = "compareChoice";
                input.value = value;
                input.checked = isChecked;
                input.addEventListener("change", (e) => updateComparison(e.target.value));

                const span = document.createElement("span");
                span.textContent = labelText;

                label.append(input, span);
                return label;
            };

            optionsContainer.appendChild(createOption("", "No comparison", true));
            comps.forEach((c, idx) => {
                optionsContainer.appendChild(createOption(String(idx), c.label, false));
            });
        }

        updateComparison("");

        const currentIndex = currentItems.findIndex(i => i.id === activeItem.id);
        document.getElementById("prevBtn").style.display = currentIndex > 0 ? "flex" : "none";
        document.getElementById("nextBtn").style.display =
            currentIndex !== -1 && currentIndex < currentItems.length - 1 ? "flex" : "none";
    }

    function syncModalViewport() {
        if (modal.style.display !== "flex") return;
        // Uses the exact unobstructed visual height reported by the mobile browser
        const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
        modal.style.height = `${vh}px`;
    }

    window.addEventListener("resize", syncModalViewport);
    if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", syncModalViewport);
    }

    function openModal(id) {
        const item = items.find(i => i.id === id);
        if (!item) return;

        populateModal(item);
        modalContent.style.transition = "none";
        modalContent.style.transform = "translateX(0)";
        modalContent.style.opacity = "1";
        modalContent.scrollTop = 0;

        modal.style.display = "flex";
        syncModalViewport();
        document.body.style.overflow = "hidden";
    }

    function closeModal() {
        modal.style.display = "none";
        modal.style.height = "";
        document.body.style.overflow = "";
        isAnimating = false;
    }

    function resetModalPosition() {
        modalContent.style.transition = "transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)";
        modalContent.style.transform = "translateX(0)";
    }

    function navigateGallery(direction, animate = false) {
        if (!activeItem || isAnimating) return;

        const currentIndex = currentItems.findIndex(i => i.id === activeItem.id);
        const nextItem = currentItems[currentIndex + direction];

        if (!nextItem) {
            if (animate) resetModalPosition();
            return;
        }

        // Instant swap for desktop clicks and arrow keys
        if (!animate) {
            populateModal(nextItem);
            return;
        }

        // Slide transition for mobile touch swipes
        isAnimating = true;
        const outOffset = direction > 0 ? "-110%" : "110%";
        const inOffset = direction > 0 ? "110%" : "-110%";

        modalContent.style.transition = "transform 0.18s ease-in";
        modalContent.style.transform = `translateX(${outOffset})`;

        setTimeout(() => {
            populateModal(nextItem);

            modalContent.style.transition = "none";
            modalContent.style.transform = `translateX(${inOffset})`;

            void modalContent.offsetWidth;

            modalContent.style.transition = "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)";
            modalContent.style.transform = "translateX(0)";

            setTimeout(() => { isAnimating = false; }, 240);
        }, 180);
    }

    function updateComparison(compIndex) {
        const overlay = document.getElementById("compareOverlay");
        const compareImg = document.getElementById("compareImg");

        if (compIndex === "" || !activeItem || !activeItem.comparisons[compIndex]) {
            overlay.style.display = "none";
            sliderHandle.style.display = "none";
            return;
        }

        compareImg.src = activeItem.comparisons[compIndex].img;
        overlay.style.display = "flex";
        sliderHandle.style.display = "block";
        setSliderPosition(50);
    }

    function setSliderPosition(percentage) {
        const clamped = Math.max(0, Math.min(100, percentage));
        sliderHandle.style.left = `${clamped}%`;
        document.getElementById("compareOverlay").style.clipPath = `inset(0 ${100 - clamped}% 0 0)`;
    }

    function handleMove(clientX) {
        if (!isDragging) return;
        const rect = mediaContainer.getBoundingClientRect();
        const x = clientX - rect.left;
        setSliderPosition((x / rect.width) * 100);
    }

    // Modal & Slider Event Listeners
    modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
    });
    modalContent.addEventListener("click", (e) => e.stopPropagation());
    document.getElementById("closeBtn").addEventListener("click", closeModal);
    document.getElementById("prevBtn").addEventListener("click", (e) => {
        e.stopPropagation();
        navigateGallery(-1);
    });
    document.getElementById("nextBtn").addEventListener("click", (e) => {
        e.stopPropagation();
        navigateGallery(1);
    });

    sliderHandle.addEventListener("mousedown", () => (isDragging = true));
    window.addEventListener("mouseup", () => (isDragging = false));
    window.addEventListener("mousemove", (e) => handleMove(e.clientX));

    sliderHandle.addEventListener("touchstart", () => (isDragging = true), { passive: true });
    window.addEventListener("touchend", () => (isDragging = false));
    window.addEventListener("touchmove", (e) => {
        if (e.touches && e.touches.length > 0) handleMove(e.touches[0].clientX);
    }, { passive: true });

    // Mobile Swipe Navigation
    let touchStartX = 0;
    let touchStartY = 0;
    let isSwipingModal = false;
    let swipeLocked = false;

    modalContent.addEventListener("touchstart", (e) => {
        if (isDragging || isAnimating || e.target.closest("#sliderHandle") || !e.changedTouches.length) {
            isSwipingModal = false;
            return;
        }
        touchStartX = e.changedTouches[0].clientX;
        touchStartY = e.changedTouches[0].clientY;
        isSwipingModal = true;
        swipeLocked = false;
        modalContent.style.transition = "none";
    }, { passive: true });

    modalContent.addEventListener("touchmove", (e) => {
        if (!isSwipingModal || isDragging || isAnimating || !e.changedTouches.length) return;

        const diffX = e.changedTouches[0].clientX - touchStartX;
        const diffY = e.changedTouches[0].clientY - touchStartY;

        if (!swipeLocked && (Math.abs(diffX) > 10 || Math.abs(diffY) > 10)) {
            if (Math.abs(diffY) > Math.abs(diffX)) {
                isSwipingModal = false;
                return;
            }
            swipeLocked = true;
        }

        if (swipeLocked) {
            const currentIndex = currentItems.findIndex(i => i.id === activeItem.id);
            const atStart = currentIndex <= 0 && diffX > 0;
            const atEnd = currentIndex >= currentItems.length - 1 && diffX < 0;

            const translateX = (atStart || atEnd) ? diffX * 0.25 : diffX;
            modalContent.style.transform = `translateX(${translateX}px)`;
        }
    }, { passive: true });

    modalContent.addEventListener("touchend", (e) => {
        if (!isSwipingModal || isDragging || !e.changedTouches.length) return;
        isSwipingModal = false;

        if (!swipeLocked) return;

        const diffX = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(diffX) > 65) {
            navigateGallery(diffX > 0 ? -1 : 1, true);
        } else {
            resetModalPosition();
        }
    }, { passive: true });

    // Keyboard Navigation
    window.addEventListener("keydown", (e) => {
        if (modal.style.display !== "flex") return;

        if (e.key === "Escape") closeModal();
        else if (e.key === "ArrowLeft") navigateGallery(-1);
        else if (e.key === "ArrowRight") navigateGallery(1);
        else if (e.key >= "1" && e.key <= "9") {
            const radios = document.querySelectorAll('#compareOptions input[type="radio"]');
            const index = parseInt(e.key, 10) - 1;
            if (radios[index]) {
                radios[index].checked = true;
                updateComparison(radios[index].value);
            }
        }
    });

    init();
});
