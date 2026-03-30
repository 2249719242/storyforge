import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getProject } from '../lib/api'
import ChapterEditor from '../components/ChapterEditor'
import CharacterPanel from '../components/CharacterPanel'
import AgentPanel from '../components/AgentPanel'
import SummaryPanel from '../components/SummaryPanel'

type Tab = 'summary' | 'chapters' | 'characters' | 'agent'

const TABS: { key: Tab; label: string }[] = [
  { key: 'summary', label: '大纲与简介' },
  { key: 'chapters', label: '章节' },
  { key: 'characters', label: '角色' },
  { key: 'agent', label: 'AI 生成' },
]

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('summary')

  const { data: project, isLoading, error } = useQuery({
    queryKey: ['project', id],
    queryFn: () => getProject(id!),
    enabled: !!id,
  })

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        加载中...
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive mb-4">项目不存在或加载失败</p>
          <button onClick={() => navigate('/')} className="text-sm underline">返回首页</button>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen bg-background text-foreground flex flex-col overflow-hidden">
      {/* Header */}
      <header className="border-b border-border px-6 py-3 flex items-center gap-4 flex-shrink-0 bg-card z-10">
        <button
          onClick={() => navigate('/')}
          className="text-muted-foreground hover:text-foreground transition-colors text-sm"
        >
          ← 返回
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="font-bold text-lg leading-tight truncate">{project.title}</h1>
        </div>
      </header>

      {/* Main Layout (Sidebar + Content) */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-48 border-r border-border bg-muted/20 flex flex-col">
          <nav className="flex-1 p-4 space-y-1">
            {TABS.map(t => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                  tab === t.key
                    ? 'bg-primary text-primary-foreground font-medium'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-hidden relative">
          {tab === 'summary' && <div className="h-full overflow-y-auto"><SummaryPanel project={project} /></div>}
          {tab === 'chapters' && <div className="h-full"><ChapterEditor projectId={id!} /></div>}
          {tab === 'characters' && <div className="h-full"><CharacterPanel projectId={id!} /></div>}
          {tab === 'agent' && <div className="h-full overflow-y-auto"><AgentPanel projectId={id!} /></div>}
        </main>
      </div>
    </div>
  )
}
