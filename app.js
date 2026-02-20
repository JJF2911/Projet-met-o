
const API_KEY = " api";
const BASE_URL = "https://api.openweathermap.org/data/2.5";


function afficherDate() {
  const now       = new Date();
  const optDate   = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const dateStr   = now.toLocaleDateString('fr-FR', optDate);
  const heureStr  = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  document.getElementById("dateNow").innerHTML = `${dateStr}<br>${heureStr}`;
}


afficherDate();
setInterval(afficherDate, 60000); // Mise à jour chaque minute

// Recherche avec la touche Entrée
document.getElementById("searchInput").addEventListener("keypress", function (e) {
  if (e.key === "Enter") rechercherMeteo();
});


async function rechercherMeteo() {
  const ville = document.getElementById("searchInput").value.trim();

  // Vérifier que le champ n'est pas vide
  if (!ville) {
    afficherErreur("Écris le nom d'une ville !");
    return;
  }

  // Réinitialiser l'affichage
  cacherErreur();
  afficherChargement(true);

  try {
    // --- Appel 1 : Météo actuelle ---
    const reponseMeteo = await fetch(
      `${BASE_URL}/weather?q=${ville}&appid=${API_KEY}&units=metric&lang=fr`
    );

    // Si la ville n'existe pas, l'API retourne une erreur
    if (!reponseMeteo.ok) throw new Error("Ville introuvable");

    const dataMeteo = await reponseMeteo.json();

    // --- Appel 2 : Prévisions 5 jours ---
    const reponsePrevisions = await fetch(
      `${BASE_URL}/forecast?q=${ville}&appid=${API_KEY}&units=metric&lang=fr`
    );

    const dataPrevisions = await reponsePrevisions.json();

    // Afficher les données
    afficherMeteo(dataMeteo);
    afficherPrevisions(dataPrevisions);

  } catch (erreur) {
    afficherErreur("Ville introuvable. Vérifie l'orthographe ou essaie en anglais.");
  } finally {
    afficherChargement(false);
  }
}



function afficherMeteo(data) {
  // Cacher l'écran de bienvenue
  document.getElementById("welcome").style.display = "none";

  // Remplir toutes les données dans le HTML
  document.getElementById("cityName").textContent    = data.name;
  document.getElementById("countryName").textContent = `📍 ${data.sys.country} — ${data.coord.lat.toFixed(1)}°N, ${data.coord.lon.toFixed(1)}°E`;
  document.getElementById("tempBig").innerHTML       = `${Math.round(data.main.temp)}<sup>°C</sup>`;
  document.getElementById("description").textContent = data.weather[0].description;
  document.getElementById("feelsLike").textContent   = `Ressenti ${Math.round(data.main.feels_like)}°C`;
  document.getElementById("humidity").textContent    = `${data.main.humidity}%`;
  document.getElementById("wind").textContent        = `${Math.round(data.wind.speed * 3.6)} km/h`;
  document.getElementById("visibility").textContent  = `${(data.visibility / 1000).toFixed(1)} km`;
  document.getElementById("pressure").textContent    = `${data.main.pressure} hPa`;
  document.getElementById("iconBig").textContent     = getEmoji(data.weather[0].id);

  // Changer le fond selon la météo
  changerFond(data.weather[0].id, data.dt, data.sys.sunrise, data.sys.sunset);

  // Rendre la carte visible
  document.getElementById("mainCard").classList.add("visible");
}



