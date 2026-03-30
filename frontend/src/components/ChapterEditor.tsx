import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getChapters, createChapter, updateChapter } from '../lib/api'
import type { Chapter } from '../types'

interface Props {
  projectId: string
}

export default function ChapterEditor({ projectId }: Props) {
  const qc = useQueryClient()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [localContent, setLocalContent] = useState('')
  const [localTitle, setLocalTitle] = useState('')
  const [saved, setSaved] = useState(true)
  const [preview, setPreview] = useState(false)

  const { data: chapters = [], isLoading } = useQuery({
    queryKey: ['chapters', projectId],
    queryFn: () => getChapters(projectId),
  })

  const selected = chapters.find(c => c.id === selectedId) ?? null

  useEffect(() => {
    if (selected) {
      setLocalContent(selected.content_md ?? '')
      setLocalTitle(selected.title ?? '')
      setSaved(true)
    }
  }, [selectedId, selected?.id])

  const createMut = useMutation({
    mutationFn: createChapter,
    onSuccess: (ch) => {
      qc.invalidateQueries({ queryKey: ['chapters', projectId] })
      setSelectedId(ch.id)
    },
  })

  const saveMut = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof updateChapter>[1] }) =>
      updateChapter(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['chapters', projectId] })
      setSaved(true)
    },
  })

  const handleNewChapter = () => {
    const nextIdx = chapters.length > 0
      ? Math.max(...chapters.map(c => c.chapter_idx)) + 1
      : 1
    createMut.mutate({ project_id: projectId, chapter_idx: nextIdx, title: `第${nextIdx}章` })
  }

  const handleSave = () => {
    if (!selected) return
    saveMut.mutate({
      id: selected.id,
      data: { title: localTitle, content_md: localContent },
    })
  }

  const handleContentChange = (val: string) => {
    setLocalContent(val)
    setSaved(false)
  }

  const handleTitleChange = (val: string) => {
    setLocalTitle(val)
    setSaved(false)
  }

  // Auto-save on Ctrl+S
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        if (!saved && selected) handleSave()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [saved, selected, localContent, localTitle])

  const wordCount = localContent.replace(/\s+/g, '').length

  return (
    <div className="flex h-full" style={{ minHeight: '60vh' }}>
      {/* Sidebar */}
      <div className="w-52 flex-shrink-0 border-r border-border flex flex-col">
        <div className="p-3 border-b border-border flex items-center justify-between">
          <span className="text-sm font-medium">章节列表</span>
          <button
            onClick={handleNewChapter}
            disabled={createMut.isPending}
            className="text-xs px-2 py-1 bg-primary text-primary-foreground rounded hover:opacity-90 disabled:opacity-50"
          >
            + 新增
          </button>
        </div>
        <div className="overflow-y-auto flex-1">
          {isLoading && <div className="p-3 text-sm text-muted-foreground">加载中...</div>}
          {chapters.map((ch: Chapter) => (
            <div
              key={ch.id}
              onClick={() => setSelectedId(ch.id)}
              className={`px-3 py-2 cursor-pointer border-b border-border text-sm hover:bg-muted transition-colors ${
                ch.id === selectedId ? 'bg-muted font-medium' : ''
              }`}
            >
              <div className="truncate">{ch.title || `第${ch.chapter_idx}章`}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{ch.word_count} 字</div>
            </div>
          ))}
          {!isLoading && chapters.length === 0 && (
            <div className="p-4 text-sm text-muted-foreground text-center">
              点击"+ 新增"创建第一章
            </div>
          )}
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 flex flex-col min-w-0">
        {!selected ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            选择或新建章节开始写作
          </div>
        ) : (
          <>
            {/* Toolbar */}
            <div className="border-b border-border px-4 py-2 flex items-center gap-3">
              <input
                type="text"
                value={localTitle}
                onChange={e => handleTitleChange(e.target.value)}
                placeholder="章节标题"
                className="flex-1 text-base font-medium bg-transparent focus:outline-none"
              />
              <span className="text-xs text-muted-foreground">{wordCount} 字</span>
              <button
                onClick={() => setPreview(p => !p)}
                className={`text-xs px-2 py-1 rounded border transition-colors ${
                  preview ? 'bg-muted border-border' : 'border-transparent hover:border-border'
                }`}
              >
                {preview ? '编辑' : '预览'}
              </button>
              <button
                onClick={handleSave}
                disabled={saved || saveMut.isPending}
                className="text-xs px-3 py-1 bg-primary text-primary-foreground rounded hover:opacity-90 disabled:opacity-50"
              >
                {saveMut.isPending ? '保存中...' : saved ? '已保存' : '保存'}
              </button>
            </div>

            {/* Content area */}
            {preview ? (
              <div
                className="flex-1 overflow-y-auto p-6 prose prose-sm max-w-none"
                style={{ whiteSpace: 'pre-wrap', fontFamily: 'serif', lineHeight: '2', fontSize: '16px' }}
              >
                {localContent || <span className="text-muted-foreground">（无内容）</span>}
              </div>
            ) : (
              <textarea
                value={localContent}
                onChange={e => handleContentChange(e.target.value)}
                placeholder="开始写作... (Ctrl+S 保存)"
                className="flex-1 resize-none p-6 bg-background focus:outline-none text-base leading-loose"
                style={{ fontFamily: 'serif', lineHeight: '2', fontSize: '16px' }}
              />
            )}
          </>
        )}
      </div>
    </div>
  )
}
