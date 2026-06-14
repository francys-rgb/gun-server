// -----------------------
// GUN INIT (ONLINE STABILE)
// -----------------------
const gun = Gun({
    peers: [
        'https://gun-manhattan.herokuapp.com/gun',
        'https://gun-manhattan-2.herokuapp.com/gun'
    ]
});

const garden = gun.get('giardino-connessioni');
const semiNode = garden.get('semi');
const statsNode = garden.get('stats');

// -----------------------
// STATE
// -----------------------
let allSeeds = {};
let visitatori = 0;
let ultimoFiore = "✨";

// DOM
const visitorEl = document.getElementById('visitorCount');
const flowerEl = document.getElementById('flowerOfMoment');
const seedsCountEl = document.getElementById('seedsCount');
const container = document.getElementById('flowersContainer');

// -----------------------
// UTILS
// -----------------------
function escapeHtml(str = "") {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

// -----------------------
// RENDER
// -----------------------
function render() {
    const seeds = Object.values(allSeeds);

    if (seeds.length === 0) {
        container.innerHTML = `
            <div class="flower-card" style="text-align:center;">
                🌱 Nessun seme ancora
            </div>`;
        return;
    }

    const recent = seeds
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 24);

    container.innerHTML = recent.map(seed => {
        return `
            <div class="flower-card" data-id="${seed.id}">
                <div class="flower-icon">🌸</div>
                <div class="flower-text">“${escapeHtml(seed.texto)}”</div>
                <div class="flower-meta">
                    <span>${new Date(seed.timestamp).toLocaleString()}</span>
                </div>
            </div>
        `;
    }).join("");
}

// -----------------------
// LISTEN SEEDS
// -----------------------
semiNode.map().on((data, id) => {
    if (!data) return;

    allSeeds[id] = data;
    seedsCountEl.innerText = Object.keys(allSeeds).length;

    render();
});

// -----------------------
// LISTEN STATS
// -----------------------
statsNode.on((stats) => {
    if (!stats) return;

    visitatori = stats.visitatori || 0;
    ultimoFiore = stats.ultimoFiore || "✨";

    visitorEl.innerText = visitatori;
    flowerEl.innerText = ultimoFiore;
});

// -----------------------
// VISITOR COUNT (once per session)
// -----------------------
function incrementVisitor() {
    if (sessionStorage.getItem("visited")) return;
    sessionStorage.setItem("visited", "1");

    statsNode.once((stats) => {
        statsNode.put({
            visitatori: (stats?.visitatori || 0) + 1,
            ultimoFiore
        });
    });
}

// -----------------------
// PIANTA SEME
// -----------------------
function plantSeed(texto) {
    const clean = (texto || "").trim();
    if (!clean) return;

    const id = Date.now() + "-" + Math.random().toString(36).slice(2);

    const seed = {
        id,
        texto: clean,
        timestamp: Date.now()
    };

    // salva seme
    semiNode.get(id).put(seed);

    // aggiorna stats
    statsNode.once((stats) => {
        statsNode.put({
            visitatori: stats?.visitatori || visitatori,
            ultimoFiore: clean.slice(0, 40)
        });
    });

    document.getElementById("seedInput").value = "";
}

// -----------------------
// INIT
// -----------------------
document.getElementById("plantBtn").addEventListener("click", () => {
    const value = document.getElementById("seedInput").value;
    plantSeed(value);
});

incrementVisitor();