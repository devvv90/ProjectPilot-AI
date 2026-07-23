import { GroqService } from './services/GroqService.js';
import { StorageManager } from './managers/StorageManager.js';
import { ChatManager } from './managers/ChatManager.js';
import { UIManager } from './managers/UIManager.js';
import { RecommendationEngine } from './engine/RecommendationEngine.js';

/**
 * App
 * Top-level orchestrator. The only class that knows about every other
 * class. Wires UIManager's callbacks to ChatManager/RecommendationEngine
 * and feeds results back into UIManager. No other class does this.
 */
class App {
  constructor() {
    this.storage = new StorageManager();
    this.aiService = new GroqService({
      apiKey: 'YOUR_GROQ_API_KEY', // <-- replace with your key
      model: 'llama-3.3-70b-versatile',
    });
    this.engine = new RecommendationEngine(this.aiService);
    this.chatManager = new ChatManager(this.storage);
    this.isGenerating = false;

    this.ui = new UIManager({
      onStartRecommending: () => this._enterApp(),
      onViewSavedFromLanding: () => this._enterApp(true),
      onNewChat: () => this._handleNewChat(),
      onSelectChat: (id) => this._handleSelectChat(id),
      onDeleteChat: (id) => this._handleDeleteChat(id),
      onRenameChat: (id, title) => this._handleRenameChat(id, title),
      onSend: (text) => this._handleSend(text),
      onGenerateMore: () => this._handleGenerateMore(),
      onToggleSaveProject: (project) => this._handleToggleSave(project),
      onRemoveSavedProject: (id) => this._handleRemoveSaved(id),
      onViewDetails: (project) => this._handleViewDetails(project),
      isProjectSaved: (id) => this.storage.isProjectSaved(id),
    });
  }

  init() {
    this.ui.init();
    this.ui.showLanding();
  }

  _enterApp(scrollToSaved = false) {
    this.ui.showApp();
    this._refreshSidebar();

    const chats = this.chatManager.getAllChats();
    if (chats.length > 0) {
      this._handleSelectChat(chats[0].id);
    } else {
      this.ui.setChatTitle('New Chat');
      this.ui.showEmptyState();
    }

    if (scrollToSaved) this.ui.scrollToSavedSection();
  }

  _refreshSidebar() {
    this.ui.renderSidebar(
      this.chatManager.getAllChats(),
      this.chatManager.currentChatId,
      this.storage.getSavedProjects()
    );
  }

  _handleNewChat() {
    this.chatManager.createNewChat('New Chat');
    this.ui.setChatTitle('New Chat');
    this.ui.showEmptyState();
    this._refreshSidebar();
  }

  _handleSelectChat(chatId) {
    const chat = this.chatManager.selectChat(chatId);
    if (!chat) return;
    this.ui.setChatTitle(chat.title);
    this.ui.renderMessages(chat);
    this._refreshSidebar();
  }

  _handleDeleteChat(chatId) {
    if (!confirm('Delete this chat? This cannot be undone.')) return;
    const wasCurrent = this.chatManager.currentChatId === chatId;
    this.chatManager.deleteChat(chatId);

    if (wasCurrent) {
      const remaining = this.chatManager.getAllChats();
      remaining.length ? this._handleSelectChat(remaining[0].id) : (this.ui.setChatTitle('New Chat'), this.ui.showEmptyState());
    }
    this._refreshSidebar();
  }

  _handleRenameChat(chatId, newTitle) {
    this.chatManager.renameChat(chatId, newTitle);
    if (this.chatManager.currentChatId === chatId) this.ui.setChatTitle(newTitle);
    this._refreshSidebar();
  }

  async _handleSend(text) {
    if (this.isGenerating) return;
    const chat = this.chatManager.ensureChatForMessage(text);
    this.chatManager.addUserMessage(chat.id, text);

    this.ui.setChatTitle(this.chatManager.getCurrentChat().title);
    this.ui.renderMessages(this.chatManager.getCurrentChat());
    this._refreshSidebar();

    await this._requestAIResponse(false);
  }

  _handleGenerateMore() {
    this._requestAIResponse(true);
  }

  async _requestAIResponse(forceMore) {
    this.isGenerating = true;
    const chatId = this.chatManager.currentChatId;
    const typingId = this.ui.appendTypingIndicator();

    try {
      const chat = this.chatManager.getCurrentChat();
      const result = await this.engine.getNextResponse(chat, forceMore);

      this.ui.removeTypingIndicator(typingId);
      this.chatManager.addAssistantMessage(chatId, result);

      this.ui.renderMessages(this.chatManager.getCurrentChat());
      this._refreshSidebar();
    } catch (err) {
      this.ui.removeTypingIndicator(typingId);
      this.ui.renderError(`Something went wrong talking to the AI: ${err.message}`);
      console.error(err);
    } finally {
      this.isGenerating = false;
    }
  }

  _handleToggleSave(project) {
    if (this.storage.isProjectSaved(project.id)) {
      this.storage.removeSavedProject(project.id);
    } else {
      this.storage.saveProject(project);
    }
    this._refreshSidebar();
  }

  _handleRemoveSaved(projectId) {
    this.storage.removeSavedProject(projectId);
    this._refreshSidebar();
  }

  async _handleViewDetails(project) {
    this.ui.openModalLoading(project.name);
    try {
      const chat = this.chatManager.getCurrentChat();
      const details = await this.engine.getProjectDetails(project, chat);
      this.storage.cacheProjectDetails(project.id, details);
      this.ui.renderModalDetails(project, details);
    } catch (err) {
      this.ui.renderModalError(project.name, err.message);
    }
  }
}

new App().init();