# LangChain, one pipeline

A free, open-source, interactive guide to the 12 core LangChain concepts.

**Live page:** https://ownyoursystem.github.io/LangChain/

Every section uses the same example, an assistant that answers questions about a (fictional) team handbook:

| Prepare data | Core chain | Add-ons |
|---|---|---|
| Loaders, splitters, embeddings, vector stores, retrievers | Prompt templates, models, output parsers, messages | Memory, chains, tools and agents |

Each section has 4 parts:

- a short explanation,
- current Python code for **LangChain 1.x**, with a Copy button,
- a "Watch out" note with a common mistake,
- a demo you can use.

## Two modes

**Sample mode (default).** All demos run in your browser on sample data. You need no account and no key, and the page makes no network calls.

**Live mode (optional).** Paste your own Anthropic API key and the demos call Claude for real: temperature, system messages, prompt templates, JSON parsing, RAG over your own text file, a chat with memory, a 3-step chain, and an agent that calls 2 tools. Each call goes straight from your browser to `api.anthropic.com` and is billed to your key. The page has no server.

The demos are simplified so that they run without dependencies: retrieval uses TF-IDF keyword ranking, not embeddings, and the splitter is a small version of `RecursiveCharacterTextSplitter`. The Python code on the page shows the real LangChain way.

## Run it yourself

It's 2 static files. No build, no install.

```bash
git clone https://github.com/OwnYourSystem/LangChain.git
cd LangChain
python3 -m http.server 8000
# open http://localhost:8000
```

You can also open `index.html` directly from disk.

## Publish your own copy (free)

1. Fork this repo.
2. In the fork, go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
4. After about 1 minute the page is at `https://<your-user>.github.io/<repo>/`.

## Use another model provider

All live calls go through 1 function, `claude()`, in `app.js`. To use another provider, change that function and the `connect-src` entry in the Content-Security-Policy meta tag in `index.html`. Not every provider allows calls from a browser (CORS), so check that first.

## Files

| File | What it is |
|---|---|
| `index.html` | The page: text, code examples, layout and styles |
| `app.js` | Demo logic, sample data and the live API calls |
| `SECURITY.md` | How the API key is handled, and the limits of that |
| `LICENSE` | MIT |

## Contributing

Corrections are welcome, especially when a LangChain API changes. Please keep the page dependency-free: no CDN scripts, no frameworks. That's what makes it safe to paste an API key into.

## Not affiliated

This project is not affiliated with LangChain, Anthropic or any course provider. "Larkspur Studio" and its handbook are fictional.
