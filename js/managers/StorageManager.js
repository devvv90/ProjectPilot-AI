/**
 * StorageManager
 * The only class permitted to touch localStorage. Owns key names,
 * serialization, and all CRUD for chats and saved projects.
 */
export class StorageManager {
    constructor() {
      this.CHATS_KEY = 'pp_chats';
      this.SAVED_KEY = 'pp_saved_projects';
    }
  
    // ---------- Chats ----------
    getChats() {
      const raw = localStorage.getItem(this.CHATS_KEY);
      return raw ? JSON.parse(raw) : [];
    }
  
    _saveChats(chats) {
      localStorage.setItem(this.CHATS_KEY, JSON.stringify(chats));
    }
  
    createChat(title = 'New Chat') {
      const chats = this.getChats();
      const chat = {
        id: 'chat_' + Date.now(),
        title,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: [],
        recommendations: [],
      };
      chats.unshift(chat);
      this._saveChats(chats);
      return chat;
    }
  
    getChat(chatId) {
      return this.getChats().find(c => c.id === chatId) || null;
    }
  
    updateChat(chatId, patch) {
      const chats = this.getChats();
      const idx = chats.findIndex(c => c.id === chatId);
      if (idx === -1) return null;
      chats[idx] = { ...chats[idx], ...patch, updatedAt: Date.now() };
      this._saveChats(chats);
      return chats[idx];
    }
  
    deleteChat(chatId) {
      this._saveChats(this.getChats().filter(c => c.id !== chatId));
    }
  
    renameChat(chatId, newTitle) {
      return this.updateChat(chatId, { title: newTitle });
    }
  
    // ---------- Saved Projects ----------
    getSavedProjects() {
      const raw = localStorage.getItem(this.SAVED_KEY);
      return raw ? JSON.parse(raw) : [];
    }
  
    _saveSavedProjects(projects) {
      localStorage.setItem(this.SAVED_KEY, JSON.stringify(projects));
    }
  
    saveProject(project) {
      const saved = this.getSavedProjects();
      if (saved.some(p => p.id === project.id)) return saved;
      saved.unshift({ ...project, savedAt: Date.now() });
      this._saveSavedProjects(saved);
      return saved;
    }
  
    removeSavedProject(projectId) {
      const saved = this.getSavedProjects().filter(p => p.id !== projectId);
      this._saveSavedProjects(saved);
      return saved;
    }
  
    isProjectSaved(projectId) {
      return this.getSavedProjects().some(p => p.id === projectId);
    }
  
    /**
     * Persists fetched project details wherever that project appears —
     * inside chat messages, chat.recommendations, and the saved list —
     * so a detail lookup only ever happens once per project.
     */
    cacheProjectDetails(projectId, details) {
      const chats = this.getChats();
      let changed = false;
  
      const patched = chats.map(chat => {
        const recs = chat.recommendations.map(p =>
          p.id === projectId ? (changed = true, { ...p, _details: details }) : p
        );
        const messages = chat.messages.map(m => {
          if (!m.projects) return m;
          return { ...m, projects: m.projects.map(p => p.id === projectId ? { ...p, _details: details } : p) };
        });
        return { ...chat, recommendations: recs, messages };
      });
      if (changed) this._saveChats(patched);
  
      const saved = this.getSavedProjects().map(p =>
        p.id === projectId ? { ...p, _details: details } : p
      );
      this._saveSavedProjects(saved);
    }
  }