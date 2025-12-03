import { UserProfile, LearningNode, Mistake, Worksheet, GradedSubmission, LLMConfig } from '../types';

const API_BASE = 'http://localhost:3001/api';
const LOCAL_PREFIX = 'fm_';

// Generic helper to handle dual-write (Local + API) and fallback read
const storageHelper = {
  save: async (key: string, data: any) => {
    // 1. Always save to LocalStorage (Instant & Offline support)
    try {
      localStorage.setItem(`${LOCAL_PREFIX}${key}`, JSON.stringify(data));
    } catch (e) {
      console.error(`LocalStorage write failed for ${key}`, e);
    }

    // 2. Try to sync with Backend (Best effort)
    try {
      await fetch(`${API_BASE}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, data })
      });
    } catch (error) {
      // Suppress network errors to prevent console spam if backend is offline
    }
  },

  loadAll: async () => {
    let backendData = null;
    
    // 1. Try Backend first
    try {
      const controller = new AbortController();
      // Short timeout (1s) to not block UI startup too long if server is down
      const timeoutId = setTimeout(() => controller.abort(), 1000);
      
      const res = await fetch(`${API_BASE}/all`, { signal: controller.signal });
      clearTimeout(timeoutId);
      
      if (res.ok) {
        backendData = await res.json();
      }
    } catch (error) {
      // Backend offline or unreachable, proceed to LocalStorage
    }

    // 2. Logic: Use backend data if available, otherwise LocalStorage
    if (backendData) {
      // Sync backend data to local cache to ensure consistency
      if (backendData.profile) localStorage.setItem(`${LOCAL_PREFIX}profile`, JSON.stringify(backendData.profile));
      if (backendData.path) localStorage.setItem(`${LOCAL_PREFIX}path`, JSON.stringify(backendData.path));
      if (backendData.mistakes) localStorage.setItem(`${LOCAL_PREFIX}mistakes`, JSON.stringify(backendData.mistakes));
      if (backendData.worksheets) localStorage.setItem(`${LOCAL_PREFIX}worksheets`, JSON.stringify(backendData.worksheets));
      if (backendData.gradedSubmissions) localStorage.setItem(`${LOCAL_PREFIX}gradedSubmissions`, JSON.stringify(backendData.gradedSubmissions));
      if (backendData.llmConfig) localStorage.setItem(`${LOCAL_PREFIX}llmConfig`, JSON.stringify(backendData.llmConfig));
      return backendData;
    } else {
      // Fallback to LocalStorage
      return {
        profile: getLocal('profile'),
        path: getLocal('path'),
        mistakes: getLocal('mistakes'),
        worksheets: getLocal('worksheets'),
        gradedSubmissions: getLocal('gradedSubmissions'),
        llmConfig: getLocal('llmConfig')
      };
    }
  }
};

const getLocal = (key: string) => {
  try {
    const item = localStorage.getItem(`${LOCAL_PREFIX}${key}`);
    return item ? JSON.parse(item) : null;
  } catch {
    return null;
  }
};

export const storageService = {
  fetchAllData: async () => storageHelper.loadAll(),

  saveProfile: (data: UserProfile) => storageHelper.save('profile', data),
  savePath: (data: LearningNode[]) => storageHelper.save('path', data),
  saveMistakes: (data: Mistake[]) => storageHelper.save('mistakes', data),
  saveWorksheets: (data: Worksheet[]) => storageHelper.save('worksheets', data),
  saveGradedSubmissions: (data: GradedSubmission[]) => storageHelper.save('gradedSubmissions', data),
  saveLLMConfig: (data: LLMConfig) => storageHelper.save('llmConfig', data),
};