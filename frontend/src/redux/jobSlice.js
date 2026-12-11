import { createSlice } from "@reduxjs/toolkit";

const jobSlice = createSlice({
    name:"job",
    initialState:{
        allJobs:[],
        allAdminJobs:[],
        singleJob:null, 
        searchJobByText:"",
        allAppliedJobs:[],
        searchedQuery:"",
        savedJobIds:[],
    },
    reducers:{
        // actions
        setAllJobs:(state,action) => {
            state.allJobs = action.payload;
        },
        setSingleJob:(state,action) => {
            state.singleJob = action.payload;
        },
        setAllAdminJobs:(state,action) => {
            state.allAdminJobs = action.payload;
        },
        setSearchJobByText:(state,action) => {
            state.searchJobByText = action.payload;
        },
        setAllAppliedJobs:(state,action) => {
            state.allAppliedJobs = action.payload;
        },
        setSearchedQuery:(state,action) => {
            state.searchedQuery = action.payload;
        },
        // Saved-for-later job ids, synced from the server per logged-in user.
        setSavedJobIds:(state,action) => {
            const ids = Array.isArray(action.payload) ? action.payload : [];
            state.savedJobIds = [...new Set(ids.map((id) => String(id)).filter(Boolean))];
        },
        addSavedJobId:(state,action) => {
            const id = action.payload === null || action.payload === undefined ? '' : String(action.payload);
            if (!id) return;
            const current = Array.isArray(state.savedJobIds) ? state.savedJobIds.map(String) : [];
            if (!current.includes(id)) state.savedJobIds = [...current, id];
        },
        removeSavedJobId:(state,action) => {
            const id = action.payload === null || action.payload === undefined ? '' : String(action.payload);
            if (!id) return;
            const current = Array.isArray(state.savedJobIds) ? state.savedJobIds : [];
            state.savedJobIds = current.filter((savedId) => String(savedId) !== id);
        }
    }
});
export const {
    setAllJobs, 
    setSingleJob, 
    setAllAdminJobs,
    setSearchJobByText, 
    setAllAppliedJobs,
    setSearchedQuery,
    setSavedJobIds,
    addSavedJobId,
    removeSavedJobId
} = jobSlice.actions;
export default jobSlice.reducer;