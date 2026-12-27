
const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

async function parseResponse(response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const detail = data.detail || data.message;

    throw new Error(
      typeof detail === "string"
        ? detail
        : `Request failed (${response.status})`
    );
  }

  return data;
}

async function request(url, options = {}) {
  try {
    const response = await fetch(`${API_BASE}${url}`, options);
    return await parseResponse(response);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Cannot connect to ResumeIQ server. Check whether the FastAPI backend is running."
      );
    }

    throw error;
  }
}

// ==========================================
// RESUME ANALYSIS
// ==========================================

export async function analyzeResume(
  file,
  jobDescription = "",
  targetRole = ""
) {
  const form = new FormData();

  form.append("resume", file);
  form.append("job_description", jobDescription);
  form.append("target_role", targetRole);

  return request("/api/analysis", {
    method: "POST",
    body: form,
  });
}

// ==========================================
// ANALYSIS HISTORY
// ==========================================

export async function getHistory() {
  return request("/api/history");
}

export async function getAnalysis(id) {
  return request(`/api/history/${id}`);
}

export async function deleteAnalysis(id) {
  return request(`/api/history/${id}`, {
    method: "DELETE",
  });
}

// ==========================================
// PDF REPORT
// ==========================================

export async function downloadReport(id) {
  const response = await fetch(
    `${API_BASE}/api/analysis/${id}/report`
  );

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.detail || "Could not download report.");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);

  try {
    const link = document.createElement("a");

    link.href = url;
    link.download = `resumeiq-report-${id}.pdf`;

    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ==========================================
// AI RESUME IMPROVEMENT
// Backend endpoint to be added
// ==========================================

export async function improveResume(data) {
  return request("/api/ai/improve", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
}

// ==========================================
// INTERVIEW PREPARATION
// Backend endpoint to be added
// ==========================================

export async function generateInterview(data) {
  return request("/api/ai/interview", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
}

// ==========================================
// HEALTH CHECK
// ==========================================

export async function checkBackend() {
  return request("/api/health");
}
