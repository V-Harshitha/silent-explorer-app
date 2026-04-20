let cafes = [];
let map = null;
let markers = [];

// Fallback mock data in case API/Geolocation fails
const fallbackCafes = [
    {
        id: 1, name: "The Reading Room", type: "Cafe & Library", lat: 51.505, lon: -0.09,
        ...generateSensoryData(1)
    },
    {
        id: 2, name: "Neon Bean", type: "Espresso Bar", lat: 51.501, lon: -0.085,
        ...generateSensoryData(2)
    }
];

function generateSensoryData(id) {
    // Generate pseudo-random consistent sensory data based on ID
    const seed = Math.abs(Math.sin(id) * 10000);
    const noiseVal = Math.floor((seed % 100));
    const lightVal = Math.floor(((seed * 2) % 100));
    const crowdVal = Math.floor(((seed * 3) % 100));

    const getNoiseLabel = (v) => v < 40 ? "Quiet" : (v < 70 ? "Moderate" : "Loud");
    const getLightLabel = (v) => v < 40 ? "Dim" : (v < 70 ? "Moderate" : "Bright");
    const getCrowdLabel = (v) => v < 40 ? "Sparse" : (v < 70 ? "Steady" : "Packed");

    // Score out of 10, lower sensory input = higher score
    const score = (10 - ((noiseVal + lightVal + crowdVal) / 300) * 5).toFixed(1);

    return {
        score: parseFloat(score),
        noise: { level: 30 + Math.floor(noiseVal/2), label: getNoiseLabel(noiseVal), value: noiseVal },
        light: { level: getLightLabel(lightVal), label: getLightLabel(lightVal), value: lightVal },
        crowd: { level: getCrowdLabel(crowdVal), label: getCrowdLabel(crowdVal), value: crowdVal }
    };
}

function getFillClass(value) {
    if (value < 40) return 'fill-low';
    if (value < 70) return 'fill-med';
    return 'fill-high';
}

function renderCards(data) {
    const grid = document.getElementById('venues-grid');
    grid.innerHTML = '';

    if (data.length === 0) {
        grid.innerHTML = '<p style="text-align:center; width:100%; color:var(--text-muted)">No cafes found matching filters.</p>';
        return;
    }

    data.forEach((cafe, index) => {
        const card = document.createElement('article');
        card.className = 'venue-card glass-panel';
        card.style.animationDelay = `${index * 0.05}s`;

        card.innerHTML = `
            <div class="card-header">
                <div>
                    <h2 class="card-title">${cafe.name}</h2>
                    <span class="card-type">${cafe.type || 'Cafe'}</span>
                </div>
                <div class="overall-score">${cafe.score.toFixed(1)}</div>
            </div>

            <div class="sensory-metrics">
                <div class="metric">
                    <div class="metric-icon"><span class="material-symbols-outlined">volume_up</span></div>
                    <div class="metric-details">
                        <div class="metric-label">
                            <span>Noise: ${cafe.noise.level}dB</span>
                            <span>${cafe.noise.label}</span>
                        </div>
                        <div class="metric-bar-bg">
                            <div class="metric-bar-fill ${getFillClass(cafe.noise.value)}" style="width: ${cafe.noise.value}%"></div>
                        </div>
                    </div>
                </div>

                <div class="metric">
                    <div class="metric-icon"><span class="material-symbols-outlined">lightbulb</span></div>
                    <div class="metric-details">
                        <div class="metric-label">
                            <span>Light: ${cafe.light.level}</span>
                            <span>${cafe.light.label}</span>
                        </div>
                        <div class="metric-bar-bg">
                            <div class="metric-bar-fill ${getFillClass(cafe.light.value)}" style="width: ${cafe.light.value}%"></div>
                        </div>
                    </div>
                </div>

                <div class="metric">
                    <div class="metric-icon"><span class="material-symbols-outlined">group</span></div>
                    <div class="metric-details">
                        <div class="metric-label">
                            <span>Crowd: ${cafe.crowd.level}</span>
                            <span>${cafe.crowd.label}</span>
                        </div>
                        <div class="metric-bar-bg">
                            <div class="metric-bar-fill ${getFillClass(cafe.crowd.value)}" style="width: ${cafe.crowd.value}%"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="card-footer">
                <button class="action-btn" onclick="openModal(${cafe.id})">View Details</button>
            </div>
        `;
        grid.appendChild(card);
    });
}

