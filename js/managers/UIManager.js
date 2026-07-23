/**
 * UIManager
 * Owns every DOM reference and render method. Contains no business
 * logic — it renders whatever it's given, and reports user actions
 * back to App via the callbacks passed into the constructor.
 */
export class UIManager {
    constructor(callbacks) {
      this.cb = callbacks; // { onSend, onNewChat, onSelectChat, onDeleteChat, onRenameChat,
                            //   onGenerateMore, onToggleSaveProject, onRemoveSavedProject,
                            //   onViewDetails, onStartRecommending, onViewSavedFromLanding }
      this.renameTargetId = null;
    }
  
    init() {
      this.landingView = document.getElementById('landingView');
      this.appView = document.getElementById('appView');
  
      this.sidebar = document.getElementById('sidebar');
      this.chatListEl = document.getElementById('chatList');
      this.savedListEl = document.getElementById('savedList');
      this.savedSection = document.getElementById('savedSection');
      this.messagesEl = document.getElementById('messages');
      this.emptyStateEl = document.getElementById('emptyState');
      this.chatTitleDisplay = document.getElementById('chatTitleDisplay');
      this.chatWindow = document.getElementById('chatWindow');
  
      this.composerForm = document.getElementById('composerForm');
      this.composerInput = document.getElementById('composerInput');
      this.sendBtn = document.getElementById('sendBtn');
  
      this.modalOverlay = document.getElementById('modalOverlay');
      this.modalBody = document.getElementById('modalBody');
      this.renameOverlay = document.getElementById('renameOverlay');
      this.renameInput = document.getElementById('renameInput');
  
      this._bindStaticEvents();
    }
  
