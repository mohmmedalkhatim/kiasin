import { ActionReducerMapBuilder, createAsyncThunk } from "@reduxjs/toolkit";
import { Channel, invoke } from "@tauri-apps/api/core";
import { SheetStore } from "..";
import { notifySyncPush } from "../../../lib/sync";

export let delete_sheet = createAsyncThunk(
  "sheets/delete",
  async (id: string) => {
    let channel = new Channel();
    await invoke("sheets_control", {
      payload: { command: "delete", id },
      channel,
    });
    notifySyncPush();
    return id;
  }
);

export let delete_table_thunk_builder = (
  builder: ActionReducerMapBuilder<SheetStore>
) => {
  builder.addAsyncThunk(delete_sheet, {
    pending: (state) => {
      state.loading = true;
      state.status = "pending";
    },
    fulfilled: (state) => {
      state.loading = false;
      state.status = "fulfilled";
      state.active = null;
    },
    rejected: () => {},
  });
};
