/**
 * ChatManager
 * Owns chat lifecycle and the "current chat" concept.
 * Delegates all persistence to StorageManager — never touches
 * localStorage directly, never touches the DOM.
 */
export class ChatManager {
    constructor(storageManager) {
      this.storage = storageManager;
      this.currentChatId = null;
    }
  
    getAllChats() {
      return this.storage.getChats();
    }
  
    getCurrentChat() {
      return this.currentChatId ? this.storage.getChat(this.currentChatId) : null;
    }
  
    createNewChat(title = 'New Chat') {
      const chat = this.storage.createChat(title);
      this.currentChatId = chat.id;
      return chat;
    }
  
    selectChat(chatId) {
      this.currentChatId = chatId;
      return this.storage.getChat(chatId);
    }
  
    ensureChatForMessage(firstMessageText) {
      if (this.currentChatId) {
        const existing = this.storage.getChat(this.currentChatId);
        if (existing) return existing;
      }
      return this.createNewChat(this.deriveTitleFromText(firstMessageText));
    }
  
    addUserMessage(chatId, text) {
      const chat = this.storage.getChat(chatId);
      chat.messages.push({ role: 'user', text });
      return this.storage.updateChat(chatId, { messages: chat.messages });
    }
  
    addAssistantMessage(chatId, aiResult) {
      const chat = this.storage.getChat(chatId);
      if (aiResult.type === 'question') {
        chat.messages.push({ role: 'assistant', text: aiResult.message, type: 'question' });
      } else if (aiResult.type === 'recommendations') {
        chat.messages.push({
          role: 'assistant',
          text: aiResult.message,
          type: 'recommendations',
          projects: aiResult.projects,
        });
        chat.recommendations = [...chat.recommendations, ...aiResult.projects];
      }
      return this.storage.updateChat(chatId, {
        messages: chat.messages,
        recommendations: chat.recommendations,
      });
    }
  
    renameChat(chatId, newTitle) {
      return this.storage.renameChat(chatId, newTitle);
    }
  
    deleteChat(chatId) {
      this.storage.deleteChat(chatId);
      if (this.currentChatId === chatId) this.currentChatId = null;
    }
  
    deriveTitleFromText(text) {
      const clean = text.replace(/\s+/g, ' ').trim();
      return clean.length > 40 ? clean.slice(0, 40) + '…' : clean;
    }
  }