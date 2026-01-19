// MCP Hub Web Interface - Client Application

let serversData = null;
let executionStats = {}; // Track execution statistics per server
let systemMetrics = {
  totalExecutions: 0,
  totalErrors: 0,
  executionHistory: [], // Array of {timestamp, type, success, serverName}
  serverMetrics: {} // Aggregate metrics per server
};

// Load servers on page load
document.addEventListener('DOMContentLoaded', () => {
  loadServers();
});

// ============ STATISTICS FUNCTIONS ============

function initializeServerStats(serverName) {
  if (!executionStats[serverName]) {
    executionStats[serverName] = {
      toolsExecuted: 0,
      resourcesAccessed: 0,
      promptsExecuted: 0,
      errors: 0,
      totalExecutions: 0,
      lastExecution: null
    };
  }
}

function recordExecution(serverName, type, success = true) {
  initializeServerStats(serverName);
  const stats = executionStats[serverName];
  
  if (type === 'tool') stats.toolsExecuted++;
  else if (type === 'resource') stats.resourcesAccessed++;
  else if (type === 'prompt') stats.promptsExecuted++;
  
  if (!success) stats.errors++;
  stats.totalExecutions++;
  stats.lastExecution = new Date();
  
  // Record in system metrics
  systemMetrics.totalExecutions++;
  if (!success) systemMetrics.totalErrors++;
  
  systemMetrics.executionHistory.push({
    timestamp: new Date(),
    type: type,
    success: success,
    serverName: serverName
  });
  
  // Keep only last 1000 executions to prevent memory bloat
  if (systemMetrics.executionHistory.length > 1000) {
    systemMetrics.executionHistory.shift();
  }
  
  // Update server metrics
  if (!systemMetrics.serverMetrics[serverName]) {
    systemMetrics.serverMetrics[serverName] = {
      totalExecutions: 0,
      totalErrors: 0,
      byType: { tool: 0, resource: 0, prompt: 0 }
    };
  }
  systemMetrics.serverMetrics[serverName].totalExecutions++;
  if (!success) systemMetrics.serverMetrics[serverName].totalErrors++;
  systemMetrics.serverMetrics[serverName].byType[type]++;
}

function calculateUptimePercentage(server) {
  if (!server.uptime) return 'N/A';
  const thirtyDaysSeconds = 30 * 24 * 60 * 60;
  const percentage = Math.min(100, (server.uptime / thirtyDaysSeconds) * 100);
  return percentage.toFixed(1) + '%';
}

function calculateErrorRate(serverName) {
  const stats = executionStats[serverName];
  if (!stats || stats.totalExecutions === 0) return '0%';
  const rate = (stats.errors / stats.totalExecutions) * 100;
  return rate.toFixed(1) + '%';
}

