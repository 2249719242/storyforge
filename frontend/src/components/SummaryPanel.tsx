import { useState, useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateProject, generateOutline, generateVolumeOutline } from '../lib/api'
import type { Project } from '../types'

interface Props {
  project: Project
}

interface VolumeInfo {
  title: string
  outline: string
}

export default function SummaryPanel({ project }: Props) {
  const qc = useQueryClient()
  const [description, setDescription] = useState(project.description || '')
  const [outline, setOutline] = useState(project.outline || '')
  const [volumes, setVolumes] = useState<VolumeInfo[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatingVolumeIdx, setGeneratingVolumeIdx] = useState<number | null>(null)

  useEffect(() => {
    try {
      const config = JSON.parse(project.config_json || '{}')
      setVolumes(config.volumes || [])
    } catch {
      setVolumes([])
    }
  }, [project.config_json])

  const updateMut = useMutation({
    mutationFn: (data: Partial<Project>) => updateProject(project.id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', project.id] })
    },
  })

  const handleSave = () => {
    let currentConfig = {}
    try { currentConfig = JSON.parse(project.config_json || '{}') } catch {}
    const newConfigStr = JSON.stringify({ ...currentConfig, volumes })
    updateMut.mutate({ description, outline, config_json: newConfigStr })
  }

  const getApiKeys = () => {
    try {
      return JSON.parse(localStorage.getItem('storyforge_api_keys') || '{}')
    } catch { return {} }
  }

  const handleGenerateOutline = async () => {
    if (!project.title || !description.trim()) {
      alert("请先填写书名和简介！")
      return
    }
    
    setIsGenerating(true)
    try {
      const res = await generateOutline({
        project_id: project.id,
        title: project.title,
        description: description,
        options: { api_keys: getApiKeys() }
      })
      if (res.outline) {
        setOutline(res.outline)
      }
    } catch (e) {
      alert("大纲生成失败！")
    } finally {
      setIsGenerating(false)
    }
  }

  const handleAddVolume = () => {
    setVolumes([...volumes, { title: `第${volumes.length + 1}卷`, outline: '' }])
  }

  const handleUpdateVolume = (idx: number, field: keyof VolumeInfo, val: string) => {
    const newVols = [...volumes]
    newVols[idx] = { ...newVols[idx], [field]: val }
    setVolumes(newVols)
  }

  const handleDeleteVolume = (idx: number) => {
    setVolumes(volumes.filter((_, i) => i !== idx))
  }

  const handleGenerateVolumeOutline = async (idx: number) => {
    const vol = volumes[idx]
    if (!vol.title || !outline.trim()) {
      alert("请确保总纲和该卷标题已填写！")
      return
    }
    
    setGeneratingVolumeIdx(idx)
    try {
      const res = await generateVolumeOutline({
        project_id: project.id,
        volume_title: vol.title,
        global_outline: outline,
        options: { api_keys: getApiKeys() }
      })
      if (res.outline) {
        handleUpdateVolume(idx, 'outline', res.outline)
      }
    } catch (e) {
      alert("分卷大纲生成失败！")
    } finally {
      setGeneratingVolumeIdx(null)
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-xl font-bold">简介与大纲</h2>
          <p className="text-sm text-muted-foreground mt-1">设置小说的核心信息与分卷结构</p>
        </div>
        <button
          onClick={handleSave}
          disabled={updateMut.isPending}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50"
        >
          {updateMut.isPending ? '保存中...' : '保存更改'}
        </button>
      </div>

      <div className="space-y-4 border border-border rounded-lg p-6 bg-card">
        <div>
          <label className="block text-sm font-semibold mb-2">作品简介 / 背景设定</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="讲述一个什么样的故事？设定怎样的世界观？..."
            className="w-full h-32 px-3 py-2 border border-border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none leading-relaxed"
          ></textarea>
        </div>

        <div>
          <div className="flex justify-between items-end mb-2">
            <label className="block text-sm font-semibold">总体大纲 (Main Outline)</label>
            <button
              onClick={handleGenerateOutline}
              disabled={isGenerating || !description.trim()}
              className="text-xs px-3 py-1.5 border border-primary text-primary rounded hover:bg-primary/10 transition-colors disabled:opacity-50"
            >
              {isGenerating ? 'AI 生成中...' : '✨ 基于简介一键生成总纲'}
            </button>
          </div>
          <textarea
            value={outline}
            onChange={(e) => setOutline(e.target.value)}
            placeholder="在此输入全局故事走向..."
            className="w-full h-48 px-3 py-2 border border-border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none leading-loose"
          ></textarea>
        </div>
      </div>

      {/* 分卷大纲区 */}
      <div className="space-y-4 border border-border rounded-lg p-6 bg-card">
        <div className="flex justify-between items-center mb-4">
          <label className="block text-sm font-semibold">分卷大纲管理 (Volumes)</label>
          <button
            onClick={handleAddVolume}
            className="text-xs px-3 py-1.5 bg-secondary text-secondary-foreground rounded hover:opacity-80 transition-colors"
          >
            + 新增分卷
          </button>
        </div>
        {volumes.length === 0 ? (
          <p className="text-sm text-muted-foreground">暂无分卷，点击右上方添加。</p>
        ) : (
          <div className="space-y-6">
            {volumes.map((vol, idx) => (
              <div key={idx} className="border border-border/50 rounded-md p-4 bg-muted/20 relative group">
                <button
                  onClick={() => handleDeleteVolume(idx)}
                  className="absolute top-4 right-4 text-xs text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  删除卷
                </button>
                <div className="mb-3 pr-12">
                  <input
                    type="text"
                    value={vol.title}
                    onChange={e => handleUpdateVolume(idx, 'title', e.target.value)}
                    placeholder="卷名（如: 第一卷 潜龙在渊）"
                    className="w-1/2 px-2 py-1 text-sm border-b border-border bg-transparent focus:outline-none focus:border-primary font-medium"
                  />
                </div>
                <div>
                  <div className="flex justify-between items-end mb-1">
                    <label className="block text-xs text-muted-foreground">卷内容及目标：</label>
                    <button
                      onClick={() => handleGenerateVolumeOutline(idx)}
                      disabled={generatingVolumeIdx === idx || !outline.trim()}
                      className="text-xs px-2 py-1 text-primary hover:bg-primary/10 rounded disabled:opacity-50"
                    >
                      {generatingVolumeIdx === idx ? '生成中...' : '✨ 基于总纲生成卷大纲'}
                    </button>
                  </div>
                  <textarea
                    value={vol.outline}
                    onChange={e => handleUpdateVolume(idx, 'outline', e.target.value)}
                    placeholder="该卷的主要情节发展..."
                    className="w-full h-24 px-3 py-2 border border-border rounded-md bg-background text-xs focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                  ></textarea>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
