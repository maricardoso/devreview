import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { getSupabase } from "@/lib/supabase";
import { Team } from "@/types";

export const fetchTeams = createAsyncThunk("teams/fetchTeams", async () => {
  const { data, error } = await getSupabase()
    .from("teams")
    .select("id, name, archived_at")
    .order("name");
  if (error) throw new Error(error.message);
  return data as Team[];
});

interface TeamsState {
  items: Team[];
  selectedTeamId: string | null;
  fetchError: string | null;
  loading: boolean;
}

const initialState: TeamsState = {
  items: [],
  selectedTeamId: null,
  fetchError: null,
  loading: false,
};

const teamsSlice = createSlice({
  name: "teams",
  initialState,
  reducers: {
    setSelectedTeamId(state, action: PayloadAction<string>) {
      state.selectedTeamId = action.payload;
    },
    clearTeams() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTeams.pending, (state) => {
        state.loading = true;
        state.fetchError = null;
      })
      .addCase(fetchTeams.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.fetchError = null;
      })
      .addCase(fetchTeams.rejected, (state, action) => {
        state.loading = false;
        state.fetchError =
          action.error.message ?? "Não foi possível carregar os times.";
      });
  },
});

export const { setSelectedTeamId, clearTeams } = teamsSlice.actions;
export default teamsSlice.reducer;