function formatConnectionDuration(server) {
  if (!server.uptime) return 'N/A';
  const seconds = server.uptime;
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function getServerStats(serverName) {
  initializeServerStats(serverName);
  return executionStats[serverName];
}

async function loadServers() {
  const loading = document.getElementById('loading');
  const error = document.getElementById('error');
  const container = document.getElementById('servers-container');
  
  // Show loading state
  loading.style.display = 'block';
  error.style.display = 'none';
  container.innerHTML = '';
  
  try {
    const response = await fetch('/api/servers');
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    serversData = data;
    
    // Hide loading
    loading.style.display = 'none';
    
    // Render servers
    if (data.servers && data.servers.length > 0) {
      renderServers(data.servers);
    } else {
      container.innerHTML = '<p style="text-align: center; color: var(--spotify-gray);">No servers found</p>';
    }
    
    // Update timestamp
    updateTimestamp(data.timestamp);
    
    // Update header stats
    updateHeaderStats();
    
  } catch (err) {
    console.error('Failed to load servers:', err);
    loading.style.display = 'none';
    error.style.display = 'block';
    document.getElementById('error-message').textContent = err.message;
  }
}

function renderServers(servers) {
  const container = document.getElementById('servers-container');
  container.innerHTML = '';
  
  servers.forEach((server, index) => {
    const card = createServerCard(server, index);
    container.appendChild(card);
  });
}

function createServerCard(server, index) {
  const card = document.createElement('div');
  card.className = 'server-card';
  
  const statusClass = server.status === 'connected' ? 'status-connected' : 'status-error';
  const uptime = formatUptime(server.uptime);
  
  const toolsCount = server.capabilities?.tools?.length || 0;
  const resourcesCount = server.capabilities?.resources?.length || 0;
  const promptsCount = server.capabilities?.prompts?.length || 0;
  
  card.innerHTML = `
    <div class="server-header">
      <h2 class="server-name">${escapeHtml(server.displayName || server.name)}</h2>
      <span class="status-badge ${statusClass}">${server.status}</span>
    </div>
    
    <div class="server-actions">
      <button class="details-toggle" onclick="openServerAction('${index}', 'info')" title="Get server info">Info</button>
      <button class="details-toggle" onclick="openServerAction('${index}', 'refresh')" title="Refresh server">Refresh</button>
      ${server.status === 'connected' ? `
        <button class="details-toggle" onclick="openServerAction('${index}', 'stop')" title="Stop server">Stop</button>
      ` : `
        <button class="details-toggle" onclick="openServerAction('${index}', 'start')" title="Start server">Start</button>
      `}
    </div>
    
    <div class="server-info">
      <p><span>Server:</span> <span>${escapeHtml(server.serverInfo?.name || 'N/A')}</span></p>
      <p><span>Version:</span> <span>${escapeHtml(server.serverInfo?.version || 'N/A')}</span></p>
      <p><span>Uptime:</span> <span>${uptime}</span></p>
      <p><span>Transport:</span> <span>${escapeHtml(server.transportType || 'N/A')}</span></p>
    </div>
    
    <div class="capabilities">
      <div class="capabilities-grid">
        <div class="capability-item">
          <span class="capability-count">${toolsCount}</span>
          <div class="capability-label">Tools</div>
        </div>
        <div class="capability-item">
          <span class="capability-count">${resourcesCount}</span>
          <div class="capability-label">Resources</div>
        </div>
        <div class="capability-item">
          <span class="capability-count">${promptsCount}</span>
          <div class="capability-label">Prompts</div>
        </div>
      </div>
    </div>
    
    <div class="details-toggle-wrapper">
      <button class="details-toggle" onclick="openDetailsModal(${index})">
        Show Details
      </button>
    </div>
  `;
  
  return card;
}

function openDetailsModal(index) {
  const server = serversData.servers[index];
  const modal = document.getElementById('details-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  
  modalTitle.textContent = `${escapeHtml(server.displayName || server.name)} - Details`;
  modalBody.innerHTML = renderDetails(server);
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  const modal = document.getElementById('details-modal');
  modal.style.display = 'none';
  document.body.style.overflow = 'auto';
}

// Close modal on ESC key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeModal();
    closeExecutionModal();
  }
});

// Server action execution
let currentAction = null;
let currentServerIndex = null;

