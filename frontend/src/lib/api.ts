import axios from 'axios'
import type { Project, Chapter, Character } from '../types'

const client = axios.create({ baseURL: 'http://localhost:8000' })

// Projects
export const getProjects = () =>
  client.get<Project[]>('/api/v1/projects/').then(r => r.data)

export const createProject = (data: { title: string; genre?: string; description?: string }) =>
  client.post<Project>('/api/v1/projects/', data).then(r => r.data)

export const getProject = (id: string) =>
  client.get<Project>(`/api/v1/projects/${id}`).then(r => r.data)

export const updateProject = (id: string, data: Partial<Project>) =>
  client.put<Project>(`/api/v1/projects/${id}`, data).then(r => r.data)

// Chapters
export const getChapters = (projectId: string) =>
  client.get<Chapter[]>(`/api/v1/chapters/project/${projectId}`).then(r => r.data)

export const createChapter = (data: {
  project_id: string
  chapter_idx: number
  volume_idx?: number
  title?: string
}) => client.post<Chapter>('/api/v1/chapters/', data).then(r => r.data)

export const updateChapter = (
  id: string,
  data: { title?: string; content_md?: string; summary?: string }
) => client.put<Chapter>(`/api/v1/chapters/${id}`, data).then(r => r.data)

// Characters
export const getCharacters = (projectId: string) =>
  client.get<Character[]>(`/api/v1/characters/project/${projectId}`).then(r => r.data)

export const createCharacter = (data: { project_id: string; name: string; profile_json: string }) =>
  client.post<Character>('/api/v1/characters/', data).then(r => r.data)

export const updateCharacter = (id: string, data: { name: string; profile_json: string }) =>
  client.put<Character>(`/api/v1/characters/${id}`, data).then(r => r.data)

export const deleteCharacter = (id: string) =>
  client.delete(`/api/v1/characters/${id}`).then(r => r.data)

// Agent
export const generateChapter = (data: {
  project_id: string
  chapter_id: string
  chapter_goal: string
  options?: any
}) => client.post<{ run_id: string; status: string }>('/api/v1/agent/chapter/generate', data).then(r => r.data)

export const generateOutline = (data: { project_id: string; provider?: string; title: string; description: string; options?: any }) =>
  client.post<{ outline: string }>('/api/v1/agent/outline/generate', data).then(r => r.data)

export const generateVolumeOutline = (data: { project_id: string; provider?: string; volume_title: string; global_outline: string; options?: any }) =>
  client.post<{ outline: string }>('/api/v1/agent/volume-outline/generate', data).then(r => r.data)

export const apiGenerateCharacter = (data: { project_id: string; provider?: string; character_name: string; background_info: string; options?: any }) =>
  client.post<any>('/api/v1/agent/character/generate', data).then(r => r.data)

export const getProviders = () =>
  client.get<any>('/api/v1/agent/providers').then(r => r.data)
