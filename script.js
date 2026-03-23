// --- Theme Control ---
function setTheme(theme) {
    document.body.setAttribute('data-theme', theme);
    document.querySelectorAll('.theme-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById('btn-' + theme).classList.add('active');
}

// --- Live Clock ---
function updateClock() {
    const now = new Date();
    
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    document.getElementById('clock-time').textContent = `${h}:${m}:${s}`;
    
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('clock-date').textContent = now.toLocaleDateString('en-US', options).toUpperCase();
}
setInterval(updateClock, 1000);
updateClock();

// --- Open-Meteo & OpenStreetMap Geo-Data ---
function initGeoDashboard() {
    const mapBg = document.getElementById('map-bg');
    const naverLink = document.getElementById('naverMapLink');
    const wTemp = document.getElementById('w-temp');
    const wDesc = document.getElementById('w-desc');
    const wRain = document.getElementById('w-rain');
    const wHum = document.getElementById('w-hum');
    const wWind = document.getElementById('w-wind');
    
    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(async (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            
            // 1. Setup Naver Map Link
            naverLink.href = `https://map.naver.com/v5/search?c=${lon},${lat},15,0,0,0,dh`;
            
            // 2. Setup Background Map (OSM)
            const offset = 0.02; // Bounding box zoom depth
            const bbox = `${lon - offset}%2C${lat - offset}%2C${lon + offset}%2C${lat + offset}`;
            mapBg.innerHTML = `<iframe src="https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&amp;layer=mapnik&amp;marker=${lat}%2C${lon}"></iframe>`;
            
            // 3. Fetch Advanced Weather Data
            try {
                const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
                // Fetch current + hourly to get precision metrics
                const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&hourly=precipitation_probability&timezone=${tz}`;
                
                const res = await fetch(weatherUrl);
                if (res.ok) {
                    const data = await res.json();
                    const current = data.current;
                    const temp = current.temperature_2m;
                    const humidity = current.relative_humidity_2m;
                    const wind = current.wind_speed_10m;
                    const code = current.weather_code;
                    
                    // Get rain prob for current hour
                    const hourIndex = new Date().getHours();
                    const rainProb = data.hourly.precipitation_probability[hourIndex] || 0;
                    
                    // WMO Weather interpretation
                    let desc = 'CLEAR SKY';
                    if (code >= 1 && code <= 3) desc = 'CLOUDY';
                    else if (code >= 45 && code <= 48) desc = 'FOG / MIST';
                    else if (code >= 51 && code <= 67) desc = 'RAINING';
                    else if (code >= 71 && code <= 77) desc = 'SNOWING';
                    else if (code >= 95) desc = 'THUNDERSTORM';
                    
                    wTemp.textContent = `${temp}°C`;
                    wDesc.textContent = desc;
                    wRain.textContent = `${rainProb}%`;
                    wHum.textContent = `${humidity}%`;
                    wWind.textContent = `${wind} km/h`;
                } else {
                    wDesc.textContent = 'API ERROR';
                }
            } catch (e) {
                wDesc.textContent = 'NETWORK ERR';
                console.error(e);
            }
            
        }, (error) => {
            wDesc.textContent = 'GEO DENIED';
            mapBg.innerHTML = `<div style="display:flex;height:100%;align-items:center;justify-content:center;color:gray;font-family:'Space Mono';">LOCATION PERMISSION DENIED</div>`;
            naverLink.style.display = 'none';
        });
    } else {
        wDesc.textContent = 'NO GEO API';
    }
}

// Boot data init short delay
setTimeout(initGeoDashboard, 500);
