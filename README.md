# MCP Hub Web Interface

[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](https://nodejs.org/)
[![License](https://img.shields.io/badge/license-MIT-black.svg)](LICENSE)
[![MCP Protocol](https://img.shields.io/badge/MCP-Protocol-orange)](https://modelcontextprotocol.io/)
[![Koa.js](https://img.shields.io/badge/Koa.js-2.15.3-lightgray)](https://koajs.com/)

A modern, Spotify-themed web dashboard for monitoring and managing [MCP Hub](https://github.com/ravitemer/mcp-hub) servers. Built with vanilla JavaScript, CSS3 with CSS Variables, and Koa.js, this project provides a zero-build, production-ready interface for the MCP Hub management API with inline capability execution and real-time monitoring.

## Table of Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Installation](#installation)
- [Usage](#usage)
- [API Endpoints](#api-endpoints)
- [UI Components](#ui-components)
- [Development](#development)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## Features

### Core Functionality
- **Real-time Server Monitoring**: Live status tracking with connected/error states
- **Comprehensive Server Information**: Display name, version, uptime, transport type
- **Capability Counts**: Visual grid showing tools, resources, and prompts per server
- **Server Management Actions**: Info, Refresh, Start/Stop with disable option
- **Inline Capability Execution**: Execute tools, retrieve resources, and run prompts directly from details modal
- **Manual Refresh**: On-demand data reload with timestamp tracking
- **Compact Header Statistics**: Live aggregate counts (connected servers, total tools/resources/prompts)

### Execution Features
- **Dynamic Form Generation**: Auto-generated forms from JSON schema (inputSchema)
- **Collapsible Execution Forms**: Toggle parameter inputs within details modal
- **Inline Result Display**: Success/error indicators with formatted JSON/text output
- **Execution Statistics Tracking**: Per-server metrics (tools executed, resources accessed, prompts executed, error rates)
- **System-Wide Metrics**: Aggregate execution history (last 1000 executions) with type tracking

### UI/UX
- **Dual Modal System**: Separate modals for server details and server actions
- **Spotify-Inspired Dark Theme**: Signature green (#1DB954) on black (#191414) with custom scrollbars
- **Responsive Design**: Grid layout with auto-fill (min 25rem cards)
- **Keyboard Shortcuts**: ESC key closes any open modal
- **Hover Effects**: Card elevation, button color transitions, transform animations
- **Loading States**: Spinner animation with status messages

### Security & Best Practices
- **XSS Protection**: HTML escaping via `escapeHtml()` on all user input and API responses
- **Secure Form Handling**: Bracket notation for nested field extraction (`tool-${idx}-arg[${key}]`)
- **Error Handling**: 502 status for connection failures, graceful error display
- **CSS Variables Architecture**: 120+ semantic design tokens (rem-based, accessible)
- **Zero Build Tools**: Pure HTML5, CSS3, vanilla JavaScript (no bundlers, no transpilers)

## Screenshots

### Main Dashboard
![MCP Hub Web Interface - Main Dashboard](screens/01.png)
*Server cards displaying status, capabilities, and management actions with Spotify-themed dark UI*

### Server Details Modal
![MCP Hub Web Interface - Server Details](screens/02.png)
*Inline capability execution with collapsible forms and real-time result display*

## Architecture

This project provides a lightweight web UI layer on top of [MCP Hub](https://github.com/ravitemer/mcp-hub) using a transparent forwarder pattern:

```
┌─────────────────────────────────────────────────────────────┐
│  Browser (http://localhost:6600)                            │
│  ├─ Vanilla JavaScript (no build tools)                     │
│  ├─ CSS3 with 120+ CSS Variables (rem-based)                │
│  ├─ Dual modal system (details + execution)                 │
│  ├─ Inline capability execution with collapsible forms      │
│  ├─ Real-time statistics tracking (per-server + system)     │
│  └─ XSS protection via escapeHtml()                         │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP (fetch API)
┌────────────────────▼────────────────────────────────────────┐
│  Web Interface (Koa.js - Port 6600)                         │
│  ├─ Static file serving (koa-static: /public)               │
│  ├─ Transparent API Forwarder (/api/servers/* → MCP Hub)    │
│  ├─ Body parsing (koa-bodyparser for JSON payloads)         │
│  ├─ Query string forwarding (e.g., ?disable=true)           │
│  ├─ Logger middleware (request timing)                      │
│  └─ Error handling (502 for connection failures)            │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP Forwarder (node-fetch)
┌────────────────────▼────────────────────────────────────────┐
│  MCP Hub (Port 3000)                                         │
│  ├─ Server management REST API                              │
│  ├─ MCP server connections (STDIO/HTTP/SSE)                 │
│  ├─ Capability routing & execution                          │
│  ├─ Real-time events (SSE)                                  │
│  └─ OAuth & authentication                                  │
└────────────────────┬────────────────────────────────────────┘
                     │ MCP Protocol
┌────────────────────▼────────────────────────────────────────┐
│  MCP Servers                                                 │
│  ├─ Tools (filesystem, database, etc.)                      │
│  ├─ Resources (documents, data)                             │
│  └─ Prompts (templates)                                     │
└─────────────────────────────────────────────────────────────┘
```

### Architecture Principles

1. **Zero Build Complexity**: No webpack, no babel, no bundlers. Pure browser-native code.
2. **Transparent Forwarder Pattern**: Web interface forwards all `/api/servers/*` requests to MCP Hub without transformation.
3. **Separation of Concerns**: 
   - `server.js`: Koa.js middleware stack (logger → API forwarder → static files)
   - `public/app.js`: Client-side logic (DOM manipulation, fetch calls, statistics)
   - `public/styles.css`: CSS Variables architecture (120+ tokens, rem-based)
   - `public/index.html`: Semantic HTML5 structure (dual modal system)
4. **Stateless Backend**: Web interface maintains no server-side state; all state in browser.
5. **Security-First**: XSS protection on all dynamic content via `escapeHtml()` function.

## Installation

### Prerequisites

- Node.js v18 or higher
- npm or yarn
- [MCP Hub](https://github.com/ravitemer/mcp-hub) installed and configured

```bash
# Install MCP Hub globally
npm install -g mcp-hub

# Clone this repository
git clone https://github.com/ahmadmdabit/mcp-hub-web-interface.git
cd mcp-hub-web-interface

# Install dependencies
npm install
```

## Usage

### Quick Start

1. **Start MCP Hub** (Terminal 1):
```bash
# Using the npm script (configured in package.json)
npm run start-server

# Or start MCP Hub directly with your config
mcp-hub --port 3000 --config path/to/your/config.json
```

2. **Start Web Interface** (Terminal 2):
```bash
npm start
```

3. **Open in Browser**:
```
http://localhost:6600
```

> **Note**: The web interface forwards requests to MCP Hub running on port 3000. Ensure MCP Hub is running before starting the web interface.

### Configuration

The web interface connects to MCP Hub via the API forwarder. Configure MCP Hub using its standard configuration file:

```bash
# Start MCP Hub with custom config
mcp-hub --port 3000 --config ~/.config/mcphub/config.json

# Or use multiple config files (merged in order)
mcp-hub --port 3000 --config ~/.config/mcphub/global.json --config ./.mcphub/project.json
```

See the [MCP Hub Configuration Guide](https://github.com/ravitemer/mcp-hub#configuration) for detailed configuration options including:
- STDIO server configuration
- Remote server configuration (streamable-http/SSE)
- OAuth authentication
- Environment variable substitution (`${}` syntax)
- Development mode with hot reload

## API Endpoints

The web interface forwards the following MCP Hub API endpoints:

### Server Management

| Method | Endpoint | Description | Payload | Query Params |
|--------|----------|-------------|---------|--------------|
| `GET` | `/api/servers` | List all servers with capabilities and status | None | None |
| `POST` | `/api/servers/info` | Get detailed server information | `{server_name: "..."}` | None |
| `POST` | `/api/servers/refresh` | Refresh server connection | `{server_name: "..."}` | None |
| `POST` | `/api/servers/start` | Start a stopped server | `{server_name: "..."}` | None |
| `POST` | `/api/servers/stop` | Stop a running server | `{server_name: "..."}` | `?disable=true\|false` |

### Capability Execution

| Method | Endpoint | Description | Payload Schema |
|--------|----------|-------------|----------------|
| `POST` | `/api/servers/tools` | Execute a tool with arguments | `{server_name: "...", tool: "...", arguments: {...}, request_options: {}}` |
| `POST` | `/api/servers/resources` | Retrieve a resource by URI | `{server_name: "...", uri: "...", request_options: {}}` |
| `POST` | `/api/servers/prompts` | Execute a prompt with arguments | `{server_name: "...", prompt: "...", arguments: {...}, request_options: {}}` |

### Forwarder Implementation Details

- **Transparent Forwarding**: All requests to `/api/servers/*` are forwarded to `http://localhost:3000/api/servers/*`
- **Query String Preservation**: Query parameters (e.g., `?disable=true`) are appended to forwarded URLs
- **Body Parsing**: JSON payloads parsed via `koa-bodyparser` middleware
- **Error Handling**: Returns 502 status with error details if MCP Hub is unreachable
- **Content-Type**: All responses use `application/json`
- **No Transformation**: Request/response bodies are not modified (transparent forwarder)

## UI Components

### Server Cards
- **Header**: Server display name + status badge (connected/error)
- **Action Buttons**: Info, Refresh, Stop/Start (dynamic based on status)
- **Server Info Grid**: 
  - Server name (from `serverInfo.name`)
  - Version (from `serverInfo.version`)
  - Uptime (formatted: `Xd Xh Xm` or `Xh Xm Xs` or `Xm Xs` or `Xs`)
  - Transport type (STDIO/HTTP/SSE)
- **Capabilities Grid**: 3-column layout showing counts for Tools, Resources, Prompts
- **Show Details Button**: Opens details modal with full capability listings

### Details Modal
- **Modal Structure**: Backdrop (click to close) + content container (max-width: 37.5rem, max-height: 80vh)
- **Header**: Server display name + close button (✕)
- **Body Sections**:
  - **Tools**: Each tool has name, description, Execute button, collapsible form, inline result display
  - **Resources**: Each resource has name, description, URI (in `<code>` tag), Retrieve button, inline result display
  - **Prompts**: Each prompt has name, description, Execute button, collapsible form, inline result display
  - **Error** (if present): Server error message in red styling
- **Inline Execution**:
  - Toggle forms with parameter inputs (auto-generated from `inputSchema` or prompt `arguments`)
  - Execute buttons trigger API calls
  - Results display inline with success (✓) or error (✗) indicators
  - Formatted output (JSON or text) in `<pre>` tags with scrollable overflow

### Execution Modal (Server Actions)
- **Purpose**: Handle server management actions (info, refresh, start, stop) and capability selection
- **Dynamic Forms**:
  - **Info/Refresh/Start**: No parameters required message
  - **Stop**: Checkbox for "Disable server" (maps to `?disable=true` query param)
  - **Tools**: Dropdown selection + dynamic parameter form from `inputSchema`
  - **Resources**: Dropdown selection by URI
  - **Prompts**: Dropdown selection + dynamic parameter form from prompt `arguments`
- **Form Generation**: `buildFormFromSchema()` creates inputs for string (text), number (number), boolean (checkbox)
- **Result Display**: Success/error messages with formatted JSON output
- **Auto-Refresh**: Reloads server list 1.5 seconds after successful action

### Header Statistics
- **Compact Display**: Inline badges showing:
  - `X/Y servers` (connected/total)
  - `X tools` (aggregate count)
  - `X resources` (aggregate count)
  - `X prompts` (aggregate count)
- **Styling**: Green badges (#1DB954) with black text, pill-shaped (border-radius: 31.25rem)
- **Update Trigger**: Recalculated on every `loadServers()` call

### Loading & Error States
- **Loading**: Centered spinner (3.125rem circle with rotating green border) + "Loading" text
- **Error**: Centered container with ⚠️ icon, error message, "Retry" button
- **Empty State**: "No servers found" message when server list is empty

## Design System

### Color Palette (Spotify-Inspired)
```css
/* Primary Colors */
--spotify-green: #1DB954        /* Primary accent, buttons, badges */
--spotify-green-light: #1ed760  /* Hover states */
--spotify-black: #191414        /* Background */
--spotify-white: #FFFFFF        /* Text */

/* Gray Scale */
--spotify-gray: #535353         /* Secondary text, borders */
--spotify-light-gray: #B3B3B3   /* Tertiary text */
--spotify-dark-gray: #282828    /* Card backgrounds */
--spotify-semidark-gray: #383838 /* Hover backgrounds */

/* Status Colors */
--status-error: #e80e3f         /* Error states */
```

### CSS Variables Architecture (120+ Tokens)

**Spacing Scale** (rem-based, 0.25rem increments):
- `--spacing-xs` to `--spacing-4xl` (0.25rem → 3rem)

**Typography Scale** (rem-based):
- `--font-size-xs` to `--font-size-5xl` (0.75rem → 3.5rem)
- `--font-weight-normal` to `--font-weight-black` (400 → 900)
- `--line-height-base: 1.6`

**Border Radius** (rem-based):
- `--border-radius-sm` to `--border-radius` (0.375rem → 0.75rem)
- `--border-radius-full: 31.25rem` (pill-shaped buttons)
- `--border-radius-circle: 50%` (loading spinner)

**Shadows** (rem-based with rgba):
- `--shadow-sm`, `--shadow-md`, `--shadow-lg` (elevation levels)
- `--shadow-focus: 0 0 0 0.125rem rgba(29, 185, 84, 0.2)` (focus rings)

**Borders** (semantic naming):
- `--border-thin: 0.0625rem solid var(--spotify-green)` (default borders)
- `--border-input: 0.0625rem solid var(--spotify-gray)` (form inputs)
- `--border-error: 0.0625rem solid var(--status-error)` (error states)

**Breakpoints** (rem-based for accessibility):
- `--breakpoint-mobile: 30rem` (480px)
- `--breakpoint-tablet: 48rem` (768px)
- `--breakpoint-desktop: 64rem` (1024px)
- `--breakpoint-wide: 90rem` (1440px)

**Transitions**:
- `--transition-fast: 0.2s ease` (hover effects)
- `--transition-base: 0.3s ease` (modal animations)
- `--transition-slow: 0.5s ease` (complex animations)

### Accessibility Features
- **Rem-based Units**: All measurements scale with user's font-size preference (WCAG 2.1 AA compliance)
- **Focus Indicators**: 0.125rem green outline on all interactive elements
- **Color Contrast**: Green (#1DB954) on black (#191414) meets WCAG AA standards
- **Keyboard Navigation**: ESC key closes modals, tab navigation supported
- **Semantic HTML**: Proper heading hierarchy, button elements, form labels

## Project Structure

```
mcp-hub-web-interface/
├── server.js                    # Koa.js server (3 middleware: logger, API forwarder, static files)
├── public/
│   ├── index.html              # Semantic HTML5 (dual modal system, 2 modals)
│   ├── styles.css              # CSS Variables (120+ tokens, rem-based, 729 lines)
│   └── app.js                  # Vanilla JavaScript (statistics tracking, inline execution, ~650 lines)
├── package.json                # Dependencies (koa, koa-bodyparser, koa-static, node-fetch)
├── LICENSE                     # MIT License
└── README.md                   # This file
```

### File Responsibilities

**server.js** (Backend - 60 lines):
- Koa.js application setup
- Logger middleware (request timing)
- API forwarder middleware (GET `/api/servers`, POST `/api/servers/*`)
- Static file serving (`/public` directory)
- Error handling (502 for connection failures)
- Port configuration (6600) and MCP Hub URL (http://localhost:3000)

**public/index.html** (Structure - 60 lines):
- Semantic HTML5 structure
- Header with refresh button and statistics display
- Loading/error states
- Server cards container (grid layout)
- Details modal (backdrop + content + header + body)
- Execution modal (backdrop + content + form + result)
- Script inclusion (`app.js`)

**public/styles.css** (Styling - 729 lines):
- CSS Variables (`:root` with 120+ tokens)
- Reset styles (`* { margin: 0; padding: 0; box-sizing: border-box; }`)
- Layout (container, header, grid)
- Server cards (hover effects, transitions)
- Modals (backdrop, animations: fadeIn, slideUp)
- Forms (inputs, buttons, checkboxes, selects)
- Inline execution (collapsible forms, result display)
- Scrollbar customization (webkit-scrollbar)
- Responsive breakpoints (@media queries)

**public/app.js** (Logic - ~650 lines):
- Global state (`serversData`, `executionStats`, `systemMetrics`)
- Server loading (`loadServers()`, `renderServers()`, `createServerCard()`)
- Modal management (`openDetailsModal()`, `closeModal()`, `openServerAction()`, `closeExecutionModal()`)
- Details rendering (`renderDetails()` with inline execution UI)
- Form generation (`buildFormFromSchema()`, `updateToolForm()`, `updatePromptForm()`)
- Inline execution (`executeTool()`, `executeResource()`, `executePrompt()`)
- Server actions (`executeAction()`, form data extraction)
- Statistics tracking (`recordExecution()`, `calculateUptimePercentage()`, `calculateErrorRate()`)
- Header statistics (`updateHeaderStats()`)
- Utility functions (`formatUptime()`, `escapeHtml()`, `updateTimestamp()`)
- Keyboard shortcuts (ESC key listener)

## Security

- XSS protection via `escapeHtml()` function on all user input and API responses
- HTML attribute escaping in dynamically generated forms
- JSON response escaping before display in result containers
- No `eval()` or unsafe DOM manipulation
- Query string parameters properly encoded
- Form data extraction using bracket notation for nested fields

## Technical Details

### Form Generation

- Dynamic form generation from JSON schema `inputSchema` properties
- Supports field types: string (text input), number (number input), boolean (checkbox)
- Required fields marked with asterisk (*)
- Field descriptions used as placeholders
- Bracket notation naming: `tool-${idx}-arg[${key}]` for proper argument extraction

### Inline Execution

- Tools: Extract arguments from schema properties, send to `/api/servers/tools`
- Resources: Direct retrieval by URI, send to `/api/servers/resources`
- Prompts: Extract arguments from prompt definition, send to `/api/servers/prompts`
- Results displayed inline with collapsible forms
- Success results show formatted content (text or JSON)
- Error results show error message with red styling

### Keyboard Shortcuts

- `ESC` key closes any open modal

## Development

### Project Setup

```bash
# Install dependencies
npm install

# Start development server with auto-reload
npm run dev
```

### Code Structure

- `server.js` - Koa.js backend with API forwarder middleware
- `public/app.js` - Client-side JavaScript with inline execution logic
- `public/styles.css` - Spotify-themed CSS with custom scrollbars
- `public/index.html` - HTML structure with dual modal system

### Adding New Features

1. Backend changes go in `server.js`
2. Frontend logic in `public/app.js`
3. Styling in `public/styles.css`
4. Follow existing patterns for consistency

### Testing

```bash
# Start MCP Hub in test mode
npm run start-server

# Start web interface
npm start

# Test in browser
open http://localhost:6600
```

## Troubleshooting

### Common Issues

#### Port Already in Use
```bash
# Error: Port 6600 is already in use
# Solution: Kill the process or use a different port
netstat -ano | findstr :6600
taskkill /PID <PID> /F
```

#### Cannot Connect to MCP Hub
```bash
# Error: Failed to connect to MCP Hub
# Solution: Ensure MCP Hub is running on port 3000

# Check if MCP Hub is installed
mcp-hub --help

# Start MCP Hub with your config
mcp-hub --port 3000 --config path/to/config.json

# Or use the npm script
npm run start-server
```

#### Server Not Showing Up

- Check MCP Hub configuration file path
- Verify server is defined in your MCP Hub config file
- Check MCP Hub logs (typically in `~/.local/state/mcp-hub/logs/mcp-hub.log`)
- Verify server is enabled in configuration (`disabled: false`)
- Try refreshing the server from the UI
- Check MCP Hub health endpoint: `curl http://localhost:3000/api/health`

#### Tool Execution Fails

- Verify tool arguments match the schema
- Check browser console for errors
- Ensure server is in "connected" status
- Review MCP Hub logs for backend errors

### Debug Mode

Enable verbose logging:

```bash
# Set environment variable
set DEBUG=mcp:*
npm start
```

### Browser Console

Open browser DevTools (F12) to see:
- Network requests to `/api/servers/*`
- JavaScript errors
- API response data

## Contributing

Contributions are welcome! Please follow these guidelines:

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Commit your changes**: `git commit -m 'Add amazing feature'`
4. **Push to the branch**: `git push origin feature/amazing-feature`
5. **Open a Pull Request**

### Code Style

- Use ES6+ JavaScript features
- Follow existing code formatting
- Add comments for complex logic
- Escape all user input with `escapeHtml()`
- Test changes with multiple MCP servers

### Reporting Issues

When reporting issues, please include:
- Node.js version (`node --version`)
- MCP Hub version (`mcp-hub --version` or check package.json)
- Web Interface version (check package.json)
- Browser and version
- Steps to reproduce
- Error messages from:
  - Browser console (F12)
  - Web interface terminal
  - MCP Hub logs (`~/.local/state/mcp-hub/logs/mcp-hub.log`)

**For MCP Hub-specific issues**, please report to [ravitemer/mcp-hub](https://github.com/ravitemer/mcp-hub/issues).  
**For Web Interface issues**, report here.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Related Resources

- **[MCP Hub](https://github.com/ravitemer/mcp-hub)** - The backend server this UI connects to
- **[MCP Protocol Documentation](https://modelcontextprotocol.io/)** - Official MCP specification
- **[MCP Registry](https://github.com/ravitemer/mcp-registry)** - Marketplace for MCP servers
- **[Koa.js Documentation](https://koajs.com/)** - Web framework used for the API forwarder server
- **[MCP Servers Collection](https://github.com/modelcontextprotocol/servers)** - Official MCP server implementations

## Acknowledgments

- **[ravitemer/mcp-hub](https://github.com/ravitemer/mcp-hub)** - The core MCP Hub server that powers this web interface
- **[ravitemer/mcp-registry](https://github.com/ravitemer/mcp-registry)** - MCP server marketplace integration
- **Koa.js Team** - For the excellent web framework
- **Spotify** - Design inspiration for the UI theme
- **Model Context Protocol Team** - For the MCP specification

---

**Made with 💚 for the MCP community**
