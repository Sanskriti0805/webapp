import { CREATE_DOCTOR, DOCTOR_AVAILABILITY, GET_DOCTOR, GET_DOCTORS, UPDATE_DOCTOR } from '../actions/doctor';
import { IN_PROGRESS, SUCCESS, ERROR } from '../utils/actionTypes';
// Action-specific state interface
interface ActionState<T> {
  loading: boolean;
  success: boolean;
  error: string | null;
  data: T | null;
}

// State interface with separate states for each action
interface DoctorState {  
  // Individual action states
  getDoctors: ActionState<IDoctor[]>;
  doctor: ActionState<IDoctor>;
  doctorAvailability: ActionState<Partial<IDoctor>>;
}

// Initial action state
const initialActionStateDoctor: ActionState<Doctor> = {
  loading: false,
  success: false,
  error: null,
  data: null,
};
const initialActionStateGetDoctors: ActionState<Doctor[]> = {
  loading: false,
  success: false,
  error: null,
  data: null,
};
const initialActionStateDoctorAvailability: ActionState<Partial<IDoctor>> = {
  loading: false,
  success: false,
  error: null,
  data: null,
};

// Initial state
const initialState: DoctorState = {
  // Initialize each action state
  doctor: initialActionStateDoctor,
  getDoctors: initialActionStateGetDoctors,
  doctorAvailability: initialActionStateDoctorAvailability,
};

// Manual switch cases organized by action type
const doctorSlice = (state = initialState, action: { type: string; payload?: unknown }) => {
  switch (action.type) {
    // GET_DOCTOR actions
    case GET_DOCTOR + IN_PROGRESS:
      return { 
        ...state, 
        doctor: { ...state.doctor, loading: true, success: false, error: null }
      };
    case GET_DOCTOR + SUCCESS:
      return { 
        ...state, 
        doctor: { ...state.doctor, loading: false, success: true, error: null, data: action.payload as Doctor }
      };
    case GET_DOCTOR + ERROR:
      return { 
        ...state, 
        doctor: { ...state.doctor, loading: false, success: false, error: action.payload as string}
      };

    // GET_DOCTORS actions
    case GET_DOCTORS + IN_PROGRESS:
      return { 
        ...state, 
        getDoctors: { ...state.getDoctors, loading: true, success: false, error: null }
      };
    case GET_DOCTORS + SUCCESS:
      return { 
        ...state, 
        getDoctors: { ...state.getDoctors, loading: false, success: true, error: null, data: action.payload as Doctor[] }
      };
    case GET_DOCTORS + ERROR:
      return { 
        ...state, 
        getDoctors: { ...state.getDoctors, loading: false, success: false, error: action.payload as string }
      };

    // CREATE_DOCTOR actions
    case CREATE_DOCTOR + IN_PROGRESS:
      return { 
        ...state, 
        doctor: { ...state.doctor, loading: true, success: false, error: null }
      };
    case CREATE_DOCTOR + SUCCESS:
      const newDoctor = action.payload as Doctor;
      return { 
        ...state, 
        doctor: { ...state.doctor, loading: false, success: true, error: null, data: newDoctor }
      };
    case CREATE_DOCTOR + ERROR:
      return { 
        ...state, 
        doctor: { ...state.doctor, loading: false, success: false, error: action.payload as string}
      };

    // UPDATE_DOCTOR actions
    case UPDATE_DOCTOR + IN_PROGRESS:
      return { 
        ...state, 
        doctor: { ...state.doctor, loading: true, success: false, error: null }
      };
    case UPDATE_DOCTOR + SUCCESS:
      const updatedDoctor = action.payload as Doctor;
      return { 
        ...state, 
        doctor: { ...state.doctor, loading: false, success: true, error: null, data: updatedDoctor }
      };
    case UPDATE_DOCTOR + ERROR:
      return { 
        ...state, 
        doctor: { ...state.doctor, loading: false, success: false, error: action.payload as string }
      };

    // DOCTOR_AVAILABILITY actions
    case DOCTOR_AVAILABILITY + IN_PROGRESS:
      return { 
        ...state, 
        doctorAvailability: { ...state.doctorAvailability, loading: true, success: false, error: null }
      };
    case DOCTOR_AVAILABILITY + SUCCESS:
      return { 
        ...state, 
        doctorAvailability: { ...state.doctorAvailability, loading: false, success: true, error: null, data: action.payload as DoctorAvailability }
      };
    case DOCTOR_AVAILABILITY + ERROR:
      return { 
        ...state, 
        doctorAvailability: { ...state.doctorAvailability, loading: false, success: false, error: action.payload as string }
      };
    default:
      return state;
  }
};

export default doctorSlice; 