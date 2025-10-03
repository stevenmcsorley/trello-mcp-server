// Trello TypeScript type definitions

export interface TrelloConfig {
  apiKey: string;
  apiToken: string;
  baseUrl: string;
}

export interface TrelloBoard {
  id: string;
  name: string;
  desc?: string;
  url: string;
  closed: boolean;
  prefs?: {
    background?: string;
    backgroundColor?: string;
  };
}

export interface TrelloList {
  id: string;
  name: string;
  closed: boolean;
  idBoard: string;
  pos: number;
}

export interface TrelloLabel {
  id: string;
  idBoard: string;
  name: string;
  color: string;
}

export interface TrelloMember {
  id: string;
  username: string;
  fullName: string;
  avatarUrl?: string;
}

export interface TrelloCard {
  id: string;
  name: string;
  desc: string;
  idList: string;
  idBoard: string;
  url: string;
  closed: boolean;
  due?: string | null;
  dueComplete?: boolean;
  labels: TrelloLabel[];
  idMembers: string[];
  pos: number;
}

export interface TrelloChecklist {
  id: string;
  name: string;
  idCard: string;
  checkItems: TrelloCheckItem[];
}

export interface TrelloCheckItem {
  id: string;
  name: string;
  state: 'complete' | 'incomplete';
  pos: number;
}

export interface CreateCardParams {
  name: string;
  desc?: string;
  listId: string;
  boardId?: string;
  due?: string;
  labels?: string[];
  members?: string[];
  pos?: string | number;
}

export interface UpdateCardParams {
  cardId: string;
  name?: string;
  desc?: string;
  idList?: string;
  due?: string;
  dueComplete?: boolean;
  closed?: boolean;
  pos?: string | number;
}

export interface MoveCardParams {
  cardId: string;
  toListId?: string;
  toListName?: string;
  boardId?: string;
}

export interface ProgressReport {
  boardId: string;
  boardName: string;
  total: number;
  counts: Record<string, number>;
  doneCount: number;
  percentComplete: number;
}

export interface TrelloComment {
  id: string;
  data: {
    text: string;
    card?: {
      id: string;
      name: string;
    };
  };
  date: string;
  idMemberCreator: string;
  memberCreator?: TrelloMember;
  type: string;
}

export interface TrelloAttachment {
  id: string;
  name: string;
  url: string;
  bytes?: number;
  date: string;
  idMember: string;
  mimeType?: string;
  previews?: any[];
}
