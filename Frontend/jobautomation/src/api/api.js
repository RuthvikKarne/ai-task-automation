const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

const getHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { "Authorization": `Bearer ${token}` } : {}),
  };
};

export const loginUser = async (credentials) => {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
  if (!res.ok) throw new Error("Invalid username or password");
  return res.text(); // Backend returns JWT as plain string
};

export const signupUser = async (userData) => {
  const res = await fetch(`${BASE_URL}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData),
  });
  if (!res.ok) throw new Error("Signup failed: User may already exist");
  return res.text();
};

export const createTask = async (task) => {
  const res = await fetch(`${BASE_URL}/api/tasks`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(task),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.message || `Server responded with ${res.status}`);
  }
  return res.json();
};

export const getTaskRecommendations = async (id) => {
  const res = await fetch(`${BASE_URL}/api/tasks/${id}/recommendations`, { headers: getHeaders() });
  if (!res.ok) throw new Error(`Could not load recommendations: ${res.status}`);
  return res.json();
};

export const getAssignmentPlan = async () => {
  const res = await fetch(`${BASE_URL}/api/tasks/plan`, { headers: getHeaders() });
  if (!res.ok) throw new Error(`Could not generate batch plan: ${res.status}`);
  return res.json();
};

export const submitRecommendationFeedback = async (taskId, userId, reason) => {
  const res = await fetch(`${BASE_URL}/api/tasks/${taskId}/recommendation-feedback`, {
    method: 'POST', headers: getHeaders(), body: JSON.stringify({ userId, reason }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.message || `Could not save feedback: ${res.status}`);
  }
};

export const getTaskHistory = async (taskId) => {
  const res = await fetch(`${BASE_URL}/api/tasks/${taskId}/history`, { headers: getHeaders() });
  if (!res.ok) throw new Error(`Could not load task history: ${res.status}`);
  return res.json();
};

export const getAvailability = async () => {
  const res = await fetch(`${BASE_URL}/api/users/availability`, { headers: getHeaders() });
  if (!res.ok) throw new Error(`Could not load availability: ${res.status}`);
  return res.json();
};

export const saveAvailability = async (day) => {
  const res = await fetch(`${BASE_URL}/api/users/availability`, {
    method: 'PUT', headers: getHeaders(), body: JSON.stringify({ days: [day] }),
  });
  if (!res.ok) throw new Error(`Could not save availability: ${res.status}`);
  return res.json();
};

export const clearAvailability = async (date) => {
  const res = await fetch(`${BASE_URL}/api/users/availability/${date}`, { method: 'DELETE', headers: getHeaders() });
  if (!res.ok) throw new Error(`Could not clear availability: ${res.status}`);
};

export const assignTask = async (id, userId) => {
  const res = await fetch(`${BASE_URL}/api/tasks/${id}/assignment`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ userId }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Could not assign task: ${res.status}`);
  }
  return res.json();
};

export const completeTask = async (id) => {
  const res = await fetch(`${BASE_URL}/api/tasks/${id}/completion`, {
    method: "POST",
    headers: getHeaders(),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Could not complete task: ${res.status}`);
  }
  return res.json();
};

export const getTasks = async () => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 65000);
  try {
    const res = await fetch(`${BASE_URL}/api/tasks`, {
      headers: getHeaders(),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Failed to fetch tasks: ${res.status}`);
    return await res.json();
  } catch (error) {
    if (error.name === "AbortError" || error.name === "TimeoutError") {
      throw new Error("The task service is taking too long to respond. Please retry in a moment.");
    }
    if (error instanceof TypeError) {
      throw new Error("Could not reach the task service. Check your connection and retry.");
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};

export const deleteTask = async (id) => {
  const res = await fetch(`${BASE_URL}/api/tasks/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error(`Failed to delete task: ${res.status}`);
  return true;
};

export const getTaskStats = async () => {
  const res = await fetch(`${BASE_URL}/api/tasks/stats`, {
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error(`Failed to fetch stats: ${res.status}`);
  return res.json();
};

export const getActivities = async () => {
  const res = await fetch(`${BASE_URL}/api/tasks/activities`, {
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error(`Failed to fetch activities: ${res.status}`);
  return res.json();
};

export const getUserProfile = async () => {
  const res = await fetch(`${BASE_URL}/api/users/me`, {
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error(`Failed to fetch profile: ${res.status}`);
  return res.json();
};

export const getTeam = async () => {
  const res = await fetch(`${BASE_URL}/api/users/team`, { headers: getHeaders() });
  if (!res.ok) throw new Error(`Failed to fetch team: ${res.status}`);
  return res.json();
};

export const updateProfile = async (profileData) => {
  const res = await fetch(`${BASE_URL}/api/users/profile`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(profileData),
  });
  if (!res.ok) throw new Error(`Failed to update profile: ${res.status}`);
  return res.text();
};

export const updatePassword = async (passwordData) => {
  const res = await fetch(`${BASE_URL}/api/users/password`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(passwordData),
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || `Failed to update password: ${res.status}`);
  }
  return res.text();
};
