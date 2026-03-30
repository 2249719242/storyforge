export interface Project {
  id: string
  title: string
  genre: string | null
  description: string | null
  outline: string | null
  config_json: string
  user_id: string
  status: string
  created_at: string
  updated_at: string
}

export interface Chapter {
  id: string
  project_id: string
  volume_idx: number
  chapter_idx: number
  title: string | null
  content_md: string | null
  summary: string | null
  status: string
  word_count: number
  created_at: string
  updated_at: string
}

export interface Character {
  id: string
  project_id: string
  name: string
  profile_json: string
}

export interface CharacterProfile {
  description?: string
  personality?: string
  background?: string
  appearance?: string
  [key: string]: string | undefined
}
