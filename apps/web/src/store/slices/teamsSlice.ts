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

export const saveDefaultTeam = createAsyncThunk(
  "teams/saveDefaultTeam",
  async ({
    userId,
    teamId,
    notify = true,
  }: {
    userId: string;
    teamId: string;
    notify?: boolean;
  }) => {
    const { error } = await getSupabase().from("user_preferences").upsert(
      {
        user_id: userId,
        default_team_id: teamId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    if (error) throw new Error(error.message);
    return { teamId, notify };
  }
);

interface TeamsState {
  items: Team[];
  selectedTeamId: string | null;
  defaultTeamId: string | null;
  defaultTeamError: string | null;
  defaultTeamMessage: string | null;
  defaultTeamSaving: boolean;
  fetchError: string | null;
  loading: boolean;
  hasLoaded: boolean;
}

const initialState: TeamsState = {
  items: [],
  selectedTeamId: null,
  defaultTeamId: null,
  defaultTeamError: null,
  defaultTeamMessage: null,
  defaultTeamSaving: false,
  fetchError: null,
  loading: false,
  hasLoaded: false,
};

const teamsSlice = createSlice({
  name: "teams",
  initialState,
  reducers: {
    setSelectedTeamId(state, action: PayloadAction<string>) {
      state.selectedTeamId = action.payload;
      state.defaultTeamMessage = null;
    },
    setDefaultTeamId(state, action: PayloadAction<string | null>) {
      state.defaultTeamId = action.payload;
      state.defaultTeamError = null;
    },
    setDefaultTeamError(state, action: PayloadAction<string>) {
      state.defaultTeamError = action.payload;
    },
    clearTeams() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTeams.pending, (state) => {
        state.loading = true;
        state.hasLoaded = false;
        state.fetchError = null;
      })
      .addCase(fetchTeams.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.hasLoaded = true;
        state.fetchError = null;
      })
      .addCase(fetchTeams.rejected, (state, action) => {
        state.loading = false;
        state.fetchError =
          action.error.message ?? "Não foi possível carregar os times.";
      })
      .addCase(saveDefaultTeam.pending, (state) => {
        state.defaultTeamSaving = true;
        state.defaultTeamError = null;
        state.defaultTeamMessage = null;
      })
      .addCase(saveDefaultTeam.fulfilled, (state, action) => {
        state.defaultTeamSaving = false;
        state.defaultTeamId = action.payload.teamId;
        state.selectedTeamId = action.payload.teamId;
        state.defaultTeamError = null;
        state.defaultTeamMessage = action.payload.notify ? "Time padrão salvo." : null;
      })
      .addCase(saveDefaultTeam.rejected, (state, action) => {
        state.defaultTeamSaving = false;
        state.defaultTeamError =
          action.error.message ?? "Não foi possível salvar o time padrão.";
      });
  },
});

export const {
  setSelectedTeamId,
  setDefaultTeamId,
  setDefaultTeamError,
  clearTeams,
} = teamsSlice.actions;
export default teamsSlice.reducer;
