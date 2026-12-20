# Studyline AI setup

Studyline remains fully usable if you leave AI disabled. It never produces simulated tutor answers.

## Local model endpoint

1. Start a local OpenAI-compatible service on this device, such as one that exposes `/v1/chat/completions`.
2. In **AI privacy & setup**, select **Local compatible endpoint** and set its base URL, for example `http://localhost:1234/v1`, plus the model identifier expected by that service.
3. Save preferences and use **Check connection**.

A browser opened from `file://` may be blocked by the local service's CORS policy. If so, serve Studyline from the included localhost server (`node server.mjs`) and open `http://127.0.0.1:4173`. The model service must still allow requests from that local app origin. The local endpoint URL is restricted to loopback addresses.

## Remote provider through the secure local proxy

The proxy runs on `127.0.0.1` and reads credentials only from environment variables. From the project folder, set the provider's OpenAI-compatible API base URL, model and API key in your shell environment, then run `node server.mjs`:

```sh
export STUDYLINE_AI_BASE_URL='https://provider.example/v1'
export STUDYLINE_AI_MODEL='your-model-name'
export STUDYLINE_AI_API_KEY='your-secret-key'
node server.mjs
```

Open `http://127.0.0.1:4173`, choose **Secure Studyline proxy**, save and check the connection. Never paste the API key into Studyline settings or frontend code. The proxy requires HTTPS and a server-side key for remote hosts. A local provider can be proxied without a key by configuring a loopback base URL and model. Do not expose the proxy on your network.

## Supported note files

The current browser build reads plain text, Markdown and CSV files up to 120 KB each. PDF extraction, image uploads/OCR and streamed responses are not implemented in this offline version. Notes remain in this browser and are only included in a request if document use is enabled and you select the note.


## Curriculum reference

The app labels its starter chapter list with the CBSE 2026–27 profile and links the official [CBSE Class X curriculum](https://cbseacademic.nic.in/curriculum_2027.html) and [Class X sample papers / marking schemes](https://cbseacademic.nic.in/sqp_classx_2026-27.html). Studyline does not fetch or certify updates automatically. Use AI Settings → Curriculum reference to apply an edited subject/chapter JSON snapshot; matching chapter progress is preserved, and removed chapter records are archived in the Studyline backup. Check your school’s subject/course choices and current official documents.