function afficherPrevisions(data) {
  const forecastGrid = document.getElementById("forecastGrid");
  forecastGrid.innerHTML = ""; // Vider les anciennes prévisions

  // Regrouper par jour (une prévision par jour, de préférence à 12h)
  const joursTraites = {};

  data.list.forEach(item => {
    const date    = new Date(item.dt * 1000);
    const jourKey = date.toDateString();
    const heure   = date.getHours();

    if (!joursTraites[jourKey] || heure === 12) {
      joursTraites[jourKey] = item;
    }
  });

  // Prendre les 5 prochains jours (ignorer aujourd'hui)
  const jours = Object.values(joursTraites).slice(1, 6);

  // Créer une carte pour chaque jour
  jours.forEach(item => {
    const date    = new Date(item.dt * 1000);
    const nomJour = date.toLocaleDateString('fr-FR', { weekday: 'short' });
    const tempMax = Math.round(item.main.temp_max);
    const tempMin = Math.round(item.main.temp_min);
    const emoji   = getEmoji(item.weather[0].id);

    // Créer l'élément HTML
    const card = document.createElement("div");
    card.className = "forecast-card";
    card.innerHTML = `
      <div class="forecast-day">${nomJour}</div>
      <div class="forecast-icon">${emoji}</div>
      <div class="forecast-temps">
        <span class="forecast-high">${tempMax}°</span>
        <span class="forecast-low">${tempMin}°</span>
      </div>
    `;

    forecastGrid.appendChild(card);
  });

  // Afficher la section prévisions
  document.getElementById("forecastSection").classList.add("visible");
}




function getEmoji(code) {
  if (code >= 200 && code < 300) return "⛈️";   // Orage
  if (code >= 300 && code < 400) return "🌦️";   // Bruine
  if (code >= 500 && code < 600) return "🌧️";   // Pluie
  if (code >= 600 && code < 700) return "❄️";    // Neige
  if (code >= 700 && code < 800) return "🌫️";   // Brume
  if (code === 800)               return "☀️";    // Ciel dégagé
  if (code === 801)               return "🌤️";   // Quelques nuages
  if (code === 802)               return "⛅";    // Nuages épars
  if (code >= 803)                return "☁️";    // Très nuageux
  return "🌡️";
}

function changerFond(code, timestamp, sunrise, sunset) {
  const fond    = document.querySelector(".bg");
  const estNuit = timestamp < sunrise || timestamp > sunset;

  let gradient;

  if (estNuit) {
    // Nuit — fond très sombre
    gradient = `
      radial-gradient(ellipse at 20% 50%, #0d1b3e 0%, transparent 60%),
      radial-gradient(ellipse at 80% 20%, #1a0a4a 0%, transparent 50%),
      #050d1a
    `;
  } else if (code === 800) {
    // Ensoleillé — bleu vif
    gradient = `
      radial-gradient(ellipse at 30% 40%, #0d4a7a 0%, transparent 60%),
      radial-gradient(ellipse at 70% 20%, #0a2a5a 0%, transparent 50%),
      #071832
    `;
  } else if (code >= 200 && code < 600) {
    // Pluie / Orage — très sombre
    gradient = `
      radial-gradient(ellipse at 50% 30%, #1a1a2e 0%, transparent 60%),
      radial-gradient(ellipse at 20% 70%, #16213e 0%, transparent 50%),
      #0a0a14
    `;
  } else {
    // Nuageux — fond normal
    gradient = `
      radial-gradient(ellipse at 20% 50%, #0d2a4a 0%, transparent 60%),
      radial-gradient(ellipse at 80% 20%, #1a1050 0%, transparent 50%),
      #0a1628
    `;
  }

  fond.style.background = gradient;
}

/**
 * Afficher ou cacher l'animation de chargement
 */
function afficherChargement(etat) {
  document.getElementById("loading").style.display = etat ? "block" : "none";

  if (etat) {
    // Cacher les résultats pendant le chargement
    document.getElementById("mainCard").classList.remove("visible");
    document.getElementById("forecastSection").classList.remove("visible");
  }
}

/**
 * Afficher un message d'erreur
 */
function afficherErreur(message) {
  const el = document.getElementById("errorMsg");
  el.textContent = "❌ " + message;
  el.style.display = "block";
  document.getElementById("welcome").style.display = "none";
  afficherChargement(false);
}

/**
 * Cacher le message d'erreur
 */
function cacherErreur() {
  document.getElementById("errorMsg").style.display = "none";
}
