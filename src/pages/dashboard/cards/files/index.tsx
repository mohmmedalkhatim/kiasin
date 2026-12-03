import { useSelector, useDispatch } from "react-redux"
import { RootState, AppDispatch } from "../../../../contexts/store"
import { update_card } from "../../../../contexts/dashboard/functions/card/update"
import { useState, useRef, useEffect } from "react"
import { invoke } from "@tauri-apps/api/core"
import {
  IconFile,
  IconTrash,
  IconCloudUpload,
  IconLoader2,
  IconCheck,
  IconAlertCircle,
  IconSettings,
  IconX,
  IconPlugConnected,
} from "@tabler/icons-react"
import { Dialog } from "../../../../components/Dialog"
import Input from "../../../../components/input"
import Button from "../../../../components/Button"

interface StoredFile {
  id: string
  key: string
  name: string
  size: number
}

type UploadStatus = 'idle' | 'uploading' | 'done' | 'error'

interface PendingUpload {
  uid: string
  name: string
  size: number
  status: UploadStatus
  error?: string
}

function formatSize(bytes: number) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

function genId() {
  return Math.random().toString(36).slice(2, 10)
}

export default function FilesCard({ id }: { id: string }) {
  const dispatch = useDispatch<AppDispatch>()
  const card = useSelector((s: RootState) =>
    s.dashboard.active.dashboard.structure.cards.find(c => c.id === id)
  )

  const storedFiles: StoredFile[] = (card?.store as any)?.files ?? []
  const label = card?.store?.label ?? ""

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [connectOpen, setConnectOpen] = useState(false)
  const [connected, setConnected] = useState<boolean | null>(null)
  const [connectUrl, setConnectUrl] = useState("")
  const [connectEmail, setConnectEmail] = useState("")
  const [connectPassword, setConnectPassword] = useState("")
  const [connectError, setConnectError] = useState("")
  const [connectLoading, setConnectLoading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [pending, setPending] = useState<PendingUpload[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    invoke<{ connected: boolean }>('storage_control', { payload: { command: 'status' } })
      .then(r => setConnected(r.connected))
      .catch(() => setConnected(false))
  }, [])

  const handleConnect = async () => {
    if (!connectUrl.trim() || !connectEmail.trim() || !connectPassword.trim()) return
    setConnectLoading(true)
    setConnectError("")
    try {
      await invoke('storage_control', {
        payload: {
          command: 'connect',
          api_url: connectUrl.trim(),
          email: connectEmail.trim(),
          password: connectPassword.trim(),
        },
      })
      setConnected(true)
      setConnectOpen(false)
      setConnectPassword("")
    } catch (err) {
      setConnectError(String(err))
    }
    setConnectLoading(false)
  }

  if (!card) return null

  const updateFiles = (next: StoredFile[]) => {
    dispatch(update_card({
      index: id,
      card: { ...card, store: { ...card.store, files: next } as any },
    }))
  }

  const updateLabel = (val: string) => {
    dispatch(update_card({
      index: id,
      card: { ...card, store: { ...card.store, label: val } },
    }))
  }

  const uploadFile = async (file: File) => {
    const uid = genId()
    const entry: PendingUpload = { uid, name: file.name, size: file.size, status: 'uploading' }
    setPending(prev => [...prev, entry])

    try {
      const arrayBuffer = await file.arrayBuffer()
      const bytes = new Uint8Array(arrayBuffer)
      let binary = ''
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
      const b64 = btoa(binary)

      const result = await invoke<{ key: string; size: number }>('storage_control', {
        payload: { command: 'upload', file_data: b64, file_name: file.name },
      })

      const stored: StoredFile = {
        id: genId(),
        key: result.key,
        name: file.name,
        size: result.size,
      }
      updateFiles([...storedFiles, stored])

      setPending(prev => prev.map(p => p.uid === uid ? { ...p, status: 'done' as const } : p))

      setTimeout(() => {
        setPending(prev => prev.filter(p => p.uid !== uid))
      }, 2000)
    } catch (err) {
      setPending(prev => prev.map(p =>
        p.uid === uid ? { ...p, status: 'error' as const, error: String(err) } : p
      ))
    }
  }

  const addFiles = (fileList: FileList) => {
    Array.from(fileList).forEach(uploadFile)
  }

  const removeFile = (fileId: string) => {
    const file = storedFiles.find(f => f.id === fileId)
    updateFiles(storedFiles.filter(f => f.id !== fileId))
    if (file?.key) {
      invoke('storage_control', { payload: { command: 'delete', key: file.key } }).catch(() => {})
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true)
    else if (e.type === 'dragleave') setDragActive(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      addFiles(e.target.files)
      e.target.value = ''
    }
  }

  const statusIcon = (status: UploadStatus) => {
    switch (status) {
      case 'uploading': return <IconLoader2 size={12} className="animate-spin text-primary-400" />
      case 'done': return <IconCheck size={12} className="text-success-400" />
      case 'error': return <IconAlertCircle size={12} className="text-danger-400" />
      default: return null
    }
  }

  if (connected === false) {
    return (
      <div className="flex flex-col h-full items-center justify-center gap-3 p-4">
        <Dialog open={connectOpen} onClose={() => setConnectOpen(false)} title="Connect to Storage" widthClass="w-80">
          <div className="flex flex-col gap-3 px-6">
            <Input label="Server URL" value={connectUrl} onChange={e => setConnectUrl(e.target.value)} placeholder="http://localhost:3000" />
            <Input label="Email" value={connectEmail} onChange={e => setConnectEmail(e.target.value)} placeholder="admin@kiasin.local" />
            <Input label="Password" type="password" value={connectPassword} onChange={e => setConnectPassword(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleConnect() }}
            />
            {connectError && <p className="text-xs text-danger-400">{connectError}</p>}
            <Button size="sm" onClick={handleConnect} loading={connectLoading} disabled={connectLoading}>Connect</Button>
          </div>
        </Dialog>
        <IconPlugConnected size={24} className="text-support-600" />
        <p className="text-xs text-support-500 text-center">Connect to storage server</p>
        <Button size="sm" variant="outlined" onClick={() => setConnectOpen(true)}>Connect</Button>
      </div>
    )
  }

  if (connected === null) {
    return (
      <div className="flex items-center justify-center h-full">
        <IconLoader2 size={20} className="animate-spin text-support-500" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full group/card">
      <Dialog open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Files Settings" widthClass="w-80">
        <div className="flex flex-col gap-3 px-6">
          <Input
            label="Card title"
            value={label}
            onChange={e => updateLabel(e.target.value)}
            placeholder="My files"
          />
        </div>
      </Dialog>

      <input
        ref={inputRef}
        type="file"
        multiple
        onChange={handleInputChange}
        className="hidden"
      />

      <div className="flex items-center justify-between px-4 pt-3 pb-1">
        <span className="text-xs font-medium text-support-500 uppercase tracking-wide truncate">
          {label || "Files"}
        </span>
        <div className="flex items-center gap-1">
          {storedFiles.length > 0 && (
            <span className="text-[10px] text-support-600 tabular-nums">
              {storedFiles.length}
            </span>
          )}
          <button
            className="p-1.5 rounded text-support-600 opacity-0 group-hover/card:opacity-100 focus-visible:opacity-100 transition-opacity duration-150 hover:text-support-300 hover:bg-hover-strong focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:outline-none cursor-pointer"
            onClick={() => setSettingsOpen(true)}
            aria-label="Card settings"
          >
            <IconSettings size={14} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 min-h-0">
        {storedFiles.length === 0 && pending.length === 0 ? (
          <div
            className={`flex flex-col items-center justify-center h-full gap-2 py-6 rounded-lg border-2 border-dashed mx-2 cursor-pointer transition-colors ${
              dragActive
                ? 'border-primary-500 bg-primary-600/5'
                : 'border-transparent hover:border-border-main hover:bg-hover-subtle/30'
            }`}
            onClick={() => inputRef.current?.click()}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <IconCloudUpload size={24} className="text-support-600" />
            <p className="text-xs text-support-500">Drop files or click to upload</p>
          </div>
        ) : (
          <div
            className="flex flex-col gap-1.5"
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            {storedFiles.map(file => (
              <div
                key={file.id}
                className="group/item flex items-center gap-2 px-2 py-1.5 rounded-md border border-border-main hover:border-border-strong hover:bg-hover-subtle transition-colors"
              >
                <div className="p-1 bg-hover-subtle rounded border border-border-main text-primary-400 shrink-0">
                  <IconFile size={12} />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-sm text-support-200 truncate block">{file.name}</span>
                  <span className="text-[10px] text-support-600">{formatSize(file.size)}</span>
                </div>
                <button
                  className="p-1 rounded text-support-600 opacity-0 group-hover/item:opacity-100 hover:text-danger-400 hover:bg-danger-900/20 transition-all cursor-pointer"
                  onClick={() => removeFile(file.id)}
                  aria-label={`Remove ${file.name}`}
                >
                  <IconTrash size={12} />
                </button>
              </div>
            ))}
            {pending.map((p, i) => (
              <div
                key={`pending-${i}`}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-md border transition-colors ${
                  p.status === 'error' ? 'border-danger-500/30 bg-danger-900/5' : 'border-border-main/50'
                }`}
              >
                <div className="p-1 bg-hover-subtle rounded border border-border-main text-support-500 shrink-0">
                  <IconFile size={12} />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-sm text-support-400 truncate block">{p.name}</span>
                  <span className="text-[10px] text-support-600">
                    {formatSize(p.size)}
                    {p.error && <span className="text-danger-400 ml-1">{p.error}</span>}
                  </span>
                </div>
                {statusIcon(p.status)}
                {p.status === 'error' && (
                  <button
                    className="p-1 rounded text-support-600 hover:text-support-300 transition-colors cursor-pointer"
                    onClick={() => setPending(prev => prev.filter((_, idx) => idx !== i))}
                    aria-label="Dismiss"
                  >
                    <IconX size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="px-3 pb-3 pt-2 border-t border-border-subtle mt-auto">
        <button
          className="w-full flex items-center justify-center gap-2 py-1.5 rounded-md text-xs text-support-400 hover:text-primary-400 hover:bg-hover-strong transition-colors cursor-pointer"
          onClick={() => inputRef.current?.click()}
        >
          <IconCloudUpload size={14} />
          Upload files
        </button>
      </div>
    </div>
  )
}
