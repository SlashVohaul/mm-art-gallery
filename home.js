document.addEventListener("DOMContentLoaded", () => {
    const container = document.getElementById("feature-list");
    const template = document.getElementById("feature-card-template");

    if (!container || !template) return;

    fetch("cards.json")
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error ${response.status}`);
            }
            return response.json();
        })
        .then(cards => {
            const fragment = document.createDocumentFragment();

            cards.forEach(card => {
                const clone = template.content.cloneNode(true);

                const imgLink = clone.querySelector(".card-img-link");
                const img = clone.querySelector(".card-img");
                const titleLink = clone.querySelector(".card-title-link");

                imgLink.href = card.url;
                img.src = card.image;
                img.alt = `${card.title} artwork`;

                titleLink.href = card.url;
                titleLink.textContent = card.title;

                fragment.appendChild(clone);
            });

            container.appendChild(fragment);
        })
        .catch(err => console.error("Failed to load home cards:", err));
});