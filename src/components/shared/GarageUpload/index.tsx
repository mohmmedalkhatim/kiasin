import { useState, useRef, useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { IconCloudUpload, IconFile, IconX, IconCheck, IconLoader2, IconAlertCircle } from '@tabler/icons-react'
import clsx from 'clsx'

type UploadStatus = 'idle' | 'uploading' | 'done' | 'error'

interface UploadedFile {
  key: string
  name: string
  size: number
  status: UploadStatus
  error?: string
}

type GarageUploadProps = {
  accept?: string
  maxSizeMB?: number
  multiple?: boolean
  title?: string
  subtitle?: string
  onUpload?: (files: UploadedFile[]) => void
  onFileUploaded?: (file: UploadedFile) => void
  className?: string
}

export default function GarageUpload({
  accept,
  maxSizeMB = 50,
  multiple = true,
  title = 'Upload to storage',
  subtitle,
  onUpload,
  onFileUploaded,
  className,
}: GarageUploadProps) {
  const [dragActive, setDragActive] = useState(false)
  const [files, setFiles] = useState<UploadedFile[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  const displaySubtitle = subtitle ?? `Max ${maxSizeMB}MB per file`

  const uploadFile = useCallback(async (file: File) => {
    const tempEntry: UploadedFile = {
      key: '',
      name: file.name,
      size: file.size,
      status: 'uploading',
    }

    setFiles(prev => [...prev, tempEntry])

    try {
      const arrayBuffer = await file.arrayBuffer()
      const bytes = new Uint8Array(arrayBuffer)
      let binary = ''
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
      const b64 = btoa(binary)

      const result = await invoke<{ key: string; size: number }>('storage_control', {
        payload: {
          command: 'upload',
          file_data: b64,
          file_name: file.name,
        },
      })

      const uploaded: UploadedFile = {
        key: result.key,
        name: file.name,
        size: result.size,
        status: 'done',
      }

      setFiles(prev => prev.map(f =>
        f.name === file.name && f.status === 'uploading' ? uploaded : f
      ))

      onFileUploaded?.(uploaded)
      return uploaded
    } catch (err) {
      const failed: UploadedFile = {
        key: '',
        name: file.name,
        size: file.size,
        status: 'error',
        error: String(err),
      }

      setFiles(prev => prev.map(f =>
        f.name === file.name && f.status === 'uploading' ? failed : f
      ))

      return failed
    }
  }, [files.length, onFileUploaded])

  const addFiles = useCallback(async (incoming: FileList) => {
    const valid = Array.from(incoming).filter(f => {
      if (f.size > maxSizeMB * 1024 * 1024) return false
      return true
    })

    const results = await Promise.all(valid.map(uploadFile))
    onUpload?.(results)
  }, [maxSizeMB, uploadFile, onUpload])

  const removeFile = (index: number) => {
    const file = files[index]
    setFiles(prev => prev.filter((_, i) => i !== index))
    if (file.key) {
      invoke('storage_control', {
        payload: { command: 'delete', key: file.key },
      }).catch(() => {})
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      addFiles(e.target.files)
      e.target.value = ''
    }
  }

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  const statusIcon = (status: UploadStatus) => {
    switch (status) {
      case 'uploading':
        return <IconLoader2 size={14} className="animate-spin text-primary-400" />
      case 'done':
        return <IconCheck size={14} className="text-success-400" />
      case 'error':
        return <IconAlertCircle size={14} className="text-danger-400" />
      default:
        return null
    }
  }

  return (
    <div className={clsx('w-full', className)}>
      <form
        onDragEnter={handleDrag}
        onSubmit={e => e.preventDefault()}
        className="relative"
      >
        <input
          ref={inputRef}
          type="file"
          multiple={multiple}
          accept={accept}
          onChange={handleChange}
          className="hidden"
        />

        <div
          className={clsx(
            'flex flex-col items-center justify-center w-full py-8 rounded-lg border-2 border-dashed transition-colors cursor-pointer',
            dragActive
              ? 'border-primary-500 bg-primary-600/5'
              : 'border-border-main bg-hover-subtle/50 hover:bg-hover-subtle hover:border-border-strong',
          )}
          onClick={() => inputRef.current?.click()}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <IconCloudUpload
            size={28}
            className={clsx('mb-2', dragActive ? 'text-primary-400' : 'text-support-500')}
          />
          <p className="text-sm text-support-200 font-medium">{title}</p>
          <p className="text-xs text-support-500 mt-1">{displaySubtitle}</p>
        </div>
      </form>

      {files.length > 0 && (
        <div className="mt-3 space-y-2">
          {files.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className={clsx(
                'flex items-center justify-between p-2.5 border rounded-lg transition-colors',
                file.status === 'error'
                  ? 'border-danger-500/30 bg-danger-900/5'
                  : 'border-border-main hover:border-border-strong',
              )}
            >
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className={clsx(
                  'p-1.5 rounded border shrink-0',
                  file.status === 'error'
                    ? 'bg-danger-900/10 border-danger-500/20 text-danger-400'
                    : 'bg-hover-subtle border-border-main text-primary-400',
                )}>
                  <IconFile size={16} />
                </div>
                <div className="flex flex-col overflow-hidden">
                  <span className="text-sm text-support-100 truncate">{file.name}</span>
                  <span className="text-xs text-support-500">
                    {formatSize(file.size)}
                    {file.error && <span className="text-danger-400 ml-2">{file.error}</span>}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {statusIcon(file.status)}
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="p-1.5 text-support-500 hover:text-danger-400 hover:bg-danger-900/20 rounded-md transition-colors cursor-pointer"
                  aria-label="Remove file"
                >
                  <IconX size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
