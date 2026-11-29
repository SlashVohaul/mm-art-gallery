document.addEventListener("DOMContentLoaded", () => {
    const navContainer = document.getElementById("site-nav");
    if (!navContainer) return;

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
});
