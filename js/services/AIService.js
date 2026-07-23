/**
 * AIService (abstract base class)
 * Defines the contract every AI provider must fulfil.
 * RecommendationEngine depends only on this contract, never on a
 * concrete provider — that's what lets GroqService be swapped out later.
 */
export class AIService {
    constructor() {
      if (new.target === AIService) {
        throw new Error('AIService is abstract and cannot be instantiated directly.');
      }
    }
  
    /**
     * @param {Array<{role: 'user'|'assistant', text: string}>} history
     * @param {string[]} previousProjectTitles
     * @param {boolean} forceMore
     * @returns {Promise<object>} parsed JSON response ({type: 'question'|'recommendations', ...})
     */
    async generateChatResponse(history, previousProjectTitles, forceMore) {
      throw new Error('generateChatResponse() must be implemented by subclass');
    }
  
    /**
     * @param {object} project
     * @param {string} userContextSummary
     * @returns {Promise<object>} detailed project breakdown
     */
    async generateProjectDetails(project, userContextSummary) {
      throw new Error('generateProjectDetails() must be implemented by subclass');
    }
  }