function openServerAction(index, action) {
  currentServerIndex = index;
  currentAction = action;
  const server = serversData.servers[index];
  const executionModal = document.getElementById('execution-modal');
  const executionTitle = document.getElementById('execution-title');
  const formFields = document.getElementById('form-fields');
  const executionResult = document.getElementById('execution-result');
  
  executionResult.style.display = 'none';
  executionResult.innerHTML = '';
  
  executionTitle.textContent = `${escapeHtml(server.displayName || server.name)} - ${action.toUpperCase()}`;
  
  // Build form based on action
  if (action === 'info' || action === 'refresh' || action === 'start') {
    formFields.innerHTML = '<p style="color: var(--spotify-light-gray);">No additional parameters required.</p>';
  } else if (action === 'stop') {
    formFields.innerHTML = `
      <div class="form-group">
        <label for="disable-checkbox">
          <input type="checkbox" id="disable-checkbox" name="disable" value="true">
          Disable server
        </label>
      </div>
    `;
  } else if (action === 'tools') {
    const tools = server.capabilities?.tools || [];
    formFields.innerHTML = `
      <div class="form-group">
        <label for="tool-select">Tool:</label>
        <select id="tool-select" name="tool" required onchange="updateToolForm()">
          <option value="">Select a tool...</option>
          ${tools.map(t => `<option value="${escapeHtml(t.name)}">${escapeHtml(t.name)}</option>`).join('')}
        </select>
      </div>
      <div id="tool-params"></div>
    `;
  } else if (action === 'resources') {
    const resources = server.capabilities?.resources || [];
    formFields.innerHTML = `
      <div class="form-group">
        <label for="resource-select">Resource:</label>
        <select id="resource-select" name="uri" required>
          <option value="">Select a resource...</option>
          ${resources.map(r => `<option value="${escapeHtml(r.uri)}">${escapeHtml(r.name)}</option>`).join('')}
        </select>
      </div>
    `;
  } else if (action === 'prompts') {
    const prompts = server.capabilities?.prompts || [];
    formFields.innerHTML = `
      <div class="form-group">
        <label for="prompt-select">Prompt:</label>
        <select id="prompt-select" name="prompt" required onchange="updatePromptForm()">
          <option value="">Select a prompt...</option>
          ${prompts.map(p => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}</option>`).join('')}
        </select>
      </div>
      <div id="prompt-params"></div>
    `;
  }
  
  executionModal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function updateToolForm() {
  const toolSelect = document.getElementById('tool-select');
  const toolName = toolSelect.value;
  const server = serversData.servers[currentServerIndex];
  const tool = server.capabilities?.tools?.find(t => t.name === toolName);
  const toolParams = document.getElementById('tool-params');
  
  if (tool && tool.inputSchema) {
    toolParams.innerHTML = buildFormFromSchema(tool.inputSchema, 'arguments');
  } else {
    toolParams.innerHTML = '';
  }
}

function updatePromptForm() {
  const promptSelect = document.getElementById('prompt-select');
  const promptName = promptSelect.value;
  const server = serversData.servers[currentServerIndex];
  const prompt = server.capabilities?.prompts?.find(p => p.name === promptName);
  const promptParams = document.getElementById('prompt-params');
  
  if (prompt && prompt.arguments && prompt.arguments.length > 0) {
    promptParams.innerHTML = prompt.arguments.map(arg => `
      <div class="form-group">
        <label for="arg-${escapeHtml(arg.name)}">${escapeHtml(arg.name)}${arg.required ? ' *' : ''}:</label>
        <input type="text" id="arg-${escapeHtml(arg.name)}" name="${escapeHtml(arg.name)}" ${arg.required ? 'required' : ''} placeholder="${escapeHtml(arg.description || '')}">
      </div>
    `).join('');
  } else {
    promptParams.innerHTML = '';
  }
}

function buildFormFromSchema(schema, fieldPrefix) {
  if (!schema.properties) return '';
  
  return Object.entries(schema.properties).map(([key, prop]) => {
    const isRequired = schema.required?.includes(key);
    const fieldName = `${fieldPrefix}[${key}]`;
    const safeFieldName = escapeHtml(fieldName);
    const safeKey = escapeHtml(key);
    const safeDescription = escapeHtml(prop.description || '');
    
    if (prop.type === 'string') {
      return `
        <div class="form-group">
          <label for="${safeFieldName}">${safeKey}${isRequired ? ' *' : ''}:</label>
          <input type="text" id="${safeFieldName}" name="${safeFieldName}" ${isRequired ? 'required' : ''} placeholder="${safeDescription}">
        </div>
      `;
    } else if (prop.type === 'number') {
      return `
        <div class="form-group">
          <label for="${safeFieldName}">${safeKey}${isRequired ? ' *' : ''}:</label>
          <input type="number" id="${safeFieldName}" name="${safeFieldName}" ${isRequired ? 'required' : ''} placeholder="${safeDescription}">
        </div>
      `;
    } else if (prop.type === 'boolean') {
      return `
        <div class="form-group">
          <label for="${safeFieldName}">
            <input type="checkbox" id="${safeFieldName}" name="${safeFieldName}">
            ${safeKey}
          </label>
        </div>
      `;
    }
    return '';
  }).join('');
}

async function executeAction(event) {
  event.preventDefault();
  const server = serversData.servers[currentServerIndex];
  const executionResult = document.getElementById('execution-result');
  
  try {
    let payload = { server_name: server.name };
    let url = `/api/servers/${currentAction}`;
    
    if (currentAction === 'stop') {
      const disable = document.getElementById('disable-checkbox')?.checked || false;
      if (disable) {
        url += '?disable=true';
      }
    } else if (currentAction === 'tools') {
      const toolSelect = document.getElementById('tool-select');
      const tool = toolSelect.value;
      payload.tool = tool;
      payload.arguments = extractFormData('arguments');
      payload.request_options = {};
    } else if (currentAction === 'resources') {
      const resourceSelect = document.getElementById('resource-select');
      payload.uri = resourceSelect.value;
      payload.request_options = {};
    } else if (currentAction === 'prompts') {
      const promptSelect = document.getElementById('prompt-select');
      payload.prompt = promptSelect.value;
      payload.arguments = extractPromptArgs();
      payload.request_options = {};
    }
    
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    
    // Display result
    executionResult.style.display = 'block';
    const resultJson = JSON.stringify(data, null, 2);
    executionResult.innerHTML = `
      <div class="result-success">
        <h4>✓ Success</h4>
        <pre>${escapeHtml(resultJson)}</pre>
      </div>
    `;
    
    // Reload servers after action
    setTimeout(() => {
      loadServers();
    }, 1500);
    
  } catch (error) {
    executionResult.style.display = 'block';
    executionResult.innerHTML = `
      <div class="result-error">
        <h4>✗ Error</h4>
        <p>${escapeHtml(error.message)}</p>
      </div>
    `;
  }
}

function extractFormData(prefix) {
  const form = document.getElementById('execution-form');
  const data = {};
  const formData = new FormData(form);
  
  for (let [key, value] of formData.entries()) {
    if (key.startsWith(prefix + '[') && key.endsWith(']')) {
      const fieldName = key.slice(prefix.length + 1, -1);
      data[fieldName] = value;
    }
  }
  
  return data;
}

function extractPromptArgs() {
  const form = document.getElementById('execution-form');
  const data = {};
  const formData = new FormData(form);
  const prompt = serversData.servers[currentServerIndex].capabilities?.prompts?.find(
    p => p.name === document.getElementById('prompt-select').value
  );
  
  if (prompt?.arguments) {
    prompt.arguments.forEach(arg => {
      const value = formData.get(arg.name);
      if (value) data[arg.name] = value;
    });
  }
  
  return data;
}

function closeExecutionModal() {
  const executionModal = document.getElementById('execution-modal');
  executionModal.style.display = 'none';
  document.body.style.overflow = 'auto';
  currentAction = null;
  currentServerIndex = null;
}

function renderDetails(server) {
  let html = '';
  
  // Tools
  if (server.capabilities?.tools?.length > 0) {
    html += '<div class="details-section"><h4>Tools</h4>';
    server.capabilities.tools.forEach((tool, idx) => {
      const toolId = `tool-${idx}`;
      html += `
        <div class="tool-item">
          <div class="item-name">${escapeHtml(tool.name)}</div>
          <div class="item-description">${escapeHtml(tool.description || 'No description')}</div>
          <button class="execute-btn" onclick="toggleToolForm('${escapeHtml(server.name)}', ${idx})">Execute</button>
          <div id="${toolId}-form" class="execution-form" style="display: none;">
            <div id="${toolId}-inputs"></div>
            <button class="btn-execute" onclick="executeTool('${escapeHtml(server.name)}', ${idx})">Run Tool</button>
          </div>
          <div id="${toolId}-result" class="execution-result" style="display: none;"></div>
        </div>
      `;
    });
    html += '</div>';
  }
  
  // Resources
  if (server.capabilities?.resources?.length > 0) {
    html += '<div class="details-section"><h4>Resources</h4>';
    server.capabilities.resources.forEach((resource, idx) => {
      const resourceId = `resource-${idx}`;
      html += `
        <div class="resource-item">
          <div class="item-name">${escapeHtml(resource.name)}</div>
          <div class="item-description">${escapeHtml(resource.description || resource.uri || 'No description')}</div>
          <div class="item-uri">URI: <code>${escapeHtml(resource.uri)}</code></div>
          <button class="execute-btn" onclick="executeResource('${escapeHtml(server.name)}', '${escapeHtml(resource.uri)}')">Retrieve</button>
          <div id="${resourceId}-result" class="execution-result" style="display: none;"></div>
        </div>
      `;
    });
    html += '</div>';
  }
  
  // Prompts
  if (server.capabilities?.prompts?.length > 0) {
    html += '<div class="details-section"><h4>Prompts</h4>';
    server.capabilities.prompts.forEach((prompt, idx) => {
      const promptId = `prompt-${idx}`;
      html += `
        <div class="prompt-item">
          <div class="item-name">${escapeHtml(prompt.name)}</div>
          <div class="item-description">${escapeHtml(prompt.description || 'No description')}</div>
          <button class="execute-btn" onclick="togglePromptForm('${escapeHtml(server.name)}', ${idx})">Execute</button>
          <div id="${promptId}-form" class="execution-form" style="display: none;">
            <div id="${promptId}-inputs"></div>
            <button class="btn-execute" onclick="executePrompt('${escapeHtml(server.name)}', ${idx})">Run Prompt</button>
          </div>
          <div id="${promptId}-result" class="execution-result" style="display: none;"></div>
        </div>
      `;
    });
    html += '</div>';
  }
  
  // Error info
  if (server.error) {
    html += `
      <div class="details-section">
        <h4 style="color: #ff4444;">⚠️ Error</h4>
        <div style="color: var(--spotify-light-gray); padding: 0.75rem; background: var(--spotify-dark-gray); border-radius: 6px;">
          ${escapeHtml(server.error)}
        </div>
      </div>
    `;
  }
  
  return html || '<p style="color: var(--spotify-gray);">No additional details available</p>';
}

function formatUptime(seconds) {
  if (!seconds) return 'N/A';
  
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${secs}s`;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
}

