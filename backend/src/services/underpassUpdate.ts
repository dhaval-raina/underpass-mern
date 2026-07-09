import prisma from '../config/db';

interface UpdateInput {
  mac_id?: string;
  device_id?: string | number;
  percentage?: number;
  barrier_status?: string;
  lidar_distance?: number;
  submersible_value?: number;
  slaves?: any;
  [key: string]: any;
}

export async function handleUnderpassUpdate(data: UpdateInput) {
  const device = await prisma.underpass.findFirst({
    where: data.mac_id
      ? { mac_id: data.mac_id }
      : { device_id: String(data.device_id) },
  });
  if (!device) return null;

  await prisma.underpass.update({
    where: { id: device.id },
    data: {
      percentage: data.percentage ?? undefined,
      barrier_status: data.barrier_status ?? undefined,
      lidar_distance: data.lidar_distance ?? undefined,
      underpass_status: 1,
      underpass_status_updated_at: new Date(),
      slaves: data.slaves ?? undefined,
    },
  });

  await prisma.underpassHistory.create({
    data: {
      u_id: device.id,
      percentage: data.percentage,
      barrier_status: data.barrier_status,
      lidar_distance: data.lidar_distance,
      submersible_value: data.submersible_value,
      slaves: data.slaves,
      incoming_json: data,
    },
  });

  return device;
}

export async function logApiCall(requestData: any, responseData: any) {
  await prisma.updateUnderpassApiLog.create({
    data: { request_data: requestData, response_data: responseData },
  });
}