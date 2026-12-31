# Ai-Team | My AI Team

**Ai-Team** is a local, Persian-friendly web panel for building and managing a team of AI assistants. It allows you to create multiple AI agents with different roles, models, and providers, then coordinate them to work together on tasks.

The goal of this project is to make multiple AI models collaborate like members of an actual team instead of working independently.

## ✨ Core Features

### 1. Chain Mode

Connect multiple AI assistants in a sequential workflow.

- Define the execution order of assistants.
- Assign custom instructions to each step.
- Automatically pass each step's output to the next assistant.
- Save and reuse workflows.
- Add, remove, and reorder workflow steps.

### 2. Manager Mode

Assign one AI assistant as the team manager.

- Provide the manager with an overall objective.
- Let the manager evaluate team members and their roles.
- Delegate tasks to other AI assistants.
- Collect and review responses from team members.
- Decide on subsequent tasks.
- Generate a final response for the user.
- Configure the maximum number of delegation steps.

### 3. Dialogue Mode

Let two AI assistants discuss a specific topic while a third assistant summarizes their conversation.

- Select two participating assistants.
- Assign different roles to each participant.
- Define the discussion topic.
- Configure the number of conversation rounds.
- Select a third assistant to generate the final summary.

## 🤖 AI Providers and Model Support

The project uses a modular connector architecture and currently supports four main integrations:

| Provider | Description |
|---|---|
| **Ollama** | Run AI models locally on your machine. |
| **OpenRouter** | Access various hosted AI models through the OpenRouter API. |
| **Codex CLI** | Execute tasks using the Codex command-line tool. |
| **Claude Code** | Execute tasks using the Claude Code command-line tool. |

### Connector Features

- Provider connection status monitoring.
- Automatic model discovery for supported providers.
- Custom model selection for each assistant.
- Manual model ID configuration.
- Streaming AI responses.

## 👥 Team Management

Each AI assistant is represented as an employee with configurable properties:

- Employee name
- Role and custom instructions
- AI provider
- Selected model

You can hire, edit, and remove team members through the web interface.

## 📊 Execution History and Monitoring

Ai-Team provides tools to monitor and manage ongoing and previous tasks:

- Real-time assistant messages and responses.
- Live employee execution status.
- Execution history.
- Review previous conversations and outputs.
- Stop the current execution.
- Clear execution history.

## 🛠️ Technology Stack

- **Node.js** — Backend server and application logic.
- **HTTP** — Local web server.
- **HTML, CSS, and JavaScript** — Frontend interface.
- **Server-Sent Events (SSE)** — Real-time streaming of assistant responses.
- **OpenAI-compatible APIs** — Communication with compatible AI services.
- **Ollama** — Local AI model execution.

## 📁 Project Structure

~~~text
Ai-Team/
│
├── connectors/
│   ├── _cli.js
│   ├── _openai.js
│   ├── claude-code.js
│   ├── codex.js
│   ├── index.js
│   ├── ollama.js
│   └── openrouter.js
│
├── data/
│   ├── history.json
│   ├── settings.json
│   ├── state.json
│   └── workspace/
│
├── public/
│   └── index.html
│
├── package.json
├── server.js
└── start.bat
~~~

### Directory Overview

- `connectors/` — AI provider and tool integrations.
- `data/` — Stores application settings, team state, and execution history.
- `data/workspace/` — Working directory for command-line tools.
- `public/` — Web user interface.
- `server.js` — Main server and workflow execution logic.
- `start.bat` — Windows startup script.

## 🚀 Installation and Setup

### Requirements

- Node.js (LTS version recommended).
- The relevant AI service or command-line tool installed and configured.
- For Ollama, the Ollama application must be running with at least one model installed.

### Method 1: Windows Quick Start

1. Download or clone the repository.
2. Navigate to the project directory.
3. Run the following file:

~~~text
start.bat
~~~

4. Once the server starts, open your browser and visit:

~~~text
http://localhost:3000
~~~

5. Keep the terminal window open while using the application.

### Method 2: Manual Start

Open a terminal in the project directory and run:

~~~bash
npm start
~~~

Then open:

~~~text
http://localhost:3000
~~~

You can also change the server port using the `PORT` environment variable.

## 🔌 Adding a New Connector

Ai-Team uses a modular connector system.

To add a new integration, create a JavaScript file with the `.js` extension inside the `connectors/` directory.

Connectors are automatically discovered and loaded, so there is no need to manually register each new integration in the main connector list.

Each connector must provide an ID, a name, and a `run` method. It can also implement optional `status` and `models` methods.

The `run` method receives parameters such as `system`, `prompt`, `model`, `signal`, and the `onChunk` callback.

## 🔐 Security and Privacy

- By default, the server listens only on `127.0.0.1`.
- Team configuration and execution history are stored locally.
- The OpenRouter API key is stored in local application settings.
- Codex runs with sandbox restrictions and workspace-write access.
- Claude Code runs within the project's working directory.

**Note:** Requests sent to cloud-based providers are processed by their respective services. Ollama can be used for local model execution. The project is currently designed for local use.

## 🎯 Project Vision

Ai-Team aims to provide a unified environment where multiple AI assistants can collaborate, delegate tasks, exchange information, and work together toward a shared objective.

Instead of relying on a single AI model for every task, users can build specialized teams and coordinate their capabilities through different collaboration workflows.

---

**Ai-Team — One team of AI assistants. Working together.**
