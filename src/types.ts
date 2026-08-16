export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  page_link?: string | null;
  video_url?: string | null;
  problem_solving_info?: string | null;
}

export interface LinkRegistryItem {
  name: string;
  url: string;
  desc: string;
}

export interface TestScenario {
  id: string;
  title: { en: string; ar: string };
  category: 'deescalation' | 'no_recommendation' | 'specials' | 'upsells' | 'arabic';
  prompt: { en: string; ar: string };
  badgeText: string;
  description: string;
}