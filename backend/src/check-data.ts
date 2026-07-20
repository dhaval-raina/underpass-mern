import prisma from './config/db';

async function main() {
  const underpasses = await prisma.underpass.findMany({
    where: { deleted_at: null }
  });
  console.log('Underpasses count:', underpasses.length);
  console.log('Underpasses:', underpasses.map(u => ({ id: u.id, name: u.underpass_name, lat: u.latitude, lon: u.longitude })));

  const zones = await prisma.zones.findMany();
  console.log('Zones count:', zones.length);

  const wards = await prisma.ward.findMany();
  console.log('Wards count:', wards.length);

  const cameras = await prisma.camera.findMany();
  console.log('Cameras count:', cameras.length);
  console.log('Cameras:', cameras);
}

main().catch(console.error).finally(() => prisma.$disconnect());
