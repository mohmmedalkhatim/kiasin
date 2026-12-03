import { ActionReducerMapBuilder, createAsyncThunk } from '@reduxjs/toolkit'
import { Dashboard, dashboards_storage } from '../..'
import { Channel, invoke } from '@tauri-apps/api/core'
import { notifySyncPush } from '../../../../lib/sync'

export let restore_card = createAsyncThunk(
  'dashboard/restore_card',
  async (_: void, api) => {
    let state = api.getState() as { dashboard: dashboards_storage }
    let { deletedCards } = state.dashboard
    if (deletedCards.length === 0) return api.rejectWithValue('No cards to restore')

    let card = deletedCards[deletedCards.length - 1]
    let dashboard = structuredClone(state.dashboard.active.dashboard)
    dashboard.structure.cards.push(card)

    try {
      let channel = new Channel<Dashboard[]>(() => {})
      await invoke('areas_control', {
        payload: { command: 'update', item: dashboard },
        channel
      })
      notifySyncPush()
    } catch (err) {
      return api.rejectWithValue('Failed to restore card: ' + err)
    }

    return dashboard
  }
)

export let restore_card_builder = (
  builder: ActionReducerMapBuilder<dashboards_storage>
) => {
  builder.addAsyncThunk(restore_card, {
    fulfilled: (state, action) => {
      state.active.dashboard = action.payload
      state.deletedCards.pop()
      state.status = 'idle'
    },
    rejected: state => {
      state.status = 'failed'
    }
  })
}
