// Space Dashboard - Main Application JavaScript
const NASA_API_KEY = "bU7WaOFtMVnWeJGvbySkFHQt5WestD49c69xOgQa";
const APOD_BASE_URL = "https://api.nasa.gov/planetary/apod";
const LAUNCHES_URL = "https://lldev.thespacedevs.com/2.3.0/launches/upcoming/";
const PLANETS_URL = "https://solar-system-opendata-proxy.vercel.app/api/planets";

let planetsData = [];
let launchesData = [];

// ==========================================
// 1. Astronomy Picture of the Day (APOD)
// ==========================================
async function fetchAPOD(dateStr = null) {
    const apodLoading = document.getElementById("apod-loading");
    const apodImage = document.getElementById("apod-image");
    const apodContainer = document.getElementById("apod-image-container");

    try {
        let url = `${APOD_BASE_URL}?api_key=${NASA_API_KEY}`;
        if (dateStr) {
            url += `&date=${dateStr}`;
        }

        apodLoading.classList.remove("hidden");
        apodLoading.innerHTML = `
            <i class="fas fa-spinner fa-spin text-4xl text-blue-400 mb-4"></i>
            <p class="text-slate-400">Loading image...</p>
        `;
        apodImage.classList.add("hidden");
        apodImage.src = "";

        // Remove any previous HD view overlay
        const existingOverlay = apodContainer.querySelector(".absolute.inset-0:not(#apod-loading)");
        if (existingOverlay) {
            existingOverlay.remove();
        }

        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();

        // Format Date
        const formattedDate = new Date(data.date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });

        // Set metadata text elements
        document.getElementById("apod-date").textContent = `Astronomy Picture of the Day - ${formattedDate}`;
        document.getElementById("apod-date-detail").innerHTML = `<i class="far fa-calendar mr-2"></i>${formattedDate}`;
        document.getElementById("apod-date-info").textContent = formattedDate;
        document.getElementById("apod-title").textContent = data.title;
        document.getElementById("apod-explanation").textContent = data.explanation;

        // Copyright info
        const copyrightEl = document.getElementById("apod-copyright");
        if (data.copyright) {
            copyrightEl.innerHTML = `<i class="fas fa-copyright mr-1"></i>Copyright: ${data.copyright.trim()}`;
            copyrightEl.classList.remove("hidden");
        } else {
            copyrightEl.classList.add("hidden");
        }

        // Media Type
        document.getElementById("apod-media-type").textContent = data.media_type === "image" ? "Image" : "Video";

        if (data.media_type === "image") {
            // Restore image container to its original layout if iframe was inserted
            const iframe = apodContainer.querySelector("iframe");
            if (iframe) {
                iframe.remove();
            }
            if (!apodImage) {
                // Re-create image element if it was deleted
                const img = document.createElement("img");
                img.id = "apod-image";
                img.className = "w-full h-full object-cover hidden";
                apodContainer.appendChild(img);
            }

            const imgEl = document.getElementById("apod-image");
            imgEl.src = data.url;
            imgEl.alt = data.title;

            imgEl.onload = () => {
                apodLoading.classList.add("hidden");
                imgEl.classList.remove("hidden");
            };

            imgEl.onerror = () => {
                apodLoading.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-4xl text-red-400 mb-4"></i>
                    <p class="text-slate-400">Failed to load image</p>
                `;
            };

            // Add hover/HD View Full Resolution overlay
            const overlay = document.createElement("div");
            overlay.className = "absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity";
            overlay.innerHTML = `
                <div class="absolute bottom-6 left-6 right-6">
                    <a href="${data.hdurl || data.url}" target="_blank" class="block w-full py-3 bg-white/10 backdrop-blur-md rounded-lg font-semibold hover:bg-white/20 transition-colors text-center">
                        <i class="fas fa-expand mr-2"></i>View Full Resolution
                    </a>
                </div>
            `;
            apodContainer.appendChild(overlay);

        } else if (data.media_type === "video") {
            apodLoading.classList.add("hidden");
            apodImage.classList.add("hidden");
            
            // Render video iframe
            const existingIframe = apodContainer.querySelector("iframe");
            if (existingIframe) {
                existingIframe.src = data.url;
            } else {
                apodContainer.insertAdjacentHTML("beforeend", `
                    <iframe 
                        src="${data.url}" 
                        class="w-full h-full" 
                        frameborder="0" 
                        allowfullscreen
                    ></iframe>
                `);
            }
        }
    } catch (err) {
        console.error("Error fetching APOD:", err);
        apodLoading.innerHTML = `
            <i class="fas fa-exclamation-triangle text-4xl text-red-400 mb-4"></i>
            <p class="text-slate-400">Failed to load today's image</p>
            <p class="text-slate-500 text-sm mt-2">Please try again later</p>
        `;
    }
}

// APOD Date Picker Handler
function setupDatePicker() {
    const dateInput = document.getElementById("apod-date-input");
    if (!dateInput) return;

    const wrapper = dateInput.closest(".date-input-wrapper");
    const loadBtn = document.getElementById("load-date-btn");
    const todayBtn = document.getElementById("today-apod-btn");

    if (!wrapper || !loadBtn || !todayBtn) return;

    // Set max date to today
    const getFormattedToday = (d) => {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const date = String(d.getDate()).padStart(2, "0");
        return `${year}-${month}-${date}`;
    };

    const todayStr = getFormattedToday(new Date());
    dateInput.max = todayStr;
    dateInput.value = todayStr;

    function updateLabel(val) {
        if (val) {
            const formatted = new Date(val + "T00:00:00").toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric"
            });
            wrapper.setAttribute("data-date", formatted);
        } else {
            wrapper.setAttribute("data-date", "Select a date");
        }
    }

    updateLabel(todayStr);

    dateInput.addEventListener("change", () => {
        updateLabel(dateInput.value);
    });

    loadBtn.addEventListener("click", () => {
        const val = dateInput.value;
        if (val) {
            fetchAPOD(val);
        }
    });

    todayBtn.addEventListener("click", () => {
        dateInput.value = todayStr;
        updateLabel(todayStr);
        fetchAPOD(null);
    });

    dateInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            const val = dateInput.value;
            if (val) {
                fetchAPOD(val);
            }
        }
    });
}

// ==========================================
// 2. Planets (Solar System)
// ==========================================
async function fetchPlanets() {
    try {
        const response = await fetch(PLANETS_URL);
        const data = await response.json();
        
        // Filter out non-planets
        planetsData = data.bodies.filter(body => body.isPlanet === true);

        // Sort planets based on distance from the Sun (semimajorAxis)
        planetsData.sort((a, b) => a.semimajorAxis - b.semimajorAxis);

        renderPlanetsGrid();
        renderPlanetComparisonTable();

        // Default detail view: Earth
        const earthData = planetsData.find(p => p.englishName.toLowerCase() === "earth");
        if (earthData) {
            renderPlanetDetail(earthData);
        }
    } catch (err) {
        console.error("Error fetching planets:", err);
        const grid = document.getElementById("planets-grid");
        if (grid) {
            grid.innerHTML = `
                <div class="col-span-full text-center py-8">
                    <i class="fas fa-exclamation-triangle text-red-400 text-4xl mb-4"></i>
                    <p class="text-slate-400">Failed to load planets data. Please try again later.</p>
                </div>
            `;
        }
    }
}

function renderPlanetsGrid() {
    const grid = document.getElementById("planets-grid");
    if (!grid) return;

    const planetColors = {
        mercury: "#eab308",
        venus: "#f97316",
        earth: "#3b82f6",
        mars: "#ef4444",
        jupiter: "#fb923c",
        saturn: "#facc15",
        uranus: "#06b6d4",
        neptune: "#2563eb"
    };

    const planetImages = {
        mercury: "./assets/images/mercury.png",
        venus: "./assets/images/venus.png",
        earth: "./assets/images/earth.png",
        mars: "./assets/images/mars.png",
        jupiter: "./assets/images/jupiter.png",
        saturn: "./assets/images/saturn.png",
        uranus: "./assets/images/uranus.png",
        neptune: "./assets/images/neptune.png"
    };

    grid.innerHTML = planetsData.map(planet => {
        const id = planet.englishName.toLowerCase();
        const color = planetColors[id] || "#64748b";
        const img = planetImages[id] || "";
        const auDistance = (planet.semimajorAxis / 149597870.7).toFixed(2);

        return `
            <div class="planet-card bg-slate-800/50 border border-slate-700 rounded-2xl p-4 transition-all cursor-pointer group" 
                 data-planet-id="${planet.id}" 
                 style="--planet-color: ${color}" 
                 onmouseover="this.style.borderColor='${color}80'" 
                 onmouseout="this.style.borderColor='#334155'">
                <div class="relative mb-3 h-24 flex items-center justify-center">
                    <img class="w-20 h-20 object-contain group-hover:scale-110 transition-transform" 
                         src="${img}" 
                         alt="${planet.englishName}" />
                </div>
                <h4 class="font-semibold text-center text-sm">${planet.englishName}</h4>
                <p class="text-xs text-slate-400 text-center">${auDistance} AU</p>
            </div>
        `;
    }).join("");

    // Click events
    document.querySelectorAll(".planet-card").forEach(card => {
        card.addEventListener("click", function () {
            const planetId = this.dataset.planetId;
            const planet = planetsData.find(p => p.id === planetId);
            if (planet) {
                renderPlanetDetail(planet);
            }
        });
    });
}

function renderPlanetDetail(planet) {
    const id = planet.englishName.toLowerCase();
    
    const planetImages = {
        mercury: "./assets/images/mercury.png",
        venus: "./assets/images/venus.png",
        earth: "./assets/images/earth.png",
        mars: "./assets/images/mars.png",
        jupiter: "./assets/images/jupiter.png",
        saturn: "./assets/images/saturn.png",
        uranus: "./assets/images/uranus.png",
        neptune: "./assets/images/neptune.png"
    };

    // Detail Image & Name
    const imgEl = document.getElementById("planet-detail-image");
    if (imgEl) {
        imgEl.src = planetImages[id] || "";
        imgEl.alt = planet.englishName;
    }
    
    const nameEl = document.getElementById("planet-detail-name");
    if (nameEl) {
        nameEl.textContent = planet.englishName;
    }

    // Detail Description
    const descEl = document.getElementById("planet-detail-description");
    if (descEl) {
        descEl.textContent = getPlanetCustomDescription(planet);
    }

    // Parameters
    const distanceM = (planet.semimajorAxis / 1000000).toFixed(1);
    const radius = planet.meanRadius ? planet.meanRadius.toFixed(0) : "N/A";
    const mass = planet.mass ? `${planet.mass.massValue} × 10^{${planet.mass.massExponent}}` : "N/A";
    const density = planet.density ? planet.density.toFixed(2) : "N/A";
    const orbitalPeriod = planet.sideralOrbit ? planet.sideralOrbit.toFixed(2) : "N/A";
    const rotationPeriod = planet.sideralRotation ? planet.sideralRotation.toFixed(2) : "N/A";
    const moonsCount = planet.moons ? planet.moons.length : 0;
    const gravity = planet.gravity ? planet.gravity.toFixed(2) : "N/A";

    const dEl = document.getElementById("planet-distance");
    const rEl = document.getElementById("planet-radius");
    const mEl = document.getElementById("planet-mass");
    const deEl = document.getElementById("planet-density");
    const oEl = document.getElementById("planet-orbital-period");
    const rotEl = document.getElementById("planet-rotation");
    const moonEl = document.getElementById("planet-moons");
    const gEl = document.getElementById("planet-gravity");

    if (dEl) dEl.textContent = `${distanceM}M km`;
    if (rEl) rEl.textContent = radius !== "N/A" ? `${parseInt(radius).toLocaleString()} km` : "N/A";
    if (mEl) mEl.innerHTML = mass !== "N/A" ? `${planet.mass.massValue} &times; 10<sup>${planet.mass.massExponent}</sup> kg` : "N/A";
    if (deEl) deEl.textContent = `${density} g/cm³`;
    if (oEl) oEl.textContent = orbitalPeriod !== "N/A" ? `${orbitalPeriod} days` : "N/A";
    if (rotEl) rotEl.textContent = rotationPeriod !== "N/A" ? `${rotationPeriod} hours` : "N/A";
    if (moonEl) moonEl.textContent = moonsCount;
    if (gEl) gEl.textContent = gravity !== "N/A" ? `${gravity} m/s²` : "N/A";

    // Discovery Info
    const discovererEl = document.getElementById("planet-discoverer");
    const discoveryDateEl = document.getElementById("planet-discovery-date");
    const bodyTypeEl = document.getElementById("planet-body-type");
    const volumeEl = document.getElementById("planet-volume");

    if (discovererEl) discovererEl.textContent = planet.discoveredBy || "Known since antiquity";
    if (discoveryDateEl) discoveryDateEl.textContent = planet.discoveryDate || "Ancient times";
    if (bodyTypeEl) bodyTypeEl.textContent = planet.bodyType || "Planet";
    if (volumeEl) {
        const volume = planet.vol ? `${planet.vol.volValue} &times; 10<sup>${planet.vol.volExponent}</sup> km³` : "N/A";
        volumeEl.innerHTML = volume;
    }

    // Orbital Characteristics
    const perihelionEl = document.getElementById("planet-perihelion");
    const aphelionEl = document.getElementById("planet-aphelion");
    const eccentricityEl = document.getElementById("planet-eccentricity");
    const inclinationEl = document.getElementById("planet-inclination");
    const axialTiltEl = document.getElementById("planet-axial-tilt");
    const tempEl = document.getElementById("planet-temp");
    const escapeEl = document.getElementById("planet-escape");

    if (perihelionEl) {
        perihelionEl.textContent = planet.perihelion ? `${(planet.perihelion / 1000000).toFixed(1)}M km` : "N/A";
    }
    if (aphelionEl) {
        aphelionEl.textContent = planet.aphelion ? `${(planet.aphelion / 1000000).toFixed(1)}M km` : "N/A";
    }
    if (eccentricityEl) {
        eccentricityEl.textContent = planet.eccentricity ? planet.eccentricity.toFixed(5) : "N/A";
    }
    if (inclinationEl) {
        inclinationEl.textContent = planet.inclination ? `${planet.inclination.toFixed(2)}°` : "N/A";
    }
    if (axialTiltEl) {
        axialTiltEl.textContent = planet.axialTilt ? `${planet.axialTilt.toFixed(2)}°` : "N/A";
    }
    if (tempEl) {
        tempEl.textContent = planet.avgTemp ? `${planet.avgTemp - 273}°C` : "N/A"; // Convert Kelvin to Celsius if raw temp is in Kelvin, or show directly if average is Kelvin. (Average temp is in Kelvin from solar system API)
    }
    if (escapeEl) {
        escapeEl.textContent = planet.escape ? `${(planet.escape / 1000).toFixed(2)} km/s` : "N/A";
    }

    // Quick Facts
    const factsList = document.getElementById("planet-facts");
    if (factsList) {
        const facts = getPlanetQuickFacts(planet);
        factsList.innerHTML = facts.map(fact => `
            <li class="flex items-start">
                <i class="fas fa-check text-green-400 mt-1 mr-2"></i>
                <span class="text-slate-300">${fact}</span>
            </li>
        `).join("");
    }
}

function getPlanetCustomDescription(planet) {
    const descriptions = {
        earth: "Earth is the third planet from the Sun and the only astronomical object known to harbor life. About 29% of Earth's surface is land consisting of continents and islands. The remaining 71% is covered with water.",
        mars: "Mars is the fourth planet from the Sun and the second-smallest planet in the Solar System. Named after the Roman god of war, it is often referred to as the 'Red Planet' due to its reddish appearance.",
        jupiter: "Jupiter is the fifth planet from the Sun and the largest in the Solar System. It is a gas giant with a mass one-thousandth that of the Sun, but two-and-a-half times that of all the other planets combined.",
        saturn: "Saturn is the sixth planet from the Sun and the second-largest in the Solar System. It is a gas giant with an average radius about nine times that of Earth, and is best known for its extensive ring system.",
        venus: "Venus is the second planet from the Sun. It is named after the Roman goddess of love and beauty. As the second-brightest natural object in the night sky after the Moon, Venus can cast shadows.",
        mercury: "Mercury is the smallest planet in the Solar System and the closest to the Sun. Its orbit around the Sun takes 87.97 Earth days, the shortest of all the planets in the Solar System.",
        uranus: "Uranus is the seventh planet from the Sun. It has the third-largest planetary radius and fourth-largest planetary mass in the Solar System. Uranus is unique in that it rotates on its side.",
        neptune: "Neptune is the eighth and farthest known planet from the Sun in the Solar System. It is the fourth-largest planet by diameter and the third-most-massive planet."
    };
    return descriptions[planet.englishName.toLowerCase()] || `${planet.englishName} is a fascinating celestial body in our Solar System with unique characteristics.`;
}

function getPlanetQuickFacts(planet) {
    const facts = [];
    if (planet.mass) facts.push(`Mass: ${planet.mass.massValue} &times; 10<sup>${planet.mass.massExponent}</sup> kg`);
    if (planet.gravity) facts.push(`Surface gravity: ${planet.gravity.toFixed(2)} m/s²`);
    if (planet.density) facts.push(`Density: ${planet.density.toFixed(2)} g/cm³`);
    if (planet.axialTilt) facts.push(`Axial tilt: ${planet.axialTilt.toFixed(2)}°`);
    if (planet.discoveredBy) facts.push(`Discovered by: ${planet.discoveredBy}`);
    
    if (facts.length < 3) {
        facts.push(`Mean radius: ${planet.meanRadius.toFixed(0)} km`);
        if (planet.moons) facts.push(`Has ${planet.moons.length} moon(s)`);
    }
    return facts.slice(0, 4);
}

function renderPlanetComparisonTable() {
    const tbody = document.getElementById("planet-comparison-tbody");
    if (!tbody) return;

    const planetColorClasses = {
        mercury: "#6b7280",
        venus: "#fb923c",
        earth: "#3b82f6",
        mars: "#ef4444",
        jupiter: "#fdba74",
        saturn: "#fde047",
        uranus: "#22d3ee",
        neptune: "#2563eb"
    };

    // Calculate earth mass for comparison
    const earthPlanet = planetsData.find(p => p.englishName.toLowerCase() === "earth");
    const earthMassVal = earthPlanet && earthPlanet.mass ? earthPlanet.mass.massValue * Math.pow(10, earthPlanet.mass.massExponent) : 1;

    tbody.innerHTML = planetsData.map(planet => {
        const id = planet.englishName.toLowerCase();
        const color = planetColorClasses[id] || "#6b7280";
        const auDistance = (planet.semimajorAxis / 149597870.7).toFixed(2);
        const diameter = (planet.meanRadius * 2).toFixed(0);
        
        const massVal = planet.mass ? planet.mass.massValue * Math.pow(10, planet.mass.massExponent) : 0;
        const massComparison = (massVal / earthMassVal).toFixed(3);

        let orbitalText = planet.sideralOrbit ? planet.sideralOrbit.toFixed(0) : "N/A";
        if (planet.sideralOrbit > 365) {
            orbitalText = `${(planet.sideralOrbit / 365.25).toFixed(1)} years`;
        } else if (planet.sideralOrbit !== "N/A") {
            orbitalText = `${orbitalText} days`;
        }

        const moonsCount = planet.moons ? planet.moons.length : 0;

        let planetType = "Terrestrial";
        let bgStyle = "background-color: #f9731680; color: #fb923c"; // fallback orange
        if (["jupiter", "saturn"].includes(id)) {
            planetType = "Gas Giant";
            bgStyle = "background-color: #a855f780; color: #c084fc";
        } else if (["uranus", "neptune"].includes(id)) {
            planetType = "Ice Giant";
            bgStyle = "background-color: #3b82f680; color: #60a5fa";
        } else {
            bgStyle = "background-color: #f9731680; color: #fb923c";
        }

        const isEarth = id === "earth";
        const rowClass = isEarth 
            ? "hover:bg-slate-800/30 transition-colors bg-blue-500/5" 
            : "hover:bg-slate-800/30 transition-colors";

        return `
            <tr class="${rowClass}">
                <td class="px-4 md:px-6 py-3 md:py-4 sticky left-0 bg-slate-900 z-10">
                    <div class="flex items-center space-x-2 md:space-x-3">
                        <div class="w-6 h-6 md:w-8 md:h-8 rounded-full flex-shrink-0" style="background-color: ${color}"></div>
                        <span class="font-semibold text-sm md:text-base whitespace-nowrap">${planet.englishName}</span>
                    </div>
                </td>
                <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${auDistance}</td>
                <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${parseInt(diameter).toLocaleString()}</td>
                <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${massComparison}</td>
                <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${orbitalText}</td>
                <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${moonsCount}</td>
                <td class="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                    <span class="px-2 py-1 rounded text-xs" style="${bgStyle}">
                        ${planetType}
                    </span>
                </td>
            </tr>
        `;
    }).join("");
}

// ==========================================
// 3. Upcoming Launches
// ==========================================
async function fetchLaunches() {
    try {
        const response = await fetch(LAUNCHES_URL);
        const data = await response.json();
        launchesData = data.results;

        // Set Launch Count Labels
        const countLabel = document.getElementById("launches-count");
        const countMobileLabel = document.getElementById("launches-count-mobile");
        if (countLabel) countLabel.textContent = `${launchesData.length} Launches`;
        if (countMobileLabel) countMobileLabel.textContent = launchesData.length;

        renderFeaturedLaunch();
        renderLaunchesGrid();
    } catch (err) {
        console.error("Error fetching launches data:", err);
        const featuredEl = document.getElementById("featured-launch");
        const gridEl = document.getElementById("launches-grid");

        const errorHtml = `
            <div class="col-span-full text-center py-12">
                <i class="fas fa-exclamation-triangle text-red-400 text-5xl mb-4"></i>
                <p class="text-slate-400 text-lg">Failed to load launches data</p>
                <p class="text-slate-500 text-sm mt-2">Please try again later</p>
            </div>
        `;
        if (featuredEl) featuredEl.innerHTML = errorHtml;
        if (gridEl) gridEl.innerHTML = errorHtml;
    }
}

function renderFeaturedLaunch() {
    const featuredEl = document.getElementById("featured-launch");
    if (!featuredEl || launchesData.length === 0) return;

    const launch = launchesData[0];
    const netDate = new Date(launch.net);
    const diffMs = netDate - new Date();
    const daysUntil = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    const dateStr = netDate.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    });

    const timeStr = netDate.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC"
    }) + " UTC";

    // Status Styling
    const statusMap = {
        Go: "green",
        Success: "green",
        TBD: "yellow",
        Hold: "red",
        TBC: "yellow"
    };
    const statusAbbrev = launch.status?.abbrev || "TBD";
    const colorTheme = statusMap[statusAbbrev] || "blue";

    // Launch Image URL
    const imageUrl = launch.image?.image_url || launch.rocket?.configuration?.image_url || "";

    featuredEl.innerHTML = `
        <div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all">
            <div class="absolute inset-0 bg-linear-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">
                <div class="flex flex-col justify-between">
                    <div>
                        <div class="flex items-center gap-3 mb-4">
                            <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold flex items-center gap-2">
                                <i class="fas fa-star"></i>
                                Featured Launch
                            </span>
                            <span class="px-4 py-1.5 bg-${colorTheme}-500/20 text-${colorTheme}-400 rounded-full text-sm font-semibold">
                                ${statusAbbrev}
                            </span>
                        </div>
                        
                        <h3 class="text-3xl font-bold mb-3 leading-tight">${launch.name}</h3>
                        
                        <div class="flex flex-col xl:flex-row xl:items-center gap-4 mb-6 text-slate-400">
                            <div class="flex items-center gap-2">
                                <i class="fas fa-building"></i>
                                <span>${launch.launch_service_provider?.name || "Unknown"}</span>
                            </div>
                            <div class="flex items-center gap-2">
                                <i class="fas fa-rocket"></i>
                                <span>${launch.rocket?.configuration?.name || "N/A"}</span>
                            </div>
                        </div>

                        ${daysUntil > 0 ? `
                        <div class="inline-flex items-center gap-3 px-6 py-3 bg-linear-to-r from-blue-500/20 to-purple-500/20 rounded-xl mb-6">
                            <i class="fas fa-clock text-2xl text-blue-400"></i>
                            <div>
                                <p class="text-2xl font-bold text-blue-400">${daysUntil}</p>
                                <p class="text-xs text-slate-400">Days Until Launch</p>
                            </div>
                        </div>
                        ` : ""}

                        <div class="grid xl:grid-cols-2 gap-4 mb-6">
                            <div class="bg-slate-900/50 rounded-xl p-4">
                                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                                    <i class="fas fa-calendar"></i>
                                    Launch Date
                                </p>
                                <p class="font-semibold">${dateStr}</p>
                            </div>
                            <div class="bg-slate-900/50 rounded-xl p-4">
                                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                                    <i class="fas fa-clock"></i>
                                    Launch Time
                                </p>
                                <p class="font-semibold">${timeStr}</p>
                            </div>
                            <div class="bg-slate-900/50 rounded-xl p-4">
                                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                                    <i class="fas fa-map-marker-alt"></i>
                                    Location
                                </p>
                                <p class="font-semibold text-sm">${launch.pad?.location?.name || "Unknown"}</p>
                            </div>
                            <div class="bg-slate-900/50 rounded-xl p-4">
                                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                                    <i class="fas fa-globe"></i>
                                    Country
                                </p>
                                <p class="font-semibold">${launch.pad?.location?.country?.name || "Unknown"}</p>
                            </div>
                        </div>

                        <p class="text-slate-300 leading-relaxed mb-6">
                            ${launch.mission?.description || "Mission details will be available closer to launch date."}
                        </p>
                    </div>

                    <div class="flex flex-col md:flex-row gap-3">
                        <button class="flex-1 self-start md:self-center px-6 py-3 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold flex items-center justify-center gap-2">
                            <i class="fas fa-info-circle"></i>
                            View Full Details
                        </button>
                        <div class="icons self-end md:self-center">
                            <button class="px-4 py-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition-colors">
                                <i class="far fa-heart"></i>
                            </button>
                            <button class="px-4 py-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition-colors">
                                <i class="fas fa-bell"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <div class="relative">
                    ${imageUrl ? `
                    <div class="relative h-full min-h-[400px] rounded-2xl overflow-hidden bg-slate-900/50">
                        <img src="${imageUrl}" alt="${launch.name}" class="w-full h-full object-cover" onerror="this.onerror=null; this.src='./assets/images/launch-placeholder.png';" />
                        <div class="absolute inset-0 bg-linear-to-t from-slate-900 via-transparent to-transparent"></div>
                    </div>
                    ` : `
                    <div class="flex items-center justify-center h-full min-h-[400px] bg-slate-900/50 rounded-2xl">
                        <div class="text-center">
                            <i class="fas fa-rocket text-6xl text-slate-700 mb-4"></i>
                            <p class="text-slate-500">No image available</p>
                        </div>
                    </div>
                    `}
                </div>
            </div>
        </div>
    `;
}

function renderLaunchesGrid() {
    const gridEl = document.getElementById("launches-grid");
    if (!gridEl || launchesData.length === 0) return;

    // Remaining items (index 1 to 9)
    const remainingLaunches = launchesData.slice(1, 10);

    const statusMap = {
        Go: "green",
        Success: "green",
        TBD: "yellow",
        Hold: "red",
        TBC: "yellow"
    };

    gridEl.innerHTML = remainingLaunches.map(launch => {
        const netDate = new Date(launch.net);
        const dateStr = netDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        });

        const timeStr = netDate.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "UTC"
        }) + " UTC";

        const statusAbbrev = launch.status?.abbrev || "TBD";
        const colorTheme = statusMap[statusAbbrev] || "blue";
        const thumbnailUrl = launch.image?.thumbnail_url || "";

        return `
            <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group cursor-pointer">
                ${thumbnailUrl ? `
                <div class="relative h-48 overflow-hidden bg-slate-900/50">
                    <img src="${thumbnailUrl}" alt="${launch.name}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" onerror="this.onerror=null; this.src='./assets/images/launch-placeholder.png';" />
                    <div class="absolute top-3 right-3">
                        <span class="px-3 py-1 bg-${colorTheme}-500/90 text-white backdrop-blur-sm rounded-full text-xs font-semibold">
                            ${statusAbbrev}
                        </span>
                    </div>
                </div>
                ` : `
                <div class="relative h-48 bg-slate-900/50 flex items-center justify-center">
                    <i class="fas fa-rocket text-5xl text-slate-700"></i>
                    <div class="absolute top-3 right-3">
                        <span class="px-3 py-1 bg-${colorTheme}-500/90 text-white backdrop-blur-sm rounded-full text-xs font-semibold">
                            ${statusAbbrev}
                        </span>
                    </div>
                </div>
                `}

                <div class="p-5">
                    <div class="mb-3">
                        <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors">
                            ${launch.name}
                        </h4>
                        <p class="text-sm text-slate-400 flex items-center gap-2">
                            <i class="fas fa-building text-xs"></i>
                            ${launch.launch_service_provider?.name || "Unknown"}
                        </p>
                    </div>

                    <div class="space-y-2 mb-4">
                        <div class="flex items-center gap-2 text-sm">
                            <i class="fas fa-calendar text-slate-500 w-4"></i>
                            <span class="text-slate-300">${dateStr}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm">
                            <i class="fas fa-clock text-slate-500 w-4"></i>
                            <span class="text-slate-300">${timeStr}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm">
                            <i class="fas fa-rocket text-slate-500 w-4"></i>
                            <span class="text-slate-300">${launch.rocket?.configuration?.name || "N/A"}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm">
                            <i class="fas fa-map-marker-alt text-slate-500 w-4"></i>
                            <span class="text-slate-300 line-clamp-1">${launch.pad?.location?.name || "Unknown"}</span>
                        </div>
                    </div>

                    <div class="flex items-center gap-2 pt-4 border-t border-slate-700">
                        <button class="flex-1 px-4 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-sm font-semibold">
                            Details
                        </button>
                        <button class="px-3 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors">
                            <i class="far fa-heart"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join("");
}

// ==========================================
// 4. Section Navigation & Tabs
// ==========================================
function setupSectionNavigation() {
    const navLinks = document.querySelectorAll(".nav-link");
    const appSections = document.querySelectorAll(".app-section");

    function switchSection(sectionId) {
        appSections.forEach(section => {
            // Planet details section and comparison section both have data-section="planets"
            // So we handle them accordingly
            if (section.dataset.section === sectionId) {
                section.classList.remove("hidden");
            } else {
                section.classList.add("hidden");
            }
        });

        navLinks.forEach(link => {
            if (link.dataset.section === sectionId) {
                link.classList.remove("text-slate-300", "hover:bg-slate-800");
                link.classList.add("bg-blue-500/10", "text-blue-400");
            } else {
                link.classList.remove("bg-blue-500/10", "text-blue-400");
                link.classList.add("text-slate-300", "hover:bg-slate-800");
            }
        });

        window.scrollTo(0, 0);
    }

    navLinks.forEach(link => {
        link.addEventListener("click", function (e) {
            e.preventDefault();
            const sectionId = this.dataset.section;
            switchSection(sectionId);
            if (window.closeSidebar) {
                window.closeSidebar();
            }
        });
    });

    // Default load section
    switchSection("today-in-space");
}

// ==========================================
// 5. Responsive Mobile Sidebar
// ==========================================
function setupMobileSidebar() {
    const sidebar = document.getElementById("sidebar");
    const toggleBtn = document.getElementById("sidebar-toggle");
    let overlay = null;

    if (!sidebar || !toggleBtn) return;

    function openSidebar() {
        sidebar.classList.add("sidebar-open");
        if (!overlay) {
            overlay = document.createElement("div");
            overlay.className = "sidebar-overlay";
            overlay.addEventListener("click", closeSidebar);
            document.body.appendChild(overlay);
        }
    }

    function closeSidebar() {
        sidebar.classList.remove("sidebar-open");
        if (overlay) {
            overlay.remove();
            overlay = null;
        }
    }

    toggleBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (sidebar.classList.contains("sidebar-open")) {
            closeSidebar();
        } else {
            openSidebar();
        }
    });

    window.closeSidebar = closeSidebar;
}

// ==========================================
// Initialization
// ==========================================
window.addEventListener("load", () => {
    setupSectionNavigation();
    setupMobileSidebar();
    setupDatePicker();
    fetchAPOD();
    fetchPlanets();
    fetchLaunches();
});
