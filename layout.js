document.addEventListener("DOMContentLoaded", () => {
    // 1. Render Navigation
    const navContainer = document.getElementById("site-nav");
    if (navContainer) {
        fetch("nav.json")
            .then(response => response.json())
            .then(links => {
                const currentPath = window.location.pathname.split("/").pop() || "index.html";
                const ul = document.createElement("ul");
                ul.className = "nav-list";

                links.forEach(item => {
                    const li = document.createElement("li");
                    const a = document.createElement("a");
                    a.href = item.url;
                    a.textContent = item.title;

                    if (currentPath === item.url) {
                        a.classList.add("active");
                        a.setAttribute("aria-current", "page");
                    }

                    li.appendChild(a);
                    ul.appendChild(li);
                });

                navContainer.appendChild(ul);
            })
            .catch(err => console.error("Failed to load navigation:", err));
    }

    // 2. Render Footer
    const footerEl = document.getElementById("site-footer");
    if (footerEl) {
        const email = "placeholder@placeholder.com";

        footerEl.innerHTML = `
            <div class="footer-container">
                <h3 class="footer-title">Copyright &amp; Fair Use Notice</h3>
                <p class="footer-text">
                    This is a non-commercial research archive dedicated to documenting the art history and visual influences of the Placeholder &amp; Placeholder series. All original paintings, illustrations, and game assets remain the exclusive property of their respective artists, estates, and publishers. Images are displayed strictly for educational, analytical, and comparative commentary under Fair Use (17 U.S.C. &sect; 107). No copyright infringement is intended. If you are a rights holder and have concerns regarding any material featured here, please contact <a href="mailto:${email}">${email}</a>.
                </p>
            </div>
        `;
    }
});
