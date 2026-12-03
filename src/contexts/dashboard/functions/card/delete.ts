import { ActionReducerMapBuilder, createAsyncThunk } from '@reduxjs/toolkit'
import { Card, Dashboard, dashboards_storage } from '../..'
import { Channel, invoke } from '@tauri-apps/api/core'
import { notifySyncPush } from '../../../../lib/sync'

export let delete_card = createAsyncThunk(
  'dashboard/delete_card',
  async (payload: { id: string }, api) => {
    let { id } = payload
    let state = api.getState() as { dashboard: dashboards_storage }
    let dashboard = structuredClone(state.dashboard.active.dashboard)

    let deletedCard = dashboard.structure.cards.find((card) => card.id === id)
    let filtered_cards = dashboard.structure.cards.filter((card) => card.id !== id)

    dashboard.structure = { ...dashboard.structure, cards: filtered_cards }

    try {
      let channel = new Channel<Dashboard[]>(() => {})
      await invoke('areas_control', {
        payload: { command: 'update', item: dashboard },
        channel
      })
      notifySyncPush()
    } catch (err) {
      return api.rejectWithValue('Failed to delete card: ' + err)
    }

    return { dashboard, deletedCard }
  }
)

export let delete_card_builder = (
  builder: ActionReducerMapBuilder<dashboards_storage>
) => {
  builder.addAsyncThunk(delete_card, {
    pending: state => {
      state.status = 'loading'
    },
    fulfilled: (state, action) => {
      state.active.dashboard = action.payload.dashboard
      if (action.payload.deletedCard) {
        state.deletedCards.push(action.payload.deletedCard as Card)
      }
      state.status = 'idle'
    },
    rejected: state => {
      state.status = 'failed'
      state.error = 'Failed to delete the card.'
    }
  })
}
