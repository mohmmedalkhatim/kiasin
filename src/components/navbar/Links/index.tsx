import { useState, useEffect } from 'react';
import {
  IconDashboard,
  IconDatabase,
  IconForms,
  IconLayoutKanban,
  IconNote,
  IconSettings,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { listen } from '@tauri-apps/api/event';
import Page from './link';

function SyncIndicator() {
  const [status, setStatus] = useState<'offline' | 'connected' | 'syncing'>('offline');

  useEffect(() => {
    const unlisten: (() => void)[] = [];

    listen('sync:connected', () => setStatus('connected')).then(u => unlisten.push(u));
    listen('sync:disconnected', () => setStatus('offline')).then(u => unlisten.push(u));
    listen('sync:changes-applied', () => {
      setStatus('syncing');
      setTimeout(() => setStatus('connected'), 800);
    }).then(u => unlisten.push(u));

    return () => { unlisten.forEach(u => u()) };
  }, []);

  if (status === 'offline') return null;

  return (
    <div className="flex items-center justify-center py-1" title={status === 'syncing' ? 'Syncing...' : 'Connected'}>
      <span className={`w-2 h-2 rounded-full transition-colors duration-300 ${
        status === 'syncing' ? 'bg-yellow-400 animate-pulse' : 'bg-emerald-400'
      }`} />
    </div>
  );
}

function Links() {
  const navigate = useNavigate();
  const arr = [
    { name: 'dashboard', link: '/', Icon: <IconDashboard size={"1.5rem"}/> },
    { name: 'databases', link: '/databases', Icon: <IconDatabase size={"1.5rem"} /> },
    { name: 'forms', link: '/form_builder', Icon: <IconForms size={"1.5rem"} /> },
    { name: 'kanban', link: '/kanban', Icon: <IconLayoutKanban size={"1.5rem"} /> },
    { name: 'notes', link: '/notes', Icon: <IconNote size={"1.5rem"} /> },
  ];
  return (
    <div className='flex flex-col item-center justify-between h-full pb-20'>
      <div className="links">
        {arr.map((item, i) => (
          <Page id={i} key={i} {...item} />
        ))}
      </div>
      <div className="flex flex-col items-center gap-2">
        <SyncIndicator />
        <button className="link group rounded z-40" title="Settings" aria-label="Settings" onClick={() => navigate('/settings')}>
          <div>
            <IconSettings />
          </div>
        </button>
      </div>
    </div>
  );
}
export default Links;
