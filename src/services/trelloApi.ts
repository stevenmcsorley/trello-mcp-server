import axios, { AxiosInstance } from 'axios';
import type {
  TrelloConfig,
  TrelloBoard,
  TrelloList,
  TrelloCard,
  TrelloMember,
  TrelloLabel,
  TrelloChecklist,
  TrelloCheckItem,
  TrelloComment,
  TrelloAttachment,
  CreateCardParams,
  UpdateCardParams,
  MoveCardParams,
  ProgressReport
} from '../types/trello.js';

export class TrelloApiService {
  private client: AxiosInstance;
  private config: TrelloConfig;

  constructor(config: TrelloConfig) {
    this.config = config;
    this.client = axios.create({
      baseURL: config.baseUrl || 'https://api.trello.com/1',
      timeout: 15000,
      params: {
        key: config.apiKey,
        token: config.apiToken
      }
    });
  }

  // Configuration management
  getConfig(): TrelloConfig {
    return { ...this.config };
  }

  updateConfig(updates: Partial<TrelloConfig>): void {
    this.config = { ...this.config, ...updates };
    this.client = axios.create({
      baseURL: this.config.baseUrl || 'https://api.trello.com/1',
      timeout: 15000,
      params: {
        key: this.config.apiKey,
        token: this.config.apiToken
      }
    });
  }

