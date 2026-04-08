const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(loginForm);
  const username = formData.get("username");
  const password = formData.get("password");

  try {
    // Send login request
    const res = await fetch("http://localhost:5000/api/auth/login", {
      method: "POST",
      credentials: "include", // important for session cookie
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });

    if (!res.ok) {
      loginError.textContent = "Invalid username or password";
      return;
    }

    // Parse response
    const data = await res.json();

    if (!data.user) {
      loginError.textContent = "Unknown login error";
      return;
    }

    const user = data.user; // <-- fix: access nested user object

    // Redirect based on role
    const role = user.role.toLowerCase();
    if (role === "admin") {
      window.location.href = "admin.html";
    } else if (role === "worker") {
      window.location.href = "index.html";
    } else {
      loginError.textContent = "Unknown role";
    }
  } catch (err) {
    console.error(err);
    loginError.textContent = "Server error, please try again";
  }
});
