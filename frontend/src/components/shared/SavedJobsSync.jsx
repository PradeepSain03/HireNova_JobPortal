import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import useApi from '@/hooks/useApi';
import { SAVED_JOBS_API_END_POINT } from '@/utils/constant';
import { setSavedJobIds } from '@/redux/jobSlice';

/**
 * Keeps `job.savedJobIds` in sync with the server for the logged-in user.
 * Server truth wins on login / refresh / browser close; clears on logout.
 * Renders nothing.
 */
const SavedJobsSync = () => {
    const { user } = useSelector((store) => store.auth);
    const dispatch = useDispatch();
    const api = useApi();
    const rawUserId = user?._id || user?.id || '';
    const userId = rawUserId ? String(rawUserId) : '';

    useEffect(() => {
        let cancelled = false;

        if (!userId) {
            dispatch(setSavedJobIds([]));
            return undefined;
        }

        const fetchSavedJobIds = async () => {
            try {
                const res = await api.get(SAVED_JOBS_API_END_POINT);
                if (cancelled) return;
                if (!res.data?.success) return;

                let ids = [];
                if (Array.isArray(res.data.savedJobIds)) {
                    ids = res.data.savedJobIds;
                } else if (Array.isArray(res.data.jobs)) {
                    ids = res.data.jobs.map((job) => job?._id || job?.id || job).filter(Boolean);
                }

                dispatch(setSavedJobIds(ids.map((id) => String(id))));
            } catch {
                // Leave current ids untouched if saved jobs cannot be fetched;
                // a later remount/login will retry. Never break page rendering.
            }
        };

        fetchSavedJobIds();
        return () => { cancelled = true; };
    }, [api, dispatch, userId]);

    return null;
};

export default SavedJobsSync;
