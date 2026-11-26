const url = 'http://127.0.0.1:5000/api/health';

async function waitForApi() {
  while (true) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // API not listening yet; retry shortly
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

waitForApi();
