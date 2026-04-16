/**
 * MindGraph API client
 * Connects the React frontend to the Django/PostgreSQL backend.
 *
 * All communication uses the shape the frontend already understands,
 * so no data transformation happens here — the Django serialisers
 * handle that.
 */

import { Page } from './types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';


export interface MindMapMeta {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface MindMapFull extends MindMapMeta {
  pages: Page[];
}


async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${path}`;
  const resp = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`API error ${resp.status}: ${text}`);
  }

  if (resp.status === 204) return undefined as T;
  return resp.json() as Promise<T>;
}


export async function healthCheck(): Promise<boolean> {
  try {
    const data = await request<{ status: string }>('/health/');
    return data.status === 'ok';
  } catch {
    return false;
  }
}


export function listMindMaps(): Promise<MindMapMeta[]> {
  return request<MindMapMeta[]>('/mindmaps/');
}


export function getMindMap(id: string): Promise<MindMapFull> {
  return request<MindMapFull>(`/mindmaps/${id}/`);
}


export function createMindMap(name: string, pages: Page[]): Promise<MindMapFull> {
  return request<MindMapFull>('/mindmaps/', {
    method: 'POST',
    body: JSON.stringify({ name, pages }),
  });
}


export function saveMindMap(
  id: string,
  name: string,
  pages: Page[]
): Promise<MindMapFull> {
  return request<MindMapFull>(`/mindmaps/${id}/`, {
    method: 'PUT',
    body: JSON.stringify({ name, pages }),
  });
}


export function renameMindMap(id: string, name: string): Promise<MindMapFull> {
  return request<MindMapFull>(`/mindmaps/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  });
}



export function deleteMindMap(id: string): Promise<void> {
  return request<void>(`/mindmaps/${id}/`, { method: 'DELETE' });
}



export function syncPage(
  mindMapId: string,
  pageId: string,
  pageData: Page
): Promise<Page> {
  return request<Page>(`/mindmaps/${mindMapId}/pages/${pageId}/`, {
    method: 'PUT',
    body: JSON.stringify(pageData),
  });
}
