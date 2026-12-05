
const API_BASE = "http://127.0.0.1:8000/api";

let currentIncidentId = null;

async function apiRequest(path, method = "GET") {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`);
  }

  return response.json();
}

function showMessage(elementId, message) {
  document.getElementById(elementId).textContent = message;
}

function renderDashboard(data) {
  document.getElementById("totalServices").textContent =
    data.total_services ?? 0;

  document.getElementById("healthyServices").textContent =
    data.healthy_services ?? 0;

  document.getElementById("activeIncidents").textContent =
    data.active_incidents ?? 0;

  document.getElementById("resolvedIncidents").textContent =
    data.resolved_incidents ?? 0;

  const service = data.service || {};

  const status = document.getElementById("serviceStatus");
  status.textContent = service.status || "UNKNOWN";
  status.className =
    "status-pill " +
    (service.status === "HEALTHY" ? "healthy" : "unhealthy");

  document.getElementById("responseTime").textContent =
    `${service.response_time_ms ?? "--"} ms`;

  document.getElementById("errorRate").textContent =
    `${service.error_rate ?? "--"}%`;

  document.getElementById("cpuUsage").textContent =
    `${service.cpu_usage ?? "--"}%`;

  document.getElementById("memoryUsage").textContent =
    `${service.memory_usage ?? "--"}%`;

  renderIncidents(data.incidents || []);
}

function renderIncidents(incidents) {
  const container = document.getElementById("incidentList");

  if (incidents.length === 0) {
    container.textContent = "No incidents detected.";
    return;
  }

  container.replaceChildren();

  incidents.forEach((incident) => {
    const card = document.createElement("div");
    card.className = "incident";

    const title = document.createElement("h3");
    title.textContent = incident.title || "Untitled incident";

    const details = document.createElement("p");
    details.textContent =
      `${incident.severity || "Unknown severity"} · ` +
      `${incident.status || "Unknown status"}`;

    const description = document.createElement("p");
    description.className = "muted";
    description.textContent = incident.description || "";

    const selectButton = document.createElement("button");
    selectButton.textContent = "Select Incident";
    selectButton.addEventListener("click", () => {
      currentIncidentId = incident.id;
      document.getElementById("analyzeBtn").disabled = false;
      showMessage("analysisResult", "Incident selected. Run AI analysis.");
      document.getElementById("recoverBtn").disabled = true;
    });

    card.append(title, details, description, selectButton);
    container.appendChild(card);
  });
}

async function loadDashboard() {
  try {
    const data = await apiRequest("/dashboard");
    renderDashboard(data);
  } catch (error) {
    console.error(error);
    showMessage(
      "recoveryMessage",
      "Backend unavailable. Start the FastAPI server to load live data."
    );
  }
}

async function simulateFailure() {
  try {
    const data = await apiRequest("/simulate-failure", "POST");

    currentIncidentId = data.incident?.id ?? null;

    await loadDashboard();

    if (currentIncidentId !== null) {
      document.getElementById("analyzeBtn").disabled = false;
      showMessage("analysisResult", "Failure simulated. Select Analyze Incident.");
    }
  } catch (error) {
    showMessage("recoveryMessage", error.message);
  }
}

async function analyzeIncident() {
  if (currentIncidentId === null) return;

  try {
    const data = await apiRequest(
      `/incidents/${currentIncidentId}/analyze`,
      "POST"
    );

    const analysis = data.analysis || {};

    const result = [
      `Root cause: ${analysis.root_cause || "Not provided"}`,
      `Evidence: ${analysis.evidence || "Not provided"}`,
      `Recommended action: ${analysis.recommended_action || "Not provided"}`
    ].join("\n\n");

    showMessage("analysisResult", result);
    document.getElementById("analysisResult").style.whiteSpace = "pre-line";
    document.getElementById("recoverBtn").disabled = false;
  } catch (error) {
    showMessage("analysisResult", `Analysis failed: ${error.message}`);
  }
}

async function recoverIncident() {
  if (currentIncidentId === null) return;

  const approved = confirm(
    "Approve the recommended recovery action for this demo service?"
  );

  if (!approved) return;

  try {
    const data = await apiRequest(
      `/incidents/${currentIncidentId}/recover`,
      "POST"
    );

    showMessage(
      "recoveryMessage",
      data.message || "Recovery request completed."
    );

    document.getElementById("recoverBtn").disabled = true;
    await loadDashboard();
  } catch (error) {
    showMessage("recoveryMessage", `Recovery failed: ${error.message}`);
  }
}

document.getElementById("simulateBtn")
  .addEventListener("click", simulateFailure);

document.getElementById("analyzeBtn")
  .addEventListener("click", analyzeIncident);

document.getElementById("recoverBtn")
  .addEventListener("click", recoverIncident);

loadDashboard();
setInterval(loadDashboard, 5000);
