import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getProjects, createProject } from '../lib/api'
import type { Project } from '../types'

export default function ProjectsPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ title: '', genre: '', description: '' })

  const { data: projects = [], isLoading, error } = useQuery({
    queryKey: ['projects'],
    queryFn: getProjects,
  })

  const createMut = useMutation({
    mutationFn: createProject,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      setShowModal(false)
      setForm({ title: '', genre: '', description: '' })
    },
  })

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) return
    createMut.mutate({
      title: form.title,
      genre: form.genre || undefined,
      description: form.description || undefined,
    })
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">StoryForge Lite</h1>
          <p className="text-sm text-muted-foreground">AI 驱动的小说创作工作台</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:opacity-90 transition-opacity"
        >
          + 新建项目
        </button>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        {isLoading && (
          <div className="text-center py-20 text-muted-foreground">加载中...</div>
        )}
        {error && (
          <div className="text-center py-20 text-destructive">
            无法连接后端，请确认后端服务已启动（http://localhost:8000）
          </div>
        )}
        {!isLoading && !error && projects.length === 0 && (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">📖</div>
            <p className="text-muted-foreground mb-4">还没有项目，开始创作你的第一部小说吧</p>
            <button
              onClick={() => setShowModal(true)}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:opacity-90"
            >
              新建项目
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p: Project) => (
            <ProjectCard key={p.id} project={p} onClick={() => navigate(`/project/${p.id}`)} />
          ))}
        </div>
      </main>

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-lg w-full max-w-md p-6">
            <h2 className="text-lg font-semibold mb-4">新建小说项目</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">书名 *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="输入书名"
                  className="w-full px-3 py-2 border border-border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">体裁</label>
                <input
                  type="text"
                  value={form.genre}
                  onChange={e => setForm(f => ({ ...f, genre: e.target.value }))}
                  placeholder="例如：玄幻、都市、言情"
                  className="w-full px-3 py-2 border border-border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">简介</label>
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="故事简介..."
                  rows={3}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setForm({ title: '', genre: '', description: '' }) }}
                  className="px-4 py-2 border border-border rounded-md text-sm hover:bg-muted transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={createMut.isPending}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50"
                >
                  {createMut.isPending ? '创建中...' : '创建'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function ProjectCard({ project, onClick }: { project: Project; onClick: () => void }) {
  const statusColor: Record<string, string> = {
    active: 'bg-green-500',
    draft: 'bg-yellow-500',
    completed: 'bg-blue-500',
  }
  const dot = statusColor[project.status] ?? 'bg-gray-400'

  return (
    <div
      onClick={onClick}
      className="border border-border rounded-lg p-5 cursor-pointer hover:border-primary hover:shadow-sm transition-all bg-card"
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-semibold text-base leading-tight line-clamp-2">{project.title}</h3>
        <span className={`mt-1 ml-2 w-2 h-2 rounded-full flex-shrink-0 ${dot}`} title={project.status} />
      </div>
      {project.genre && (
        <span className="inline-block text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded mb-2">
          {project.genre}
        </span>
      )}
      {project.description && (
        <p className="text-sm text-muted-foreground line-clamp-3">{project.description}</p>
      )}
      <p className="text-xs text-muted-foreground mt-3">
        {new Date(project.created_at).toLocaleDateString('zh-CN')}
      </p>
    </div>
  )
}