    _bindStaticEvents() {
      document.getElementById('startRecommendingBtn').addEventListener('click', () => this.cb.onStartRecommending());
      document.getElementById('navStartBtn').addEventListener('click', () => this.cb.onStartRecommending());
      document.getElementById('viewSavedBtn').addEventListener('click', () => this.cb.onViewSavedFromLanding());
      document.getElementById('backToLandingBtn').addEventListener('click', () => this.showLanding());
  
      document.getElementById('newChatBtn').addEventListener('click', () => this.cb.onNewChat());
  
      this.composerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = this.composerInput.value.trim();
        if (!text) return;
        this.composerInput.value = '';
        this._autoGrow();
        this.cb.onSend(text);
      });
      this.composerInput.addEventListener('input', () => this._autoGrow());
      this.composerInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          this.composerForm.requestSubmit();
        }
      });
  
      document.querySelectorAll('.suggestion-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          this.composerInput.value = chip.dataset.text;
          this.composerForm.requestSubmit();
        });
      });
  
      document.getElementById('modalCloseBtn').addEventListener('click', () => this.closeModal());
      this.modalOverlay.addEventListener('click', (e) => { if (e.target === this.modalOverlay) this.closeModal(); });
  
      document.getElementById('renameCancelBtn').addEventListener('click', () => this._closeRenameModal());
      document.getElementById('renameSaveBtn').addEventListener('click', () => this._confirmRename());
  
      document.getElementById('openSidebarBtn')?.addEventListener('click', () => this.sidebar.classList.add('open'));
    }
  
    _autoGrow() {
      this.composerInput.style.height = 'auto';
      this.composerInput.style.height = Math.min(this.composerInput.scrollHeight, 160) + 'px';
    }
  
    // ---------- View switching ----------
    showLanding() {
      this.landingView.style.display = '';
      this.appView.style.display = 'none';
    }
    showApp() {
      this.landingView.style.display = 'none';
      this.appView.style.display = 'flex';
    }
    scrollToSavedSection() {
      this.savedSection.scrollIntoView({ behavior: 'smooth' });
    }
  
    // ---------- Sidebar ----------
    renderSidebar(chats, currentChatId, savedProjects) {
      this.chatListEl.innerHTML = '';
      chats.slice().sort((a, b) => b.updatedAt - a.updatedAt).forEach(chat => {
        const item = document.createElement('div');
        item.className = 'chat-item' + (chat.id === currentChatId ? ' active' : '');
        item.innerHTML = `
          <span class="chat-item-title">${this._esc(chat.title)}</span>
          <span class="chat-item-actions">
            <button data-action="rename" title="Rename">✎</button>
            <button data-action="delete" title="Delete">🗑</button>
          </span>`;
        item.addEventListener('click', (e) => {
          if (e.target.closest('[data-action]')) return;
          this.cb.onSelectChat(chat.id);
        });
        item.querySelector('[data-action="rename"]').addEventListener('click', () => this._openRenameModal(chat));
        item.querySelector('[data-action="delete"]').addEventListener('click', () => this.cb.onDeleteChat(chat.id));
        this.chatListEl.appendChild(item);
      });
  
      this.renderSavedProjects(savedProjects);
    }
  
    renderSavedProjects(savedProjects) {
      this.savedListEl.innerHTML = '';
      if (!savedProjects || savedProjects.length === 0) {
        this.savedListEl.innerHTML = `<div style="color:var(--text-secondary);font-size:0.82rem;">No saved projects yet.</div>`;
        return;
      }
      savedProjects.forEach(project => {
        const item = document.createElement('div');
        item.className = 'saved-item';
        item.innerHTML = `
          <span class="saved-item-title" title="${this._esc(project.name)}">${this._esc(project.name)}</span>
          <span class="saved-item-actions">
            <button data-action="view" class="action-view">View</button>
            <button data-action="remove" class="action-remove">Remove</button>
          </span>`;
        item.querySelector('[data-action="view"]').addEventListener('click', () => this.cb.onViewDetails(project));
        item.querySelector('[data-action="remove"]').addEventListener('click', () => this.cb.onRemoveSavedProject(project.id));
        this.savedListEl.appendChild(item);
      });
    }
  
    // ---------- Rename modal ----------
    _openRenameModal(chat) {
      this.renameTargetId = chat.id;
      this.renameInput.value = chat.title;
      this.renameOverlay.classList.add('open');
      this.renameInput.focus();
    }
    _closeRenameModal() {
      this.renameOverlay.classList.remove('open');
      this.renameTargetId = null;
    }
    _confirmRename() {
      const newTitle = this.renameInput.value.trim();
      if (newTitle && this.renameTargetId) this.cb.onRenameChat(this.renameTargetId, newTitle);
      this._closeRenameModal();
    }
  
    // ---------- Chat window ----------
    setChatTitle(title) {
      this.chatTitleDisplay.textContent = title;
    }
  
    showEmptyState() {
      this.messagesEl.innerHTML = '';
      this.emptyStateEl.style.display = 'flex';
    }
  
    renderMessages(chat) {
      this.messagesEl.innerHTML = '';
      if (!chat || chat.messages.length === 0) {
        this.emptyStateEl.style.display = 'flex';
        return;
      }
      this.emptyStateEl.style.display = 'none';
  
      chat.messages.forEach(msg => {
        if (msg.role === 'user') {
          this._appendBubble('user', msg.text);
        } else {
          this._appendBubble('assistant', msg.text);
          if (msg.type === 'recommendations' && msg.projects) {
            this._appendProjectGrid(msg.projects);
          }
        }
      });
      this._scrollToBottom();
    }
  
    _appendBubble(role, text) {
      const wrap = document.createElement('div');
      wrap.className = `msg ${role}`;
      wrap.innerHTML = `<div class="msg-bubble">${this._esc(text)}</div>`;
      this.messagesEl.appendChild(wrap);
    }
  
    appendTypingIndicator() {
      const id = 'typing_' + Date.now();
      const wrap = document.createElement('div');
      wrap.id = id;
      wrap.className = 'msg assistant';
      wrap.innerHTML = `<div class="msg-bubble"><div class="typing-dots"><span></span><span></span><span></span></div></div>`;
      this.messagesEl.appendChild(wrap);
      this._scrollToBottom();
      return id;
    }
    removeTypingIndicator(id) {
      document.getElementById(id)?.remove();
    }
  
    renderError(message) {
      const wrap = document.createElement('div');
      wrap.className = 'msg assistant';
      wrap.innerHTML = `<div class="msg-bubble">⚠️ ${this._esc(message)}</div>`;
      this.messagesEl.appendChild(wrap);
      this._scrollToBottom();
    }
  
    _appendProjectGrid(projects) {
      const grid = document.createElement('div');
      grid.className = 'project-grid';
  
      projects.forEach(project => {
        const isSaved = this.cb.isProjectSaved(project.id);
        const card = document.createElement('div');
        card.className = 'project-card';
        card.innerHTML = `
          <span class="badge">${this._esc(project.difficulty || 'Intermediate')}</span>
          <h3>${this._esc(project.name)}</h3>
          <div class="stack">${(project.techStack || []).map(t => this._esc(t)).join(' · ')}</div>
          <div class="overview">${this._esc(project.overview || '')}</div>
          <div class="project-card-actions">
            <button class="btn-primary" data-action="details">View Details</button>
            <button class="btn-secondary ${isSaved ? 'saved' : ''}" data-action="save">${isSaved ? '✓ Saved' : 'Save Project'}</button>
          </div>`;
        card.querySelector('[data-action="details"]').addEventListener('click', () => this.cb.onViewDetails(project));
        card.querySelector('[data-action="save"]').addEventListener('click', (e) => {
          this.cb.onToggleSaveProject(project);
          const nowSaved = this.cb.isProjectSaved(project.id);
          e.currentTarget.classList.toggle('saved', nowSaved);
          e.currentTarget.textContent = nowSaved ? '✓ Saved' : 'Save Project';
        });
        grid.appendChild(card);
      });
      this.messagesEl.appendChild(grid);
  
      const moreWrap = document.createElement('div');
      moreWrap.className = 'generate-more-wrap';
      moreWrap.innerHTML = `<button class="btn-secondary">Generate More Projects</button>`;
      moreWrap.querySelector('button').addEventListener('click', (e) => {
        e.target.disabled = true;
        e.target.textContent = 'Generating…';
        this.cb.onGenerateMore();
      });
      this.messagesEl.appendChild(moreWrap);
    }
  
    _scrollToBottom() {
      this.chatWindow.scrollTop = this.chatWindow.scrollHeight;
    }
  
    // ---------- Project details modal ----------
    openModalLoading(projectName) {
      this.modalOverlay.classList.add('open');
      this.modalBody.innerHTML = `<h2>${this._esc(projectName)}</h2><div class="spinner" style="margin-top:20px;"></div>`;
    }
  
    renderModalDetails(project, details) {
      this.modalBody.innerHTML = `
        <span class="badge">${this._esc(project.difficulty || '')}</span>
        <h2 style="margin-top:8px;">${this._esc(project.name)}</h2>
        <div class="modal-section"><h4>Overview</h4><p>${this._esc(details.overview)}</p></div>
        <div class="modal-section"><h4>Problem Statement</h4><p>${this._esc(details.problemStatement)}</p></div>
        <div class="modal-section"><h4>How It Works</h4><p>${this._esc(details.howItWorks)}</p></div>
        <div class="modal-section"><h4>User Input</h4><p>${this._esc(details.userInput)}</p></div>
        <div class="modal-section"><h4>Expected Output</h4><p>${this._esc(details.expectedOutput)}</p></div>
        <div class="modal-section"><h4>Main Features</h4><ul>${(details.mainFeatures || []).map(f => `<li>${this._esc(f)}</li>`).join('')}</ul></div>
        <div class="modal-section"><h4>Technology Stack</h4><p>${(details.techStack || []).map(t => this._esc(t)).join(' · ')}</p></div>
        <div class="modal-section"><h4>Resume Value</h4><p>${this._esc(details.resumeValue)}</p></div>
        <div class="modal-section"><h4>Future Improvements</h4><ul>${(details.futureImprovements || []).map(f => `<li>${this._esc(f)}</li>`).join('')}</ul></div>`;
    }
  
    renderModalError(projectName, message) {
      this.modalBody.innerHTML = `<h2>${this._esc(projectName)}</h2><p style="color:var(--text-secondary);margin-top:16px;">Couldn't load details: ${this._esc(message)}</p>`;
    }
  
    closeModal() {
      this.modalOverlay.classList.remove('open');
    }
  
    // ---------- utils ----------
    _esc(str) {
      if (typeof str !== 'string') return str;
      return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
  }