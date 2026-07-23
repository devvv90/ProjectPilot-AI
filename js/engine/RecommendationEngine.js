/**
 * RecommendationEngine
 * Sits between ChatManager and AIService. Turns raw AI JSON into
 * project objects the rest of the app can use (adds stable ids),
 * and builds the context summary sent for detail lookups.
 * Depends only on the AIService abstraction, not a concrete provider.
 */
export class RecommendationEngine {
    constructor(aiService) {
      this.aiService = aiService;
    }
  
    async getNextResponse(chat, forceMore = false) {
      const previousTitles = chat.recommendations.map(p => p.name);
      const result = await this.aiService.generateChatResponse(chat.messages, previousTitles, forceMore);
  
      if (result.type === 'recommendations') {
        result.projects = result.projects.map(p => ({
          id: 'proj_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
          ...p,
        }));
      }
      return result;
    }
  
    async getProjectDetails(project, chat) {
      if (project._details) return project._details;
      const contextSummary = this._summarizeUserContext(chat);
      return this.aiService.generateProjectDetails(project, contextSummary);
    }
  
    _summarizeUserContext(chat) {
      const userMsgs = (chat?.messages || [])
        .filter(m => m.role === 'user')
        .map(m => m.text)
        .join(' | ');
      return userMsgs || 'General developer.';
    }
  }