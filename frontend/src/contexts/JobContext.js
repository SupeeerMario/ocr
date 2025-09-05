import React, { createContext, useContext, useReducer, useCallback } from 'react';
import { useTranslation } from 'react-i18next';

// Create the context
const JobContext = createContext();

// Initial state
const initialState = {
  jobs: [],
  loading: false,
  error: null,
};

// Action types
const ActionTypes = {
  ADD_JOB: 'ADD_JOB',
  UPDATE_JOB: 'UPDATE_JOB',
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  LOAD_JOBS: 'LOAD_JOBS',
};

// Reducer function
const jobReducer = (state, action) => {
  switch (action.type) {
    case ActionTypes.ADD_JOB:
      return {
        ...state,
        jobs: [action.payload, ...state.jobs],
      };
    
    case ActionTypes.UPDATE_JOB:
      return {
        ...state,
        jobs: state.jobs.map(job => 
          job.id === action.payload.id ? { ...job, ...action.payload.updates } : job
        ),
      };
    
    case ActionTypes.LOAD_JOBS:
      return {
        ...state,
        jobs: action.payload,
      };
    
    case ActionTypes.SET_LOADING:
      return {
        ...state,
        loading: action.payload,
      };
    
    case ActionTypes.SET_ERROR:
      return {
        ...state,
        error: action.payload,
      };
    
    case ActionTypes.CLEAR_ERROR:
      return {
        ...state,
        error: null,
      };
    
    default:
      return state;
  }
};

// Provider component
export const JobProvider = ({ children }) => {
  const [state, dispatch] = useReducer(jobReducer, initialState);
  const { t } = useTranslation();

  // Load jobs from localStorage on initial load
  const loadJobsFromStorage = useCallback(() => {
    try {
      const savedJobs = localStorage.getItem('ocr_jobs');
      if (savedJobs) {
        const parsedJobs = JSON.parse(savedJobs);
        dispatch({ type: ActionTypes.LOAD_JOBS, payload: parsedJobs });
      }
    } catch (error) {
      console.error('Failed to load jobs from storage:', error);
    }
  }, []);

  // Save jobs to localStorage whenever they change
  React.useEffect(() => {
    if (state.jobs.length > 0) {
      localStorage.setItem('ocr_jobs', JSON.stringify(state.jobs));
    }
  }, [state.jobs]);

  // Add a new job
  const addJob = (job) => {
    dispatch({
      type: ActionTypes.ADD_JOB,
      payload: job,
    });
  };

  // Update an existing job
  const updateJob = (jobId, updates) => {
    dispatch({
      type: ActionTypes.UPDATE_JOB,
      payload: {
        id: jobId,
        updates: {
          ...updates,
          updatedAt: new Date().toISOString(),
        },
      },
    });
  };

  // Set loading state
  const setLoading = (isLoading) => {
    dispatch({
      type: ActionTypes.SET_LOADING,
      payload: isLoading,
    });
  };

  // Set error
  const setError = (error) => {
    let errorMessage = error;
    
    if (error instanceof Error) {
      errorMessage = error.message || t('errors.unknown');
    } else if (typeof error === 'string') {
      errorMessage = error;
    } else {
      errorMessage = t('errors.unknown');
    }
    
    dispatch({
      type: ActionTypes.SET_ERROR,
      payload: errorMessage,
    });
    
    // Clear error after 5 seconds
    setTimeout(() => {
      dispatch({ type: ActionTypes.CLEAR_ERROR });
    }, 5000);
  };

  // Clear error
  const clearError = () => {
    dispatch({ type: ActionTypes.CLEAR_ERROR });
  };

  // Get a job by ID
  const getJobById = (jobId) => {
    return state.jobs.find(job => job.id === jobId) || null;
  };

  // Get recent jobs (most recent first)
  const getRecentJobs = (limit = 5) => {
    return [...state.jobs]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limit);
  };

  // Clear all jobs
  const clearAllJobs = () => {
    localStorage.removeItem('ocr_jobs');
    dispatch({ type: ActionTypes.LOAD_JOBS, payload: [] });
  };

  // Initial load of jobs from storage
  React.useEffect(() => {
    loadJobsFromStorage();
  }, [loadJobsFromStorage]);

  // Context value
  const value = {
    jobs: state.jobs,
    loading: state.loading,
    error: state.error,
    addJob,
    updateJob,
    getJobById,
    getRecentJobs,
    setLoading,
    setError,
    clearError,
    clearAllJobs,
  };

  return (
    <JobContext.Provider value={value}>
      {children}
    </JobContext.Provider>
  );
};

// Custom hook to use the job context
export const useJob = () => {
  const context = useContext(JobContext);
  if (!context) {
    throw new Error('useJob must be used within a JobProvider');
  }
  return context;
};

export default JobContext;
