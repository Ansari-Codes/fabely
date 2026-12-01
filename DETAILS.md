## **1. Project structure**
Example: 
```
src/
├── UI/
│   ├── UButton.vue
│   ├── UInput.vue
│   ├── USelect.vue
│   ├── UModal.vue
│   └── ...
│
├── Comps/
│   ├── Chat/
│   │   ├── CompMessage.vue
│   │   ├── CompComposer.vue
│   │   ├── CompChatHistory.vue
│   │   └── CompToolActivity.vue
│   │
│   ├── Sidebar/
│   │   ├── CompSidebar.vue
│   │   └── CompChatSearch.vue
│   │
│   └── Settings/
│       ├── CompSettings.vue
│       ├── CompAPISettings.vue
│       ├── CompAppearanceSettings.vue
│       ├── CompSystemPrompt.vue
│       ├── CompDatabaseSettings.vue
│       └── CompToolSettings.vue
│
├── Funs/
│   ├── chat/
│   │   ├── send-message.fun.ts
│   │   ├── read-chat.fun.ts
│   │   └── search-chats.fun.ts
│   │
│   ├── ai/
│   │   ├── get-models.fun.ts
│   │   └── stream-response.fun.ts
│   │
│   ├── tools/
│   │   ├── get-tools.fun.ts
│   │   ├── add-tool.fun.ts
│   │   └── remove-tool.fun.ts
│   │
│   └── settings/
│       └── save-settings.fun.ts
│
├── Server/
│   ├── Database/
│   │   ├── chats.db.ts
│   │   ├── messages.db.ts
│   │   ├── settings.db.ts
│   │   ├── tools.db.ts
│   │   └── memory.db.ts
│   │
│   ├── Services/
│   │   ├── ai.serve.ts
│   │   ├── chat.serve.ts
│   │   ├── tools.serve.ts
│   │   ├── execution.serve.ts
│   │   ├── files.serve.ts
│   │   ├── settings.serve.ts
│   │   └── memory.serve.ts
│   │
│   └── Routes/
│       ├── ai.route.ts
│       ├── chats.route.ts
│       ├── tools.route.ts
│       ├── files.route.ts
│       ├── settings.route.ts
│       └── system.route.ts
│
├── Utils/
│   ├── chat/
│   ├── files/
│   ├── ai/
│   ├── tools/
│   └── general/
│
├── App/
│   ├── Chat/
│   │   ├── CompChat.vue
│   │   └── CompComposer.vue
│   │
│   ├── Sidebar/
│   │   └── CompSidebar.vue
│   │
│   ├── Settings/
│   │   └── CompSettings.vue
│   │
│   ├── Main.vue
│   └── main.css
│
├── main.ts
└── server.ts
```

## **2. Responsibilities**

| Folder             | Responsibility                                                                     |
| ------------------ | ---------------------------------------------------------------------------------- |
| `UI/`              | Dumb, reusable core UI kit (`UButton`, `UInput`, etc.)                             |
| `Comps/`           | Reusable frontend components composed from UI + Utils; no Funs or direct API calls |
| `Funs/`            | Frontend operations that communicate with backend APIs                             |
| `Server/Database/` | Direct SQLite operations                                                           |
| `Server/Services/` | Business logic using Database functions                                            |
| `Server/Routes/`   | HTTP endpoints using Services only                                                 |
| `Utils/`           | Reusable, environment-independent utilities                                        |
| `App/`             | Application-level components and composition                                       |
| `Main.vue`         | Assembles the main workspace                                                       |
| `main.ts`          | Frontend entry point                                                               |
| `server.ts`        | Backend entry point, registers routes and starts Fastify                           |

### **Dependency rules**

```
UI ────────────> Utils

Comps ─────────> UI + Utils

Funs ──────────> Backend API

Routes ────────> Services

Services ──────> Database + Utils

App ───────────> Comps + Funs

Main.vue ──────> App components
```

`Comps` must remain presentation-oriented and never call backend endpoints directly. API communication happens through `Funs`.

## **3. Application requirements**

### **Chat interface**

- Clean, conventional AI chat interface.
- Compact sidebar with new chat, chat history, and search.
- Chat titles, IDs, timestamps, rename/delete.
- Streaming AI responses.
- Markdown and syntax-highlighted code.
- Copy message/code and regenerate response.
- Composer at the bottom with attachments and controls.

### **Composer**

- Model selector.
- Thinking effort selector/toggle, default enabled for supported models.
- File/document attachments, respecting model capabilities.
- Chat reference attachment by ID.
- Auto-approve toggle.
- Send/stop controls.

Chat references should be provided through a `read-chat` tool so the model can retrieve the referenced chat's contents when needed, rather than automatically dumping entire histories into every prompt.

### **Settings**

- API base URL.
- Multiple API keys, add/remove/select.
- Model selection/default model.
- Appearance: light/dark/system and accent/theme customization.
- Core system instruction.
- SQLite database path.
- Tool management.
- Memory settings.

### **Tools and execution**

The application should have a tool collection defined in Node.js.

Users can:

- View available tools.
- Add tools.
- Remove tools.
- Enable/disable tools.
- Review tool definitions and descriptions.

The assistant can request tool execution, such as PowerShell commands, Python, Node.js, file operations, or `read-chat`.

Command approval should be managed from the composer via auto-approve toggle, with individual approval prompts when required. Auto-approve should respect configured safety restrictions and not blindly approve destructive or sensitive operations.

### **SQLite**

For now, use a single `database.sqlite`.

Store:

- Chats.
- Messages.
- Attachments and their metadata.
- Tool definitions/configuration.
- Settings.
- Memory.
- Tool execution records, where useful.

SQLite path must be configurable in Settings, with safe database switching and preservation of existing data.

IMPORTANT: Use # prefix for Server folder working and @ for frontend related routes. This mean anything to access from server folder, we have to use #/, and for accessing from somewhere else, we have to use @. so @ = ./src/, while # = ./src/Server/. Also use only tailwind and define variables in main.css. ONLY USE CSS WHERE IT IS NECESSARY LIKE ANIMATION OR SOMETHING ELSE, BUT TAILWIND IS PREFERRED.




