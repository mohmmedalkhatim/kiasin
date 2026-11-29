import { useState, useEffect, useCallback } from "react"
import { invoke } from "@tauri-apps/api/core"
import Header from "../../components/header"
import Button from "../../components/Button"
import Input from "../../components/input"
import {
  IconServer,
  IconPlugConnected,
  IconPlugConnectedX,
  IconLoader2,
  IconWifi,
  IconWifiOff,
  IconCloudUpload,
  IconCheck,
} from "@tabler/icons-react"

interface SyncStatus {
  connected: boolean
  configured: boolean
  api_url: string | null
}

export default function SettingsPage() {
  let [apiUrl, setApiUrl] = useState("")
  let [email, setEmail] = useState("")
  let [password, setPassword] = useState("")
  let [status, setStatus] = useState<SyncStatus>({ connected: false, configured: false, api_url: null })
  let [loading, setLoading] = useState(false)
  let [pushing, setPushing] = useState(false)
  let [pushDone, setPushDone] = useState(false)
  let [error, setError] = useState("")

  let fetchStatus = useCallback(async () => {
    try {
      let res = await invoke<SyncStatus>("sync_control", {
        payload: { command: "status" },
      })
      setStatus(res)
      if (res.api_url) setApiUrl(res.api_url)
    } catch {}
  }, [])

  useEffect(() => {
    fetchStatus()
  }, [fetchStatus])

  let connect = async () => {
    if (!apiUrl.trim() || !email.trim() || !password.trim()) return
    setLoading(true)
    setError("")
    try {
      await invoke("sync_control", {
        payload: {
          command: "connect",
          api_url: apiUrl.trim(),
          email: email.trim(),
          password: password.trim(),
        },
      })
      setPassword("")
      await fetchStatus()
    } catch (e) {
      setError(String(e))
    }
    setLoading(false)
  }

  let syncNow = async () => {
    setPushing(true)
    setPushDone(false)
    try {
      await invoke("sync_control", {
        payload: { command: "push" },
      })
      setPushDone(true)
      setTimeout(() => setPushDone(false), 2000)
    } catch (e) {
      setError(String(e))
    }
    setPushing(false)
  }

  let disconnect = async () => {
    setLoading(true)
    try {
      await invoke("sync_control", {
        payload: { command: "disconnect" },
      })
      await fetchStatus()
    } catch (e) {
      setError(String(e))
    }
    setLoading(false)
  }

  return (
    <div>
      <Header>
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-medium">Settings</h1>
        </div>
      </Header>

      <div className="px-8 pt-[112px] pb-12 max-w-[36rem]">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-lg bg-hover-subtle border border-border-main">
            <IconServer size={20} className="text-support-400" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-support-100">Server Sync</h2>
            <p className="text-xs text-support-500">Connect to a Kiasin server for real-time data sync</p>
          </div>
        </div>

        {/* Status indicator */}
        <div className="flex items-center gap-2 mb-6 px-3 py-2.5 rounded-lg border border-border-main bg-dark-900/60">
          {status.connected ? (
            <>
              <IconWifi size={16} className="text-emerald-400" />
              <span className="text-xs text-emerald-400 font-medium">Connected</span>
              {status.api_url && (
                <span className="text-[10px] text-support-600 ml-auto truncate max-w-[12rem]">{status.api_url}</span>
              )}
            </>
          ) : status.configured ? (
            <>
              <IconWifiOff size={16} className="text-yellow-400" />
              <span className="text-xs text-yellow-400 font-medium">Reconnecting...</span>
            </>
          ) : (
            <>
              <IconWifiOff size={16} className="text-support-600" />
              <span className="text-xs text-support-500">Not connected</span>
            </>
          )}
        </div>

        {error && (
          <div className="mb-4 px-3 py-2 rounded-lg bg-danger-900/20 border border-danger-500/20 text-xs text-danger-400">
            {error}
          </div>
        )}

        {!status.configured ? (
          <div className="flex flex-col gap-4">
            <Input
              label="Server URL"
              type="url"
              placeholder="https://your-server.com"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
            />
            <Input
              label="Email"
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Password"
              type="password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") connect() }}
            />
            <Button
              className="w-full"
              icon={loading ? <IconLoader2 size={16} className="animate-spin" /> : <IconPlugConnected size={16} />}
              onClick={connect}
              disabled={loading || !apiUrl.trim() || !email.trim() || !password.trim()}
            >
              {loading ? "Connecting..." : "Connect to Server"}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="px-3 py-3 rounded-lg border border-border-main">
              <div className="text-[10px] text-support-600 uppercase tracking-wider mb-1">Server</div>
              <div className="text-sm text-support-200 truncate">{status.api_url}</div>
            </div>
            <Button
              className="w-full"
              icon={pushDone ? <IconCheck size={16} /> : pushing ? <IconLoader2 size={16} className="animate-spin" /> : <IconCloudUpload size={16} />}
              onClick={syncNow}
              disabled={pushing || !status.connected}
            >
              {pushDone ? "Synced" : pushing ? "Syncing..." : "Sync Now"}
            </Button>
            <Button
              className="w-full"
              variant="tonal"
              icon={<IconPlugConnectedX size={16} />}
              onClick={disconnect}
              disabled={loading}
            >
              Disconnect
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
