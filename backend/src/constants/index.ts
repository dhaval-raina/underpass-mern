export const BARRIER_STATUS_MAP: Record<number, string> = {
  1: 'Open',
  2: 'Closed',
  3: 'Other',
  4: 'Opening',
  5: 'Closing',
  6: 'Fault',
  7: 'Comm Loss',
} as const;

export const BARRIER_STATUS_CODES = {
  OPEN: 1,
  CLOSED: 2,
  OTHER: 3,
  OPENING: 4,
  CLOSING: 5,
  FAULT: 6,
  COMM_LOSS: 7,
} as const;

export const WATERLEVEL = 60;
export const SUBMERSIBLEVALUE = 4;
export const SUBMERSIBLE_THRESHOLD = 25;
export const INTERVALMINUTES = 15;
export const LOOKBACKINTERVALMINUTES = 360;
export const WATER_LEVEL_DIFFERENCE = 10;
export const ERRORLOGSHOWDATE = '2024-07-01';

export const PUBLISH_TOPIC_FROM_BACKEND_APP_TO_AWS_IOT = 'device_topic';
export const MQTT_CERTIFICATE_DIRECTORY_NAME = 'mqttCertificates';
export const MANUAL_BARRIER_COUNT = parseInt(process.env.MANUAL_BARRIER_COUNT || '1', 10);

export const OTP_EXPIRY_SECONDS = 120;
export const BYPASS_UNDERPASS_IDS = [44, 45];

export const ROLES = ['SuperAdmin', 'Municipality', 'Visitor', 'Underpass'] as const;
export type Role = (typeof ROLES)[number];
