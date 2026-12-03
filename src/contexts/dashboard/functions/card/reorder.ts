import { ActionReducerMapBuilder, createAsyncThunk } from '@reduxjs/toolkit'
import { Card, Dashboard, dashboards_storage } from '../..'
import { Channel, invoke } from '@tauri-apps/api/core'
import { notifySyncPush } from '../../../../lib/sync'

export let reorder_cards = createAsyncThunk(
  'dashboard/reorder_cards',
  async (cards: Card[], api) => {
    let state = api.getState() as { dashboard: dashboards_storage }
    let dashboard = structuredClone(state.dashboard.active.dashboard)
    dashboard.structure = { ...dashboard.structure, cards }

    try {
      let channel = new Channel<Dashboard[]>(() => {})
      await invoke('areas_control', {
        payload: { command: 'update', item: dashboard },
        channel
      })
      notifySyncPush()
    } catch (err) {
      return api.rejectWithValue('Failed to reorder cards: ' + err)
    }

    return dashboard
  }
)

export let reorder_cards_builder = (
  builder: ActionReducerMapBuilder<dashboards_storage>
) => {
  builder.addAsyncThunk(reorder_cards, {
    pending: (state, action) => {
      state.active.dashboard.structure.cards = structuredClone(action.meta.arg)
    },
    fulfilled: (state, action) => {
      state.active.dashboard = action.payload
      state.status = 'idle'
    },
    rejected: state => {
      state.status = 'failed'
    }
  })
}