  // Health check
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.get('/members/me');
      return response.status === 200;
    } catch (error) {
      return false;
    }
  }

  // Board operations
  async listBoards(): Promise<TrelloBoard[]> {
    const response = await this.client.get<TrelloBoard[]>('/members/me/boards', {
      params: { fields: 'name,url,id,closed,desc,prefs' }
    });
    return response.data;
  }

  async getBoard(boardId: string): Promise<TrelloBoard> {
    const response = await this.client.get<TrelloBoard>(`/boards/${boardId}`, {
      params: { fields: 'name,url,id,closed,desc,prefs' }
    });
    return response.data;
  }

  async createBoard(name: string, desc?: string): Promise<TrelloBoard> {
    const response = await this.client.post<TrelloBoard>('/boards/', {
      name,
      desc: desc || '',
      defaultLists: false
    });
    return response.data;
  }

  // List operations
  async getBoardLists(boardId: string): Promise<TrelloList[]> {
    const response = await this.client.get<TrelloList[]>(`/boards/${boardId}/lists`, {
      params: { fields: 'name,id,closed,idBoard,pos' }
    });
    return response.data;
  }

  async createList(boardId: string, name: string, pos: string = 'bottom'): Promise<TrelloList> {
    const response = await this.client.post<TrelloList>(`/boards/${boardId}/lists`, {
      name,
      pos
    });
    return response.data;
  }

  async getList(listId: string): Promise<TrelloList> {
    const response = await this.client.get<TrelloList>(`/lists/${listId}`);
    return response.data;
  }

  // Card operations
  async getCardsOnBoard(boardId: string): Promise<TrelloCard[]> {
    const response = await this.client.get<TrelloCard[]>(`/boards/${boardId}/cards`, {
      params: { fields: 'name,id,idList,url,desc,due,dueComplete,labels,idMembers,closed,pos,idBoard' }
    });
    return response.data;
  }

  async getCardsOnList(listId: string): Promise<TrelloCard[]> {
    const response = await this.client.get<TrelloCard[]>(`/lists/${listId}/cards`, {
      params: { fields: 'name,id,idList,url,desc,due,dueComplete,labels,idMembers,closed,pos,idBoard' }
    });
    return response.data;
  }

  async getCard(cardId: string): Promise<TrelloCard> {
    const response = await this.client.get<TrelloCard>(`/cards/${cardId}`, {
      params: { fields: 'name,id,idList,url,desc,due,dueComplete,labels,idMembers,closed,pos,idBoard' }
    });
    return response.data;
  }

  async createCard(params: CreateCardParams): Promise<TrelloCard> {
    const requestParams: any = {
      name: params.name,
      idList: params.listId
    };

    if (params.desc) requestParams.desc = params.desc;
    if (params.due) requestParams.due = params.due;
    if (params.pos !== undefined) requestParams.pos = params.pos;
    if (params.labels && params.labels.length > 0) requestParams.idLabels = params.labels.join(',');
    if (params.members && params.members.length > 0) requestParams.idMembers = params.members.join(',');

    const response = await this.client.post<TrelloCard>('/cards', requestParams);
    return response.data;
  }

  async updateCard(params: UpdateCardParams): Promise<TrelloCard> {
    const updateData: any = {};

    if (params.name !== undefined) updateData.name = params.name;
    if (params.desc !== undefined) updateData.desc = params.desc;
    if (params.idList !== undefined) updateData.idList = params.idList;
    if (params.due !== undefined) updateData.due = params.due;
    if (params.dueComplete !== undefined) updateData.dueComplete = params.dueComplete;
    if (params.closed !== undefined) updateData.closed = params.closed;
    if (params.pos !== undefined) updateData.pos = params.pos;

    const response = await this.client.put<TrelloCard>(`/cards/${params.cardId}`, updateData);
    return response.data;
  }

  async moveCard(params: MoveCardParams): Promise<TrelloCard> {
    let targetListId = params.toListId;

    // If moving by list name, find the list
    if (params.toListName && params.boardId) {
      const lists = await this.getBoardLists(params.boardId);
      const targetList = lists.find(l => l.name.toLowerCase() === params.toListName!.toLowerCase());
      if (!targetList) {
        throw new Error(`List "${params.toListName}" not found on board`);
      }
      targetListId = targetList.id;
    } else if (params.toListName && !params.boardId) {
      // Need to get the card first to find its board
      const card = await this.getCard(params.cardId);
      const lists = await this.getBoardLists(card.idBoard);
      const targetList = lists.find(l => l.name.toLowerCase() === params.toListName!.toLowerCase());
      if (!targetList) {
        throw new Error(`List "${params.toListName}" not found`);
      }
      targetListId = targetList.id;
    }

    if (!targetListId) {
      throw new Error('Target list ID or name required');
    }

    return this.updateCard({ cardId: params.cardId, idList: targetListId });
  }

  async deleteCard(cardId: string): Promise<void> {
    await this.client.delete(`/cards/${cardId}`);
  }

  // Progress report
  async getProgressReport(boardId: string): Promise<ProgressReport> {
    const board = await this.getBoard(boardId);
    const lists = await this.getBoardLists(boardId);
    const cards = await this.getCardsOnBoard(boardId);

    const counts: Record<string, number> = {};
    for (const list of lists) {
      counts[list.name] = 0;
    }

    for (const card of cards) {
      if (!card.closed) {
        const list = lists.find(l => l.id === card.idList);
        if (list) {
          counts[list.name] = (counts[list.name] || 0) + 1;
        }
      }
    }

    const total = cards.filter(c => !c.closed).length;
    const doneCount = Object.entries(counts).reduce((acc, [name, count]) => {
      if (/done/i.test(name) || /complete/i.test(name)) {
        return acc + count;
      }
      return acc;
    }, 0);

    const percentComplete = total === 0 ? 0 : Math.round((doneCount / total) * 100);

    return {
      boardId: board.id,
      boardName: board.name,
      total,
      counts,
      doneCount,
      percentComplete
    };
  }

  // Member operations
  async getBoardMembers(boardId: string): Promise<TrelloMember[]> {
    const response = await this.client.get<TrelloMember[]>(`/boards/${boardId}/members`, {
      params: { fields: 'id,username,fullName,avatarUrl' }
    });
    return response.data;
  }

  async getCurrentMember(): Promise<TrelloMember> {
    const response = await this.client.get<TrelloMember>('/members/me', {
      params: { fields: 'id,username,fullName,avatarUrl' }
    });
    return response.data;
  }

  async addMemberToBoard(boardId: string, memberId: string): Promise<void> {
    await this.client.put(`/boards/${boardId}/members/${memberId}`);
  }

  async addMemberToCard(cardId: string, memberId: string): Promise<void> {
    await this.client.post(`/cards/${cardId}/idMembers`, { value: memberId });
  }

  async removeMemberFromCard(cardId: string, memberId: string): Promise<void> {
    await this.client.delete(`/cards/${cardId}/idMembers/${memberId}`);
  }

  // Label operations
  async getBoardLabels(boardId: string): Promise<TrelloLabel[]> {
    const response = await this.client.get<TrelloLabel[]>(`/boards/${boardId}/labels`);
    return response.data;
  }

  async createLabel(boardId: string, name: string, color: string): Promise<TrelloLabel> {
    const response = await this.client.post<TrelloLabel>(`/boards/${boardId}/labels`, {
      name,
      color
    });
    return response.data;
  }

  async updateLabel(labelId: string, name?: string, color?: string): Promise<TrelloLabel> {
    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (color !== undefined) updateData.color = color;

    const response = await this.client.put<TrelloLabel>(`/labels/${labelId}`, updateData);
    return response.data;
  }

  async deleteLabel(labelId: string): Promise<void> {
    await this.client.delete(`/labels/${labelId}`);
  }

  async addLabelToCard(cardId: string, labelId: string): Promise<void> {
    await this.client.post(`/cards/${cardId}/idLabels`, { value: labelId });
  }

  async removeLabelFromCard(cardId: string, labelId: string): Promise<void> {
    await this.client.delete(`/cards/${cardId}/idLabels/${labelId}`);
  }

  // Checklist operations
  async getCardChecklists(cardId: string): Promise<TrelloChecklist[]> {
    const response = await this.client.get<TrelloChecklist[]>(`/cards/${cardId}/checklists`);
    return response.data;
  }

  async createChecklist(cardId: string, name: string): Promise<TrelloChecklist> {
    const response = await this.client.post<TrelloChecklist>(`/cards/${cardId}/checklists`, {
      name
    });
    return response.data;
  }

  async deleteChecklist(checklistId: string): Promise<void> {
    await this.client.delete(`/checklists/${checklistId}`);
  }

  async createCheckItem(checklistId: string, name: string, checked: boolean = false): Promise<TrelloCheckItem> {
    const response = await this.client.post<TrelloCheckItem>(`/checklists/${checklistId}/checkItems`, {
      name,
      checked
    });
    return response.data;
  }

  async updateCheckItem(cardId: string, checkItemId: string, state: 'complete' | 'incomplete'): Promise<void> {
    await this.client.put(`/cards/${cardId}/checkItem/${checkItemId}`, { state });
  }

  async deleteCheckItem(checklistId: string, checkItemId: string): Promise<void> {
    await this.client.delete(`/checklists/${checklistId}/checkItems/${checkItemId}`);
  }

  // Comment operations
  async getCardComments(cardId: string): Promise<TrelloComment[]> {
    const response = await this.client.get<TrelloComment[]>(`/cards/${cardId}/actions`, {
      params: { filter: 'commentCard' }
    });
    return response.data;
  }

  async addCommentToCard(cardId: string, text: string): Promise<TrelloComment> {
    const response = await this.client.post<TrelloComment>(`/cards/${cardId}/actions/comments`, {
      text
    });
    return response.data;
  }

  async updateComment(cardId: string, commentId: string, text: string): Promise<TrelloComment> {
    const response = await this.client.put<TrelloComment>(`/cards/${cardId}/actions/${commentId}/comments`, {
      text
    });
    return response.data;
  }

  async deleteComment(cardId: string, commentId: string): Promise<void> {
    await this.client.delete(`/cards/${cardId}/actions/${commentId}/comments`);
  }

  // Attachment operations
  async getCardAttachments(cardId: string): Promise<TrelloAttachment[]> {
    const response = await this.client.get<TrelloAttachment[]>(`/cards/${cardId}/attachments`);
    return response.data;
  }

  async addUrlAttachment(cardId: string, url: string, name?: string): Promise<TrelloAttachment> {
    const response = await this.client.post<TrelloAttachment>(`/cards/${cardId}/attachments`, {
      url,
      name: name || url
    });
    return response.data;
  }

  async deleteAttachment(cardId: string, attachmentId: string): Promise<void> {
    await this.client.delete(`/cards/${cardId}/attachments/${attachmentId}`);
  }
}
