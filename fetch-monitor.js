(function () {

  const originalFetch = window.fetch;

  window.fetch = async function (input, options) {
    // normalize url for shouldLogRequest (input may be string or Request)
    const url = (typeof input === "string") ? input : (input && input.url) ? input.url : String(input);

    try {

      // Check if URL matches ChatGPT API
      if (
        window.__CHATGPT_MONITOR_CONFIG &&
        window.__CHATGPT_MONITOR_CONFIG.shouldLogRequest(input)
      ) {

        console.log("FetchMonitor: matched fetch ->", url);

        let requestBody = null;

        // Parse POST body safely (best-effort)
        try {
          if (options?.body) {
            if (typeof options.body === "string") {
              try {
                requestBody = JSON.parse(options.body);
              } catch (e) {
                console.warn("FetchMonitor: request body non-JSON string; raw:", options.body);
                requestBody = null;
              }
            } else {
              console.warn("FetchMonitor: request body is non-string (FormData/Stream/Blob).");
              requestBody = null;
            }
          }
        } catch (err) {
          console.warn("FetchMonitor: Request parse error", err);
        }
        const response = await originalFetch(input, options);

        try {
          const cloned = response.clone();
          const text = await cloned.text();

          let parsed = {};

          const trimmed = (text || "").trim();
          if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
            try {
              parsed = JSON.parse(trimmed);
            } catch (err) {
              console.warn("FetchMonitor: JSON parse failed (but safe)", err);
              parsed = {};
            }
          } else {
            console.warn("FetchMonitor: Streaming/non-JSON response detected, skipping JSON parse.");
            parsed = {};
          }

        // Response process
          window.__CHATGPT_MONITOR_CONFIG.logResponse(
            url,
            parsed,
            requestBody
          );

        } catch (err) {
          console.warn("FetchMonitor: Response process error", err);
        }

        return response;
      }

      // Default fetch: not a match
      return originalFetch(input, options);

    } catch (err) {
      console.error("FetchMonitor crashed:", err);
      return originalFetch(input, options);
    }
  };

})();
