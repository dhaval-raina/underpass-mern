/** Maps numeric barrier status codes to human-readable labels. */
export const BARRIER_STATUS_MAP: Record<number, string> = {
  1: 'Open',
  2: 'Closed',
  3: 'Other',
  4: 'Opening',
  5: 'Closing',
  6: 'Fault',
  7: 'Comm Loss',
} as const;

/** Named constants for barrier status numeric codes. */
export const BARRIER_STATUS_CODES = {
  OPEN: 1,
  CLOSED: 2,
  OTHER: 3,
  OPENING: 4,
  CLOSING: 5,
  FAULT: 6,
  COMM_LOSS: 7,
} as const;

/** Default water-level threshold value. */
export const WATERLEVEL = 60;
/** Default submersible sensor count. */
export const SUBMERSIBLEVALUE = 4;
/** Threshold for submersible sensor trigger. */
export const SUBMERSIBLE_THRESHOLD = 25;
/** Polling/aggregation interval in minutes. */
export const INTERVALMINUTES = 15;
/** Look-back window in minutes for historical data queries. */
export const LOOKBACKINTERVALMINUTES = 360;
/** Threshold difference value for water-level change detection. */
export const WATER_LEVEL_DIFFERENCE = 10;
/** Date filter for error-log display queries. */
export const ERRORLOGSHOWDATE = '2024-07-01';

/** MQTT topic used when publishing commands from backend to AWS IoT. */
export const PUBLISH_TOPIC_FROM_BACKEND_APP_TO_AWS_IOT = 'device_topic';
/** Directory name for MQTT certificate assets. */
export const MQTT_CERTIFICATE_DIRECTORY_NAME = 'mqttCertificates';
/** Number of manual barrier devices (parsed from env). */
export const MANUAL_BARRIER_COUNT = parseInt(process.env.MANUAL_BARRIER_COUNT || '1', 10);

/** OTP validity duration in seconds. */
export const OTP_EXPIRY_SECONDS = 120;
/** Underpass IDs that are bypassed/excluded from certain logic. */
export const BYPASS_UNDERPASS_IDS = [44, 45];

/** Tuple of all valid user roles. */
export const ROLES = ['SuperAdmin', 'Municipality', 'Visitor', 'Underpass'] as const;
/** Union type of valid user roles. */
export type Role = (typeof ROLES)[number];