function initMap(lat, lon) {
    if(map) {
        map.setView([lat, lon], 14);
        return;
    }
    map = L.map('map-container').setView([lat, lon], 14);
    
    // Using a dark theme tile layer from CartoDB
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19
    }).addTo(map);

    // Add marker for user location
    L.marker([lat, lon]).addTo(map).bindPopup("<b>You are here</b>");
}

function renderMap(data) {
    if(!map) return;
    
    // Clear old markers
    markers.forEach(m => map.removeLayer(m));
    markers = [];

    data.forEach(cafe => {
        if(!cafe.lat || !cafe.lon) return;
        
        const icon = L.divIcon({
            className: 'custom-marker',
            html: '',
            iconSize: [20, 20]
        });
        
        const marker = L.marker([cafe.lat, cafe.lon], {icon}).addTo(map);
        marker.bindPopup(`
            <strong style="color:var(--text-main);font-size:1.1rem;font-family:'Outfit'">${cafe.name}</strong><br>
            <span style="color:var(--accent-primary)">Score: ${cafe.score.toFixed(1)}</span><br><br>
            <button class="action-btn" style="padding:0.4rem;font-size:0.8rem" onclick="openModal(${cafe.id})">View Details</button>
        `);
        markers.push(marker);
    });
}

// Ensure openModal is globally accessible
window.openModal = function(id) {
    const cafe = cafes.find(c => c.id === id);
    if (!cafe) return;

    const modalBody = document.getElementById('modal-body');
    modalBody.innerHTML = `
        <div class="modal-header">
            <h2>${cafe.name}</h2>
            <p>${cafe.type || 'Cafe'}</p>
        </div>
        <div class="overall-score" style="display:inline-block; margin-bottom: 2rem;">
            Overall Sensory Score: ${cafe.score.toFixed(1)} / 10
        </div>
        
        <h3 style="margin-bottom: 1rem; color: var(--text-main); font-weight: 500;">Detailed Sensory Breakdown</h3>
        <div class="sensory-metrics">
            <div class="metric" style="margin-bottom: 1rem;">
                <div class="metric-icon"><span class="material-symbols-outlined">volume_up</span></div>
                <div class="metric-details">
                    <div class="metric-label" style="font-size: 1rem;">
                        <span>Noise Level</span>
                        <span>${cafe.noise.level}dB - ${cafe.noise.label}</span>
                    </div>
                    <div class="metric-bar-bg" style="height: 10px;">
                        <div class="metric-bar-fill ${getFillClass(cafe.noise.value)}" style="width: ${cafe.noise.value}%"></div>
                    </div>
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.5rem;">
                        ${cafe.noise.value < 40 ? 'Ideal for deep focus and reading. Minimal background chatter.' : (cafe.noise.value < 70 ? 'Moderate chatter and background music. Good for casual work.' : 'Loud environment, espresso machines and loud voices.')}
                    </p>
                </div>
            </div>

            <div class="metric" style="margin-bottom: 1rem;">
                <div class="metric-icon"><span class="material-symbols-outlined">lightbulb</span></div>
                <div class="metric-details">
                    <div class="metric-label" style="font-size: 1rem;">
                        <span>Lighting Quality</span>
                        <span>${cafe.light.label}</span>
                    </div>
                    <div class="metric-bar-bg" style="height: 10px;">
                        <div class="metric-bar-fill ${getFillClass(cafe.light.value)}" style="width: ${cafe.light.value}%"></div>
                    </div>
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.5rem;">
                        ${cafe.light.value < 40 ? 'Soft, warm lighting that is easy on the eyes. Low glare.' : (cafe.light.value < 70 ? 'Natural daylight mixed with standard indoor lighting.' : 'Harsh, bright fluorescent or neon lighting.')}
                    </p>
                </div>
            </div>

            <div class="metric" style="margin-bottom: 1rem;">
                <div class="metric-icon"><span class="material-symbols-outlined">group</span></div>
                <div class="metric-details">
                    <div class="metric-label" style="font-size: 1rem;">
                        <span>Crowd Density</span>
                        <span>${cafe.crowd.label}</span>
                    </div>
                    <div class="metric-bar-bg" style="height: 10px;">
                        <div class="metric-bar-fill ${getFillClass(cafe.crowd.value)}" style="width: ${cafe.crowd.value}%"></div>
                    </div>
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.5rem;">
                        ${cafe.crowd.value < 40 ? 'Plenty of open seating. High chance of privacy.' : (cafe.crowd.value < 70 ? 'Moderately busy. Some tables available.' : 'Packed space. Tables are close together, potential wait times.')}
                    </p>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('details-modal').classList.remove('hidden');
};

document.getElementById('close-modal').addEventListener('click', () => {
    document.getElementById('details-modal').classList.add('hidden');
});

// Close modal when clicking outside content
document.getElementById('details-modal').addEventListener('click', (e) => {
    if(e.target.id === 'details-modal') {
        document.getElementById('details-modal').classList.add('hidden');
    }
});

async function fetchCafesFromOSM(lat, lon) {
    const grid = document.getElementById('venues-grid');
    grid.innerHTML = '<p style="text-align:center; width:100%;">Fetching real cafes near you...</p>';

    const radius = 2000; // 2km radius
    const query = `
        [out:json][timeout:25];
        node(around:${radius},${lat},${lon})[amenity=cafe];
        out 20;
    `;
    
    try {
        const response = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
        const data = await response.json();
        
        cafes = data.elements.map(el => {
            return {
                id: el.id,
                name: el.tags.name || "Unnamed Cafe",
                type: el.tags.amenity || "Cafe",
                lat: el.lat,
                lon: el.lon,
                ...generateSensoryData(el.id)
            };
        }).filter(c => c.name !== "Unnamed Cafe");

        if(cafes.length === 0) {
            cafes = fallbackCafes;
        }

        renderCards(cafes);
        initMap(lat, lon);
        renderMap(cafes);

    } catch (error) {
        console.error("Failed to fetch OSM data", error);
        cafes = fallbackCafes;
        renderCards(cafes);
        initMap(lat, lon);
        renderMap(cafes);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Attempt Geolocation
    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                fetchCafesFromOSM(position.coords.latitude, position.coords.longitude);
            },
            (error) => {
                console.warn("Geolocation denied or failed. Using default location (London).");
                fetchCafesFromOSM(51.505, -0.09); // Default to London
            }
        );
    } else {
        fetchCafesFromOSM(51.505, -0.09);
    }

    // Filter Logic
    document.querySelectorAll('[data-filter]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');

            const filter = e.currentTarget.dataset.filter;
            let filteredData = [...cafes];

            if (filter === 'quiet') {
                filteredData.sort((a, b) => a.noise.value - b.noise.value);
            } else if (filter === 'dim') {
                filteredData.sort((a, b) => a.light.value - b.light.value);
            } else if (filter === 'uncrowded') {
                filteredData.sort((a, b) => a.crowd.value - b.crowd.value);
            }

            renderCards(filteredData);
            renderMap(filteredData);
        });
    });

    // View Toggle Logic
    document.querySelectorAll('[data-view]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('[data-view]').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            
            const view = e.currentTarget.dataset.view;
            if (view === 'map') {
                document.getElementById('venues-grid').classList.add('hidden');
                document.getElementById('map-container').classList.remove('hidden');
                if(map) {
                    map.invalidateSize(); // Ensure Leaflet renders correctly when unhidden
                }
            } else {
                document.getElementById('map-container').classList.add('hidden');
                document.getElementById('venues-grid').classList.remove('hidden');
            }
        });
    });
});
