import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getCharacters, createCharacter, updateCharacter, deleteCharacter, apiGenerateCharacter } from '../lib/api'
import type { Character, CharacterProfile } from '../types'

interface Props {
  projectId: string
}

const PROFILE_FIELDS = [
  { key: 'description', label: '简介' },
  { key: 'personality', label: '性格' },
  { key: 'background', label: '背景' },
  { key: 'appearance', label: '外貌' },
]

const emptyProfile = (): CharacterProfile =>
  Object.fromEntries(PROFILE_FIELDS.map(f => [f.key, '']))

export default function CharacterPanel({ projectId }: Props) {
  const qc = useQueryClient()
  const [selected, setSelected] = useState<Character | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [editName, setEditName] = useState('')
  const [editProfile, setEditProfile] = useState<CharacterProfile>(emptyProfile())
  const [editing, setEditing] = useState(false)
  const [aiBackground, setAiBackground] = useState('')
  const [isGeneratingProps, setIsGeneratingProps] = useState(false)

  const { data: characters = [], isLoading } = useQuery({
    queryKey: ['characters', projectId],
    queryFn: () => getCharacters(projectId),
  })

  const createMut = useMutation({
    mutationFn: createCharacter,
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ['characters', projectId] })
      setShowCreate(false)
      setNewName('')
      openCharacter(c)
    },
  })

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name: string; profile_json: string } }) =>
      updateCharacter(id, data),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ['characters', projectId] })
      setSelected(c)
      setEditing(false)
    },
  })

  const deleteMut = useMutation({
    mutationFn: deleteCharacter,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['characters', projectId] })
      setSelected(null)
      setEditing(false)
    },
  })

  const openCharacter = (c: Character) => {
    setSelected(c)
    setEditing(false)
    try {
      const p = JSON.parse(c.profile_json) as CharacterProfile
      setEditProfile({ ...emptyProfile(), ...p })
    } catch {
      setEditProfile(emptyProfile())
    }
    setEditName(c.name)
  }

  const startEdit = () => {
    if (!selected) return
    setEditName(selected.name)
    try {
      setEditProfile({ ...emptyProfile(), ...JSON.parse(selected.profile_json) })
    } catch {
      setEditProfile(emptyProfile())
    }
    setEditing(true)
  }

  const handleSave = () => {
    if (!selected) return
    updateMut.mutate({
      id: selected.id,
      data: { name: editName, profile_json: JSON.stringify(editProfile) },
    })
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    createMut.mutate({
      project_id: projectId,
      name: newName.trim(),
      profile_json: JSON.stringify(emptyProfile()),
    })
  }

  const getProfile = (c: Character): CharacterProfile => {
    try { return JSON.parse(c.profile_json) } catch { return {} }
  }

  const handleAiGenerate = async () => {
    if (!editName.trim()) {
      alert('请先填写角色名称')
      return
    }
    setIsGeneratingProps(true)
    try {
      const res = await apiGenerateCharacter({
        project_id: projectId,
        character_name: editName,
        background_info: aiBackground || '请发挥创意补充',
      })
      if (res && !res.error) {
        setEditProfile(prev => ({
          ...prev,
          description: res.description || prev.description,
          personality: res.personality || prev.personality,
          background: res.background || prev.background,
          appearance: res.appearance || prev.appearance,
        }))
        setAiBackground('')
      }
    } catch (e) {
      alert('生成失败')
    } finally {
      setIsGeneratingProps(false)
    }
  }

  return (
    <div className="flex h-full" style={{ minHeight: '60vh' }}>
      {/* Sidebar */}
      <div className="w-52 flex-shrink-0 border-r border-border flex flex-col">
        <div className="p-3 border-b border-border flex items-center justify-between">
          <span className="text-sm font-medium">角色列表</span>
          <button
            onClick={() => setShowCreate(true)}
            className="text-xs px-2 py-1 bg-primary text-primary-foreground rounded hover:opacity-90"
          >
            + 新增
          </button>
        </div>
        <div className="overflow-y-auto flex-1">
          {isLoading && <div className="p-3 text-sm text-muted-foreground">加载中...</div>}
          {characters.map((c: Character) => {
            const profile = getProfile(c)
            return (
              <div
                key={c.id}
                onClick={() => openCharacter(c)}
                className={`px-3 py-2 cursor-pointer border-b border-border hover:bg-muted transition-colors ${
                  selected?.id === c.id ? 'bg-muted font-medium' : ''
                }`}
              >
                <div className="text-sm truncate">{c.name}</div>
                {profile.description && (
                  <div className="text-xs text-muted-foreground truncate mt-0.5">{profile.description}</div>
                )}
              </div>
            )
          })}
          {!isLoading && characters.length === 0 && (
            <div className="p-4 text-sm text-muted-foreground text-center">
              点击"+ 新增"创建角色
            </div>
          )}
        </div>
      </div>

      {/* Detail */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Create inline form */}
        {showCreate && (
          <div className="border-b border-border p-4 bg-muted/30">
            <form onSubmit={handleCreate} className="flex gap-2 items-center">
              <input
                autoFocus
                type="text"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="角色名称"
                className="flex-1 px-3 py-1.5 border border-border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                type="submit"
                disabled={createMut.isPending}
                className="px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm hover:opacity-90 disabled:opacity-50"
              >
                创建
              </button>
              <button
                type="button"
                onClick={() => { setShowCreate(false); setNewName('') }}
                className="px-3 py-1.5 border border-border rounded-md text-sm hover:bg-muted"
              >
                取消
              </button>
            </form>
          </div>
        )}

        {!selected ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            选择或新建角色查看详情
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              {editing ? (
                <input
                  type="text"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="text-xl font-bold bg-transparent border-b border-border focus:outline-none focus:border-primary"
                />
              ) : (
                <h2 className="text-xl font-bold">{selected.name}</h2>
              )}
              <div className="flex gap-2">
                {editing ? (
                  <>
                    <button
                      onClick={handleSave}
                      disabled={updateMut.isPending}
                      className="text-sm px-3 py-1.5 bg-primary text-primary-foreground rounded-md hover:opacity-90 disabled:opacity-50"
                    >
                      {updateMut.isPending ? '保存中...' : '保存'}
                    </button>
                    <button
                      onClick={() => setEditing(false)}
                      className="text-sm px-3 py-1.5 border border-border rounded-md hover:bg-muted"
                    >
                      取消
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={startEdit}
                      className="text-sm px-3 py-1.5 border border-border rounded-md hover:bg-muted"
                    >
                      编辑
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`确认删除角色"${selected.name}"？`))
                          deleteMut.mutate(selected.id)
                      }}
                      className="text-sm px-3 py-1.5 border border-destructive text-destructive rounded-md hover:bg-destructive/10"
                    >
                      删除
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Profile fields */}
            <div className="space-y-4">
              {editing && (
                <div className="p-4 border border-primary/20 bg-primary/5 rounded-lg mb-6">
                  <div className="flex justify-between items-end mb-2">
                    <label className="block text-sm font-semibold text-primary">✨ AI 角色设定生成</label>
                    <button
                      onClick={handleAiGenerate}
                      disabled={isGeneratingProps || !editName.trim()}
                      className="text-xs px-3 py-1.5 bg-primary text-primary-foreground rounded-md hover:opacity-90 disabled:opacity-50 transition-colors"
                    >
                      {isGeneratingProps ? '生成中...' : '一键生成'}
                    </button>
                  </div>
                  <input
                    type="text"
                    value={aiBackground}
                    onChange={e => setAiBackground(e.target.value)}
                    placeholder="输入角色要求或背景（例如：冷酷剑客，身世凄惨...），留空则随机发挥"
                    className="w-full px-3 py-2 border border-border rounded-md bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    disabled={isGeneratingProps}
                  />
                  <p className="text-xs text-muted-foreground mt-2">提示：生成内容会自动填充到下方表单，满意后可点击右上角“保存”。</p>
                </div>
              )}
              {PROFILE_FIELDS.map(({ key, label }) => {
                const val = editing
                  ? (editProfile[key] ?? '')
                  : (getProfile(selected)[key] ?? '')
                return (
                  <div key={key}>
                    <label className="block text-sm font-medium text-muted-foreground mb-1">
                      {label}
                    </label>
                    {editing ? (
                      <textarea
                        value={val}
                        onChange={e =>
                          setEditProfile(p => ({ ...p, [key]: e.target.value }))
                        }
                        rows={3}
                        className="w-full px-3 py-2 border border-border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                      />
                    ) : (
                      <p className="text-sm whitespace-pre-wrap bg-muted/30 rounded-md px-3 py-2 min-h-[2.5rem]">
                        {val || <span className="text-muted-foreground">（未填写）</span>}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
