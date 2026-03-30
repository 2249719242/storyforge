import { useState, useRef, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getChapters, generateChapter, getProviders, updateChapter } from '../lib/api'
import type { Chapter } from '../types'

interface Props {
  projectId: string
}

interface LogEntry {
  type: 'info' | 'text' | 'success' | 'error'
  content: string
}

export default function AgentPanel({ projectId }: Props) {
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>([])
  const [goal, setGoal] = useState('')
  const [running, setRunning] = useState(false)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [generatedText, setGeneratedText] = useState('')
  const generatedTextRef = useRef('')
  const logEndRef = useRef<HTMLDivElement>(null)
  const esRef = useRef<EventSource | null>(null)
  
  const [providers, setProviders] = useState({ plan: '', write: '', review: '' })
  const [apiKeys, setApiKeys] = useState<{ [key: string]: string }>({})
  const [showApiKeys, setShowApiKeys] = useState(false)
  const [currentQueueId, setCurrentQueueId] = useState<string | null>(null)
  const stopRequested = useRef(false)

  const { data: chapters = [] } = useQuery({
    queryKey: ['chapters', projectId],
    queryFn: () => getChapters(projectId),
  })

  const { data: providersData } = useQuery({
    queryKey: ['providers'],
    queryFn: getProviders,
  })

  useEffect(() => {
    const saved = localStorage.getItem('storyforge_providers')
    if (saved) {
      try { setProviders(JSON.parse(saved)) } catch (e) {}
    }
    const savedKeys = localStorage.getItem('storyforge_api_keys')
    if (savedKeys) {
      try { setApiKeys(JSON.parse(savedKeys)) } catch (e) {}
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('storyforge_providers', JSON.stringify(providers))
  }, [providers])

  useEffect(() => {
    localStorage.setItem('storyforge_api_keys', JSON.stringify(apiKeys))
  }, [apiKeys])

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  useEffect(() => {
    return () => { esRef.current?.close() }
  }, [])

  const appendLog = (entry: LogEntry) => setLogs(l => [...l, entry])

  const toggleChapterSelection = (id: string) => {
    setSelectedChapterIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  const generateSingleChapter = (chapterId: string): Promise<void> => {
    return new Promise(async (resolve) => {
      try {
        setCurrentQueueId(chapterId)
        setGeneratedText('')
        generatedTextRef.current = ''
        const chapterObj = chapters.find((c: any) => c.id === chapterId)
        appendLog({ type: 'info', content: `>>> 准备生成：${chapterObj?.title || `第${chapterObj?.chapter_idx}章`} <<<` })

        const { run_id } = await generateChapter({
          project_id: projectId,
          chapter_id: chapterId,
          chapter_goal: goal || '（沿用大纲上下文自动进行）', // Allow empty goals
          options: {
            plan_provider: providers.plan,
            write_provider: providers.write,
            review_provider: providers.review,
            api_keys: apiKeys
          }
        })

        appendLog({ type: 'info', content: `任务已启动，run_id: ${run_id}` })

        const es = new EventSource(`http://localhost:8000/api/v1/agent/stream/${run_id}`)
        esRef.current = es

        es.addEventListener('node_start', e => {
          const data = JSON.parse(e.data)
          appendLog({ type: 'info', content: `▶ 节点启动：${data.node}` })
        })

        es.addEventListener('text_chunk', e => {
          const data = JSON.parse(e.data)
          setGeneratedText(prev => prev + data.content)
          generatedTextRef.current += data.content
          // Don't append log for every text chunk, it causes massive lag on long generation, but left for backwards compatibility
        })

        es.addEventListener('run_complete', async e => {
          const data = JSON.parse(e.data)
          appendLog({ type: 'success', content: `✓ 生成完成：${data.status}` })
          es.close()
          
          try {
            await updateChapter(chapterId, { content_md: generatedTextRef.current })
            appendLog({ type: 'success', content: '✓ 章节已自动保存到数据库' })
          } catch (err) {
            appendLog({ type: 'error', content: '保存失败' })
          }
          resolve()
        })

        es.onerror = () => {
          appendLog({ type: 'error', content: '连接中断或生成出错' })
          es.close()
          resolve() // resolve anyway to continue queue or stop
        }
      } catch (err) {
        appendLog({ type: 'error', content: `请求失败：${String(err)}` })
        resolve()
      }
    })
  }

  const handleGenerate = async () => {
    if (selectedChapterIds.length === 0) {
      alert("请至少选择一个章节！")
      return
    }
    
    setRunning(true)
    setLogs([])
    stopRequested.current = false

    for (const chapterId of selectedChapterIds) {
      if (stopRequested.current) break
      await generateSingleChapter(chapterId)
      // wait 2 seconds between generations
      if (!stopRequested.current && selectedChapterIds.length > 1) {
        appendLog({ type: 'info', content: '等待 2 秒后开始下一章...' })
        await new Promise(r => setTimeout(r, 2000))
      }
    }

    setRunning(false)
    setCurrentQueueId(null)
    if (stopRequested.current) {
      appendLog({ type: 'info', content: '已手动终止了队列执行' })
    } else {
      appendLog({ type: 'success', content: '🎉 所有选择的章节生成完毕！' })
    }
  }

  const handleStop = () => {
    stopRequested.current = true
    esRef.current?.close()
    setRunning(false)
    setCurrentQueueId(null)
    appendLog({ type: 'info', content: '已手动停止当前生成，队列已被取消' })
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-lg font-semibold mb-1">AI 章节生成</h2>
        <p className="text-sm text-muted-foreground">
          选择目标章节，描述本章创作目标，AI 将基于已有的多级上下文生成内容。支持一次勾选多章进行连续写作。
        </p>
      </div>

      {/* Config */}
      <div className="space-y-4 border border-border rounded-lg p-4 bg-card">
        {providersData?.providers && (
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-semibold">模型分配</label>
              <button 
                onClick={() => setShowApiKeys(!showApiKeys)}
                className="text-xs px-2 py-1 border border-border rounded bg-muted hover:bg-muted/80"
              >
                ⚙️ 设置 API Keys
              </button>
            </div>
            
            {showApiKeys && (
              <div className="mb-4 p-3 border border-border/50 bg-background rounded grid grid-cols-2 gap-3 text-xs">
                {['deepseek', 'kimi', 'minimax', 'qwen', 'openrouter'].map(k => (
                  <div key={k}>
                    <span className="capitalize w-20 inline-block font-medium">{k} Key</span>
                    <input 
                      type="password"
                      placeholder={`留空使用服务器默认配置`}
                      className="border border-border bg-muted w-48 px-2 py-1 rounded focus:outline-none focus:border-primary"
                      value={apiKeys[k] || ''}
                      onChange={e => setApiKeys({ ...apiKeys, [k]: e.target.value })}
                    />
                  </div>
                ))}
                <div className="col-span-2 text-muted-foreground mt-1">
                  注意：您的 Keys 仅保存在浏览器本地，离开前不清除即一直存在。此设定优先级高于服务器。
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-xs font-medium mb-1 text-muted-foreground">规划 AI (长内容结构化)</label>
                <select
                  value={providers.plan}
                  onChange={e => setProviders(p => ({ ...p, plan: e.target.value }))}
                  className="w-full px-2 py-1.5 border border-border rounded text-xs focus:ring-1 focus:outline-none focus:ring-ring bg-background"
                  disabled={running}
                >
                  <option value="">默认配置</option>
                  {providersData.providers.map((p: any) => (
                    <option key={p.name} value={p.name}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 text-muted-foreground">写作 AI (细腻行文)</label>
                <select
                  value={providers.write}
                  onChange={e => setProviders(p => ({ ...p, write: e.target.value }))}
                  className="w-full px-2 py-1.5 border border-border rounded text-xs focus:ring-1 focus:outline-none focus:ring-ring bg-background"
                  disabled={running}
                >
                  <option value="">默认配置</option>
                  {providersData.providers.map((p: any) => (
                    <option key={p.name} value={p.name}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 text-muted-foreground">审稿 AI (逻辑质检员)</label>
                <select
                  value={providers.review}
                  onChange={e => setProviders(p => ({ ...p, review: e.target.value }))}
                  className="w-full px-2 py-1.5 border border-border rounded text-xs focus:ring-1 focus:outline-none focus:ring-ring bg-background"
                  disabled={running}
                >
                  <option value="">默认配置</option>
                  {providersData.providers.map((p: any) => (
                    <option key={p.name} value={p.name}>{p.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        <div>
           <div className="flex justify-between">
              <label className="block text-sm font-semibold mb-2">目标生成章节 (勾选后排队生成)</label>
              <div className="text-xs text-muted-foreground py-1">已选 {selectedChapterIds.length} 章</div>
           </div>
           
           <div className="border border-border rounded-md max-h-40 overflow-y-auto bg-background p-2">
             {chapters.length === 0 ? (
               <p className="text-xs text-muted-foreground p-2">请先在"章节"标签页创建章节结构</p>
             ) : (
               chapters.map((c: Chapter) => (
                 <label 
                   key={c.id} 
                   className={`flex items-center space-x-2 px-2 py-1.5 hover:bg-muted/50 rounded cursor-pointer ${currentQueueId === c.id ? 'bg-primary/20 hover:bg-primary/20' : ''}`}
                 >
                   <input
                     type="checkbox"
                     checked={selectedChapterIds.includes(c.id)}
                     onChange={() => toggleChapterSelection(c.id)}
                     disabled={running}
                     className="rounded border-border text-primary focus:ring-primary h-3 w-3"
                   />
                   <span className="text-sm font-medium">
                     {c.title || `第${c.chapter_idx}章`}
                   </span>
                   <span className="text-xs text-muted-foreground opacity-60">
                     ({c.word_count || 0} 字) {c.status === 'published' ? '✓' : ''}
                   </span>
                   {currentQueueId === c.id && <span className="text-xs text-primary ml-auto font-bold animate-pulse">正在生成...</span>}
                 </label>
               ))
             )}
           </div>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1">本章目标 / 全局指令 (可选)</label>
          <textarea
            value={goal}
            onChange={e => setGoal(e.target.value)}
            placeholder="如果留空，AI将完全遵照该卷大纲和总纲自动推进... 您也可以写具体指令，比如：“本章让主角拿到宝剑并杀死魔兽”、“本章着重描写战斗”等"
            rows={3}
            disabled={running}
            className="w-full px-3 py-2 border border-border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none disabled:opacity-60"
          />
        </div>

        <div className="flex gap-2 pt-2">
          <button
            onClick={handleGenerate}
            disabled={running || selectedChapterIds.length === 0}
            className="px-6 py-2.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-all flex items-center shadow-sm"
          >
            {running ? (
               <>
                 <span className="animate-spin mr-2 h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                 生成队列行进中... ({selectedChapterIds.indexOf(currentQueueId || '') + 1}/{selectedChapterIds.length})
               </>
            ) : '🚀 排队生成所选章节'}
          </button>
          
          {running && (
            <button
              onClick={handleStop}
              className="px-4 py-2 bg-destructive/10 border border-destructive/20 text-destructive rounded-md text-sm hover:bg-destructive/20 transition-colors"
            >
              紧急停止队列
            </button>
          )}
        </div>
      </div>

      {/* Output */}
      {(logs.length > 0 || generatedText) && (
        <div className="space-y-4">
          {/* Log stream */}
          <div className="border border-border rounded-lg overflow-hidden">
            <div className="bg-muted px-4 py-2 text-xs font-medium text-muted-foreground border-b border-border">
              执行日志
            </div>
            <div className="bg-black/90 text-green-400 font-mono text-xs p-4 max-h-48 overflow-y-auto">
              {logs.map((log, i) => (
                <div
                  key={i}
                  className={
                    log.type === 'error' ? 'text-red-400' :
                    log.type === 'success' ? 'text-green-300' :
                    log.type === 'text' ? 'text-gray-300' :
                    'text-green-400'
                  }
                >
                  {log.type === 'text' ? log.content : `> ${log.content}`}
                </div>
              ))}
              <div ref={logEndRef} />
            </div>
          </div>

          {/* Generated text */}
          {generatedText && (
            <div className="border border-border rounded-lg overflow-hidden">
              <div className="bg-muted px-4 py-2 text-xs font-medium text-muted-foreground border-b border-border flex items-center justify-between">
                <span>生成内容</span>
                <button
                  onClick={() => navigator.clipboard.writeText(generatedText)}
                  className="text-xs hover:text-foreground"
                >
                  复制
                </button>
              </div>
              <div
                className="p-6 text-base leading-loose whitespace-pre-wrap max-h-96 overflow-y-auto"
                style={{ fontFamily: 'serif', lineHeight: '2' }}
              >
                {generatedText}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Empty state hint */}
      {logs.length === 0 && !generatedText && currentQueueId && (
        <div className="text-sm text-muted-foreground border border-dashed border-border rounded-lg p-6 text-center">
          填写本章目标后点击"开始生成"，AI 将分析所有长期情节结构，自动依次填充各章节内容
        </div>
      )}
    </div>
  )
}