function updateTimestamp(timestamp) {
  const elem = document.getElementById('last-update');
  if (timestamp) {
    const date = new Date(timestamp);
    elem.textContent = date.toLocaleString();
  } else {
    elem.textContent = new Date().toLocaleString();
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}


// Inline execution functions for tools, resources, and prompts
function toggleToolForm(serverName, toolIdx) {
  const server = serversData.servers.find(s => s.name === serverName);
  const tool = server.capabilities?.tools?.[toolIdx];
  const formDiv = document.getElementById(`tool-${toolIdx}-form`);
  const inputsDiv = document.getElementById(`tool-${toolIdx}-inputs`);
  
  if (formDiv.style.display === 'none') {
    // Show form
    if (tool?.inputSchema?.properties) {
      inputsDiv.innerHTML = buildFormFromSchema(tool.inputSchema, `tool-${toolIdx}-arg`);
    } else {
      inputsDiv.innerHTML = '<p style="color: var(--spotify-light-gray);">No parameters required</p>';
    }
    formDiv.style.display = 'block';
  } else {
    // Hide form
    formDiv.style.display = 'none';
  }
}

function togglePromptForm(serverName, promptIdx) {
  const server = serversData.servers.find(s => s.name === serverName);
  const prompt = server.capabilities?.prompts?.[promptIdx];
  const formDiv = document.getElementById(`prompt-${promptIdx}-form`);
  const inputsDiv = document.getElementById(`prompt-${promptIdx}-inputs`);
  
  if (formDiv.style.display === 'none') {
    // Show form
    if (prompt?.arguments?.length > 0) {
      inputsDiv.innerHTML = prompt.arguments.map(arg => `
        <div class="form-group">
          <label for="prompt-${promptIdx}-arg-${escapeHtml(arg.name)}">${escapeHtml(arg.name)}${arg.required ? ' *' : ''}:</label>
          <input type="text" id="prompt-${promptIdx}-arg-${escapeHtml(arg.name)}" name="${escapeHtml(arg.name)}" ${arg.required ? 'required' : ''} placeholder="${escapeHtml(arg.description || '')}">
        </div>
      `).join('');
    } else {
      inputsDiv.innerHTML = '<p style="color: var(--spotify-light-gray);">No parameters required</p>';
    }
    formDiv.style.display = 'block';
  } else {
    // Hide form
    formDiv.style.display = 'none';
  }
}

async function executeTool(serverName, toolIdx) {
  const server = serversData.servers.find(s => s.name === serverName);
  const tool = server.capabilities?.tools?.[toolIdx];
  const resultDiv = document.getElementById(`tool-${toolIdx}-result`);
  
  try {
    // Extract arguments from form using the same naming convention as buildFormFromSchema
    const arguments = {};
    if (tool?.inputSchema?.properties) {
      Object.keys(tool.inputSchema.properties).forEach(key => {
        // buildFormFromSchema creates names like "tool-0-arg[key]"
        const fieldName = `tool-${toolIdx}-arg[${key}]`;
        const input = document.querySelector(`input[name="${fieldName}"]`);
        if (input) {
          arguments[key] = input.value;
        }
      });
    }
    
    const payload = {
      server_name: serverName,
      tool: tool.name,
      arguments: arguments,
      request_options: {}
    };
    
    const response = await fetch('/api/servers/tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    
    // Display result
    recordExecution(serverName, 'tool', true);
    resultDiv.style.display = 'block';
    const resultContent = data.result?.content?.[0]?.text || JSON.stringify(data, null, 2);
    resultDiv.innerHTML = `
      <div class="result-success">
        <h5>✓ Result</h5>
        <pre>${escapeHtml(resultContent)}</pre>
      </div>
    `;
  } catch (error) {
    resultDiv.style.display = 'block';
    resultDiv.innerHTML = `
      <div class="result-error">
        <h5>✗ Error</h5>
        <p>${escapeHtml(error.message)}</p>
      </div>
    `;
  }
}

async function executeResource(serverName, resourceUri) {
  const server = serversData.servers.find(s => s.name === serverName);
  const resourceIdx = server.capabilities?.resources?.findIndex(r => r.uri === resourceUri);
  const resultDiv = document.getElementById(`resource-${resourceIdx}-result`);
  
  try {
    const payload = {
      server_name: serverName,
      uri: resourceUri,
      request_options: {}
    };
    
    const response = await fetch('/api/servers/resources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    
    // Display result
    recordExecution(serverName, 'resource', true);
    resultDiv.style.display = 'block';
    const content = data.result?.contents?.[0];
    let resultContent = '';
    
    if (content?.mimeType?.includes('text')) {
      resultContent = content.text;
    } else {
      resultContent = JSON.stringify(data, null, 2);
    }
    
    resultDiv.innerHTML = `
      <div class="result-success">
        <h5>✓ Resource Content</h5>
        <pre>${escapeHtml(resultContent)}</pre>
      </div>
    `;
  } catch (error) {
    recordExecution(serverName, 'resource', false);
    resultDiv.style.display = 'block';
    resultDiv.innerHTML = `
      <div class="result-error">
        <h5>✗ Error</h5>
        <p>${escapeHtml(error.message)}</p>
      </div>
    `;
  }
}

async function executePrompt(serverName, promptIdx) {
  const server = serversData.servers.find(s => s.name === serverName);
  const prompt = server.capabilities?.prompts?.[promptIdx];
  const resultDiv = document.getElementById(`prompt-${promptIdx}-result`);
  
  try {
    // Extract arguments from form
    const arguments = {};
    if (prompt?.arguments?.length > 0) {
      prompt.arguments.forEach(arg => {
        const input = document.querySelector(`input[name="${escapeHtml(arg.name)}"]`);
        if (input) arguments[arg.name] = input.value;
      });
    }
    
    const payload = {
      server_name: serverName,
      prompt: prompt.name,
      arguments: arguments,
      request_options: {}
    };
    
    const response = await fetch('/api/servers/prompts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    
    // Display result
    recordExecution(serverName, 'prompt', true);
    resultDiv.style.display = 'block';
    const messages = data.result?.messages || [];
    const resultContent = messages.map(m => m.content?.text || JSON.stringify(m)).join('\n\n');
    
    resultDiv.innerHTML = `
      <div class="result-success">
        <h5>✓ Prompt Result</h5>
        <pre>${escapeHtml(resultContent)}</pre>
      </div>
    `;
  } catch (error) {
    recordExecution(serverName, 'prompt', false);
    resultDiv.style.display = 'block';
    resultDiv.innerHTML = `
      <div class="result-error">
        <h5>✗ Error</h5>
        <p>${escapeHtml(error.message)}</p>
      </div>
    `;
  }
}

// ============ PHASE 3: COMPACT HEADER STATS ============

function updateHeaderStats() {
  const statsSpan = document.getElementById('header-stats');
  if (!serversData || !serversData.servers) return;
  
  const servers = serversData.servers;
  const connectedServers = servers.filter(s => s.status === 'connected').length;
  
  let totalTools = 0;
  let totalResources = 0;
  let totalPrompts = 0;
  
  servers.forEach(server => {
    totalTools += server.capabilities?.tools?.length || 0;
    totalResources += server.capabilities?.resources?.length || 0;
    totalPrompts += server.capabilities?.prompts?.length || 0;
  });
  
  statsSpan.innerHTML = `
    <span class="stat-badge">${connectedServers}/${servers.length} servers</span>
    <span class="stat-badge">${totalTools} tools</span>
    <span class="stat-badge">${totalResources} resources</span>
    <span class="stat-badge">${totalPrompts} prompts</span>
  `;
}
