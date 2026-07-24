/** User role within the system. */
export type Role = 'SuperAdmin' | 'Municipality' | 'Visitor' | 'Underpass';

/** Authenticated user from the API. */
export interface User {
  id: number;
  name: string;
  email: string;
  mobile_no?: string;
  role: Role;
  profile_image?: string;
}

/** Admin user with activation status and associated underpasses. */
export interface AdminUser extends User {
  is_active: boolean;
  underpasses?: { id: number; underpass_name: string }[];
  created_at: string;
  updated_at: string;
}

/** Barrier slave device with left/right status indicators. */
export interface BarrierSlave {
  left_status?: number | null;
  right_status?: number | null;
}

/** Geographic zone. */
export interface Zone {
  id: number;
  name: string;
  deleted_at?: string | null;
  created_at: string;
  updated_at: string;
}

/** Ward belonging to a zone. */
export interface Ward {
  id: number;
  zones_id: number;
  name: string;
  zone_name?: string;
  deleted_at?: string | null;
  created_at: string;
  updated_at: string;
}

/** Underpass entity with status, barrier, sensor, and device fields. */
export interface Underpass {
  _id: string;
  underpass_name?: string;
  device_id?: string;
  mac_id?: string;
  zone_id?: number;
  zones_id?: { _id: string; name: string };
  ward_id?: { _id: string; name: string };
  description?: string;
  address?: string;
  latitude?: string;
  longitude?: string;
  status: boolean;
  percentage?: number;
  barrier_status?: string;
  barrier_status_display?: string;
  water_status?: string;
  height?: string;
  closing_height?: string;
  lidar_distance?: number;
  underpass_status: number;
  device_status?: string;
  underpass_status_updated_at?: string;
  ota_status?: number;
  is_calibrate_required?: number;
  is_lidar?: number;
  rtsp_url?: string;
  manual_barrier_sms?: string;
  slaves?: BarrierSlave[];
  cameras?: Camera[];
  ota_updated_at?: string;
  submersible_updated_at?: string;
  lidar_updated_at?: string;
  calibrate_data?: number | string;
  lidar_calibrate_data?: number | string;
  created_at: string;
  updated_at: string;
}

/** Camera attached to an underpass. */
export interface Camera {
  id: number;
  underpass_id: number;
  label: string;
  rtsp_url: string;
}

/** Historical record for an underpass (water level, barrier, lidar, etc.). */
export interface UnderpassHistory {
  id: number;
  u_id: number;
  percentage?: number;
  barrier_status?: string;
  lidar_distance?: number;
  submersible_value?: number;
  version?: number;
  action?: boolean;
  water_status?: string;
  slaves?: BarrierSlave[];
  incoming_json?: Record<string, unknown>;
  water_level?: number;
  created_at: string;
}

/** Generic paginated API response. */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

/** Maps numeric barrier status codes to human-readable labels. */
export const BARRIER_STATUS_MAP: Record<number, string> = {
  1: 'Open',
  2: 'Closed',
  3: 'Other',
  4: 'Opening',
  5: 'Closing',
  6: 'Fault',
  7: 'Comm Loss',
};
