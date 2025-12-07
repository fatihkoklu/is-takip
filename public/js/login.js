document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const password = document.getElementById("password").value;

  const res = await fetch("/is-takip/backend/auth/login.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });

  if (res.ok) {
    window.location.href = "/is-takip/public/dashboard.html";
  } else {
    document.getElementById("loginError").classList.remove("hidden");
  }
});
